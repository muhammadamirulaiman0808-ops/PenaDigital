import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { text, sourceDialect, targetStyle } = await req.json();

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Sila masukkan teks untuk diterjemahkan.' }, { status: 400 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum ditetapkan di pelayan untuk ciri Penterjemah Dialek.' },
        { status: 503 }
      );
    }

    const targetInstruction =
      targetStyle === 'en_formal'
        ? 'Terjemahkan maksud teks tersebut ke dalam BAHASA INGGERIS RASMI (Formal English) yang tepat dan sopan.'
        : targetStyle === 'ms_santai'
        ? 'Terjemahkan maksud teks tersebut ke dalam Bahasa Melayu standard yang mesra dan mudah difahami.'
        : 'Terjemahkan maksud teks tersebut ke dalam BAHASA MELAYU BAKU RASMI (standard pentadbiran/JPA Malaysia).';

    const prompt = `Anda adalah pakar bahasa dan dialek Malaysia (Kelantan, Terengganu, Utara/Kedah/Penang, Negeri Sembilan, Sabah, Sarawak, dan Manglish).
Tugas anda:
- Dialek sumber yang dipilih pengguna: ${sourceDialect || 'Auto-kesan (Mana-mana dialek Malaysia / Manglish)'}
- ${targetInstruction}
- Elakkan stereotaip yang menghina; kekalkan maksud sebenar penutur asal dengan tepat.

Teks asal:
"""
${text.trim()}
"""

Kembalikan HANYA JSON sah berbentuk:
{
  "detectedDialect": "Nama dialek atau bahasa yang dikesan",
  "translatedText": "Hasil terjemahan lengkap",
  "notes": "Nota ringkas jika ada simpulan bahasa atau istilah dialek penting (pilihan)"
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
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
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
        { error: `Perkhidmatan AI gagal dicapai (${lastError}).` },
        { status: 502 }
      );
    }

    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = rawText ? JSON.parse(rawText) : {};

    return NextResponse.json({
      success: true,
      detectedDialect: parsed.detectedDialect || sourceDialect || 'Dialek Malaysia',
      translatedText: parsed.translatedText || '',
      notes: parsed.notes || '',
    });
  } catch (err: unknown) {
    console.error('Dialect translation error:', err);
    return NextResponse.json(
      { error: 'Ralat semasa menterjemah dialek.' },
      { status: 500 }
    );
  }
}
