import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Gauge,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import type { RoleMode, WaterMeter } from '../types';
import { formatNumber, formatShortDate, googleEarthUrl } from '../utils/geo';

interface WaterTrackerViewProps {
  meters: WaterMeter[];
  role: RoleMode;
  onLogMeter: (meter: WaterMeter) => void;
  onJumpToMap: (lat: number, lng: number) => void;
}

export function WaterTrackerView({
  meters,
  role,
  onLogMeter,
  onJumpToMap,
}: WaterTrackerViewProps) {
  const totalGallons = meters.reduce((acc, m) => acc + m.cycleGallons, 0);
  const warningMeters = meters.filter(
    (m) => m.cycleGallons >= m.warningThreshold && m.cycleGallons < m.capLimit
  );
  const exceededMeters = meters.filter((m) => m.cycleGallons >= m.capLimit);
  const maxChartValue = Math.max(
    115000,
    ...meters.map((m) => Math.round(m.cycleGallons * 1.12))
  );

  return (
    <div className="space-y-5">
      {/* Header Accountability Banner */}
      <div className="bg-gradient-to-br from-[#0b221e] via-[#10302a] to-[#0f3d35] text-white rounded-2xl p-5 sm:p-6 shadow-sm border border-emerald-900/40">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-semibold mb-3">
              <Droplets className="w-3.5 h-3.5" />
              Water Use Accountability & Cap Compliance
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              100,000 gal / meter / cycle cap · 80,000 gal early warning
            </h2>
            <p className="text-emerald-100/80 text-sm mt-1.5 leading-relaxed">
              Licensed irrigation firm is accountable for performance and water conservation. Weekly meter reads are mandatory <strong>April–October</strong>; any meter crossing 80,000 gal triggers immediate inspection before hitting the 100,000 gal hard ceiling.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
                Total Cycle Use
              </div>
              <div className="text-xl font-extrabold font-mono-num mt-0.5">
                {formatNumber(totalGallons)}
              </div>
              <div className="text-[11px] text-emerald-200/70">gal across {meters.length} meters</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                Active Alerts
              </div>
              <div className="text-xl font-extrabold font-mono-num mt-0.5 text-amber-300">
                {warningMeters.length + exceededMeters.length}
              </div>
              <div className="text-[11px] text-emerald-200/70">
                {exceededMeters.length} over cap · {warningMeters.length} warn
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Comparison Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Current Cycle Gallons vs. 80k Warning & 100k Cap
            </h3>
            <p className="text-xs text-slate-500">
              Pre-start baseline (Cycle 0 of 36) · Term begins Mar 1, 2027 · Weekly read window: Apr–Oct
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-3 h-0.5 bg-amber-500 inline-block" /> 80,000 gal Warning
            </span>
            <span className="inline-flex items-center gap-1.5 text-red-700">
              <span className="w-3 h-0.5 bg-red-600 inline-block" /> 100,000 gal Cap
            </span>
          </div>
        </div>

        <div className="relative pt-2 pb-1">
          <div className="space-y-3">
            {meters.map((meter) => {
              const widthPct = Math.min(100, (meter.cycleGallons / maxChartValue) * 100);
              const warnPct = (meter.warningThreshold / maxChartValue) * 100;
              const capPct = (meter.capLimit / maxChartValue) * 100;
              const isCap = meter.cycleGallons >= meter.capLimit;
              const isWarn = meter.cycleGallons >= meter.warningThreshold && !isCap;
              const barColor = isCap
                ? 'bg-red-600'
                : isWarn
                  ? 'bg-amber-500'
                  : meter.cycleGallons === 0
                    ? 'bg-slate-300'
                    : 'bg-emerald-600';

              return (
                <div key={meter.id} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 flex items-center justify-between gap-2 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-slate-800 shrink-0">
                      {meter.code}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate hidden md:inline">
                      {meter.corridor}
                    </span>
                  </div>
                  <div className="col-span-5 sm:col-span-7 relative h-6 bg-slate-100 rounded-lg overflow-hidden">
                    <div
                      className={`h-full rounded-lg transition-all duration-500 ${barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                    {/* 80k warning line */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-amber-500/90"
                      style={{ left: `${warnPct}%` }}
                    />
                    {/* 100k cap line */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-red-600"
                      style={{ left: `${capPct}%` }}
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right font-mono-num text-xs font-bold text-slate-800">
                    <span className={isCap ? 'text-red-600' : isWarn ? 'text-amber-600' : ''}>
                      {formatNumber(meter.cycleGallons)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline"> gal</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Meter Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {meters.map((meter) => {
          const pct = Math.round((meter.cycleGallons / meter.capLimit) * 100);
          const isCap = meter.cycleGallons >= meter.capLimit;
          const isWarn = meter.cycleGallons >= meter.warningThreshold && !isCap;
          const isPendingPlat = meter.corridor === 'Phase 3C';
          const isPreStart = !isPendingPlat && meter.currentReading === 0;

          return (
            <div
              key={meter.id}
              className={`bg-white rounded-2xl border p-4 shadow-xs transition ${
                isCap
                  ? 'border-red-300 ring-1 ring-red-100'
                  : isWarn
                    ? 'border-amber-300 ring-1 ring-amber-100'
                    : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                      {meter.code}
                    </span>
                    {isCap ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        <ShieldAlert className="w-3 h-3" /> CAP EXCEEDED
                      </span>
                    ) : isWarn ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3" /> 80K WARNING
                      </span>
                    ) : isPendingPlat ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        PENDING PLAT
                      </span>
                    ) : isPreStart ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                        PRE-START
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> COMPLIANT
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1.5">{meter.label}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {meter.corridor} · Serves {meter.servedAssets.join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <div
                    className={`text-lg font-extrabold font-mono-num ${
                      isCap ? 'text-red-600' : isWarn ? 'text-amber-600' : 'text-slate-900'
                    }`}
                  >
                    {pct}%
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">of 100k cap</div>
                </div>
              </div>

              <div className="mt-3 h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                <div
                  className={`h-full rounded-full ${
                    isCap ? 'bg-red-600' : isWarn ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
                <div className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-slate-800/40" />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Cycle Gal</div>
                  <div className="font-mono-num font-bold text-slate-900">
                    {formatNumber(meter.cycleGallons)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Last Dial</div>
                  <div className="font-mono-num font-bold text-slate-900">
                    {formatNumber(meter.currentReading)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Cadence</div>
                  <div className="font-semibold text-slate-700 inline-flex items-center gap-1">
                    <CalendarClock className="w-3 h-3 text-slate-400" />
                    {meter.readCadence === 'weekly_apr_oct' ? 'Wk Apr–Oct' : 'Monthly'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{meter.notes}</p>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Read {formatShortDate(meter.lastReadAt)} by {meter.lastReadBy}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onJumpToMap(meter.lat, meter.lng)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" /> Map
                  </button>
                  <a
                    href={googleEarthUrl(meter.lat, meter.lng, 220)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                  >
                    Earth <ExternalLink className="w-3 h-3" />
                  </a>
                  {role !== 'hoa' && (
                    <button
                      onClick={() => onLogMeter(meter)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0b221e] text-white hover:bg-[#143933] transition cursor-pointer"
                    >
                      <Gauge className="w-3.5 h-3.5" /> Log Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
