import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPlus,
  Download,
  Droplets,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Lock,
  LogOut,
  Map as MapIcon,
  MapPin,
  MoreHorizontal,
  Printer,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trees,
  Wrench,
  X,
} from 'lucide-react';
import {
  CONTRACT_PROFILE,
  INITIAL_ASSETS,
  INITIAL_LOGS,
  INITIAL_METERS,
  PHASE_RECORDS,
  MAP_CENTER,
  PROVIDER_INFO,
} from './data/seedData';
import type { GeoAsset, RoleMode, ServiceLog, WaterMeter } from './types';
import {
  csvEscape,
  formatNumber,
  formatShortDate,
  formatTimeAgo,
  googleDirectionsUrl,
  googleEarthUrl,
} from './utils/geo';
import { InteractiveMapView } from './components/InteractiveMapView';
import { WaterTrackerView } from './components/WaterTrackerView';
import { PropertyContractView } from './components/PropertyContractView';
import { OperationsScopeView } from './components/OperationsScopeView';
import { ServiceLogModal } from './components/ServiceLogModal';
import { ShareLinksModal } from './components/ShareLinksModal';
import { AddPinModal } from './components/AddPinModal';
import { StaffAuthModal } from './components/StaffAuthModal';

type NavTab = 'overview' | 'map' | 'water' | 'scope' | 'assets' | 'logs' | 'contract';

const STORAGE_KEY = 'williamsburg_fate_hoa_v2';
const AUTH_TOKEN_KEY = 'williamsburg_staff_token';
const AUTH_ROLE_KEY = 'williamsburg_staff_role';

function readInitialAuth(): { role: RoleMode; token: string } {
  try {
    const savedToken = sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
    const savedRole = sessionStorage.getItem(AUTH_ROLE_KEY);
    if (savedToken && (savedRole === 'admin' || savedRole === 'provider')) {
      return { role: savedRole, token: savedToken };
    }
  } catch {
    // Ignore storage errors
  }
  return { role: 'hoa', token: '' };
}

interface PersistedState {
  assets: GeoAsset[];
  meters: WaterMeter[];
  logs: ServiceLog[];
}

function loadPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        assets: INITIAL_ASSETS,
        meters: INITIAL_METERS,
        logs: INITIAL_LOGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      assets: Array.isArray(parsed.assets) && parsed.assets.length ? parsed.assets : INITIAL_ASSETS,
      meters: Array.isArray(parsed.meters) && parsed.meters.length ? parsed.meters : INITIAL_METERS,
      logs: Array.isArray(parsed.logs) ? parsed.logs : INITIAL_LOGS,
    };
  } catch {
    return {
      assets: INITIAL_ASSETS,
      meters: INITIAL_METERS,
      logs: INITIAL_LOGS,
    };
  }
}

export function App() {
  const initialAuth = useMemo(() => readInitialAuth(), []);
  const [role, setRole] = useState<RoleMode>(initialAuth.role);
  const [staffToken, setStaffToken] = useState<string>(initialAuth.token);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [state, setState] = useState<PersistedState>(() => loadPersisted());
  const [liveSynced, setLiveSynced] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<GeoAsset | null>(null);
  const [mapFocus, setMapFocus] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [logModal, setLogModal] = useState<{
    open: boolean;
    asset: GeoAsset | null;
    meter: WaterMeter | null;
  }>({ open: false, asset: null, meter: null });
  const [shareOpen, setShareOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [dropPin, setDropPin] = useState<{ open: boolean; lat: number; lng: number }>({
    open: false,
    lat: MAP_CENTER[0],
    lng: MAP_CENTER[1],
  });
  const [assetFilter, setAssetFilter] = useState<string>('all');
  const [logFilter, setLogFilter] = useState<string>('all');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Live backend sync + real-time SSE updates when hosted on Railway
  useEffect(() => {
    let cancelled = false;
    let es: EventSource | null = null;

    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<PersistedState> | null) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.assets) && Array.isArray(data.meters) && Array.isArray(data.logs)) {
          setState({ assets: data.assets, meters: data.meters, logs: data.logs });
          setLiveSynced(true);
        }
      })
      .catch(() => {
        // Offline / Vite-only dev mode falls back to localStorage seamlessly
      });

    try {
      es = new EventSource('/api/events');
      es.addEventListener('state', (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as Partial<PersistedState>;
          if (Array.isArray(data.assets) && Array.isArray(data.meters) && Array.isArray(data.logs)) {
            setState({ assets: data.assets, meters: data.meters, logs: data.logs });
            setLiveSynced(true);
          }
        } catch {
          // Ignore malformed event
        }
      });
    } catch {
      // Ignore SSE errors in dev mode
    }

    return () => {
      cancelled = true;
      es?.close();
    };
  }, []);

  // Periodic background sync for Cloudflare Pages (serverless polling fallback)
  useEffect(() => {
    if (!liveSynced) return;
    const id = window.setInterval(() => {
      fetch('/api/state')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: Partial<PersistedState> | null) => {
          if (data && Array.isArray(data.assets) && Array.isArray(data.meters) && Array.isArray(data.logs)) {
            setState({ assets: data.assets, meters: data.meters, logs: data.logs });
          }
        })
        .catch(() => {});
    }, 20000);
    return () => window.clearInterval(id);
  }, [liveSynced]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4500);
  };

  const handleAuthenticated = (nextRole: RoleMode, token: string) => {
    setRole(nextRole);
    setStaffToken(token);
    try {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
      sessionStorage.setItem(AUTH_ROLE_KEY, nextRole);
    } catch {
      // Ignore storage errors
    }
    showToast(
      nextRole === 'admin'
        ? 'Unlocked Harrison Admin access'
        : 'Unlocked Harrison Field Crew access'
    );
  };

  const handleSignOut = () => {
    setRole('hoa');
    setStaffToken('');
    try {
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_ROLE_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('Signed out — returned to Read-Only HOA view');
  };

  const switchRole = (next: RoleMode) => {
    if (next === 'hoa') {
      setRole('hoa');
      showToast('Viewing Read-Only HOA Proof Sample');
      return;
    }
    if (!staffToken) {
      setAuthModalOpen(true);
      return;
    }
    setRole(next);
  };

  const monuments = useMemo(
    () => state.assets.filter((a) => a.category === 'monument'),
    [state.assets]
  );
  const alertMeters = useMemo(
    () => state.meters.filter((m) => m.cycleGallons >= m.warningThreshold),
    [state.meters]
  );
  const totalCycleGallons = useMemo(
    () => state.meters.reduce((sum, m) => sum + m.cycleGallons, 0),
    [state.meters]
  );

  const handleJumpToMap = (lat: number, lng: number) => {
    setActiveTab('map');
    setMapFocus({ lat, lng, zoom: 17 });
  };

  const handleSaveLog = (
    payload: Omit<ServiceLog, 'id' | 'timestamp'>,
    meterUpdate?: { meterId: string; newDial: number }
  ) => {
    const newLog: ServiceLog = {
      ...payload,
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    setState((prev) => {
      const nextMeters = meterUpdate
        ? prev.meters.map((m) => {
            if (m.id !== meterUpdate.meterId) return m;
            const cycleGal = Math.max(0, meterUpdate.newDial - m.cycleStartReading);
            return {
              ...m,
              previousReading: m.currentReading,
              currentReading: meterUpdate.newDial,
              cycleGallons: cycleGal,
              lastReadAt: newLog.timestamp,
              lastReadBy: `${payload.technician} (${payload.licenseNumber})`,
            };
          })
        : prev.meters;

      const nextAssets: GeoAsset[] = prev.assets.map((a): GeoAsset => {
        if (a.id !== payload.assetId) return a;
        const nextStatus: GeoAsset['status'] =
          payload.status === 'issue_flagged'
            ? 'critical'
            : payload.status === 'warning'
              ? 'warning'
              : 'healthy';
        return {
          ...a,
          lastServiced: newLog.timestamp.slice(0, 10),
          status: nextStatus,
        };
      });

      return {
        assets: nextAssets,
        meters: nextMeters,
        logs: [newLog, ...prev.logs],
      };
    });

    showToast(`Saved GPS-verified log for ${payload.assetCode}`);

    // Persist to shared Cloudflare KV / backend using authenticated staff token
    fetch('/api/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(staffToken ? { Authorization: `Bearer ${staffToken}` } : {}),
      },
      body: JSON.stringify({ log: newLog, meterUpdate }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<PersistedState> | null) => {
        if (data && Array.isArray(data.assets) && Array.isArray(data.meters) && Array.isArray(data.logs)) {
          setState({ assets: data.assets, meters: data.meters, logs: data.logs });
          setLiveSynced(true);
        }
      })
      .catch(() => {});
  };

  const handleSaveNewPin = (asset: GeoAsset) => {
    setState((prev) => ({
      ...prev,
      assets: [...prev.assets, asset],
    }));
    showToast(`Added GPS pin ${asset.code} — ${asset.name}`);

    fetch('/api/assets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(staffToken ? { Authorization: `Bearer ${staffToken}` } : {}),
      },
      body: JSON.stringify({ asset }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<PersistedState> | null) => {
        if (data && Array.isArray(data.assets) && Array.isArray(data.meters) && Array.isArray(data.logs)) {
          setState({ assets: data.assets, meters: data.meters, logs: data.logs });
          setLiveSynced(true);
        }
      })
      .catch(() => {});
  };

  const handleExportCsv = () => {
    const header = [
      'Timestamp',
      'Asset Code',
      'Asset Name',
      'Service Type',
      'Status',
      'Cycle #',
      'Provider',
      'Technician',
      'License #',
      'Gallons Recorded',
      'GPS Lat',
      'GPS Lng',
      'Notes',
    ];
    const rows = state.logs.map((l) => [
      l.timestamp,
      l.assetCode,
      l.assetName,
      l.serviceType,
      l.status,
      l.cycleNumber,
      l.providerName,
      l.technician,
      l.licenseNumber,
      l.gallonsRecorded ?? '',
      l.gpsLat,
      l.gpsLng,
      l.notes,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `williamsburg-fate-hoa-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported HOA board CSV report');
  };

  const handleResetDemo = () => {
    setState({
      assets: INITIAL_ASSETS,
      meters: INITIAL_METERS,
      logs: INITIAL_LOGS,
    });
    localStorage.removeItem(STORAGE_KEY);
    fetch('/api/reset', {
      method: 'POST',
      headers: staffToken ? { Authorization: `Bearer ${staffToken}` } : {},
    }).catch(() => {});
    showToast('Reset to verified Williamsburg Fate HOA baseline data');
  };

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'map', label: 'GPS & Earth Map', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'water', label: 'Water & Meters', icon: <Droplets className="w-4 h-4" /> },
    { id: 'scope', label: 'Scope & 90-Day', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'assets', label: '20 Monuments', icon: <Trees className="w-4 h-4" /> },
    { id: 'logs', label: 'Harrison Tracker', icon: <Activity className="w-4 h-4" /> },
    { id: 'contract', label: 'Property & RFP', icon: <Building2 className="w-4 h-4" /> },
  ];

  const displayedAssets = state.assets.filter((a) => {
    if (assetFilter === 'all') return true;
    if (assetFilter === 'monument') return a.category === 'monument';
    if (assetFilter === 'issues') return a.status !== 'healthy';
    return a.corridor === assetFilter;
  });

  const displayedLogs = state.logs.filter((l) => {
    if (logFilter === 'all') return true;
    if (logFilter === 'alerts') return l.status === 'issue_flagged' || l.status === 'warning';
    return l.serviceType === logFilter;
  });

  return (
    <div className="min-h-screen flex bg-[#f4f6f3] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0b221e] text-white border-r border-emerald-950/60">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 font-extrabold text-sm">
              WF
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight truncate">
                Williamsburg HOA
              </div>
              <div className="text-[11px] text-emerald-200/70 truncate">
                Fate, TX 75189 · Rockwall Co.
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-white/8 border border-white/10 px-3 py-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-200/80">
              Active View
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                role === 'hoa'
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : role === 'provider'
                    ? 'bg-sky-400/20 text-sky-200'
                    : 'bg-white/15 text-white'
              }`}
            >
              {role === 'hoa' ? 'HOA Read-Only' : role === 'provider' ? 'Field Provider' : 'Admin Ops'}
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-white border border-emerald-400/30'
                    : 'text-emerald-100/70 hover:bg-white/8 hover:text-white border border-transparent'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.id === 'water' && alertMeters.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 font-mono-num">
                    {alertMeters.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-[11px]">
          <div className="rounded-xl bg-white/6 p-3 border border-white/10">
            <div className="text-emerald-200 font-bold">Term: Mar 2027 – Feb 2030</div>
            <div className="text-emerald-100/70 mt-0.5 font-mono-num">
              88.66 ac · 36 cycles · 3% cap
            </div>
            <div className="text-emerald-100/60 mt-1 font-mono-num">SOS #800832402</div>
          </div>
          <a
            href={googleEarthUrl(MAP_CENTER[0], MAP_CENTER[1], 1500)}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition"
          >
            Open Google Earth 3D <ExternalLink className="w-3.5 h-3.5" />
          </a>
          {role === 'hoa' && !staffToken ? (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 text-emerald-100/75 font-semibold transition cursor-pointer"
            >
              <Lock className="w-3 h-3" /> Staff Sign In
            </button>
          ) : (
            <button
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Sign Out Staff
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-3.5 sm:px-6 py-2.5 sm:py-3 pt-safe">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                  {navItems.find((n) => n.id === activeTab)?.label}
                </h1>
                {liveSynced && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="hidden xs:inline sm:inline">Live</span>
                  </span>
                )}
                {role === 'hoa' && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                    <Eye className="w-3 h-3" /> Read-Only
                  </span>
                )}
                {role === 'provider' && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
                    <Wrench className="w-3 h-3" /> Provider
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {CONTRACT_PROFILE.hoaName} · {CONTRACT_PROFILE.address}, {CONTRACT_PROFILE.cityStateZip}
              </p>
              <p className="text-[10px] text-slate-500 truncate sm:hidden">
                Williamsburg Fate HOA · {role === 'hoa' ? 'Read-Only' : role === 'provider' ? 'Field Crew' : 'Admin'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {staffToken && (
                <>
                  <div className="hidden sm:flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-semibold">
                    {(
                      [
                        ['admin', 'Admin'],
                        ['provider', 'Crew'],
                        ['hoa', 'HOA View'],
                      ] as const
                    ).map(([r, label]) => (
                      <button
                        key={r}
                        onClick={() => switchRole(r)}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                          role === r
                            ? 'bg-white text-slate-900 shadow-xs font-bold'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShareOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 transition cursor-pointer min-h-[38px] sm:min-h-0"
                    aria-label="Share Links"
                  >
                    <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Admin Tools</span>
                  </button>
                </>
              )}

              {role !== 'hoa' && staffToken && (
                <button
                  onClick={() => setLogModal({ open: true, asset: null, meter: null })}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0b221e] text-white hover:bg-[#163f38] transition cursor-pointer"
                >
                  <ClipboardPlus className="w-3.5 h-3.5" /> Log Service
                </button>
              )}

              {!staffToken && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  <Eye className="w-3 h-3" /> Read-Only Sample
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto space-y-5">
          {/* KPI OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              {/* Pre-Start Proof Sample Banner */}
              <div className="rounded-2xl bg-[#0b221e] text-white border border-emerald-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-emerald-200">
                      ILLUSTRATIVE PRE-START PROOF SAMPLE — {PROVIDER_INFO.companyName}
                    </span>
                    <p className="text-emerald-100/80 text-[11px] mt-0.5">
                      Contract term begins <strong>March 1, 2027 (Cycle 0 of 36)</strong>. No live service history or meter alerts exist prior to kickoff. Route official inquiries through <strong>rfp@</strong> only.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('scope')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer shrink-0"
                >
                  View 90-Day Plan
                </button>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Common Area
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
                    {CONTRACT_PROFILE.commonAreaAcres} <span className="text-sm font-bold text-slate-500">ac</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    36 cycles · Mar 2027–Feb 2030
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Planted Monuments
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
                    {monuments.length}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                    GPS-pinned along 6 corridors
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cycle Water Use
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
                    {formatNumber(totalCycleGallons)}
                  </div>
                  <div className="text-[11px] text-amber-700 font-semibold mt-1">
                    {alertMeters.length} meter(s) ≥80k warn · Weekly Apr–Oct
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Data Gaps Flagged
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-red-600 mt-1">
                    2
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Phase 3C plat · Total lots unverified
                  </div>
                </div>
              </div>

              {/* Embedded Satellite Map + Google Earth Reference */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">
                        Live Satellite GIS & Google Earth Reference Map
                      </h2>
                      <p className="text-xs text-slate-500">
                        100 Williamsburg Pkwy · I-30 Exit 73 / FM 551 · Gettysburg Blvd · Bassett Hall · Charleston · Pleasant Hill
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('map')}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Full-screen map →
                    </button>
                  </div>
                  <InteractiveMapView
                    assets={state.assets}
                    meters={state.meters}
                    phases={PHASE_RECORDS}
                    role={role}
                    compact
                    focusCoords={mapFocus}
                    onSelectAsset={(a) => setSelectedAsset(a)}
                    onLogService={(a) => setLogModal({ open: true, asset: a, meter: null })}
                    onLogMeter={(m) => setLogModal({ open: true, asset: null, meter: m })}
                    onDropNewPin={(lat, lng) => setDropPin({ open: true, lat, lng })}
                  />
                </div>

                {/* Recent Verified Activity */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Recent GPS Logs</h2>
                    <button
                      onClick={() => setActiveTab('logs')}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      All ({state.logs.length})
                    </button>
                  </div>
                  <div className="space-y-2.5 flex-1">
                    {state.logs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-slate-200 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-[11px] font-bold text-slate-800">
                            {log.assetCode}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              log.status === 'issue_flagged'
                                ? 'bg-red-100 text-red-700'
                                : log.status === 'warning'
                                  ? 'bg-amber-100 text-amber-800'
                                  : log.status === 'pending_review'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {log.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 mt-1">
                          {log.assetName}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                          {log.notes}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                          <span>
                            {log.technician} · {log.licenseNumber}
                          </span>
                          <span>{formatTimeAgo(log.timestamp)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Property & Contract Summary Strip */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold">SOS File:</span>{' '}
                    <span className="font-mono-num font-bold text-slate-800">800832402</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Declaration:</span>{' '}
                    <span className="font-bold text-slate-800">Nov 14, 2007</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Declarant:</span>{' '}
                    <span className="font-bold text-slate-800">Meritage Homes of Texas</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Builder/Dev:</span>{' '}
                    <span className="font-bold text-slate-800">D.R. Horton (DRH Land Opportunities)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Escalator:</span>{' '}
                    <span className="font-mono-num font-bold text-emerald-700">3% cap</span> · Valid 120d
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('scope')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                >
                  Open Scope, SLA & 90-Day Plan
                </button>
              </div>
            </>
          )}

          {/* FULL GPS MAP */}
          {activeTab === 'map' && (
            <InteractiveMapView
              assets={state.assets}
              meters={state.meters}
              phases={PHASE_RECORDS}
              role={role}
              focusCoords={mapFocus}
              onSelectAsset={(a) => setSelectedAsset(a)}
              onLogService={(a) => setLogModal({ open: true, asset: a, meter: null })}
              onLogMeter={(m) => setLogModal({ open: true, asset: null, meter: m })}
              onDropNewPin={(lat, lng) => setDropPin({ open: true, lat, lng })}
            />
          )}

          {/* WATER & METERS */}
          {activeTab === 'water' && (
            <WaterTrackerView
              meters={state.meters}
              role={role}
              onLogMeter={(m) => setLogModal({ open: true, asset: null, meter: m })}
              onJumpToMap={handleJumpToMap}
            />
          )}

          {/* OPERATIONAL SCOPE, SLA & 90-DAY TRANSITION */}
          {activeTab === 'scope' && <OperationsScopeView />}

          {/* 20 MONUMENTS & ASSETS TABLE */}
          {activeTab === 'assets' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    All GPS-Located Sites ({displayedAssets.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    20 planted entry monuments/islands, HQ, arterial gateways, and phase common areas
                  </p>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto pb-0.5">
                  {['all', 'monument', 'issues', 'I-30 / FM 551', 'Gettysburg Blvd', 'Bassett Hall', 'Charleston', 'Pleasant Hill'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setAssetFilter(f)}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        assetFilter === f
                          ? 'bg-[#0b221e] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f === 'all' ? 'All' : f === 'monument' ? '20 Monuments' : f === 'issues' ? 'Alerts / Gaps' : f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {displayedAssets.map((a) => (
                  <div key={a.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-900">
                            {a.code}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate">
                            {a.corridor} · Ph {a.phase}
                          </span>
                        </div>
                        <div className="font-bold text-xs text-slate-900 mt-1">{a.name}</div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.status === 'critical' || a.status === 'gap'
                            ? 'bg-red-100 text-red-700'
                            : a.status === 'warning'
                              ? 'bg-amber-100 text-amber-800'
                              : a.status === 'due'
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {a.status === 'gap' ? 'Plat Gap' : a.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{a.notes}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {a.lat.toFixed(4)}, {a.lng.toFixed(4)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleJumpToMap(a.lat, a.lng)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 font-semibold text-xs text-slate-700 cursor-pointer"
                        >
                          Map
                        </button>
                        <a
                          href={googleEarthUrl(a.lat, a.lng, 260)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 font-semibold text-xs text-emerald-800"
                        >
                          Earth ↗
                        </a>
                        {role !== 'hoa' && (
                          <button
                            onClick={() => setLogModal({ open: true, asset: a, meter: null })}
                            className="px-3 py-1.5 rounded-lg bg-[#0b221e] font-bold text-xs text-white cursor-pointer"
                          >
                            Log
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4 font-bold">Code</th>
                      <th className="py-3 px-4 font-bold">Asset Name</th>
                      <th className="py-3 px-4 font-bold">Corridor / Phase</th>
                      <th className="py-3 px-4 font-bold">GPS Coordinates</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Last Serviced</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedAssets.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-4 font-mono-num font-bold text-slate-900">
                          {a.code}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{a.name}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{a.notes}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {a.corridor} · Ph {a.phase}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-[11px] text-slate-600">
                          {a.lat.toFixed(5)}, {a.lng.toFixed(5)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              a.status === 'critical' || a.status === 'gap'
                                ? 'bg-red-100 text-red-700'
                                : a.status === 'warning'
                                  ? 'bg-amber-100 text-amber-800'
                                  : a.status === 'due'
                                    ? 'bg-sky-100 text-sky-700'
                                    : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {a.status === 'gap' ? 'Plat Gap' : a.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-mono-num text-[11px]">
                          {a.lastServiced ?? 'Pending'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          <button
                            onClick={() => handleJumpToMap(a.lat, a.lng)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 cursor-pointer"
                          >
                            Map
                          </button>
                          <a
                            href={googleEarthUrl(a.lat, a.lng, 260)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 font-semibold text-emerald-800"
                          >
                            Earth ↗
                          </a>
                          {role !== 'hoa' && (
                            <button
                              onClick={() => setLogModal({ open: true, asset: a, meter: null })}
                              className="px-2.5 py-1 rounded-lg bg-[#0b221e] hover:bg-[#163f38] font-bold text-white cursor-pointer"
                            >
                              Log
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SERVICE LOGS AUDIT TRAIL */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    ['all', 'All Logs'],
                    ['alerts', 'Alerts & Issues'],
                    ['meter_read', 'Meter Reads'],
                    ['irrigation_check', 'Irrigation'],
                    ['monument_service', 'Monuments'],
                    ['mow_edge', 'Mow / Edge'],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      onClick={() => setLogFilter(k)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        logFilter === k
                          ? 'bg-[#0b221e] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV Export
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Packet
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {displayedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                            {log.assetCode}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {log.assetName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              log.status === 'issue_flagged'
                                ? 'bg-red-100 text-red-700'
                                : log.status === 'warning'
                                  ? 'bg-amber-100 text-amber-800'
                                  : log.status === 'pending_review'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {log.status.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono-num">
                            Cycle {log.cycleNumber}/36
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-2 leading-relaxed max-w-3xl">
                          {log.notes}
                        </p>
                      </div>

                      <div className="text-right text-[11px] text-slate-500 shrink-0">
                        <div className="font-semibold text-slate-800">
                          {formatShortDate(log.timestamp)}
                        </div>
                        <div>{formatTimeAgo(log.timestamp)}</div>
                      </div>
                    </div>

                    {log.photoDataUrl && (
                      <img
                        src={log.photoDataUrl}
                        alt="Field verification"
                        className="mt-3 w-36 h-24 object-cover rounded-xl border border-slate-200"
                      />
                    )}

                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          {log.providerName} · {log.technician} ({log.licenseNumber})
                        </span>
                        <span className="font-mono-num inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {log.gpsLat.toFixed(5)}, {log.gpsLng.toFixed(5)}
                          {log.gpsVerifiedDistanceFt !== undefined && (
                            <span className="text-emerald-700 font-semibold">
                              ({log.gpsVerifiedDistanceFt} ft)
                            </span>
                          )}
                        </span>
                        {log.gallonsRecorded !== undefined && (
                          <span className="font-mono-num font-bold text-sky-700">
                            {formatNumber(log.gallonsRecorded)} gal cycle
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleJumpToMap(log.gpsLat, log.gpsLng)}
                          className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Locate on map
                        </button>
                        <a
                          href={googleEarthUrl(log.gpsLat, log.gpsLng, 220)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-sky-700 hover:underline"
                        >
                          Google Earth ↗
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROPERTY & CONTRACT HUB */}
          {activeTab === 'contract' && (
            <PropertyContractView
              profile={CONTRACT_PROFILE}
              phases={PHASE_RECORDS}
              onJumpToMap={handleJumpToMap}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Quick Log Button */}
      {role !== 'hoa' && (
        <button
          onClick={() => setLogModal({ open: true, asset: null, meter: null })}
          className="no-print lg:hidden fixed right-4 bottom-20 z-40 inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-[#0b221e] text-white text-xs font-extrabold shadow-xl border border-emerald-400/30 active:scale-95 transition cursor-pointer"
          aria-label="Quick GPS Log"
        >
          <ClipboardPlus className="w-4 h-4 text-emerald-300" />
          Log
        </button>
      )}

      {/* Mobile Bottom Nav (All 7 tabs reachable) */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-around px-1 pt-1.5 pb-safe">
        {navItems.slice(0, 4).map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMoreOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[58px] min-h-[44px] px-2 py-1 rounded-xl text-[10px] font-bold transition ${
                active ? 'text-[#0b221e] bg-emerald-50' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.id === 'map' ? 'Map' : item.id === 'water' ? 'Water' : item.id === 'scope' ? 'Scope' : 'Home'}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[58px] min-h-[44px] px-2 py-1 rounded-xl text-[10px] font-bold transition ${
            mobileMoreOpen || ['assets', 'logs', 'contract'].includes(activeTab)
              ? 'text-[#0b221e] bg-emerald-50'
              : 'text-slate-500'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {mobileMoreOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-safe space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold text-slate-900">More Views & Controls</div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {navItems.slice(4).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMoreOpen(false);
                  }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-[11px] font-bold ${
                    activeTab === item.id
                      ? 'bg-emerald-50 border-emerald-300 text-[#0b221e]'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {item.icon}
                  <span className="text-center leading-tight">{item.label}</span>
                </button>
              ))}
            </div>

            {staffToken ? (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Staff View Mode
                </div>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(
                    [
                      ['admin', 'Admin'],
                      ['provider', 'Crew'],
                      ['hoa', 'HOA View'],
                    ] as const
                  ).map(([r, label]) => (
                    <button
                      key={r}
                      onClick={() => {
                        switchRole(r);
                        setMobileMoreOpen(false);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold transition ${
                        role === r ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileMoreOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                <Lock className="w-3.5 h-3.5" /> Harrison Staff Sign In
              </button>
            )}

            <a
              href={googleEarthUrl(MAP_CENTER[0], MAP_CENTER[1], 1500)}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#0b221e] text-emerald-200 text-xs font-bold"
            >
              Open Google Earth 3D <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}

      {/* Asset Detail Slide-Over */}
      {selectedAsset && (
        <div className="fixed inset-0 z-[950] bg-slate-950/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 p-5 flex flex-col overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                  {selectedAsset.code} · Phase {selectedAsset.phase}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1.5">
                  {selectedAsset.name}
                </h3>
                <p className="text-xs text-slate-500">{selectedAsset.corridor}</p>
              </div>
              <button
                onClick={() => setSelectedAsset(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-4 flex-1 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Status</div>
                  <div className="font-bold text-slate-900 mt-0.5 capitalize">
                    {selectedAsset.status}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div className="text-[10px] font-bold uppercase text-slate-400">GPS</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    {selectedAsset.lat.toFixed(5)}, {selectedAsset.lng.toFixed(5)}
                  </div>
                </div>
                {selectedAsset.areaSqFt && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Bed Area</div>
                    <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                      {formatNumber(selectedAsset.areaSqFt)} sq ft
                    </div>
                  </div>
                )}
                {selectedAsset.acres && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Gross Acres</div>
                    <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                      {selectedAsset.acres} ac
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Field Notes & Scope
                </div>
                <p className="text-slate-700 leading-relaxed">{selectedAsset.notes}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={googleEarthUrl(selectedAsset.lat, selectedAsset.lng, 220)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold hover:bg-emerald-100"
                >
                  Google Earth 3D <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={googleDirectionsUrl(selectedAsset.lat, selectedAsset.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200"
                >
                  Directions <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {selectedAsset.meterId && (
                <div className="pt-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                    Assigned Irrigation Meter
                  </div>
                  {state.meters
                    .filter((m) => m.id === selectedAsset.meterId)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-mono-num font-bold text-slate-900">{m.code}</div>
                          <div className="text-[11px] text-slate-500">
                            {formatNumber(m.cycleGallons)} / 100,000 gal
                          </div>
                        </div>
                        {role !== 'hoa' && (
                          <button
                            onClick={() => {
                              setSelectedAsset(null);
                              setLogModal({ open: true, asset: null, meter: m });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-bold cursor-pointer"
                          >
                            Log Read
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {role !== 'hoa' && (
              <button
                onClick={() => {
                  const target = selectedAsset;
                  setSelectedAsset(null);
                  setLogModal({ open: true, asset: target, meter: null });
                }}
                className="w-full py-2.5 rounded-xl bg-[#0b221e] text-white font-bold text-xs hover:bg-[#163f38] cursor-pointer"
              >
                Check In & Log Service Here
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <ServiceLogModal
        key={`${logModal.open}-${logModal.asset?.id ?? ''}-${logModal.meter?.id ?? ''}`}
        open={logModal.open}
        onClose={() => setLogModal({ open: false, asset: null, meter: null })}
        asset={logModal.asset}
        meter={logModal.meter}
        allAssets={state.assets}
        allMeters={state.meters}
        defaultProvider={PROVIDER_INFO.companyName}
        defaultTech=""
        defaultLicense=""
        onSubmitLog={handleSaveLog}
      />

      <ShareLinksModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        currentRole={role}
        onSwitchRole={switchRole}
        onExportCsv={handleExportCsv}
        onResetDemo={handleResetDemo}
      />

      <AddPinModal
        open={dropPin.open}
        lat={dropPin.lat}
        lng={dropPin.lng}
        nextCode={`GPS-${state.assets.length + 1}`}
        onClose={() => setDropPin((p) => ({ ...p, open: false }))}
        onSave={handleSaveNewPin}
      />

      <StaffAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-16 lg:bottom-5 right-4 z-[1200] bg-[#0b221e] text-white px-4 py-2.5 rounded-xl shadow-xl border border-emerald-500/30 flex items-center gap-2 text-xs font-semibold">
          {toast.toLowerCase().includes('alert') || toast.toLowerCase().includes('reset') ? (
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
