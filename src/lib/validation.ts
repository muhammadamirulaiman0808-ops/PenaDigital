export type ValidationStatus = 'empty' | 'valid' | 'warning' | 'error';

export interface FieldFeedback {
  status: ValidationStatus;
  message?: string;
  suggestion?: string;
}

const DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
};

const BLOCKED_DOMAINS = new Set([
  'test.com',
  'example.com',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
]);

/**
 * Rigid email validator with typo detection and disposable domain blocking.
 */
export function validateEmail(email: string, required = false): FieldFeedback {
  const trimmed = email.trim();
  if (!trimmed) {
    return required
      ? { status: 'error', message: 'Emel wajib diisi untuk menghantar resit rasmi.' }
      : { status: 'empty' };
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      status: 'error',
      message: 'Format emel tidak sah. Contoh betul: nama@gmail.com',
    };
  }

  const [localPart, domain] = trimmed.toLowerCase().split('@');
  if (DOMAIN_TYPOS[domain]) {
    const fixed = `${localPart}@${DOMAIN_TYPOS[domain]}`;
    return {
      status: 'error',
      message: `Adakah anda maksudkan ${fixed}?`,
      suggestion: fixed,
    };
  }

  if (BLOCKED_DOMAINS.has(domain)) {
    return {
      status: 'error',
      message: 'Sila gunakan emel sebenar yang aktif (bukan emel sementara).',
    };
  }

  return { status: 'valid', message: 'Format emel sah.' };
}

/**
 * Rigid Malaysian phone number validator (mobile 01x or landline 03-09, or +60).
 */
export function validateMalaysianPhone(phone: string, required = true): FieldFeedback {
  const trimmed = phone.trim();
  if (!trimmed) {
    return required
      ? { status: 'error', message: 'No. telefon diperlukan untuk surat rasmi.' }
      : { status: 'empty' };
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      status: 'error',
      message: 'No. telefon tidak boleh mengandungi huruf.',
    };
  }

  const digits = trimmed.replace(/[\s\-()]/g, '');
  const malaysiaRegex = /^(?:\+?60|0)(1[0-9]{8,9}|[3-9][0-9]{7,8})$/;
  if (!malaysiaRegex.test(digits)) {
    return {
      status: 'error',
      message: 'Gunakan format nombor Malaysia yang sah (cth: 012-3456789 atau 011-12345678).',
    };
  }

  return { status: 'valid', message: 'Format nombor Malaysia sah.' };
}

/**
 * Name validator (rigid enough to block empty/digits-only, flexible for titles/bin/binti).
 */
export function validatePersonName(name: string): FieldFeedback {
  const trimmed = name.trim();
  if (!trimmed) return { status: 'empty' };
  if (/^\d+$/.test(trimmed)) {
    return { status: 'error', message: 'Nama tidak boleh mengandungi nombor sahaja.' };
  }
  if (trimmed.length < 3) {
    return { status: 'error', message: 'Sila masukkan nama penuh (sekurang-kurangnya 3 aksara).' };
  }
  return { status: 'valid' };
}

/**
 * Flexible address validator: requires basic length, gives friendly tip if postcode is missing.
 */
export function validateAddress(address: string): FieldFeedback {
  const trimmed = address.trim();
  if (!trimmed) return { status: 'empty' };
  if (trimmed.length < 8) {
    return { status: 'error', message: 'Alamat terlalu pendek. Masukkan nama jalan, bandar & poskod.' };
  }
  if (!/\b\d{5}\b/.test(trimmed)) {
    return {
      status: 'warning',
      message: 'Tip: Tambah poskod (5 digit) & negeri supaya format surat rasmi lebih kemas.',
    };
  }
  return { status: 'valid', message: 'Alamat lengkap dengan poskod.' };
}

/**
 * Subject validator: alerts if template placeholder [...] hasn't been replaced yet.
 */
export function validateSubject(subject: string): FieldFeedback {
  const trimmed = subject.trim();
  if (!trimmed) {
    return { status: 'error', message: 'Tajuk surat wajib diisi.' };
  }
  if (/\[[^\]]+\]/.test(trimmed)) {
    return {
      status: 'warning',
      message: 'Sila gantikan teks dalam kurungan [...] dengan maklumat sebenar anda.',
    };
  }
  if (trimmed.length < 5) {
    return { status: 'error', message: 'Tajuk surat terlalu ringkas.' };
  }
  return { status: 'valid' };
}
