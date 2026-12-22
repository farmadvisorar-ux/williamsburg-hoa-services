import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Lock,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { RoleMode } from '../types';

interface ShareLinksModalProps {
  open: boolean;
  onClose: () => void;
  currentRole: RoleMode;
  onSwitchRole: (role: RoleMode) => void;
  onExportCsv: () => void;
  onResetDemo: () => void;
}

export function ShareLinksModal({
  open,
  onClose,
  currentRole,
  onSwitchRole,
  onExportCsv,
  onResetDemo,
}: ShareLinksModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const origin = window.location.origin;
  const hoaUrl = `${origin}/`;

  const copyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Share & Admin Tools
            </h3>
            <p className="text-xs text-slate-500">
              Harrison Landscape and Renovation LLC — authenticated controls
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/40 p-3.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    Public Read-Only Proof Sample Link
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                    Read-Only
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                  Share only through the designated <strong>rfp@</strong> channel if requested (e.g., finalist review). Editing, Admin, and Staff tools are hidden and locked behind server-side passcodes.
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="flex-1 min-w-[200px] text-[11px] font-mono-num bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-600 truncate">
                {hoaUrl}
              </code>
              <button
                onClick={() => copyLink('hoa', hoaUrl)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                {copiedId === 'hoa' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  onSwitchRole('hoa');
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Preview HOA View
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900">Staff & Crew Access</div>
              <p className="text-[11px] mt-0.5 leading-relaxed">
                Admin and Field Crew do not use guessable URL tokens. Sign in with your server-configured passcode via <strong>Staff Sign In</strong> (`ADMIN_PASSCODE` / `CREW_PASSCODE`).
              </p>
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Board CSV
            </button>
            {currentRole === 'admin' && (
              <button
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Baseline (Admin)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
