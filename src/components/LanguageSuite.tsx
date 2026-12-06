'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Languages,
  Mic,
  Square,
  Sparkles,
  Copy,
  Check,
  Upload,
  AlertCircle,
  Loader2,
  FileAudio,
  Crown,
} from 'lucide-react';
import { UiLang, UI_TEXT } from '@/lib/i18n';

interface LanguageSuiteProps {
  mode: 'dialect' | 'audio';
  uiLang: UiLang;
  canUseFeature: boolean;
  onConsumeQuota: () => void;
  onRequireUpgrade: () => void;
  isPro?: boolean;
}

export const LanguageSuite: React.FC<LanguageSuiteProps> = ({
  mode,
  uiLang,
  canUseFeature,
  onConsumeQuota,
  onRequireUpgrade,
  isPro = false,
}) => {
  const t = UI_TEXT[uiLang];

  // Dialect state
  const [dialectText, setDialectText] = useState('');
  const [sourceDialect, setSourceDialect] = useState('Auto-kesan');
  const [targetStyle, setTargetStyle] = useState<'ms_baku' | 'ms_santai' | 'en_formal'>('ms_baku');
  const [dialectResult, setDialectResult] = useState<{
    detectedDialect?: string;
    translatedText?: string;
    notes?: string;
  } | null>(null);
  const [dialectLoading, setDialectLoading] = useState(false);
  const [dialectError, setDialectError] = useState('');
  const [copiedDialect, setCopiedDialect] = useState(false);

  // Audio state (Upload + Direct Mic Recording)
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioMode, setAudioMode] = useState<'transcript' | 'minutes'>('minutes');
  const [audioResult, setAudioResult] = useState<{
    transcript?: string;
    summary?: string;
  } | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [copiedAudio, setCopiedAudio] = useState(false);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startRecording = async () => {
    setAudioError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const ext = mimeType.includes('mp4') ? 'm4a' : 'webm';
        const recordedFile = new File([blob], `rakaman-suara.${ext}`, { type: mimeType });
        setAudioFile(recordedFile);
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioPreviewUrl(URL.createObjectURL(blob));
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setAudioError(
        uiLang === 'en'
          ? 'Microphone access denied. Please allow microphone permission in your browser.'
          : 'Akses mikrofon tidak dibenarkan. Sila benarkan izin mikrofon di pelayar anda.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleFilePick = (file: File | null) => {
    setAudioFile(file);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    if (file) {
      setAudioPreviewUrl(URL.createObjectURL(file));
    } else {
      setAudioPreviewUrl(null);
    }
  };

  const handleTranslateDialect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialectText.trim()) return;

    if (!canUseFeature) {
      onRequireUpgrade();
      return;
    }

    setDialectLoading(true);
    setDialectError('');
    setDialectResult(null);

    try {
      const res = await fetch('/api/translate-dialect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: dialectText, sourceDialect, targetStyle }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDialectError(data.error || 'Gagal menterjemah teks.');
      } else {
        setDialectResult(data);
        onConsumeQuota();
      }
    } catch {
      setDialectError('Ralat rangkaian semasa menghubungi pelayan AI.');
    } finally {
      setDialectLoading(false);
    }
  };

  const handleTranscribeAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) return;

    if (!canUseFeature) {
      onRequireUpgrade();
      return;
    }

    setAudioLoading(true);
    setAudioError('');
    setAudioResult(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioFile);
      formData.append('mode', audioMode);

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error || 'Gagal memproses audio.');
      } else {
        setAudioResult(data);
        onConsumeQuota();
      }
    } catch {
      setAudioError('Ralat rangkaian semasa memuat naik audio.');
    } finally {
      setAudioLoading(false);
    }
  };

  if (mode === 'dialect') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold">
            <Languages className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t.dialectBadge}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t.dialectTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            {t.dialectDesc}
          </p>
        </div>

        <form onSubmit={handleTranslateDialect} className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {uiLang === 'en' ? 'Source Dialect' : 'Dialek Sumber'}
              </label>
              <select
                value={sourceDialect}
                onChange={(e) => setSourceDialect(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Auto-kesan">Auto-kesan (Mana-mana dialek Malaysia)</option>
                <option value="Dialek Kelantan">Dialek Kelantan</option>
                <option value="Dialek Utara (Kedah / Penang / Perlis)">Dialek Utara (Kedah / Penang / Perlis)</option>
                <option value="Dialek Terengganu">Dialek Terengganu</option>
                <option value="Dialek Sabah">Dialek Sabah</option>
                <option value="Dialek Sarawak">Dialek Sarawak</option>
                <option value="Dialek Negeri Sembilan">Dialek Negeri Sembilan</option>
                <option value="Manglish (Campur BM & English)">Manglish (Campur BM &amp; English)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {uiLang === 'en' ? 'Output Format' : 'Format Hasil'}
              </label>
              <select
                value={targetStyle}
                onChange={(e) => setTargetStyle(e.target.value as 'ms_baku' | 'ms_santai' | 'en_formal')}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="ms_baku">🇲🇾 Bahasa Melayu Baku (Rasmi)</option>
                <option value="ms_santai">🇲🇾 Bahasa Melayu Standard (Mesra)</option>
                <option value="en_formal">🇬🇧 Formal English</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                {uiLang === 'en' ? 'Original Text' : 'Teks Asal'}
              </label>
              <button
                type="button"
                onClick={() =>
                  setDialectText('Kawe nok mitok cuti esok sebb keno gi hospital hantar mok checkup, harap bos boleh lulus.')
                }
                className="text-[11px] text-emerald-700 hover:underline font-medium"
              >
                {uiLang === 'en' ? 'Try Kelantan Example' : 'Cuba Contoh Kelantan'}
              </button>
            </div>
            <textarea
              required
              rows={4}
              placeholder={uiLang === 'en' ? 'Type dialect or Manglish text here...' : 'Taip ayat dialek atau Manglish di sini...'}
              value={dialectText}
              onChange={(e) => setDialectText(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {dialectError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{dialectError}</span>
            </div>
          )}

          {!canUseFeature && !isPro && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Had percuma anda telah habis. Aktifkan Pas Pro RM10 (30 hari tanpa had) atau RM2/guna.</span>
              </span>
              <button
                type="button"
                onClick={onRequireUpgrade}
                className="px-2.5 py-1 bg-amber-500 text-white font-bold rounded-lg shrink-0"
              >
                Naik Taraf
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={dialectLoading}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md disabled:opacity-70"
          >
            {dialectLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{uiLang === 'en' ? 'Translating...' : 'Sedang Menterjemah...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{uiLang === 'en' ? 'Translate Now' : 'Terjemah Sekarang'}</span>
              </>
            )}
          </button>
        </form>

        {dialectResult?.translatedText && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-emerald-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Dikesan: {dialectResult.detectedDialect}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(dialectResult.translatedText || '');
                  setCopiedDialect(true);
                  setTimeout(() => setCopiedDialect(false), 2000);
                }}
                className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 rounded-lg"
              >
                {copiedDialect ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDialect ? 'Disalin!' : 'Salin'}</span>
              </button>
            </div>

            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {dialectResult.translatedText}
            </p>

            {dialectResult.notes && (
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <strong>Nota Bahasa:</strong> {dialectResult.notes}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Audio Transcription mode (Direct Record + File Upload)
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold">
          <Mic className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.audioBadge}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {t.audioTitle}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
          {t.audioDesc}
        </p>
      </div>

      <form onSubmit={handleTranscribeAudio} className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'minutes', label: uiLang === 'en' ? 'Transcript + Meeting Minutes' : 'Transkripsi + Minit / Nota Ringkas' },
            { id: 'transcript', label: uiLang === 'en' ? 'Full Transcript Only' : 'Transkripsi Penuh Sahaja' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAudioMode(opt.id as 'transcript' | 'minutes')}
              className={`px-3 py-2 text-xs rounded-lg border font-medium transition-all ${
                audioMode === opt.id
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold ring-1 ring-emerald-500'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Direct Microphone Recorder */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isRecording ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">
                {isRecording
                  ? `Sedang Merakam... (${formatTimer(recordingSeconds)})`
                  : uiLang === 'en'
                  ? 'Record Voice Directly'
                  : 'Rakam Suara Terus (Mikrofon)'}
              </div>
              <div className="text-[11px] text-slate-500">
                {uiLang === 'en'
                  ? 'Auto-detects Malay, English & Manglish speech'
                  : 'AI kesan percakapan BM, English & Manglish secara automatik'}
              </div>
            </div>
          </div>

          {isRecording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{uiLang === 'en' ? 'Stop Recording' : 'Berhenti Rakam'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{uiLang === 'en' ? 'Start Recording' : 'Mula Rakam'}</span>
            </button>
          )}
        </div>

        {/* Or Upload File */}
        <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl p-5 text-center cursor-pointer bg-slate-50/70 transition-colors">
          <input
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
          />
          <div className="flex flex-col items-center space-y-2">
            {audioFile ? (
              <>
                <FileAudio className="w-8 h-8 text-emerald-600" />
                <span className="text-xs font-bold text-slate-800">{audioFile.name}</span>
                <span className="text-[11px] text-slate-500">
                  {(audioFile.size / (1024 * 1024)).toFixed(2)} MB · Klik untuk tukar fail lain
                </span>
              </>
            ) : (
              <>
                <Upload className="w-7 h-7 text-slate-400" />
                <span className="text-xs font-semibold text-slate-700">
                  {uiLang === 'en' ? 'Or click to upload an audio file' : 'Atau klik untuk muat naik fail audio sedia ada'}
                </span>
                <span className="text-[11px] text-slate-500">MP3, WAV, M4A, WEBM (Maksimum 10MB)</span>
              </>
            )}
          </div>
        </label>

        {audioPreviewUrl && (
          <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
            <audio controls src={audioPreviewUrl} className="w-full h-9" />
          </div>
        )}

        {audioError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        {!canUseFeature && !isPro && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Had percuma anda telah habis. Aktifkan Pas Pro RM10 (30 hari tanpa had) atau RM2/guna.</span>
            </span>
            <button
              type="button"
              onClick={onRequireUpgrade}
              className="px-2.5 py-1 bg-amber-500 text-white font-bold rounded-lg shrink-0"
            >
              Naik Taraf
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={audioLoading || !audioFile || isRecording}
          className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {audioLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{uiLang === 'en' ? 'Processing Audio with AI...' : 'Memproses Audio dengan AI...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{uiLang === 'en' ? 'Generate Transcription Now' : 'Jana Transkripsi Sekarang'}</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-slate-500">
          Privasi PDPA: Fail audio diproses terus secara sementara dan tidak disimpan di pelayan kami.
        </p>
      </form>

      {audioResult && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-emerald-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Hasil Transkripsi</h3>
            <button
              type="button"
              onClick={() => {
                const combined = [audioResult.summary, audioResult.transcript].filter(Boolean).join('\n\n');
                navigator.clipboard.writeText(combined);
                setCopiedAudio(true);
                setTimeout(() => setCopiedAudio(false), 2000);
              }}
              className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 rounded-lg"
            >
              {copiedAudio ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAudio ? 'Disalin!' : 'Salin Semua'}</span>
            </button>
          </div>

          {audioResult.summary && (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
              <div className="text-xs font-bold text-emerald-800">Ringkasan / Minit Mesyuarat:</div>
              <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">{audioResult.summary}</p>
            </div>
          )}

          {audioResult.transcript && (
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-700">Transkripsi Penuh:</div>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {audioResult.transcript}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
