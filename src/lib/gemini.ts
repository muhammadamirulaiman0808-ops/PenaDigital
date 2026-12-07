/**
 * Shared Gemini API helper with automatic active-model discovery on 404.
 * Prevents breakage when Google retires or renames Gemini model IDs.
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

    // Prefer flash models (fast & cost-effective), otherwise any valid gemini model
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

  // Deduplicate while preserving order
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

    // If API key itself is invalid/unauthorized (400/401/403), don't waste calls
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return { ok: false, errorDetail: lastError };
    }
  }

  // Fallback: dynamically query ListModels to find an active model on this key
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
