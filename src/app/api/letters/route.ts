import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

export async function GET(req: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ enabled: false, letters: [] });
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Emel diperlukan.' }, { status: 400 });
    }

    const res = await supabaseFetch(
      `letters?user_email=eq.${encodeURIComponent(email)}&order=created_at.desc&limit=10`,
      { method: 'GET' }
    );

    if (!res || !res.ok) {
      return NextResponse.json({ enabled: true, letters: [] });
    }

    const rows = await res.json();
    return NextResponse.json({ enabled: true, letters: rows });
  } catch (err) {
    console.error('GET /api/letters error:', err);
    return NextResponse.json({ enabled: false, letters: [] });
  }
}

export async function POST(req: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ enabled: false, saved: false });
    }

    const { userEmail, templateId, subject, letterDate, letter, formData } = await req.json();
    if (!userEmail || !letter || !formData) {
      return NextResponse.json({ error: 'Data tidak lengkap.' }, { status: 400 });
    }

    const res = await supabaseFetch('letters', {
      method: 'POST',
      body: JSON.stringify({
        user_email: userEmail.trim().toLowerCase(),
        template_id: templateId || 'custom',
        subject: subject || letter.subject || 'SURAT RASMI',
        letter_date: letterDate || letter.dateAndRef?.date || '',
        letter_json: letter,
        form_json: formData,
      }),
    });

    if (!res || !res.ok) {
      return NextResponse.json({ enabled: true, saved: false });
    }

    const created = await res.json();
    return NextResponse.json({ enabled: true, saved: true, record: created?.[0] });
  } catch (err) {
    console.error('POST /api/letters error:', err);
    return NextResponse.json({ enabled: false, saved: false });
  }
}

export async function DELETE(req: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ enabled: false, deleted: false });
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Emel diperlukan.' }, { status: 400 });
    }

    await supabaseFetch(`letters?user_email=eq.${encodeURIComponent(email)}`, {
      method: 'DELETE',
    });

    return NextResponse.json({ enabled: true, deleted: true });
  } catch (err) {
    console.error('DELETE /api/letters error:', err);
    return NextResponse.json({ enabled: false, deleted: false });
  }
}
