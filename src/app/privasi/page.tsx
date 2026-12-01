import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';

export default function PrivasiPage() {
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
          <Lock className="w-6 h-6 text-emerald-600" />
          <h1 className="text-2xl font-black">Dasar Privasi (PDPA 2010 Malaysia)</h1>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">1. Pengumpulan Data Minimum</h2>
            <p>
              Kami mematuhi Akta Perlindungan Data Peribadi 2010 (PDPA) Malaysia. Kami hanya mengumpul maklumat minimum yang diperlukan untuk menjana surat anda atau mengesahkan log masuk Google (nama, emel, gambar profil). Kami tidak mengumpul nombor kad pengenalan atau maklumat akaun bank anda.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">2. Pemprosesan AI &amp; Audio</h2>
            <p>
              Teks borang surat, dialek, atau fail audio yang dimuat naik dihantar secara tersulit (HTTPS) kepada pembekal model AI (Google Gemini API) semata-mata untuk menjana output yang anda minta. Fail audio tidak disimpan secara kekal di pelayan kami.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-slate-900">3. Kawalan &amp; Pemadaman Data</h2>
            <p>
              Anda mempunyai kawalan penuh untuk memadam rekod surat terkini anda pada bila-bila masa melalui butang &quot;Padam Rekod&quot; di halaman utama. Kami tidak akan menjual atau berkongsi data peribadi anda kepada pihak ketiga untuk tujuan pemasaran.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
