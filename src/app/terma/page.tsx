import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default function TermaPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-700 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke PenaDigital AI</span>
      </Link>

      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center space-x-2 text-slate-900">
          <ShieldAlert className="w-6 h-6 text-amber-500" />
          <h1 className="text-2xl font-black">Syarat Perkhidmatan &amp; Penafian</h1>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">1. Alat Bantu Penulisan Sahaja (Bukan Nasihat Guaman)</h2>
            <p>
              PenaDigital AI ialah alat bantu penulisan surat rasmi dan bahasa berasaskan kecerdasan buatan (AI). Kandungan yang dijana bukan merupakan nasihat undang-undang, kewangan, atau perkhidmatan guaman profesional. Bagi dokumen undang-undang yang mengikat (seperti notis tuntutan mahkamah atau perjanjian komersial), sila rujuk peguam bertauliah.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">2. Tanggungjawab Semakan Pengguna</h2>
            <p>
              Pengguna bertanggungjawab sepenuhnya untuk menyemak ketepatan nama, nombor rujukan, tarikh, jumlah wang, dan fakta sebelum surat dihantar atau dicetak.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">3. Larangan Penyalahgunaan</h2>
            <p>
              Pengguna dilarang menggunakan platform ini untuk menghasilkan surat palsu, dokumen pengesahan majikan palsu, penipuan kewangan, atau kandungan yang melanggar undang-undang Malaysia.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">4. Pembayaran &amp; Akses</h2>
            <p>
              Semua pembayaran diproses melalui gerbang pembayaran berlesen ToyyibPay (FPX). Akses Pay-Per-Surat dan pelan Pro tertakluk kepada dasar penggunaan wajar (*fair use*).
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
