import React from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import type { ContractProfile, PhaseRecord } from '../types';
import { formatNumber, googleEarthUrl } from '../utils/geo';
import { MAP_CENTER, PROVIDER_INFO, RECONCILIATION_NOTES } from '../data/seedData';

interface PropertyContractViewProps {
  profile: ContractProfile;
  phases: PhaseRecord[];
  onJumpToMap: (lat: number, lng: number) => void;
}

export function PropertyContractView({
  profile,
  phases,
  onJumpToMap,
}: PropertyContractViewProps) {

  return (
    <div className="space-y-5">
      {/* Top Entity Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#0b221e] text-emerald-300 flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                  {profile.hoaName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {profile.address}, {profile.cityStateZip} · {profile.county} · {profile.propertyType}
                </p>
              </div>
            </div>
            <a
              href={googleEarthUrl(MAP_CENTER[0], MAP_CENTER[1], 1600)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition"
            >
              View on Google Earth <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              ['Texas SOS File #', profile.sosFileNumber, 'mono'],
              ['Entity Type', profile.entityType, ''],
              ['Certificate Effective', profile.certificateEffectiveDate, ''],
              ['Declaration Recorded', profile.declarationRecordedDate, ''],
              ['Original Declarant', profile.originalDeclarant, ''],
              ['Current Builder / Dev', profile.currentBuilderDeveloper, ''],
              ['Phase Range', profile.phaseRange, ''],
              ['Entry Monuments / Islands', `${profile.entryMonumentsCount} planted`, 'mono'],
              ['Common Area Scope', `${profile.commonAreaAcres} acres`, 'mono'],
            ].map(([label, value, style]) => (
              <div
                key={label}
                className="bg-slate-50 rounded-xl border border-slate-100 p-3"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </div>
                <div
                  className={`text-xs font-bold text-slate-900 mt-1 ${
                    style === 'mono' ? 'font-mono-num' : ''
                  }`}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5 text-xs text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div>
                <span className="font-bold">Scope Basis:</span>{' '}
                88.66 acres maintained per RFP scope · 36 annual cycles.
              </div>
              <div>
                <span className="font-bold">Community Overview:</span>{' '}
                {profile.buildOutNote} {profile.aggregatorHomeEstimate}
              </div>
            </div>
          </div>
        </div>

        {/* Access & Corridors Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-slate-900">Access & Key Corridors</h3>
          </div>
          <ul className="space-y-2.5 text-xs flex-1">
            {[
              {
                name: 'I-30 Exit 73 / FM 551 (Memorial Pkwy)',
                sub: 'Primary highway gateway & north entry monuments',
                lat: 32.927706,
                lng: -96.37521,
              },
              {
                name: 'Williamsburg Parkway',
                sub: 'Clubhouse & HOA office (100 Williamsburg Pkwy)',
                lat: 32.927586,
                lng: -96.376438,
              },
              {
                name: 'Gettysburg Blvd (Internal Spine)',
                sub: 'Central arterial corridor across Phases 2C–3B',
                lat: 32.924923,
                lng: -96.363004,
              },
              {
                name: 'Bassett Hall Entry',
                sub: 'South monument cluster & Phase 3B access',
                lat: 32.919786,
                lng: -96.365124,
              },
              {
                name: 'Charleston Entry',
                sub: 'Planted entry monuments & mid-block island',
                lat: 32.924766,
                lng: -96.3747,
              },
              {
                name: 'Pleasant Hill Entry',
                sub: 'Entry piers & turnaround planted island',
                lat: 32.924548,
                lng: -96.370826,
              },
            ].map((c) => (
              <li
                key={c.name}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-emerald-300 transition"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 truncate">{c.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{c.sub}</div>
                </div>
                <button
                  onClick={() => onJumpToMap(c.lat, c.lng)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 shrink-0 cursor-pointer"
                >
                  GPS
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Phase & Plat Reconciliation Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-700" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Phase, Lot & Plat Verification Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Reconciling recorded plats against RFP scope and unverified aggregator estimates
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> 88.66 acres maintained per RFP scope
          </span>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {phases.map((ph) => {
            const center = ph.polygon
              ? [
                  ph.polygon.reduce((a, p) => a + p[0], 0) / ph.polygon.length,
                  ph.polygon.reduce((a, p) => a + p[1], 0) / ph.polygon.length,
                ]
              : MAP_CENTER;
            return (
              <div key={ph.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-xs text-slate-900">{ph.name}</div>
                  {ph.verification === 'verified' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Verified
                    </span>
                  ) : ph.verification === 'gap' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px] shrink-0">
                      <ShieldAlert className="w-3 h-3" /> No Plat
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] shrink-0">
                      <AlertTriangle className="w-3 h-3" /> Unverified
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600">{ph.summary}</p>
                <div className="flex items-center justify-between gap-2 text-[11px] pt-1">
                  <span className="font-mono-num font-bold text-slate-800">
                    {ph.lots !== null ? `${formatNumber(ph.lots)} lots` : 'Lots TBD'} · {ph.acres !== null ? `${ph.acres} ac` : 'Acres TBD'}
                  </span>
                  <button
                    onClick={() => onJumpToMap(center[0], center[1])}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-emerald-800 font-bold cursor-pointer"
                  >
                    Zoom Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-bold">Phase</th>
                <th className="py-3 px-4 font-bold">Lots</th>
                <th className="py-3 px-4 font-bold">Gross Acres</th>
                <th className="py-3 px-4 font-bold">Plat / Build Timeline</th>
                <th className="py-3 px-4 font-bold">Builder / Note</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Map</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {phases.map((ph) => {
                const center = ph.polygon
                  ? [
                      ph.polygon.reduce((a, p) => a + p[0], 0) / ph.polygon.length,
                      ph.polygon.reduce((a, p) => a + p[1], 0) / ph.polygon.length,
                    ]
                  : MAP_CENTER;

                return (
                  <tr key={ph.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{ph.name}</div>
                      <div className="text-[11px] text-slate-500 max-w-xs mt-0.5">{ph.summary}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num font-bold text-slate-800">
                      {ph.lots !== null ? formatNumber(ph.lots) : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num font-bold text-slate-800">
                      {ph.acres !== null ? `${ph.acres} ac` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">{ph.platDate}</td>
                    <td className="py-3.5 px-4 text-slate-600">{ph.builderNote}</td>
                    <td className="py-3.5 px-4">
                      {ph.verification === 'verified' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : ph.verification === 'gap' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[11px]">
                          <ShieldAlert className="w-3 h-3" /> No Plat Found
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Partial / Unverified
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onJumpToMap(center[0], center[1])}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-semibold transition cursor-pointer"
                      >
                        Zoom
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Year Contract Term & Operational Cadence */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                3-Year Service Term & Cycle Schedule
              </h3>
              <p className="text-xs text-slate-500">
                Term: Mar 1, 2027 – Feb 28, 2030 · {profile.totalCycles} annual Class A/B cycles · {profile.commonAreaAcres} acres · Valid {profile.proposalValidDays} days
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
            Operations View
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Year 1 (2027–2028)
            </div>
            <div className="text-xl font-extrabold font-mono-num text-slate-900 mt-1">
              36 Cycles
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              6-man crew · 4 days per cycle
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Building2 className="w-3 h-3" /> Year 2 Escalator Cap
            </div>
            <div className="text-xl font-extrabold font-mono-num text-slate-900 mt-1">
              {profile.annualEscalatorCapPct}% Max
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5 font-semibold">
              60 days&apos; advance written notice
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Building2 className="w-3 h-3" /> Year 3 Escalator Cap
            </div>
            <div className="text-xl font-extrabold font-mono-num text-slate-900 mt-1">
              {profile.annualEscalatorCapPct}% Max
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5 font-semibold">
              60 days&apos; advance written notice
            </div>
          </div>

          <div className="rounded-xl bg-[#0b221e] text-white p-4">
            <div className="text-[11px] font-semibold text-emerald-200">
              Proposal Validity & Term
            </div>
            <div className="text-xl font-extrabold font-mono-num mt-1">
              120 Days
            </div>
            <div className="text-[11px] text-emerald-200/80 mt-0.5">
              3-year term · 36 mow / 39 litter cycles
            </div>
          </div>
        </div>
      </div>

      {/* Provider Contact & Compliance Block (Exact Required Fields) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Provider Information
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {PROVIDER_INFO.rfpRoutingNote}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold shrink-0">
            rfp@williamsburgfatehoa.com
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">Legal Entity</div>
            <div className="font-bold text-slate-900 mt-1">{PROVIDER_INFO.companyName}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">Operations Lead</div>
            <div className="font-bold text-slate-900 mt-1">{PROVIDER_INFO.operationsLead}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">Phone</div>
            <a
              href={`tel:${PROVIDER_INFO.phone}`}
              className="font-mono-num font-bold text-emerald-700 hover:underline mt-1 inline-block"
            >
              {PROVIDER_INFO.phone}
            </a>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 sm:col-span-2 lg:col-span-2">
            <div className="text-[10px] font-bold uppercase text-slate-400">Email</div>
            <a
              href={`mailto:${PROVIDER_INFO.email}`}
              className="font-mono-num font-bold text-emerald-700 hover:underline mt-1 inline-block break-all"
            >
              {PROVIDER_INFO.email}
            </a>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">Website</div>
            <a
              href={PROVIDER_INFO.website}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-emerald-700 hover:underline mt-1 inline-flex items-center gap-1 break-all"
            >
              harrisonlandscapeandrenovation.com <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
          {PROVIDER_INFO.licenceStatement}
        </p>
      </div>
    </div>
  );
}
