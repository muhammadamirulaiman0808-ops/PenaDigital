import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

/**
 * Verifies a ToyyibPay billCode directly with ToyyibPay's getBillTransactions API.
 * Used both automatically on ToyyibPay return URL and manually if a user already paid.
 */
export async function POST(req: Request) {
  try {
    const { billCode, userEmail } = await req.json();
    const cleanCode = (billCode || '').trim().replace(/^https?:\/\/toyyibpay\.com\//i, '').split(/[?&#/]/)[0];

    if (!cleanCode) {
      return NextResponse.json({ error: 'Sila masukkan Kod Bil ToyyibPay yang sah.' }, { status: 400 });
    }

    const formData = new URLSearchParams();
    formData.append('billCode', cleanCode);
    formData.append('billpaymentStatus', '1'); // 1 = Successful payment only

    const res = await fetch('https://toyyibpay.com/index.php/api/getBillTransactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });

    const rawText = await res.text();
    let txList: any = null;
    try {
      txList = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: 'Tidak dapat menyemak rekod ToyyibPay buat masa ini.' },
        { status: 502 }
      );
    }

    if (!Array.isArray(txList) || txList.length === 0) {
      return NextResponse.json(
        { error: 'Tiada transaksi bayaran berjaya ditemui untuk Kod Bil ini.' },
        { status: 404 }
      );
    }

    const paidTx = txList.find((tx) => String(tx.billpaymentStatus) === '1');
    if (!paidTx) {
      return NextResponse.json(
        { error: 'Bayaran untuk Kod Bil ini masih belum selesai atau gagal.' },
        { status: 400 }
      );
    }

    const amountRM = parseFloat(paidTx.billpaymentAmount || '0');
    const isProPass = amountRM >= 10 || String(paidTx.billName || '').toLowerCase().includes('pro');
    const plan = isProPass ? 'pro' : 'pay_per_surat';
    const expiresAt = isProPass
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const targetEmail = (userEmail || paidTx.billEmail || '').trim().toLowerCase();

    if (isSupabaseConfigured() && targetEmail) {
      await supabaseFetch(`users?email=eq.${encodeURIComponent(targetEmail)}`, {
        method: 'PATCH',
        body: JSON.stringify(
          isProPass
            ? { plan: 'pro', pro_expires_at: expiresAt, updated_at: new Date().toISOString() }
            : { updated_at: new Date().toISOString() }
        ),
      }).catch(() => {});

      await supabaseFetch('payments', {
        method: 'POST',
        body: JSON.stringify({
          bill_code: cleanCode,
          ref_no: paidTx.billpaymentInvoiceNo || null,
          status: '1',
          amount_sen: Math.round(amountRM * 100),
          payer_email: targetEmail,
          raw_payload: paidTx,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      plan,
      expiresAt,
      amountRM,
      billCode: cleanCode,
    });
  } catch (err) {
    console.error('Verify payment error:', err);
    return NextResponse.json(
      { error: 'Ralat pelayan semasa mengesahkan pembayaran.' },
      { status: 500 }
    );
  }
}
