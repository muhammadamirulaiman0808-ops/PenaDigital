/**
 * Shared AI helper supporting Google Gemini (with active-model discovery)
 * and automatic fallback to Groq (Llama 3.3 & Whisper) when Gemini is geo-restricted.
 */

let cachedWorkingModel: string | null = null;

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
  const models = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  let lastError = '';

  for (const model of models) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '{}';
      try {
        return { ok: true, parsed: JSON.parse(content), model };
      } catch {
        const match = content.match(/\{[\s\S]*\}/);
        if (match) {
          return { ok: true, parsed: JSON.parse(match[0]), model };
        }
        return { ok: false, errorDetail: `${model} (Invalid JSON)` };
      }
    }

    const errText = await res.text().catch(() => '');
    lastError = `Groq ${model} (${res.status})`;
    console.warn(`Groq API failed for ${model}:`, res.status, errText.slice(0, 200));
    if (res.status === 401 || res.status === 403) {
      return { ok: false, errorDetail: lastError };
    }
  }

  return { ok: false, errorDetail: lastError };
}

export async function callGroqAudio(
  groqKey: string,
  file: File,
  mode: string
): Promise<{ ok: true; transcript: string; summary: string } | { ok: false; errorDetail: string }> {
  const form = new FormData();
  form.append('file', file, file.name || 'audio.webm');
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'json');

  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqKey}`,
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.warn('Groq Whisper failed:', res.status, errText.slice(0, 200));
    return { ok: false, errorDetail: `Groq Whisper (${res.status})` };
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
