-- Jalankan skrip ini di Supabase SQL Editor (https://supabase.com)
-- Jadual untuk PenaDigital AI (Pengguna, Rekod Surat, dan Rekod Bayaran ToyyibPay)

CREATE TABLE IF NOT EXISTS public.users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  google_sub TEXT UNIQUE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  picture TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  credits INTEGER DEFAULT 0,
  pro_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.letters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_email TEXT NOT NULL,
  template_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  letter_date TEXT,
  letter_json JSONB NOT NULL,
  form_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_letters_user_email ON public.letters(user_email, created_at DESC);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_code TEXT,
  ref_no TEXT,
  order_id TEXT,
  status TEXT,
  amount_sen INTEGER DEFAULT 0,
  payer_email TEXT,
  raw_payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aktifkan Row Level Security (RLS) untuk lindungi data PDPA
-- Akses hanya dibenarkan melalui backend server menggunakan service_role key
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
