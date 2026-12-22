import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Droplets,
  ExternalLink,
  Gauge,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import type { RoleMode, WaterMeter } from '../types';
import { formatNumber, googleEarthUrl } from '../utils/geo';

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
  const activeMeters = meters.filter((m) => m.code !== 'WTR-08');
  const warningMeters = activeMeters.filter(
    (m) => m.cycleGallons >= m.warningThreshold && m.cycleGallons < m.capLimit
  );
  const exceededMeters = activeMeters.filter((m) => m.cycleGallons >= m.capLimit);
  const maxChartValue = Math.max(
    115000,
    ...activeMeters.map((m) => Math.round(m.cycleGallons * 1.12))
  );

  return (
    <div className="space-y-5">
      {/* Header Accountability Banner */}
      <div className="bg-gradient-to-br from-[#0b221e] via-[#10302a] to-[#0f3d35] text-white rounded-2xl p-5 sm:p-6 shadow-sm border border-emerald-900/40">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-semibold mb-3">
              <Droplets className="w-3.5 h-3.5" />
              Water Use Governance Framework
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Meter framework preview — baseline readings established during transition audit, before Mar 1, 2027 start.
            </h2>
            <p className="text-emerald-100/80 text-sm mt-1.5 leading-relaxed">
              100,000 gal / meter / cycle cap · 80,000 gal early warning threshold · Weekly meter reads Apr–Oct. Chemical applications by a TDA-licensed pesticide applicator; irrigation overseen by a Texas Licensed Irrigator. Licence copies available on request.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
                Corridor Meters
              </div>
              <div className="text-xl font-extrabold font-mono-num mt-0.5">
                {activeMeters.length}
              </div>
              <div className="text-[11px] text-emerald-200/70">Cycle 0 of 36</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/15">
              <div className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
                Baseline Status
              </div>
              <div className="text-sm font-extrabold mt-1 text-emerald-200">
                Transition Audit
              </div>
              <div className="text-[11px] text-emerald-200/70">Starts Mar 1, 2027</div>
            </div>
          </div>
        </div>
      </div>

      {/* Threshold Framework Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Corridor Meter Threshold Preview (Cycle 0 of 36)
            </h3>
            <p className="text-xs text-slate-500">
              Baseline pending transition audit · Weekly read window: Apr–Oct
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

        <div className="space-y-3">
          {activeMeters.map((meter) => {
            const hasRead = meter.currentReading > 0;
            const widthPct = hasRead
              ? Math.min(100, (meter.cycleGallons / maxChartValue) * 100)
              : 0;
            const warnPct = (meter.warningThreshold / maxChartValue) * 100;
            const capPct = (meter.capLimit / maxChartValue) * 100;
            const isCap = meter.cycleGallons >= meter.capLimit;
            const isWarn = meter.cycleGallons >= meter.warningThreshold && !isCap;
            const barColor = isCap ? 'bg-red-600' : isWarn ? 'bg-amber-500' : 'bg-emerald-600';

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
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-500/90"
                    style={{ left: `${warnPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-red-600"
                    style={{ left: `${capPct}%` }}
                  />
                </div>
                <div className="col-span-3 sm:col-span-2 text-right text-[11px] font-semibold text-slate-500">
                  {hasRead ? `${formatNumber(meter.cycleGallons)} gal` : 'Audit pending'}
                </div>
              </div>
            );
          })}
        </div>
        {(warningMeters.length > 0 || exceededMeters.length > 0) && (
          <p className="text-xs text-amber-700 mt-3 font-semibold">
            {exceededMeters.length} over cap · {warningMeters.length} at warning threshold
          </p>
        )}
      </div>

      {/* Meter Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {meters.map((meter) => {
          const isReserve = meter.code === 'WTR-08';
          const hasRead = meter.currentReading > 0;
          const pct = Math.round((meter.cycleGallons / meter.capLimit) * 100);
          const isCap = meter.cycleGallons >= meter.capLimit;
          const isWarn = meter.cycleGallons >= meter.warningThreshold && !isCap;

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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                      {meter.code}
                    </span>
                    {isReserve ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        Reserve — not counted in totals
                      </span>
                    ) : isCap ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        <ShieldAlert className="w-3 h-3" /> CAP EXCEEDED
                      </span>
                    ) : isWarn ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3" /> 80K WARNING
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                        Baseline pending
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1.5">{meter.label}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {meter.corridor} · Serves {meter.servedAssets.join(', ')}
                  </p>
                </div>
                {hasRead && (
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
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Cycle Reading</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {hasRead
                      ? `${formatNumber(meter.cycleGallons)} gal`
                      : 'Baseline pending transition audit'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Cadence</div>
                  <div className="font-semibold text-slate-700 inline-flex items-center gap-1 mt-0.5">
                    <CalendarClock className="w-3 h-3 text-slate-400" />
                    {meter.readCadence === 'weekly_apr_oct' ? 'Weekly Apr–Oct' : 'Monthly Nov–Mar'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{meter.notes}</p>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  {isReserve ? 'Reserve slot — excluded from totals' : 'Baseline scheduled before Mar 1, 2027'}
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
