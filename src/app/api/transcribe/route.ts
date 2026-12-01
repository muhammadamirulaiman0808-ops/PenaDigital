import { NextResponse } from 'next/server';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum ditetapkan di pelayan untuk ciri Transkripsi Audio.' },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('audio') as File | null;
    const outputMode = (formData.get('mode') as string) || 'transcript';

    if (!file) {
      return NextResponse.json({ error: 'Sila muat naik fail audio terlebih dahulu.' }, { status: 400 });
    }

    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Saiz fail audio melebihi had 10MB. Sila muat naik rakaman yang lebih pendek.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = file.type || 'audio/mp3';

    const instruction =
      outputMode === 'minutes'
        ? `Transkripsikan audio Bahasa Melayu / Manglish / English ini, kemudian sediakan RINGKASAN & MINIT MESYUARAT / NOTA KULIAH yang tersusun dalam Bahasa Melayu baku (Topik Utama, Isi Penting, Tindakan Susulan).`
        : `Transkripsikan audio Bahasa Melayu / Manglish / English ini dengan tepat perkataan demi perkataan, dan betulkan tanda baca supaya mudah dibaca.`;

    const prompt = `${instruction}

Kembalikan HANYA JSON sah berbentuk:
{
  "transcript": "Teks transkripsi penuh audio...",
  "summary": "Ringkasan berstruktur / minit mesyuarat (jika diminta, atau ringkasan 3 poin)"
}`;

    const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
    let result: any = null;
    let lastError = '';

    for (const model of models) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (res.ok) {
        result = await res.json();
        break;
      }
      lastError = `${model} (${res.status})`;
    }

    if (!result) {
      return NextResponse.json(
        { error: `Gagal memproses audio dengan AI (${lastError}).` },
        { status: 502 }
      );
    }

    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = rawText ? JSON.parse(rawText) : {};

    return NextResponse.json({
      success: true,
      transcript: parsed.transcript || '',
      summary: parsed.summary || '',
    });
  } catch (err: unknown) {
    console.error('Audio transcription error:', err);
    return NextResponse.json(
      { error: 'Ralat semasa memproses fail audio.' },
      { status: 500 }
    );
  }
}
