import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  Droplets,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { GeoAsset, ServiceLog, ServiceType, WaterMeter } from '../types';
import { formatNumber, haversineDistanceFeet } from '../utils/geo';

interface ServiceLogModalProps {
  open: boolean;
  onClose: () => void;
  asset: GeoAsset | null;
  meter: WaterMeter | null;
  allAssets: GeoAsset[];
  allMeters: WaterMeter[];
  defaultProvider: string;
  defaultTech: string;
  defaultLicense: string;
  onSubmitLog: (log: Omit<ServiceLog, 'id' | 'timestamp'>, meterUpdate?: { meterId: string; newDial: number }) => void;
}

const SERVICE_TYPES: { id: ServiceType; label: string }[] = [
  { id: 'mow_edge', label: 'Mow / Edge / Blow' },
  { id: 'monument_service', label: 'Monument / Island Bed' },
  { id: 'irrigation_check', label: 'Irrigation Inspection' },
  { id: 'meter_read', label: 'Water Meter Read' },
  { id: 'bed_mulch', label: 'Seasonal Color / Mulch' },
  { id: 'pruning', label: 'Tree / Shrub Pruning' },
  { id: 'repair', label: 'Line / Valve Repair' },
  { id: 'gap_verification', label: 'Phase 3C / Plat Verify' },
];

export function ServiceLogModal({
  open,
  onClose,
  asset,
  meter,
  allAssets,
  allMeters,
  defaultProvider,
  defaultTech,
  defaultLicense,
  onSubmitLog,
}: ServiceLogModalProps) {
  const isMeterMode = Boolean(meter && !asset);

  const [selectedAssetId, setSelectedAssetId] = useState<string>(
    asset?.id ?? allAssets[0]?.id ?? ''
  );
  const [selectedMeterId, setSelectedMeterId] = useState<string>(
    meter?.id ?? asset?.meterId ?? ''
  );
  const [serviceType, setServiceType] = useState<ServiceType>(
    isMeterMode ? 'meter_read' : 'monument_service'
  );
  const [serviceClass, setServiceClass] = useState<NonNullable<ServiceLog['serviceClass']>>('Class A');
  const [crewSize, setCrewSize] = useState<number>(6);
  const [chemicalProduct, setChemicalProduct] = useState<string>('');
  const [chemicalRate, setChemicalRate] = useState<string>('');
  const [status, setStatus] = useState<ServiceLog['status']>('completed');
  const [providerName, setProviderName] = useState(defaultProvider);
  const [technician, setTechnician] = useState(defaultTech);
  const [licenseNumber, setLicenseNumber] = useState(defaultLicense);
  const [notes, setNotes] = useState('');
  const [cycleNumber, setCycleNumber] = useState(34);
  const [newDial, setNewDial] = useState<string>(
    meter ? String(meter.currentReading) : ''
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);

  const targetAsset = allAssets.find((a) => a.id === selectedAssetId) ?? asset;
  const targetMeter = allMeters.find((m) => m.id === selectedMeterId) ?? meter;

  const [gpsLat, setGpsLat] = useState<number>(
    meter?.lat ?? targetAsset?.lat ?? 32.927586
  );
  const [gpsLng, setGpsLng] = useState<number>(
    meter?.lng ?? targetAsset?.lng ?? -96.376438
  );
  const [gpsMsg, setGpsMsg] = useState<string>('Using site pin coordinates');

  if (!open) return null;

  const refLat = targetMeter?.lat ?? targetAsset?.lat ?? 32.927586;
  const refLng = targetMeter?.lng ?? targetAsset?.lng ?? -96.376438;
  const distFt = haversineDistanceFeet(gpsLat, gpsLng, refLat, refLng);

  const parsedDial = Number(newDial);
  const projectedCycleGal =
    targetMeter && newDial.trim() !== '' && Number.isFinite(parsedDial) && parsedDial >= targetMeter.cycleStartReading
      ? parsedDial - targetMeter.cycleStartReading
      : null;

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('Browser geolocation unavailable.');
      return;
    }
    setGpsMsg('Acquiring GPS fix…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGpsLat(lat);
        setGpsLng(lng);
        const d = haversineDistanceFeet(lat, lng, refLat, refLng);
        setGpsMsg(`GPS locked · ${formatNumber(d)} ft from asset pin (±${Math.round(pos.coords.accuracy)}m)`);
      },
      (err) => {
        setGpsMsg(`GPS failed (${err.message}) — kept asset coordinates.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isMeter = serviceType === 'meter_read' && targetMeter;
    const finalStatus: ServiceLog['status'] =
      projectedCycleGal !== null && projectedCycleGal >= 100000
        ? 'issue_flagged'
        : projectedCycleGal !== null && projectedCycleGal >= 80000 && status === 'completed'
          ? 'warning'
          : status;

    onSubmitLog(
      {
        assetId: targetAsset?.id ?? targetMeter?.id ?? 'hq-01',
        assetCode: isMeter ? targetMeter.code : targetAsset?.code ?? 'SITE',
        assetName: isMeter ? targetMeter.label : targetAsset?.name ?? 'Williamsburg Site',
        serviceType,
        serviceClass,
        crewSize,
        providerName: providerName.trim() || 'Service Provider',
        technician: technician.trim() || 'Field Tech',
        licenseNumber: licenseNumber.trim() || 'TDA / TX LI On File',
        status: finalStatus,
        cycleNumber,
        notes:
          notes.trim() ||
          (isMeter && projectedCycleGal !== null
            ? `Meter read logged at ${formatNumber(parsedDial)} (${formatNumber(projectedCycleGal)} gal cycle total).`
            : 'Service completed and GPS logged on Harrison job tracker.'),
        gpsLat,
        gpsLng,
        gpsVerifiedDistanceFt: distFt,
        gallonsRecorded: projectedCycleGal ?? undefined,
        chemicalProduct: chemicalProduct.trim() || undefined,
        chemicalRate: chemicalRate.trim() || undefined,
        photoDataUrl,
      },
      isMeter && newDial.trim() !== '' && Number.isFinite(parsedDial)
        ? { meterId: targetMeter.id, newDial: parsedDial }
        : undefined
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {isMeterMode ? `Log Meter Read · ${meter?.code}` : 'Field Service Check-In'}
            </h3>
            <p className="text-xs text-slate-500">
              GPS-verified entry synced to HOA & Provider dashboards
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Site or Meter Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Service Type
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                {SERVICE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Cycle # (of 36)
              </label>
              <input
                type="number"
                min={1}
                max={36}
                value={cycleNumber}
                onChange={(e) => setCycleNumber(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-xs font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {serviceType === 'meter_read' ? (
            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                <Droplets className="w-4 h-4 text-sky-600" />
                Water Meter Accountability Read (100k Cap / 80k Warn)
              </div>
              <select
                value={selectedMeterId}
                onChange={(e) => {
                  setSelectedMeterId(e.target.value);
                  const found = allMeters.find((m) => m.id === e.target.value);
                  if (found) {
                    setNewDial(String(found.currentReading));
                    setGpsLat(found.lat);
                    setGpsLng(found.lng);
                  }
                }}
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-sky-200 rounded-xl"
              >
                <option value="">Select meter…</option>
                {allMeters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {m.label}
                  </option>
                ))}
              </select>

              <div>
                <label className="block text-[11px] font-semibold text-sky-900 mb-1">
                  New Meter Dial Reading (gal)
                  {targetMeter && (
                    <span className="text-sky-600 font-mono-num ml-1">
                      (cycle start: {formatNumber(targetMeter.cycleStartReading)})
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  required
                  value={newDial}
                  onChange={(e) => setNewDial(e.target.value)}
                  placeholder="e.g. 1492000"
                  className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-white border border-sky-300 rounded-xl"
                />
              </div>

              {projectedCycleGal !== null && (
                <div
                  className={`text-xs font-bold px-3 py-2 rounded-lg flex items-center justify-between ${
                    projectedCycleGal >= 100000
                      ? 'bg-red-100 text-red-800'
                      : projectedCycleGal >= 80000
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  <span>Cycle Usage: {formatNumber(projectedCycleGal)} gal</span>
                  <span>
                    {projectedCycleGal >= 100000
                      ? 'CAP EXCEEDED'
                      : projectedCycleGal >= 80000
                        ? '80K WARNING'
                        : 'OK'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Asset / Monument / Corridor
              </label>
              <select
                value={selectedAssetId}
                onChange={(e) => {
                  setSelectedAssetId(e.target.value);
                  const found = allAssets.find((a) => a.id === e.target.value);
                  if (found) {
                    setGpsLat(found.lat);
                    setGpsLng(found.lng);
                  }
                }}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                {allAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name} ({a.phase})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Accountability Fields */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Service Class
              </label>
              <select
                value={serviceClass}
                onChange={(e) => setServiceClass(e.target.value as NonNullable<ServiceLog['serviceClass']>)}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="Class A">Class A</option>
                <option value="Class B">Class B</option>
                <option value="Class C">Class C</option>
                <option value="Class D Buffer">Class D Buffer</option>
                <option value="Class D Natural">Class D Natural</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Crew Size
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={crewSize}
                onChange={(e) => setCrewSize(Number(e.target.value) || 1)}
                className="w-full px-2.5 py-2 text-xs font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Crew Lead
              </label>
              <input
                value={technician}
                onChange={(e) => setTechnician(e.target.value)}
                required
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ServiceLog['status'])}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="completed">Completed</option>
                <option value="warning">Warning</option>
                <option value="issue_flagged">Issue Flagged</option>
                <option value="pending_review">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                TDA / Irrigation License #
              </label>
              <input
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                required
                className="w-full px-2.5 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Product & Rate (if chemical / fert)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  value={chemicalProduct}
                  onChange={(e) => setChemicalProduct(e.target.value)}
                  placeholder="Product"
                  className="w-full px-2 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <input
                  value={chemicalRate}
                  onChange={(e) => setChemicalRate(e.target.value)}
                  placeholder="Rate / 1k sq ft"
                  className="w-full px-2 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Licensed Firm / Service Provider
            </label>
            <input
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          {/* GPS Capture */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <div className="font-mono-num font-bold text-slate-800">
                  {gpsLat.toFixed(5)}, {gpsLng.toFixed(5)}
                </div>
                <div className="text-[11px] text-slate-500">{gpsMsg}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={captureGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" /> Stamp Live GPS
            </button>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Field Notes & Observations
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document condition, turf height, leaks, valve adjustments, or Phase 3C observations…"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          {/* Photo Attachment */}
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
              <Camera className="w-4 h-4 text-slate-500" />
              {photoDataUrl ? 'Replace Photo Proof' : 'Attach Photo Proof'}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt="Preview"
                className="w-12 h-12 rounded-lg object-cover border border-slate-200"
              />
            )}
          </div>

          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-3 pb-safe bg-white/95 backdrop-blur flex items-center justify-between gap-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> GPS audited
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 sm:py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold bg-[#0b221e] text-white hover:bg-[#153c35] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Verified Log
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
