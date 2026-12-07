import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

/**
 * ToyyibPay Server-to-Server Callback Webhook.
 * ToyyibPay sends form-urlencoded fields: refno, status, reason, billcode, order_id, amount, etc.
 * status = "1" means Payment Successful.
 */
export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let payload: Record<string, string> = {};

    if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await req.formData();
      formData.forEach((value, key) => {
        payload[key] = String(value);
      });
    } else {
      payload = await req.json().catch(() => ({}));
    }

    const status = payload.status || '';
    const billCode = payload.billcode || '';
    const refNo = payload.refno || '';
    const orderId = payload.order_id || '';
    const amountStr = payload.amount || '0';
    const amountSen = Math.round(parseFloat(amountStr) * 100) || 0;

    console.log('ToyyibPay Callback received:', { status, billCode, refNo, orderId, amountStr });

    if (isSupabaseConfigured()) {
      let payerEmail = payload.email ? payload.email.trim().toLowerCase() : null;

      // Look up payer_email from the pending bill record if ToyyibPay didn't send email
      if (!payerEmail && billCode) {
        const lookupRes = await supabaseFetch(
          `payments?bill_code=eq.${encodeURIComponent(billCode)}&select=payer_email&order=created_at.desc&limit=1`,
          { method: 'GET' }
        );
        if (lookupRes && lookupRes.ok) {
          const rows = await lookupRes.json();
          payerEmail = rows?.[0]?.payer_email || null;
        }
      }

      await supabaseFetch('payments', {
        method: 'POST',
        body: JSON.stringify({
          bill_code: billCode,
          ref_no: refNo,
          order_id: orderId,
          status,
          amount_sen: amountSen,
          payer_email: payerEmail,
          raw_payload: payload,
        }),
      });

      // Upgrade user to Pro if payment succeeded (RM10.00 or higher) and email is known
      if (status === '1' && payerEmail && amountSen >= 1000) {
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        await supabaseFetch(
          `users?email=eq.${encodeURIComponent(payerEmail)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              plan: 'pro',
              pro_expires_at: expiresAt,
              updated_at: new Date().toISOString(),
            }),
          }
        );
      }
    }

    return NextResponse.json({ received: true, status });
  } catch (err) {
    console.error('ToyyibPay callback error:', err);
    return NextResponse.json({ received: false }, { status: 500 });
  }
}
