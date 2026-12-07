import { NextResponse } from 'next/server';
import { LetterFormData } from '@/types/letter';
import { LETTER_TEMPLATES } from '@/lib/templates';
import { formatMalaysianLetter } from '@/lib/letterFormatter';
import { callGeminiGenerateContent, callGroqJson } from '@/lib/gemini';

export async function POST(req: Request) {
  try {
    const data: LetterFormData = await req.json();

    if (!data.templateId || !data.senderName) {
      return NextResponse.json({ error: 'Maklumat wajib tidak lengkap.' }, { status: 400 });
    }

    const template = LETTER_TEMPLATES.find((t) => t.id === data.templateId);
    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    const groqKey = (process.env.GROQ_API_KEY || '').trim();

    // IF NO API KEY IS CONFIGURED: Return instant high-quality local rule-based generation
    if (!apiKey && !groqKey) {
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

    let paragraphs: string[] = [];
    let lastError = '';

    if (apiKey) {
      const aiRes = await callGeminiGenerateContent(apiKey, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      });

      if (aiRes.ok) {
        const rawText = aiRes.data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          try {
            const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
            const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
            paragraphs = Array.isArray(parsed.paragraphs) ? parsed.paragraphs : [];
          } catch (e) {
            console.error('Failed to parse AI JSON output:', e);
          }
        }
      } else {
        lastError = aiRes.errorDetail;
      }
    }

    if (paragraphs.length === 0 && groqKey) {
      const groqRes = await callGroqJson(groqKey, prompt);
      if (groqRes.ok && Array.isArray(groqRes.parsed?.paragraphs)) {
        paragraphs = groqRes.parsed.paragraphs;
      } else if (!groqRes.ok) {
        lastError = lastError ? `${lastError} | ${groqRes.errorDetail}` : groqRes.errorDetail;
      }
    }

    if (paragraphs.length === 0) {
      const fallback = formatMalaysianLetter(data);
      return NextResponse.json({
        letter: fallback,
        isMock: true,
        message: `API AI tidak dapat dicapai (${lastError || 'tiada output'}). Menggunakan templat standard.`,
      });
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
