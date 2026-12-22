import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  Leaf,
  ShieldAlert,
  Sprout,
  Trees,
  Users,
} from 'lucide-react';
import {
  ALTERNATES_SCOPE,
  CREW_ROSTER,
  PRUNING_MONTHS,
  SCOPE_MATRIX,
  SLA_CURE_TIMES,
  TRANSITION_PLAN,
  TURF_STANDARDS,
} from '../data/scopeData';

interface OperationsScopeViewProps {
  readOnly?: boolean;
}

export function OperationsScopeView({ readOnly = false }: OperationsScopeViewProps) {
  const [classFilter, setClassFilter] = useState<string>('all');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('wfh_transition_checks');
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('wfh_transition_checks', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const filteredScope = SCOPE_MATRIX.filter(
    (item) => classFilter === 'all' || item.serviceClass === classFilter
  );

  const totalActions = TRANSITION_PLAN.reduce((sum, p) => sum + p.actions.length, 0);
  const completedActions = Object.values(checkedSteps).filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0b221e] via-[#11312b] to-[#124037] text-white rounded-2xl p-5 sm:p-6 shadow-sm border border-emerald-900/40">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-semibold mb-3">
              <ClipboardCheck className="w-3.5 h-3.5" />
              Operational Scope, Standards & Transition Plan
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Crew Lead + 4 · 4-Day Cycle · Classes A, B, C & D
            </h2>
            <p className="text-emerald-100/80 text-sm mt-1.5 leading-relaxed">
              Chemical applications by a TDA-licensed pesticide applicator; irrigation overseen by a Texas Licensed Irrigator. Licence copies available on request.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/10 rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[10px] uppercase tracking-wider text-emerald-200/80 font-bold">
                Full Cycle
              </div>
              <div className="text-xl font-extrabold font-mono-num mt-0.5">4 Days</div>
              <div className="text-[11px] text-emerald-200/70">Crew Lead + 4</div>
            </div>
            <div className="bg-white/10 rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[10px] uppercase tracking-wider text-emerald-200/80 font-bold">
                Transition
              </div>
              <div className="text-sm font-extrabold mt-1">
                {readOnly ? 'Begins at transition' : `${completedActions} of ${totalActions} complete`}
              </div>
              <div className="text-[11px] text-emerald-200/70">90-day checklist</div>
            </div>
          </div>
        </div>
      </div>

      {/* Crew Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {CREW_ROSTER.map((c) => (
          <div
            key={c.role}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                {c.crewSize}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900 mt-3">{c.role}</h3>
            <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
              {c.daysOnSite}
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed flex-1">{c.scope}</p>
          </div>
        ))}
      </div>

      {/* Technical Standards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Turf Heights */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Sprout className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-extrabold text-slate-900">Turf Cutting Standards</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {TURF_STANDARDS.map((t) => (
              <div key={t.type} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-[11px] font-bold text-slate-500">{t.type}</div>
                <div className="text-sm font-extrabold font-mono-num text-slate-900 mt-0.5">
                  {t.height}
                </div>
                <div className="text-[11px] text-slate-600 mt-1">{t.rule}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Rotate mowing patterns every cycle. Clippings and debris cleared from hard surfaces, streets, and inlets the same day.
          </p>
        </div>

        {/* Chemicals & Fertilization */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <FlaskConical className="w-4 h-4 text-sky-700" />
            <h3 className="text-sm font-extrabold text-slate-900">
              Chemicals & Fertilization (Line A7)
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Pre-emergent:</strong> twice yearly (late February & early September).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Post-emergent:</strong> broadleaf/grassy min. 3 applications + spot treatment.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Fertilizer:</strong> Class A 3 rounds, Class B 2 rounds, slow-release, Year 1 soil test.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span><strong>Pond buffer:</strong> phosphorus-free product required within <strong>25 ft of ponds</strong>.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Accountability:</strong> Product, rate, and GPS location logged on every application event.</span>
            </li>
          </ul>
        </div>

        {/* Beds, Shrubs, Mulch & Trees */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Trees className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-extrabold text-slate-900">Beds, Shrubs, Mulch & Trees</h3>
          </div>
          <div className="text-xs text-slate-700 space-y-2">
            <p>
              <strong>Beds:</strong> ≥95% weed-free. Class A detail <strong>36 visits</strong>, Class B <strong>19 visits</strong>. Bed pre-emergent & edge re-establishment <strong>2×/yr</strong>; ornamental grasses cut back late February.
            </p>
            <p>
              <strong>Mulch:</strong> 1 annual spring top-dress of shredded hardwood at <strong>2 in. settled depth</strong> (Class A & B).
            </p>
            <p>
              <strong>Trees:</strong> Pruned annually up to <strong>12 ft</strong> (<strong>8 ft</strong> walks/trails, <strong>14 ft</strong> streets). Hazard trees reported within 24 hrs with photos. Above 12 ft under ISA Certified Arborist (separate quote).
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
              8 Scheduled Pruning Events
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRUNING_MONTHS.map((m) => (
                <span
                  key={m}
                  className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* SLA Cure Times */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              SLA Cure Times & Reporting Cadence
            </h3>
          </div>
          <div className="space-y-2">
            {SLA_CURE_TIMES.map((s) => (
              <div
                key={s.item}
                className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{s.item}</div>
                  <div className="text-[10px] text-slate-500">{s.secure}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                    s.tone === 'red'
                      ? 'bg-red-100 text-red-700'
                      : s.tone === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : s.tone === 'sky'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {s.cure}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Monthly walkthrough with Board designee & Landscaping Committee. Annual January condition report for reserve/budget planning.
          </p>
        </div>
      </div>

      {/* Scope Matrix Table (NO PRICES) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Annual Scope & Cycle Schedule (A1–A12)
              </h3>
              <p className="text-xs text-slate-500">
                Operational quantities, units, and service class frequencies
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto pb-0.5">
            {['all', 'Class A', 'Class B', 'Class C', 'Class D', 'All Classes'].map((f) => (
              <button
                key={f}
                onClick={() => setClassFilter(f)}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  classFilter === f
                    ? 'bg-[#0b221e] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'all' ? 'All Lines' : f}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredScope.map((item) => (
            <div key={item.line} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-900">
                    {item.line}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800">
                    {item.serviceClass}
                  </span>
                </div>
                <span className="font-mono-num text-sm font-extrabold text-emerald-700">
                  {item.annualQty} <span className="text-[10px] text-slate-400 font-semibold">{item.unit}</span>
                </span>
              </div>
              <div className="text-xs font-bold text-slate-900">{item.service}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{item.notes}</p>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-bold">Line</th>
                <th className="py-3 px-4 font-bold">Scope Item</th>
                <th className="py-3 px-4 font-bold">Class</th>
                <th className="py-3 px-4 font-bold">Unit</th>
                <th className="py-3 px-4 font-bold text-right">Annual Qty</th>
                <th className="py-3 px-4 font-bold">Operational Requirement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredScope.map((item) => (
                <tr key={item.line} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 font-mono-num font-bold text-slate-900">{item.line}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{item.service}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      {item.serviceClass}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{item.unit}</td>
                  <td className="py-3 px-4 text-right font-mono-num font-extrabold text-emerald-700">
                    {item.annualQty}
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-sm">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alternates (Scope Only — No Prices) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3">
          Optional Alternates & On-Demand Work Items (Not in Base Scope)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ALTERNATES_SCOPE.map((alt) => (
            <div key={alt.item} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-xs font-bold text-slate-800">{alt.item}</div>
              <div className="text-[11px] text-slate-500 mt-1">{alt.unit}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 90-Day Transition Plan Checklist */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                90-Day Transition Plan (from March 1, 2027)
              </h3>
              <p className="text-xs text-slate-500">
                Interactive mobilization checklist synced for kickoff readiness
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {readOnly ? 'Begins at transition' : `${completedActions} of ${totalActions} complete`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRANSITION_PLAN.map((phase) => (
            <div
              key={phase.id}
              className="rounded-xl bg-slate-50 border border-slate-200/70 p-4"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                {phase.window}
              </div>
              <div className="text-sm font-extrabold text-slate-900 mt-0.5 mb-2.5">
                {phase.title}
              </div>
              <div className="space-y-2">
                {phase.actions.map((action, idx) => {
                  const key = `${phase.id}-${idx}`;
                  const checked = Boolean(checkedSteps[key]);
                  return (
                    <label
                      key={key}
                      className={`flex items-start gap-2.5 text-xs select-none ${
                        readOnly ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      {readOnly ? (
                        <span className="mt-1 w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      ) : (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStep(key)}
                          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      )}
                      <span
                        className={
                          !readOnly && checked ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                        }
                      >
                        {action}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
