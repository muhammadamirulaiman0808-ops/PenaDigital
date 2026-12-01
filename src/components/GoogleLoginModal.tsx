'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { GoogleUser } from '@/types/auth';

interface GoogleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: GoogleUser) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'signup_with' | 'continue_with';
              shape?: 'rectangular' | 'pill';
            }
          ) => void;
        };
      };
    };
  }
}

export const GoogleLoginModal: React.FC<GoogleLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

  useEffect(() => {
    if (!isOpen || !clientId) return;

    const handleCredentialResponse = async (response: { credential?: string }) => {
      if (!response.credential) {
        setError('Pengesahan Google dibatalkan.');
        return;
      }

      setIsVerifying(true);
      setError('');

      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential: response.credential }),
        });

        const data = await res.json();
        if (res.ok && data.user) {
          onSuccess(data.user);
          onClose();
        } else {
          setError(data.error || 'Gagal mengesahkan akaun Google.');
        }
      } catch {
        setError('Ralat rangkaian semasa mengesahkan akaun Google.');
      } finally {
        setIsVerifying(false);
      }
    };

    const initGoogleButton = () => {
      if (window.google?.accounts?.id && buttonRef.current) {
        buttonRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          width: 300,
          text: 'continue_with',
          shape: 'pill',
        });
        return true;
      }
      return false;
    };

    if (!initGoogleButton()) {
      const timer = setInterval(() => {
        if (initGoogleButton()) {
          clearInterval(timer);
        }
      }, 250);
      return () => clearInterval(timer);
    }
  }, [isOpen, clientId, onSuccess, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm no-print">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="relative p-6 text-center bg-gradient-to-b from-emerald-50/70 to-white border-b border-slate-100">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Log Masuk PenaDigital AI</h2>
          <p className="text-xs text-slate-600 mt-1">
            Gunakan akaun Google yang sah untuk auto-isi nama, emel & simpan sejarah surat anda.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {isVerifying ? (
            <div className="py-6 flex flex-col items-center justify-center space-y-2 text-xs text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <span>Mengesahkan emel Google anda...</span>
            </div>
          ) : clientId ? (
            <div className="flex flex-col items-center space-y-4">
              <div ref={buttonRef} className="min-h-[44px] flex items-center justify-center" />
              <div className="w-full space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Emel disahkan terus oleh Google (tiada emel palsu)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Auto-isi maklumat pengirim & resit pembayaran FPX</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-900">
              <strong className="block font-bold">Tetapan Google OAuth Diperlukan (Admin):</strong>
              <p>
                Masukkan pemboleh ubah <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> di Render Environment Variables untuk mengaktifkan butang Log Masuk Google.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
