/**
 * Shared AI helper supporting Google Gemini (with active-model discovery)
 * and automatic fallback to Groq (Llama 3.3 & Whisper) when Gemini is geo-restricted.
 */

let cachedWorkingModel: string | null = null;
let cachedGroqChatModel: string | null = null;
let cachedGroqAudioModel: string | null = null;

async function discoverGroqModel(groqKey: string, kind: 'chat' | 'audio'): Promise<string | null> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${groqKey}` },
    });
    if (!res.ok) return null;

    const data = await res.json();
    const ids: string[] = (data?.data || [])
      .map((m: { id?: string }) => m.id)
      .filter((id: unknown): id is string => typeof id === 'string');

    if (kind === 'audio') {
      return ids.find((id) => id.toLowerCase().includes('whisper')) || null;
    }

    const chatModels = ids.filter((id) => {
      const lower = id.toLowerCase();
      return (
        !lower.includes('whisper') &&
        !lower.includes('guard') &&
        !lower.includes('tts') &&
        !lower.includes('playai') &&
        !lower.includes('embed')
      );
    });

    return (
      chatModels.find((id) => id.includes('gpt-oss-120b')) ||
      chatModels.find((id) => id.includes('llama-3.3') || id.includes('llama-4')) ||
      chatModels[0] ||
      null
    );
  } catch {
    return null;
  }
}

async function discoverFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;

    const data = await res.json();
    const models: Array<{ name?: string; supportedGenerationMethods?: string[] }> =
      data?.models || [];

    const validModels = models
      .filter(
        (m) =>
          m.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          m.name.toLowerCase().includes('gemini')
      )
      .map((m) => m.name!.replace(/^models\//, ''));

    const preferred =
      validModels.find((n) => n.includes('flash') && !n.includes('8b') && !n.includes('lite')) ||
      validModels.find((n) => n.includes('flash')) ||
      validModels[0] ||
      null;

    return preferred;
  } catch {
    return null;
  }
}

export async function callGeminiGenerateContent(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ ok: true; data: any; model: string } | { ok: false; errorDetail: string }> {
  const candidates = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-flash-latest',
  ];

  const tried = new Set<string>();
  let lastError = '';

  for (const model of candidates) {
    if (tried.has(model)) continue;
    tried.add(model);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (res.ok) {
      cachedWorkingModel = model;
      return { ok: true, data: await res.json(), model };
    }

    const errText = await res.text().catch(() => '');
    let googleMsg = '';
    try {
      const errJson = JSON.parse(errText);
      googleMsg = errJson?.error?.message ? ` - ${errJson.error.message.slice(0, 80)}` : '';
    } catch {
      // ignore non-json error body
    }
    lastError = `${model} (${res.status}${googleMsg})`;
    console.warn(`Gemini API failed for ${model}:`, res.status, errText.slice(0, 200));

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return { ok: false, errorDetail: lastError };
    }
  }

  const discovered = await discoverFlashModel(apiKey);
  if (discovered && !tried.has(discovered)) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${discovered}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (res.ok) {
      cachedWorkingModel = discovered;
      return { ok: true, data: await res.json(), model: discovered };
    }
    lastError = `${discovered} (${res.status})`;
  }

  return { ok: false, errorDetail: lastError || 'Tiada model aktif ditemui' };
}

export async function callGroqJson(
  groqKey: string,
  prompt: string
): Promise<{ ok: true; parsed: any; model: string } | { ok: false; errorDetail: string }> {
  const candidates = [
    ...(cachedGroqChatModel ? [cachedGroqChatModel] : []),
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
  ];
  const tried = new Set<string>();
  let lastError = '';

  const tryModel = async (model: string, useJsonFormat = true) => {
    const body: Record<string, unknown> = {
      model,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
    };
    if (useJsonFormat) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      cachedGroqChatModel = model;
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '{}';
      try {
        return { ok: true as const, parsed: JSON.parse(content), model };
      } catch {
        const match = content.match(/\{[\s\S]*\}/);
        if (match) {
          return { ok: true as const, parsed: JSON.parse(match[0]), model };
        }
        return { ok: false as const, status: 500, errorDetail: `${model} (Invalid JSON)` };
      }
    }

    const errText = await res.text().catch(() => '');
    console.warn(`Groq API failed for ${model}:`, res.status, errText.slice(0, 200));
    return { ok: false as const, status: res.status, errorDetail: `Groq ${model} (${res.status})` };
  };

  for (const model of candidates) {
    if (tried.has(model)) continue;
    tried.add(model);

    let attempt = await tryModel(model, true);
    if (!attempt.ok && attempt.status === 400) {
      attempt = await tryModel(model, false);
    }
    if (attempt.ok) return attempt;

    lastError = attempt.errorDetail;
    if (attempt.status === 401 || attempt.status === 403) {
      return { ok: false, errorDetail: lastError };
    }
  }

  const discovered = await discoverGroqModel(groqKey, 'chat');
  if (discovered && !tried.has(discovered)) {
    let attempt = await tryModel(discovered, true);
    if (!attempt.ok && attempt.status === 400) {
      attempt = await tryModel(discovered, false);
    }
    if (attempt.ok) return attempt;
    lastError = attempt.errorDetail;
  }

  return { ok: false, errorDetail: lastError || 'Tiada model Groq aktif ditemui' };
}

export async function callGroqAudio(
  groqKey: string,
  file: File,
  mode: string
): Promise<{ ok: true; transcript: string; summary: string } | { ok: false; errorDetail: string }> {
  const tryWhisper = async (model: string) => {
    const form = new FormData();
    form.append('file', file, file.name || 'audio.webm');
    form.append('model', model);
    form.append('response_format', 'json');

    return fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey}` },
      body: form,
    });
  };

  const candidates = [
    ...(cachedGroqAudioModel ? [cachedGroqAudioModel] : []),
    'whisper-large-v3-turbo',
    'whisper-large-v3',
  ];
  let res: Response | null = null;
  let lastStatus = 0;

  for (const model of candidates) {
    const attempt = await tryWhisper(model);
    if (attempt.ok) {
      cachedGroqAudioModel = model;
      res = attempt;
      break;
    }
    lastStatus = attempt.status;
    if (attempt.status === 401 || attempt.status === 403) break;
  }

  if (!res) {
    const discovered = await discoverGroqModel(groqKey, 'audio');
    if (discovered && !candidates.includes(discovered)) {
      const attempt = await tryWhisper(discovered);
      if (attempt.ok) {
        cachedGroqAudioModel = discovered;
        res = attempt;
      } else {
        lastStatus = attempt.status;
      }
    }
  }

  if (!res) {
    return { ok: false, errorDetail: `Groq Whisper (${lastStatus || 'error'})` };
  }

  const data = await res.json();
  const transcript = (data?.text || '').trim();
  let summary = '';

  if (mode === 'minutes' && transcript) {
    const summaryPrompt = `Ringkaskan transkripsi berikut menjadi Minit Mesyuarat / Nota Ringkas yang tersusun dalam Bahasa Melayu baku (Topik Utama, Isi Penting, Tindakan Susulan).

Transkripsi:
"""
${transcript}
"""

Kembalikan HANYA JSON sah:
{
  "summary": "Ringkasan berstruktur..."
}`;
    const sumRes = await callGroqJson(groqKey, summaryPrompt);
    if (sumRes.ok) {
      summary = sumRes.parsed?.summary || '';
    }
  }

  return { ok: true, transcript, summary };
}
