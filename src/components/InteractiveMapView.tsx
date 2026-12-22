import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Droplets,
  ExternalLink,
  Layers,
  MapPin,
  Navigation,
  Plus,
  Search,
  AlertTriangle,
  Compass,
} from 'lucide-react';
import type { GeoAsset, PhaseRecord, RoleMode, WaterMeter } from '../types';
import {
  formatNumber,
  googleDirectionsUrl,
  googleEarthUrl,
  googleMapsUrl,
  haversineDistanceFeet,
} from '../utils/geo';
import { MAP_CENTER } from '../data/seedData';

interface InteractiveMapViewProps {
  assets: GeoAsset[];
  meters: WaterMeter[];
  phases: PhaseRecord[];
  role: RoleMode;
  onSelectAsset: (asset: GeoAsset) => void;
  onLogService: (asset: GeoAsset) => void;
  onLogMeter: (meter: WaterMeter) => void;
  onDropNewPin: (lat: number, lng: number) => void;
  focusCoords?: { lat: number; lng: number; zoom?: number } | null;
  compact?: boolean;
}

type BaseLayerId = 'satellite' | 'street' | 'light';

const BASE_LAYERS: Record<
  BaseLayerId,
  { label: string; url: string; attribution: string }
> = {
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
  },
  street: {
    label: 'Street',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  light: {
    label: 'Clean Map',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
};

function statusColor(status: GeoAsset['status']): string {
  switch (status) {
    case 'critical':
      return '#dc2626';
    case 'gap':
      return '#b91c1c';
    case 'warning':
      return '#d97706';
    case 'due':
      return '#0284c7';
    default:
      return '#059669';
  }
}

export function InteractiveMapView({
  assets,
  meters,
  phases,
  role,
  onSelectAsset,
  onLogService,
  onLogMeter,
  onDropNewPin,
  focusCoords,
  compact = false,
}: InteractiveMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const phaseLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);

  const [baseLayer, setBaseLayer] = useState<BaseLayerId>('satellite');
  const [filter, setFilter] = useState<'all' | 'monument' | 'meter' | 'common_area' | 'issues'>('all');
  const [showPhases, setShowPhases] = useState(true);
  const [search, setSearch] = useState('');
  const [pinDropMode, setPinDropMode] = useState(false);
  const [userGps, setUserGps] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter === 'monument' && a.category !== 'monument') return false;
      if (filter === 'meter') return false;
      if (filter === 'common_area' && a.category !== 'common_area' && a.category !== 'hq' && a.category !== 'entry') return false;
      if (filter === 'issues' && a.status === 'healthy') return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.corridor.toLowerCase().includes(q) ||
        a.phase.toLowerCase().includes(q)
      );
    });
  }, [assets, filter, search]);

  const filteredMeters = useMemo(() => {
    if (filter === 'monument' || filter === 'common_area') return [];
    const q = search.trim().toLowerCase();
    return meters.filter((m) => {
      const isAlert = m.cycleGallons >= m.warningThreshold;
      if (filter === 'issues' && !isAlert) return false;
      if (!q) return true;
      return (
        m.code.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.corridor.toLowerCase().includes(q)
      );
    });
  }, [meters, filter, search]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: MAP_CENTER,
      zoom: 15,
      zoomControl: true,
    });
    const cfg = BASE_LAYERS.satellite;
    tileRef.current = L.tileLayer(cfg.url, { attribution: cfg.attribution, maxZoom: 19 }).addTo(map);
    phaseLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const cfg = BASE_LAYERS[baseLayer];
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [baseLayer]);

  // Pin drop mode click handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onClick = (e: L.LeafletMouseEvent) => {
      if (!pinDropMode) return;
      onDropNewPin(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      setPinDropMode(false);
    };
    map.on('click', onClick);
    map.getContainer().style.cursor = pinDropMode ? 'crosshair' : '';
    return () => {
      map.off('click', onClick);
      map.getContainer().style.cursor = '';
    };
  }, [pinDropMode, onDropNewPin]);

  // External focus jump
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.flyTo([focusCoords.lat, focusCoords.lng], focusCoords.zoom ?? 17, {
      duration: 0.7,
    });
  }, [focusCoords]);

  // Render phase polygons
  useEffect(() => {
    const layer = phaseLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showPhases) return;

    phases.forEach((ph) => {
      if (!ph.polygon || ph.polygon.length < 3) return;
      const isGap = ph.verification === 'gap';
      const isVerified = ph.verification === 'verified';
      const color = isGap ? '#ef4444' : isVerified ? '#10b981' : '#f59e0b';
      const poly = L.polygon(ph.polygon, {
        color,
        weight: isGap ? 2.5 : 2,
        dashArray: isGap ? '8 6' : undefined,
        fillColor: color,
        fillOpacity: isGap ? 0.18 : 0.11,
      });
      poly.bindTooltip(
        `<div style="font-size:11px;font-weight:700;color:#0f172a">${ph.name}</div>` +
          `<div style="font-size:10px;color:#475569">${ph.lots ? `${ph.lots} lots` : 'Lots TBD'}${ph.acres ? ` · ${ph.acres} ac` : ''}</div>`,
        { sticky: true }
      );
      poly.addTo(layer);
    });
  }, [phases, showPhases]);

  // Render asset & meter pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    filteredAssets.forEach((asset) => {
      const bg = asset.category === 'hq' ? '#0b221e' : statusColor(asset.status);
      const size = asset.category === 'hq' ? 32 : asset.category === 'common_area' ? 28 : 24;
      const label =
        asset.category === 'hq'
          ? 'HQ'
          : asset.category === 'entry'
            ? 'E'
            : asset.category === 'common_area'
              ? asset.phase
              : asset.code.replace('M-', '');

      const icon = L.divIcon({
        className: '',
        html: `<div class="wfh-pin" style="width:${size}px;height:${size}px;background:${bg};color:#fff;font-size:${size > 26 ? 9 : 10}px;font-weight:800;letter-spacing:-0.02em;">${label}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([asset.lat, asset.lng], { icon }).addTo(layer);

      const distText = userGps
        ? `<span style="font-size:11px;color:#059669;font-weight:600">${formatNumber(haversineDistanceFeet(userGps.lat, userGps.lng, asset.lat, asset.lng))} ft away</span>`
        : '';

      const popupEl = document.createElement('div');
      popupEl.style.padding = '12px 14px';
      popupEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
          <span style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:${bg};background:${bg}15;padding:2px 7px;border-radius:999px;">${asset.code}</span>
          <span style="font-size:10px;font-weight:600;color:#64748b;">Phase ${asset.phase}</span>
        </div>
        <div style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.25;margin-bottom:3px;">${asset.name}</div>
        <div style="font-size:11px;color:#475569;margin-bottom:6px;">${asset.corridor}${asset.areaSqFt ? ` · ${formatNumber(asset.areaSqFt)} sq ft` : ''}${asset.acres ? ` · ${asset.acres} ac` : ''}</div>
        <div style="font-size:11px;color:#334155;line-height:1.35;margin-bottom:8px;">${asset.notes}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-family:JetBrains Mono,monospace;font-size:10px;color:#64748b;">${asset.lat.toFixed(5)}, ${asset.lng.toFixed(5)}</span>
          ${distText}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${role !== 'hoa' ? `<button data-act="log" style="flex:1;background:#0b221e;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer;">Log Service</button>` : ''}
          <button data-act="details" style="background:#f1f5f9;color:#0f172a;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:600;cursor:pointer;">Details</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:11px;font-weight:600;">
          <a href="${googleEarthUrl(asset.lat, asset.lng)}" target="_blank" rel="noreferrer" style="color:#0284c7;text-decoration:none;">Google Earth 3D ↗</a>
          <a href="${googleMapsUrl(asset.lat, asset.lng)}" target="_blank" rel="noreferrer" style="color:#475569;text-decoration:none;">Maps ↗</a>
          <a href="${googleDirectionsUrl(asset.lat, asset.lng)}" target="_blank" rel="noreferrer" style="color:#059669;text-decoration:none;">Route ↗</a>
        </div>
      `;

      popupEl.querySelector('[data-act="details"]')?.addEventListener('click', () => {
        onSelectAsset(asset);
        mapRef.current?.closePopup();
      });
      popupEl.querySelector('[data-act="log"]')?.addEventListener('click', () => {
        onLogService(asset);
        mapRef.current?.closePopup();
      });

      marker.bindPopup(popupEl);
    });

    filteredMeters.forEach((meter) => {
      const pct = Math.round((meter.cycleGallons / meter.capLimit) * 100);
      const isCap = meter.cycleGallons >= meter.capLimit;
      const isWarn = meter.cycleGallons >= meter.warningThreshold && !isCap;
      const bg = isCap ? '#dc2626' : isWarn ? '#d97706' : '#0284c7';

      const icon = L.divIcon({
        className: '',
        html: `<div class="wfh-pin" style="width:28px;height:28px;background:${bg};color:#fff;font-size:9px;font-weight:800;border-radius:8px;">W${meter.code.replace('WTR-0', '').replace('WTR-', '')}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([meter.lat, meter.lng], { icon }).addTo(layer);

      const popupEl = document.createElement('div');
      popupEl.style.padding = '12px 14px';
      popupEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <span style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:${bg};background:${bg}15;padding:2px 7px;border-radius:999px;">${meter.code}</span>
          <span style="font-size:10px;font-weight:700;color:${bg};">${isCap ? 'CAP EXCEEDED' : isWarn ? '80K WARNING' : `${pct}% OF CAP`}</span>
        </div>
        <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${meter.label}</div>
        <div style="font-size:11px;color:#475569;margin-bottom:6px;">
          Cycle Usage: <strong style="font-family:JetBrains Mono,monospace;color:#0f172a;">${formatNumber(meter.cycleGallons)}</strong> / 100,000 gal
        </div>
        <div style="width:100%;height:7px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:8px;">
          <div style="width:${Math.min(100, pct)}%;height:100%;background:${bg};"></div>
        </div>
        <div style="font-size:11px;color:#334155;margin-bottom:8px;">${meter.notes}</div>
        <div style="display:flex;gap:6px;">
          ${role !== 'hoa' ? `<button data-act="meter" style="flex:1;background:#0284c7;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer;">Log Meter Read</button>` : ''}
          <a href="${googleEarthUrl(meter.lat, meter.lng, 220)}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;background:#f1f5f9;color:#0f172a;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:600;text-decoration:none;">Earth 3D ↗</a>
        </div>
      `;

      popupEl.querySelector('[data-act="meter"]')?.addEventListener('click', () => {
        onLogMeter(meter);
        mapRef.current?.closePopup();
      });

      marker.bindPopup(popupEl);
    });
  }, [filteredAssets, filteredMeters, onLogMeter, onLogService, onSelectAsset, role, userGps]);

  // Draw user GPS marker
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!userGps) return;
    L.circle([userGps.lat, userGps.lng], {
      radius: Math.max(userGps.acc, 12),
      color: '#2563eb',
      fillColor: '#3b82f6',
      fillOpacity: 0.16,
      weight: 1.5,
    }).addTo(layer);
    L.circleMarker([userGps.lat, userGps.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindTooltip('Your live GPS location')
      .addTo(layer);
  }, [userGps]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setGpsStatus('Locating GPS…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          acc: pos.coords.accuracy,
        };
        setUserGps(next);
        setGpsStatus(
          `GPS locked (${next.lat.toFixed(5)}, ${next.lng.toFixed(5)} ±${Math.round(next.acc)}m)`
        );
        mapRef.current?.flyTo([next.lat, next.lng], 17, { duration: 0.8 });
      },
      (err) => {
        setGpsStatus(`GPS unavailable: ${err.message}. Showing Fate, TX.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const resetToCommunity = () => {
    mapRef.current?.flyTo(MAP_CENTER, 15, { duration: 0.7 });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-2.5 sm:p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              ['all', `All (${assets.length + meters.length})`],
              ['monument', '20 Monuments'],
              ['meter', `Meters (${meters.length})`],
              ['common_area', 'Entries & Phases'],
              ['issues', 'Alerts & Gaps'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`shrink-0 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                filter === key
                  ? 'bg-[#0b221e] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <div className="relative flex-1 min-w-[180px] sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find street, M-16, WTR-06…"
                className="pl-8 pr-3 py-2 sm:py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl w-full sm:w-52 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
          )}

          <button
            onClick={handleLocateMe}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            GPS Locate
          </button>

          <button
            onClick={resetToCommunity}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-2.5 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            title="Center on Williamsburg Fate, TX"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Center</span>
          </button>

          {role !== 'hoa' && (
            <button
              onClick={() => setPinDropMode((v) => !v)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                pinDropMode
                  ? 'bg-amber-500 text-white shadow-sm animate-pulse'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {pinDropMode ? 'Tap Map…' : 'Drop Pin'}
            </button>
          )}

          <a
            href={googleEarthUrl(MAP_CENTER[0], MAP_CENTER[1], 1450)}
            target="_blank"
            rel="noreferrer"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#0b221e] text-emerald-200 hover:bg-[#133630] transition whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            Earth 3D
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>
        </div>
      </div>

      {gpsStatus && (
        <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center justify-between">
          <span className="font-mono-num">{gpsStatus}</span>
          <button
            onClick={() => setGpsStatus(null)}
            className="text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {pinDropMode && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2 font-medium">
          <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
          Tap anywhere on the satellite map to drop a new GPS monument, irrigation valve, or inspection pin.
        </div>
      )}

      {/* Map Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-[#0d1f1b]">
        <div
          ref={containerRef}
          className={
            compact
              ? 'h-[300px] sm:h-[360px] w-full'
              : 'h-[58vh] min-h-[360px] max-h-[580px] lg:h-[620px] lg:max-h-none w-full'
          }
        />

        {/* Layer Switcher Overlay */}
        <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur rounded-xl border border-slate-200 shadow-md p-1 flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" />
          {(['satellite', 'street', 'light'] as BaseLayerId[]).map((id) => (
            <button
              key={id}
              onClick={() => setBaseLayer(id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                baseLayer === id
                  ? 'bg-[#0b221e] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {BASE_LAYERS[id].label}
            </button>
          ))}
          <button
            onClick={() => setShowPhases((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border-l border-slate-200 ml-0.5 ${
              showPhases ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Phases
          </button>
        </div>

        {/* Legend Overlay */}
        <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur rounded-xl border border-slate-200 shadow-md px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-700 max-w-[92%]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Healthy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" /> Due / Meter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> 80k Warn
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Cap / Gap
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-500 border-l border-slate-200 pl-2 font-mono-num">
            Fate, TX 75189 · 32.9248, -96.3698
          </span>
        </div>
      </div>

      {/* Quick Corridor Jump Chips */}
      <div className="flex items-center gap-1.5 text-xs overflow-x-auto no-scrollbar pb-0.5">
        <span className="shrink-0 text-slate-500 font-semibold mr-1 inline-flex items-center gap-1">
          <Droplets className="w-3.5 h-3.5" /> Jump:
        </span>
        {[
          { label: 'Clubhouse (100 Williamsburg)', lat: 32.927586, lng: -96.376438 },
          { label: 'I-30 / FM 551 Entry', lat: 32.927706, lng: -96.37521 },
          { label: 'Charleston Ln', lat: 32.924766, lng: -96.3747 },
          { label: 'Pleasant Hill Ln', lat: 32.924548, lng: -96.370826 },
          { label: 'Gettysburg Blvd Spine', lat: 32.92508, lng: -96.36545 },
          { label: 'Bassett Hall Rd', lat: 32.919786, lng: -96.365124 },
          { label: 'Phase 3C Plat Gap', lat: 32.91885, lng: -96.36355, warn: true },
        ].map((j) => (
          <button
            key={j.label}
            onClick={() => mapRef.current?.flyTo([j.lat, j.lng], 17, { duration: 0.7 })}
            className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 sm:py-1 rounded-lg font-medium border transition cursor-pointer inline-flex items-center gap-1 ${
              j.warn
                ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-800'
            }`}
          >
            {j.warn && <AlertTriangle className="w-3 h-3" />}
            {j.label}
          </button>
        ))}
      </div>
    </div>
  );
}
