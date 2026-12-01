import { NextResponse } from 'next/server';
import { LetterFormData } from '@/types/letter';
import { LETTER_TEMPLATES } from '@/lib/templates';
import { formatMalaysianLetter } from '@/lib/letterFormatter';

export async function POST(req: Request) {
  try {
    const data: LetterFormData = await req.json();

    if (!data.templateId || !data.senderName) {
      return NextResponse.json({ error: 'Maklumat wajib tidak lengkap.' }, { status: 400 });
    }

    const template = LETTER_TEMPLATES.find((t) => t.id === data.templateId);
    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

    // IF NO API KEY IS CONFIGURED: Return instant high-quality local rule-based generation
    if (!apiKey) {
      const formatted = formatMalaysianLetter(data);
      return NextResponse.json({
        letter: formatted,
        isMock: true,
        message: 'Dijana menggunakan enjin templat standard Malaysia (Mod Luar Talian / API Key belum ditetapkan).',
      });
    }

    const lang = data.language === 'en' ? 'en' : 'ms';
    const langInstruction =
      lang === 'en'
        ? `Write the letter body paragraphs in professional, polite FORMAL ENGLISH suitable for corporate/government correspondence in Malaysia and internationally.`
        : `Tulis isi surat dalam BAHASA MELAYU BAKU mengikut piawaian Jabatan Perkhidmatan Awam (JPA) dan korporat Malaysia.`;

    // AI PROMPT CONSTRUCTION
    const prompt = `Anda adalah pakar penulisan surat rasmi antarabangsa dan Malaysia.
${langInstruction}

PANDUAN KETAT:
1. Struktur Perenggan:
   - Perenggan pertama (1) ringkas menyatakan tujuan surat dengan jelas.
   - Perenggan kedua (2) dan seterusnya menghuraikan sebab/butiran dan harapan.
   - JANGAN letakkan nombor ("2.", "3.") di hadapan teks perenggan kerana sistem akan menambah nombor perenggan secara automatik.
   - Nada surat: ${data.tone === 'sangat_formal' ? 'sangat formal, tegas dan tertib' : data.tone === 'ringkas' ? 'ringkas dan terus kepada maksud' : 'rasmi dan sopan'}.
2. Larangan Reka Fakta (Anti-Hallucination):
   - JANGAN reka nombor kad pengenalan, nombor akaun, atau fakta baharu yang tidak dibekalkan oleh pengguna.
   - Jika maklumat kritikal tiada, gunakan penanda [ISI DI SINI] / [FILL HERE].
3. Format Output:
   - Kembalikan HANYA JSON sah dengan kunci "paragraphs" mengandungi array 3-4 perenggan: ["perenggan 1", "perenggan 2", "perenggan 3"].
   - Jangan sertakan kepala surat (alamat/tarikh/tajuk/penutup) dalam array ini kerana sistem telah menguruskannya secara berasingan.

MAKLUMAT PENGGUNA:
- Jenis Surat: ${template?.name || 'Surat Rasmi'}
- Pengirim: ${data.senderName} (${data.specificData?.jawatanSemasa || 'Individu'})
- Penerima: ${data.recipientTitle || 'Penerima'}, ${data.recipientCompany || 'Organisasi'}
- Tajuk: ${data.subject || template?.defaultSubject}
- Butiran Spesifik: ${JSON.stringify(data.specificData, null, 2)}
- Nota Tambahan Pengguna: ${data.additionalNotes || 'Tiada'}

KEMBALIKAN HANYA JSON VALID BERBENTUK:
{
  "paragraphs": [
    "Perenggan 1...",
    "Perenggan 2...",
    "Perenggan 3..."
  ]
}`;

    // Call Gemini API (try active models in order)
    const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
    let result: any = null;
    let lastErrorDetail = '';

    for (const model of models) {
      const response = await fetch(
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

      if (response.ok) {
        result = await response.json();
        break;
      }

      const errText = await response.text();
      lastErrorDetail = `${model} (${response.status})`;
      console.warn(`Gemini API failed for ${model}:`, response.status, errText);
    }

    if (!result) {
      const fallback = formatMalaysianLetter(data);
      return NextResponse.json({
        letter: fallback,
        isMock: true,
        message: `API AI tidak dapat dicapai (${lastErrorDetail}). Menggunakan templat standard.`,
      });
    }

    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    let paragraphs: string[] = [];

    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        paragraphs = parsed.paragraphs || [];
      } catch (e) {
        console.error('Failed to parse AI JSON output:', e);
      }
    }

    const formatted = formatMalaysianLetter(data, paragraphs.length > 0 ? paragraphs : undefined);
    return NextResponse.json({
      letter: formatted,
      isMock: false,
      message: 'Surat berjaya dijana dengan AI mengikut format rasmi JPA Malaysia.',
    });
  } catch (error: any) {
    console.error('Generation error:', error);
    return NextResponse.json(
      { error: error?.message || 'Ralat semasa menjana surat rasmi.' },
      { status: 500 }
    );
  }
}
