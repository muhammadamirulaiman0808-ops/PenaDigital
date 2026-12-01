import { LetterFormData, GeneratedLetter, LetterLanguage } from '@/types/letter';
import { LETTER_TEMPLATES } from './templates';

const LANGUAGE_DEFAULTS: Record<
  LetterLanguage,
  {
    refLabel: string;
    dateLabel: string;
    phoneLabel: string;
    signOff: string;
    closingMap: Record<string, string>;
    defaultSalutation: string;
    defaultClosingNote: string;
  }
> = {
  ms: {
    refLabel: 'Rujukan Kami',
    dateLabel: 'Tarikh',
    phoneLabel: 'No. Telefon',
    signOff: 'Sekian, terima kasih.',
    closingMap: {
      sangat_formal: 'BERKHIDMAT UNTUK NEGARA',
      ringkas: 'Yang ikhlas,',
      formal: 'Yang benar,',
    },
    defaultSalutation: 'Tuan / Puan,',
    defaultClosingNote: 'Kerjasama daripada pihak Tuan amat saya hargai.',
  },
  en: {
    refLabel: 'Our Ref',
    dateLabel: 'Date',
    phoneLabel: 'Phone No.',
    signOff: 'Thank you.',
    closingMap: {
      sangat_formal: 'Yours faithfully,',
      ringkas: 'Best regards,',
      formal: 'Yours sincerely,',
    },
    defaultSalutation: 'Dear Sir / Madam,',
    defaultClosingNote: 'Thank you for your kind attention and prompt consideration.',
  },
};

export function formatMalaysianLetter(
  data: LetterFormData,
  generatedParagraphs?: string[]
): GeneratedLetter {
  const lang: LetterLanguage = data.language || 'ms';
  const cfg = LANGUAGE_DEFAULTS[lang];
  const template = LETTER_TEMPLATES.find((t) => t.id === data.templateId);
  const closingPhrase = cfg.closingMap[data.tone] || cfg.closingMap.formal;

  const paragraphs =
    generatedParagraphs && generatedParagraphs.length > 0
      ? generatedParagraphs
      : buildFallbackParagraphs(data, lang);

  const senderBlock = `${data.senderName || '[Nama Pengirim]'}
${data.senderAddress || '[Alamat Pengirim]'}
${data.senderPhone ? `${cfg.phoneLabel}: ${data.senderPhone}` : ''}
${data.senderEmail ? `Email: ${data.senderEmail}` : ''}`.trim();

  const recipientBlock = `${data.recipientTitle || '[Jawatan Penerima]'}
${data.recipientCompany || '[Nama Organisasi / Syarikat]'}
${data.recipientAddress || '[Alamat Penerima]'}`.trim();

  const dateAndRef = {
    date:
      data.letterDate ||
      new Date().toLocaleDateString(lang === 'en' ? 'en-MY' : 'ms-MY', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    refNo: data.refNo || undefined,
  };

  const subject = (data.subject || template?.defaultSubject || 'SURAT RASMI').toUpperCase();
  const salutation =
    lang === 'ms' ? data.salutation || cfg.defaultSalutation : cfg.defaultSalutation;
  const closingNote =
    lang === 'ms'
      ? template?.suggestedClosing || cfg.defaultClosingNote
      : cfg.defaultClosingNote;

  const signatureBlock = {
    phrase: closingPhrase,
    name: (data.senderName || '[NAMA PENGIRIM]').toUpperCase(),
    designation: data.specificData?.['jawatanSemasa'] || data.specificData?.['noMatrik'] || undefined,
  };

  const lineDivider = '─'.repeat(60);
  const fullFormattedText = `${senderBlock}
${lineDivider}
${recipientBlock}

${cfg.refLabel} : ${dateAndRef.refNo || '─'}
${cfg.dateLabel}       : ${dateAndRef.date}

${salutation}

${subject}

${paragraphs
  .map((p, idx) => {
    if (idx === 0) return p;
    return `${idx + 1}.   ${p}`;
  })
  .join('\n\n')}

${closingNote}

${cfg.signOff}

${lang === 'ms' ? `"${signatureBlock.phrase}"` : signatureBlock.phrase}


..........................................
(${signatureBlock.name})
${signatureBlock.designation ? signatureBlock.designation : ''}
`.trim();

  return {
    senderBlock,
    recipientBlock,
    dateAndRef,
    salutation,
    subject,
    paragraphs,
    closing: closingNote,
    signatureBlock,
    fullFormattedText,
  };
}

function buildFallbackParagraphs(data: LetterFormData, lang: LetterLanguage): string[] {
  const d = data.specificData;

  if (lang === 'en') {
    return [
      `With reference to the above matter, I, ${data.senderName}, would like to formally submit this letter regarding ${data.subject || 'the stated subject'}.`,
      `For your kind information, the key details are as follows: ${
        Object.values(d).filter(Boolean).join('; ') || 'as per the attached details'
      }.`,
      `I sincerely hope this matter receives your favourable consideration and prompt action. Please do not hesitate to contact me should you require any further clarification.`,
    ];
  }

  switch (data.templateId) {
    case 'cuti_kerja':
      return [
        `Adalah saya dengan segala hormatnya merujuk kepada perkara di atas.`,
        `Saya, ${data.senderName}, bertugas sebagai ${d.jawatanSemasa || 'kakitangan syarikat'} ingin memohon cuti rehat bagi tempoh ${d.jumlahHari || 'beberapa hari'} bermula dari ${d.tarikhMula || '[Tarikh Mula]'} sehingga ${d.tarikhTamat || '[Tarikh Tamat]'}.`,
        `Tujuan permohonan cuti ini adalah kerana ${d.alasanCuti || 'mempunyai urusan keluarga yang tidak dapat dielakkan'}. Segala tugasan penting dan perkara mendesak telah saya selesaikan dan diserahkan kepada perhatian ${d.penamaTugas || 'rakan sekerja'} sepanjang ketiadaan saya.`,
        `Sehubungan itu, saya memohon pertimbangan yang sewajarnya daripada pihak Tuan/Puan untuk meluluskan permohonan cuti ini.`,
      ];

    case 'letak_jawatan':
      return [
        `Dengan segala hormatnya, saya merujuk kepada perkara yang tersebut di atas.`,
        `Sukacita dimaklumkan bahawa saya, ${data.senderName}, dengan ini mengemukakan notis rasmi peletakan jawatan saya sebagai ${d.jawatanSemasa || 'kakitangan'} di ${data.recipientCompany || 'syarikat ini'}, berkuat kuasa mengikut tempoh notis ${d.tempohNotis || 'satu bulan'}. Hari terakhir saya berkhidmat adalah pada ${d.tarikhAkhir || '[Tarikh Akhir]'}.`,
        `Keputusan ini diambil ${d.sebabRingkas ? `kerana ${d.sebabRingkas}` : 'setelah pertimbangan teliti demi hala tuju peribadi dan kerjaya saya'}. Sepanjang tempoh notis ini, saya bersedia memberi kerjasama penuh dalam memastikan proses penyerahan tugas (handover) berjalan lancar dan teratur.`,
        `Saya ingin merakamkan setinggi-tinggi penghargaan dan terima kasih kepada pihak pengurusan serta rakan sekerja atas segala sokongan, peluang dan bimbingan yang telah dicurahkan sepanjang tempoh perkhidmatan saya di sini.`,
      ];

    case 'aduan_pbt':
      return [
        `Dengan segala hormatnya saya menarik perhatian pihak Tuan/Puan mengenai perkara di atas.`,
        `Saya selaku wakil penduduk ingin mengemukakan aduan rasmi berhubung ${d.jenisAduan || 'kerosakan fasiliti awam'} yang berlokasi di ${d.lokasiTepat || '[Lokasi Lengkap]'}. Masalah ini telah berlarutan dan memerlukan perhatian segera pihak berkuasa tempatan.`,
        `Keadaan tersebut telah ${d.kesanMasalah || 'menimbulkan risiko keselamatan yang serius kepada penduduk dan pengguna jalan raya'}. Sekiranya tidak dibaiki segera, dikhuatiri boleh menyebabkan kemalangan atau kerugian yang lebih besar.`,
        `Justeru itu, besarlah harapan kami agar pihak Tuan/Puan dapat menjalankan pemeriksaan tapak dan melaksanakan ${d.tuntutanTindakan || 'tindakan pembaikan segera'} demi kesejahteraan masyarakat setempat.`,
      ];

    case 'rayuan_saman':
      return [
        `Dengan segala hormatnya perkara di atas adalah dirujuk.`,
        `Saya merujuk kepada Notis Saman No. ${d.noNotisSaman || '[No Saman]'} yang dikenakan ke atas kenderaan bernombor pendaftaran ${d.noKenderaan || '[No Plat]'} atas kesalahan ${d.kesalahanDinyatakan || 'meletak kenderaan'}.`,
        `Dengan penuh rasa rendah diri, saya mengakui kesilapan tersebut dan memohon rayuan pengurangan kadar kompaun atas sebab ${d.alasanRayuan || 'kesempitan kewangan yang dihadapi pada masa ini'}. Kejadian tersebut berlaku di luar kawalan saya dan saya berjanji akan lebih berwaspada pada masa hadapan.`,
        `Oleh yang demikian, saya merayu jasa baik pihak Tuan agar dapat memberikan pertimbangan diskaun pengurangan denda ke tahap yang paling minimum.`,
      ];

    case 'tuntutan_bayaran':
      return [
        `Dengan hormatnya perkara di atas adalah dirujuk.`,
        `Pihak kami ingin menarik perhatian Tuan/Puan berhubung Invois No. ${d.noInvois || '[No Invois]'} yang berjumlah ${d.jumlahTertunggak || 'RM [Jumlah]'} bagi ${d.perkhidmatanDibekal || 'pembekalan perkhidmatan'} yang telah disempurnakan.`,
        `Berdasarkan rekod akaun kami, tarikh matang bagi invois tersebut telah luput pada ${d.tarikhMatangLalu || '[Tarikh Matang]'}, namun sehingga ke hari ini bayaran masih belum kami terima.`,
        `Sehubungan itu, kami memohon kerjasama pihak Tuan/Puan untuk menjelaskan bayaran tertunggak ini dalam kadar segera ke akaun bank: ${d.maklumatAkaunBank || '[Maklumat Akaun Bank]'}. Sila abaikan surat ini sekiranya pembayaran telah dilakukan.`,
      ];

    default:
      return [
        `Dengan segala hormatnya perkara di atas adalah dirujuk.`,
        `Saya, ${data.senderName}, ingin memaklumkan kepada pihak Tuan/Puan mengenai permohonan ini berhubung ${data.subject || 'urusan berkaitan'}.`,
        `Permohonan ini dikemukakan dengan tujuan untuk ${data.additionalNotes || 'mendapatkan pertimbangan dan kelulusan daripada pihak pengurusan yang bertanggungjawab'}.`,
        `Segala dokumen sokongan yang diperlukan sedia dilampirkan bagi melancarkan proses semakan dan tindakan lanjut pihak Tuan/Puan.`,
      ];
  }
}
