import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import type { RoleMode } from '../types';

interface StaffAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (role: RoleMode, sessionToken: string) => void;
}

export function StaffAuthModal({
  open,
  onClose,
  onAuthenticated,
}: StaffAuthModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.role) {
        setError(
          data?.error ||
            'Invalid passcode. Configure ADMIN_PASSCODE / CREW_PASSCODE in Cloudflare Pages environment variables.'
        );
        setBusy(false);
        return;
      }
      onAuthenticated(data.role as RoleMode, data.token || '');
      setPasscode('');
      onClose();
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0b221e] text-emerald-300 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Harrison Staff Sign In
              </h3>
              <p className="text-[11px] text-slate-500">
                Authorized Admin & Field Crew only
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label
              htmlFor="staff-passcode"
              className="block text-[11px] font-bold text-slate-600 uppercase mb-1"
            >
              Staff Passcode
            </label>
            <input
              id="staff-passcode"
              type="password"
              required
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter Admin or Crew passcode"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          {error && (
            <div className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5 leading-snug">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0b221e] text-white text-xs font-bold hover:bg-[#163f38] disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            {busy ? 'Verifying…' : 'Unlock Staff Access'}
          </button>

          <p className="text-[10px] text-slate-400 text-center leading-relaxed">
            Public viewers remain in read-only HOA preview mode. Passcodes are validated server-side via Cloudflare environment secrets.
          </p>
        </form>
      </div>
    </div>
  );
}
