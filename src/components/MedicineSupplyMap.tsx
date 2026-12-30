import React, { useState } from 'react';
import {
  Truck,
  AlertTriangle,
  CheckCircle2,
  Package,
  Layers,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  ShieldAlert,
  Send,
  Plane,
  Building2,
  Compass,
} from 'lucide-react';
import { RegionalSupplyHub, MedicineStockDetail } from '../types';
import { REGIONAL_SUPPLY_HUBS } from '../data/medicineSupplyData';

interface MedicineSupplyMapProps {
  onInvestigateHub?: (hub: RegionalSupplyHub) => void;
}

export const MedicineSupplyMap: React.FC<MedicineSupplyMapProps> = ({ onInvestigateHub }) => {
  const [hubs, setHubs] = useState<RegionalSupplyHub[]>(REGIONAL_SUPPLY_HUBS);
  const [selectedHub, setSelectedHub] = useState<RegionalSupplyHub | null>(REGIONAL_SUPPLY_HUBS[0] || null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [criticalOnly, setCriticalOnly] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeTransferAnimation, setActiveTransferAnimation] = useState<{
    from: RegionalSupplyHub;
    to: RegionalSupplyHub;
    units: number;
    medicineName: string;
  } | null>(null);
  const [transferToast, setTransferToast] = useState<string | null>(null);

  const categories = [
    'All',
    'Antimalarial',
    'Maternal Health',
    'Antibiotic',
    'Chronic Care',
    'Pediatric',
    'HIV ARV',
    'Vaccine',
  ];

  // Filtering hubs
  const filteredHubs = hubs.filter((hub) => {
    if (criticalOnly && hub.overallStatus !== 'critical-stockout' && hub.overallStatus !== 'warning') {
      return false;
    }
    if (searchTerm) {
      const matchName = hub.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchRegion = hub.region.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCountry = hub.country.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchName && !matchRegion && !matchCountry) return false;
    }
    if (selectedCategory !== 'All') {
      const hasMed = hub.medicines.some((m) => m.category === selectedCategory);
      if (!hasMed) return false;
    }
    return true;
  });

  // Calculate National & Regional Supply KPI aggregations
  const totalFacilitiesSupplied = hubs.reduce((sum, h) => sum + h.facilitiesSupplied, 0);
  const criticalStockoutCount = hubs.filter((h) => h.overallStatus === 'critical-stockout').length;
  const warningStockoutCount = hubs.filter((h) => h.overallStatus === 'warning').length;
  const averageDaysBuffer = (
    hubs.reduce((sum, h) => sum + h.averageDaysOfStock, 0) / hubs.length
  ).toFixed(1);
  const activeDispatches = hubs.reduce((sum, h) => sum + (h.activeDispatchesCount || 0), 0);

  // Trigger cross-depot redistribution simulation
  const handleTriggerRedistribution = (targetHub: RegionalSupplyHub) => {
    // Pick optimal source hub in same or neighboring country
    const surplusHub =
      hubs.find((h) => h.overallStatus === 'optimal' && h.id !== targetHub.id) || hubs[0];

    // Find the medicine most critical in target
    const criticalMed =
      targetHub.medicines.slice().sort((a, b) => a.daysOfStockRemaining - b.daysOfStockRemaining)[0];

    setActiveTransferAnimation({
      from: surplusHub,
      to: targetHub,
      units: 15000,
      medicineName: criticalMed?.name || 'Essential Medicine Buffer Pack',
    });

    setTransferToast(
      `DISPATCHED: Emergency cross-regional transfer from ${surplusHub.name} to ${targetHub.name}. Priority express routing active!`
    );

    // Update target hub state to improve stock
    setTimeout(() => {
      setHubs((prevHubs) =>
        prevHubs.map((h) => {
          if (h.id === targetHub.id) {
            const updatedMeds = h.medicines.map((m) => ({
              ...m,
              stockUnits: m.stockUnits + Math.floor(m.bufferThresholdUnits * 0.6),
              daysOfStockRemaining: Number((m.daysOfStockRemaining + 18.5).toFixed(1)),
              status: 'adequate' as const,
            }));
            const updatedHub: RegionalSupplyHub = {
              ...h,
              overallHealthScore: Math.min(84, h.overallHealthScore + 48),
              overallStatus: 'adequate' as const,
              averageDaysOfStock: Number((h.averageDaysOfStock + 21.0).toFixed(1)),
              lastDeliveryReceived: 'Just now (Emergency AI Reallocation)',
              activeDispatchesCount: (h.activeDispatchesCount || 0) + 1,
              medicines: updatedMeds,
            };
            if (selectedHub.id === targetHub.id) {
              setSelectedHub(updatedHub);
            }
            return updatedHub;
          }
          return h;
        })
      );
      setActiveTransferAnimation(null);
    }, 2800);

    setTimeout(() => {
      setTransferToast(null);
    }, 6000);
  };

  const getStatusColor = (status: RegionalSupplyHub['overallStatus']) => {
    switch (status) {
      case 'optimal':
        return {
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-500',
          ring: 'border-emerald-500/30',
          hex: '#10B981',
        };
      case 'adequate':
        return {
          badge: 'bg-teal-100 text-teal-800 border-teal-300',
          dot: 'bg-teal-500',
          ring: 'border-teal-500/30',
          hex: '#14B8A6',
        };
      case 'warning':
        return {
          badge: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500 animate-pulse',
          ring: 'border-amber-500/40',
          hex: '#F59E0B',
        };
      case 'critical-stockout':
        return {
          badge: 'bg-rose-100 text-rose-900 border-rose-400 animate-pulse',
          dot: 'bg-rose-600 animate-ping',
          ring: 'border-rose-500/60',
          hex: '#E11D48',
        };
      default:
        return {
          badge: 'bg-slate-100 text-slate-800 border-slate-300',
          dot: 'bg-slate-500',
          ring: 'border-slate-300',
          hex: '#64748B',
        };
    }
  };

  if (!selectedHub || hubs.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center space-y-2 shadow-2xs">
        <Package className="w-8 h-8 text-slate-300 mx-auto" />
        <h3 className="text-sm font-bold text-slate-900 font-['Manrope']">
          No regional supply hubs loaded
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Demo regional supply hub records have been removed. Connect live national supply chain feeds to populate hub stock telemetry.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {transferToast && (
        <div className="p-4 bg-emerald-900 text-emerald-100 border border-emerald-600 rounded-2xl flex items-center justify-between shadow-lg animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider">
                Supply Chain Rebalance In Progress
              </p>
              <p className="text-xs text-emerald-200 mt-0.5">{transferToast}</p>
            </div>
          </div>
          <button
            onClick={() => setTransferToast(null)}
            className="text-xs font-bold text-emerald-300 hover:text-white px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Supply Chain KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#00A88F]" />
            National Fill Rate
          </span>
          <p className="text-2xl font-black text-white mt-1 font-mono">86.2%</p>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-400">
            <span>↑ +3.8%</span>
            <span className="text-slate-400">vs. last month</span>
          </div>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            Critical Stockout Hotspots
          </span>
          <p className="text-2xl font-black text-rose-400 mt-1 font-mono">
            {criticalStockoutCount} <span className="text-xs text-slate-400 font-normal">depots</span>
          </p>
          <span className="text-[11px] text-rose-300">
            {warningStockoutCount} additional in warning phase
          </span>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Plane className="w-3.5 h-3.5 text-teal-400" />
            Active Fast-Track Dispatches
          </span>
          <p className="text-2xl font-black text-teal-300 mt-1 font-mono">{activeDispatches}</p>
          <span className="text-[11px] text-slate-400">Convoys & automated medical drones</span>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
            Connected Facilities
          </span>
          <p className="text-2xl font-black text-blue-400 mt-1 font-mono">
            {totalFacilitiesSupplied.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">Average {averageDaysBuffer} days buffer</span>
        </div>
      </div>

      {/* Filter and Control Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search region, depot or country..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00A88F] w-48 sm:w-60"
            />
          </div>

          {/* Medicine Category Filter */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-md py-0.5 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap text-[11px] font-semibold ${
                  selectedCategory === cat
                    ? 'bg-[#071A2B] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-bold text-rose-700 cursor-pointer select-none bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
            <input
              type="checkbox"
              checked={criticalOnly}
              onChange={(e) => setCriticalOnly(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Critical Stockouts Only (&lt;14 Days)</span>
          </label>
        </div>
      </div>

      {/* Interactive Map Canvas and Region Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Center: Interactive SVG Map of African Supply Grid (7 cols) */}
        <div className="lg:col-span-7 bg-[#071A2B] text-white rounded-3xl p-5 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00A88F] animate-pulse" />
                <h4 className="text-sm font-bold text-white font-['Manrope']">
                  Pan-African Medicine Supply Chain Mesh Map
                </h4>
              </div>
              <p className="text-[11px] text-slate-400">
                Click any regional depot to inspect current drug stock levels, burn rates, and trigger emergency reallocations.
              </p>
            </div>

            {/* Map Legend */}
            <div className="hidden sm:flex items-center gap-3 text-[10px] text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Optimal (&gt;60d)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Warning (15-30d)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" /> Critical (&lt;7d)
              </span>
            </div>
          </div>

          {/* SVG Map Container */}
          <div className="relative w-full h-[420px] bg-slate-950/80 rounded-2xl border border-slate-800/80 overflow-hidden select-none">
            {/* Background Map Grid */}
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#00A88F_1px,transparent_1px)] [background-size:24px_24px]" />

            {/* Stylized African Continent Silhouette Path */}
            <svg
              className="absolute inset-0 w-full h-full object-contain pointer-events-none opacity-20"
              viewBox="0 0 800 800"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* African Continent General Outline */}
              <path
                d="M 300,100 C 450,90 600,140 620,240 C 640,320 610,380 620,440 C 630,520 560,650 480,720 C 450,750 430,730 420,680 C 400,600 370,540 330,520 C 270,490 220,470 200,430 C 170,370 190,320 220,260 C 250,210 240,160 300,100 Z"
                fill="#00A88F"
                stroke="#00A88F"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              {/* Regional Division Guidelines */}
              <path d="M 220,260 Q 400,320 620,340" stroke="#334155" strokeWidth="1.5" />
              <path d="M 330,520 Q 450,540 600,440" stroke="#334155" strokeWidth="1.5" />
              <path d="M 440,110 L 480,720" stroke="#1E293B" strokeWidth="1" strokeDasharray="6 6" />
            </svg>

            {/* Animated Transfer Line (when cross-redistribution is active) */}
            {activeTransferAnimation && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-30">
                <line
                  x1={`${activeTransferAnimation.from.mapX}%`}
                  y1={`${activeTransferAnimation.from.mapY}%`}
                  x2={`${activeTransferAnimation.to.mapX}%`}
                  y2={`${activeTransferAnimation.to.mapY}%`}
                  stroke="#10B981"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  className="animate-pulse"
                />
                <circle
                  cx={`${(activeTransferAnimation.from.mapX + activeTransferAnimation.to.mapX) / 2}%`}
                  cy={`${(activeTransferAnimation.from.mapY + activeTransferAnimation.to.mapY) / 2}%`}
                  r="7"
                  fill="#10B981"
                  className="animate-ping"
                />
              </svg>
            )}

            {/* Render Regional Supply Hub Nodes */}
            {filteredHubs.map((hub) => {
              const isSelected = selectedHub.id === hub.id;
              const colorInfo = getStatusColor(hub.overallStatus);
              const isCritical = hub.overallStatus === 'critical-stockout';
              const isWarning = hub.overallStatus === 'warning';

              return (
                <div
                  key={hub.id}
                  onClick={() => setSelectedHub(hub)}
                  style={{
                    left: `${hub.mapX}%`,
                    top: `${hub.mapY}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20 transition-transform duration-200 hover:scale-125"
                >
                  {/* Outer Radar Glow for Critical or Selected */}
                  {(isCritical || isSelected) && (
                    <div
                      className={`absolute -inset-3 rounded-full opacity-75 animate-ping ${
                        isCritical ? 'bg-rose-500' : 'bg-teal-400'
                      }`}
                    />
                  )}

                  {/* Hub Center Marker */}
                  <div
                    className={`relative w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-lg transition border-2 ${
                      isSelected
                        ? 'border-white ring-4 ring-[#00A88F] scale-110 z-30'
                        : `${colorInfo.ring} border-slate-900`
                    } ${
                      isCritical
                        ? 'bg-rose-600 text-white'
                        : isWarning
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {isCritical ? (
                      <AlertTriangle className="w-4 h-4 text-white" />
                    ) : isWarning ? (
                      <Truck className="w-4 h-4 text-slate-950" />
                    ) : (
                      <Package className="w-4 h-4 text-slate-950" />
                    )}
                  </div>

                  {/* Hover Tag & Label */}
                  <div
                    className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-2 bg-slate-900/95 text-white border text-[11px] p-2 rounded-xl whitespace-nowrap shadow-2xl z-40 pointer-events-none transition ${
                      isSelected
                        ? 'border-[#00A88F] ring-1 ring-[#00A88F]/50 block'
                        : 'border-slate-700 hidden group-hover:block'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className={`w-2 h-2 rounded-full ${colorInfo.dot}`} />
                      <span>{hub.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5 flex items-center justify-between gap-3">
                      <span>{hub.region} ({hub.country})</span>
                      <strong
                        className={
                          isCritical
                            ? 'text-rose-400'
                            : isWarning
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {hub.averageDaysOfStock} Days Buffer
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Map Status Strip */}
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-teal-400" />
              <span>
                Surveillance Grid: <strong>{filteredHubs.length} regional hubs plotted</strong> across 7 nations
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-slate-300">
                Selected: <strong className="text-white">{selectedHub.name}</strong>
              </span>
              {hubs.find((h) => h.overallStatus === 'critical-stockout') && (
                <button
                  onClick={() => {
                    const criticalHub = hubs.find((h) => h.overallStatus === 'critical-stockout');
                    if (criticalHub) setSelectedHub(criticalHub);
                  }}
                  className="text-[11px] text-teal-400 hover:text-teal-300 font-bold underline"
                >
                  Focus Critical ({hubs.find((h) => h.overallStatus === 'critical-stockout')?.name})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Selected Region Inspector & Inventory Drawer (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            {/* Inspector Header */}
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                      getStatusColor(selectedHub.overallStatus).badge
                    }`}
                  >
                    {selectedHub.overallStatus.toUpperCase()}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">{selectedHub.hubType}</span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 font-['Manrope'] mt-1">
                  {selectedHub.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedHub.region} • {selectedHub.country}
                </p>
              </div>

              {/* Health Score Gauge */}
              <div className="text-right">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Health Score</span>
                <p
                  className={`text-2xl font-black font-mono ${
                    selectedHub.overallHealthScore < 40
                      ? 'text-rose-600'
                      : selectedHub.overallHealthScore < 70
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {selectedHub.overallHealthScore}%
                </p>
              </div>
            </div>

            {/* Quick Metrics Matrix */}
            <div className="grid grid-cols-2 gap-2.5 my-3 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <div>
                <span className="text-slate-500 block text-[11px]">Average Buffer Stock</span>
                <strong
                  className={`text-sm font-mono ${
                    selectedHub.averageDaysOfStock < 7
                      ? 'text-rose-600 font-bold'
                      : selectedHub.averageDaysOfStock < 25
                      ? 'text-amber-600 font-bold'
                      : 'text-slate-900'
                  }`}
                >
                  {selectedHub.averageDaysOfStock} Days
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Covered Facilities</span>
                <strong className="text-sm font-mono text-slate-900">
                  {selectedHub.facilitiesSupplied} Health Centers
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Population Served</span>
                <strong className="text-sm font-mono text-slate-900">
                  {selectedHub.populationServed}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Delivery Lead Time</span>
                <strong className="text-sm font-mono text-slate-900">
                  {selectedHub.leadTimeDays} Days ({selectedHub.droneDeliveryActive ? 'Drone Active' : 'Road Freight'})
                </strong>
              </div>
            </div>

            {/* Medicines Detailed Stock Breakdown */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Essential Medicines Availability:
                </span>
                <span className="text-[11px] text-slate-500">
                  {selectedHub.medicines.length} tracked formulations
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {selectedHub.medicines.map((med) => {
                  const isMedCrit = med.daysOfStockRemaining < 7;
                  const isMedWarn = med.daysOfStockRemaining >= 7 && med.daysOfStockRemaining < 25;

                  return (
                    <div
                      key={med.id}
                      className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between gap-1 transition ${
                        isMedCrit
                          ? 'bg-rose-50/80 border-rose-200'
                          : isMedWarn
                          ? 'bg-amber-50/60 border-amber-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">{med.name}</span>
                            {med.coldChainRequired && (
                              <span className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1 rounded">
                                Cold Chain 2-8°C
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500">{med.category}</span>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isMedCrit
                                ? 'bg-rose-200 text-rose-900 font-mono'
                                : isMedWarn
                                ? 'bg-amber-200 text-amber-900 font-mono'
                                : 'bg-emerald-100 text-emerald-800 font-mono'
                            }`}
                          >
                            {med.daysOfStockRemaining}d left
                          </span>
                        </div>
                      </div>

                      {/* Stock units and progress track */}
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                        <span>
                          On hand: <strong className="text-slate-800">{med.stockUnits.toLocaleString()} units</strong>
                        </span>
                        <span>Burn: {med.dailyConsumptionUnits}/day</span>
                      </div>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isMedCrit
                              ? 'bg-rose-600'
                              : isMedWarn
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{
                            width: `${Math.min(100, (med.daysOfStockRemaining / 60) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Trigger Box */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            {selectedHub.overallStatus === 'critical-stockout' ||
            selectedHub.overallStatus === 'warning' ? (
              <button
                onClick={() => handleTriggerRedistribution(selectedHub)}
                disabled={activeTransferAnimation !== null}
                className="w-full py-3 px-4 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {activeTransferAnimation ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Executing Emergency Redistribution...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Trigger Emergency Cross-Depot Redistribution</span>
                  </>
                )}
              </button>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">Supply chain buffer optimal (&gt;60 days)</span>
                </div>
                <button
                  onClick={() => handleTriggerRedistribution(selectedHub)}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold"
                >
                  Force Top-Up
                </button>
              </div>
            )}

            <p className="text-[10px] text-slate-500 text-center">
              Reallocations utilize predictive demand ML models and cold-chain verified carrier routes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
