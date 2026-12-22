import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  RotateCcw,
  ShieldCheck,
  Wrench,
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
  const links: {
    id: RoleMode;
    title: string;
    desc: string;
    url: string;
    badge: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'hoa',
      title: 'HOA Board Read-Only Portal',
      desc: 'Live link for Williamsburg Fate HOA board to track cycles, 20 monuments, water cap compliance & audit logs — no editing.',
      url: `${origin}/?mode=hoa&token=WF-HOA-2027`,
      badge: 'Read-Only',
      icon: <Eye className="w-4 h-4 text-emerald-700" />,
    },
    {
      id: 'provider',
      title: 'Service Provider Field Log Link',
      desc: 'Streamlined mobile GPS link for crews & licensed irrigation techs to check in, log meter reads, and flag issues.',
      url: `${origin}/?mode=provider&token=WF-CREW-01`,
      badge: 'Field Crew',
      icon: <Wrench className="w-4 h-4 text-sky-700" />,
    },
    {
      id: 'admin',
      title: 'Operations / Management Admin',
      desc: 'Full control for managing GPS pins, reviewing Phase 3C gaps, approving Harrison tracker logs, and managing the 90-day transition.',
      url: `${origin}/?mode=admin`,
      badge: 'Full Access',
      icon: <ShieldCheck className="w-4 h-4 text-slate-800" />,
    },
  ];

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
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Share Live Tracking & Field Links
            </h3>
            <p className="text-xs text-slate-500">
              One workspace — dedicated role views for HOA, Operations, and Service Providers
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
          {links.map((item) => {
            const active = currentRole === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 transition ${
                  active ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-[200px] text-[11px] font-mono-num bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-600 truncate">
                    {item.url}
                  </code>
                  <button
                    onClick={() => copyLink(item.id, item.url)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedId === item.id ? (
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
                      onSwitchRole(item.id);
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {active ? 'Active' : 'Preview'}
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export HOA Board CSV Report
            </button>
            <button
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Sample Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
