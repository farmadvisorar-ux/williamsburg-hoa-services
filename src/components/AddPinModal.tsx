import React, { useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import type { AssetCategory, AssetStatus, GeoAsset } from '../types';

interface AddPinModalProps {
  open: boolean;
  lat: number;
  lng: number;
  nextCode: string;
  onClose: () => void;
  onSave: (asset: GeoAsset) => void;
}

export function AddPinModal({
  open,
  lat,
  lng,
  nextCode,
  onClose,
  onSave,
}: AddPinModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('monument');
  const [corridor, setCorridor] = useState<GeoAsset['corridor']>('Gettysburg Blvd');
  const [phase, setPhase] = useState('3B');
  const [status, setStatus] = useState<AssetStatus>('healthy');
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: `custom-${Date.now()}`,
      code: nextCode,
      name: name.trim(),
      category,
      corridor,
      phase,
      lat,
      lng,
      status,
      notes: notes.trim() || 'Added directly via satellite GPS map pin drop.',
      verified: status !== 'gap',
      lastServiced: new Date().toISOString().slice(0, 10),
    });
    setName('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">New GPS Asset Pin</h3>
              <p className="text-[11px] font-mono-num text-slate-500">
                {lat.toFixed(6)}, {lng.toFixed(6)}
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
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Asset Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Phase 3C Entry Island or Backflow Valve"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AssetCategory)}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="monument">Monument / Island</option>
                <option value="entry">Entry Point</option>
                <option value="common_area">Common Area</option>
                <option value="meter">Meter / Valve</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Phase
              </label>
              <input
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Corridor
              </label>
              <select
                value={corridor}
                onChange={(e) => setCorridor(e.target.value as GeoAsset['corridor'])}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option>I-30 / FM 551</option>
                <option>Williamsburg Pkwy</option>
                <option>Gettysburg Blvd</option>
                <option>Bassett Hall</option>
                <option>Charleston</option>
                <option>Pleasant Hill</option>
                <option>Phase 2C</option>
                <option>Phase 3B</option>
                <option>Phase 3C</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="healthy">Healthy</option>
                <option value="due">Service Due</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
                <option value="gap">Unverified / Gap</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bed dimensions, meter served, plat gap notes…"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Save Pin ({nextCode})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
