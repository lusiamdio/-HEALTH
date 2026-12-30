import React, { useState } from 'react';
import {
  Pill,
  Microscope,
  AlertTriangle,
  TrendingDown,
  X,
  Share2,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  QrCode,
  Camera,
  ShieldCheck,
  TrendingUp,
  Truck,
  Layers,
  Calendar,
  Building2,
  Wifi,
  WifiOff,
  Radio,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { CountryConfig, ConnectivityStatus, UserRole, PharmacyItem, LabTestSample } from '../types';
import {
  getPharmacyInventory,
  addPharmacyItem,
  getLabSpecimens,
  addLabSpecimen,
  validateLabSpecimen,
  subscribeToStore,
  resetToStandardRegistry,
} from '../data/clinicalDataStore';
import { sendSharedEvent } from '../data/realTimeClinicalExchange';
import { CounterfeitDrugScannerModal } from './CounterfeitDrugScannerModal';
import { LabSpecimenChainOfCustody } from './LabSpecimenChainOfCustody';
import { MedicationSeasonalDemandForecast } from './MedicationSeasonalDemandForecast';
import { MedicationExpirationDashboard } from './MedicationExpirationDashboard';

export type PharmacyLabTab =
  | 'pharmacy'
  | 'forecasting'
  | 'expiration'
  | 'laboratory'
  | 'coldchain'
  | 'benchmarks'
  | 'counterfeit'
  | 'referrals';

interface PharmacyLabViewProps {
  selectedCountry: CountryConfig;
  connectivityMode?: ConnectivityStatus;
  currentRole?: UserRole;
  isSuperAdmin?: boolean;
  activeTab?: PharmacyLabTab;
  onTabChange?: (tab: PharmacyLabTab) => void;
}

export const PharmacyLabView: React.FC<PharmacyLabViewProps> = ({
  selectedCountry,
  connectivityMode = 'online',
  currentRole = 'pharmacist',
  isSuperAdmin = false,
  activeTab: externalTab,
  onTabChange,
}) => {
  const isLabRole = currentRole === 'lab';
  const showPharmacyTabs = isSuperAdmin || currentRole === 'pharmacist';
  const showLabTabs = isSuperAdmin || currentRole === 'lab';
  const isTabPermitted = (tab: PharmacyLabTab): boolean => {
    if (isSuperAdmin) return true;
    if (currentRole === 'pharmacist') {
      return ['pharmacy', 'forecasting', 'expiration', 'counterfeit', 'referrals'].includes(tab);
    }
    if (currentRole === 'lab') {
      return ['laboratory', 'coldchain', 'benchmarks', 'referrals'].includes(tab);
    }
    return false;
  };
  const defaultTab: PharmacyLabTab = isLabRole ? 'laboratory' : 'pharmacy';
  const [internalTab, setInternalTab] = useState<PharmacyLabTab>(defaultTab);

  const requestedTab = externalTab !== undefined ? externalTab : internalTab;
  const activeTab: PharmacyLabTab = isTabPermitted(requestedTab) ? requestedTab : defaultTab;
  const setActiveTab = (tab: PharmacyLabTab) => {
    if (!isTabPermitted(tab)) return;
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const [medicines, setMedicines] = useState<PharmacyItem[]>(() => getPharmacyInventory());
  const [specimens, setSpecimens] = useState<LabTestSample[]>(() => getLabSpecimens());

  // Subscribe to operational store updates
  React.useEffect(() => {
    return subscribeToStore(() => {
      setMedicines(getPharmacyInventory());
      setSpecimens(getLabSpecimens());
    });
  }, []);

  React.useEffect(() => {
    if (!isTabPermitted(requestedTab)) {
      setInternalTab(defaultTab);
      onTabChange?.(defaultTab);
    }
  }, [currentRole, externalTab, isSuperAdmin]);
  const [labSearch, setLabSearch] = useState('');
  const [isScannerModalOpen, setIsScannerModalOpen] = useState(false);
  const [stockAlertDismissed, setStockAlertDismissed] = useState(false);
  const [criticalThreshold, setCriticalThreshold] = useState<number>(100);
  const [isSyncingAlerts, setIsSyncingAlerts] = useState<boolean>(false);
  const [alertSyncNotice, setAlertSyncNotice] = useState<string | null>(null);
  const [referralSentMap, setReferralSentMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('ihealth_referral_sent_map_v1');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [activeFacilityDetails, setActiveFacilityDetails] = useState<string | null>(null);

  // Filter medicines below defined threshold
  const criticalShortageItems = medicines.filter((m) => m.quantity <= criticalThreshold);

  // Broadcast critical stock alerts into the live cross-role clinical exchange
  const handleSyncAlerts = () => {
    setIsSyncingAlerts(true);
    const names = criticalShortageItems.slice(0, 4).map((i) => i.name).join(', ');
    sendSharedEvent({
      senderRole: currentRole === 'lab' ? 'lab' : 'pharmacist',
      senderName: currentRole === 'lab' ? 'Diagnostic Lab Operations' : 'Regional Pharmacy Desk',
      targetRole: 'government',
      category: 'clinical_alert',
      title: `Critical Stock Broadcast (${criticalShortageItems.length} items below ${criticalThreshold})`,
      content: names
        ? `Threshold breach for ${selectedCountry.name}: ${names}. Requesting regional FEFO rebalance.`
        : `All monitored stock items in ${selectedCountry.name} checked above threshold ${criticalThreshold}.`,
      priority: criticalShortageItems.length > 0 ? 'urgent' : 'routine',
    });
    window.setTimeout(() => {
      setIsSyncingAlerts(false);
      setAlertSyncNotice(
        `Broadcast dispatched to ${selectedCountry.name} Real-Time Clinical Exchange (${criticalShortageItems.length} shortage items).`
      );
      window.setTimeout(() => setAlertSyncNotice(null), 4000);
    }, 300);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Platform Header */}
      <div className="bg-[#071A2B] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${isLabRole ? 'bg-cyan-400' : 'bg-amber-400'}`} />
            <span className={`text-xs font-bold uppercase tracking-wider ${isLabRole ? 'text-cyan-300' : 'text-amber-300'}`}>
              {isLabRole ? 'Diagnostic Laboratory Hub' : 'Pharmacy & Cold-Chain Grid'} • {selectedCountry.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            {isLabRole ? 'Diagnostic Laboratory' : 'Pharmacy & Supplies'}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            {isLabRole
              ? 'Specimen accessioning, chain of custody, and multi-assay diagnostics.'
              : 'Stock monitoring, seasonal demand forecasting, expiration tracking, and serial verification.'}
          </p>
        </div>

        {/* Tab switches & Action */}
        {showPharmacyTabs && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsScannerModalOpen(true)}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition active:scale-95"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-200" />
              <span>Scan 2D Serial</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Tab Strip Navigation (Strictly scoped by role) */}
      <div className="flex overflow-x-auto pb-1 gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl text-xs font-bold shadow-md">
        {showPharmacyTabs && (
          <>
            <button
              onClick={() => setActiveTab('pharmacy')}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'pharmacy'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              <span>Medicine Stock</span>
            </button>

            <button
              onClick={() => setActiveTab('forecasting')}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'forecasting'
                  ? 'bg-[#00A88F] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-teal-300" />
              <span>Seasonal Demand Forecast</span>
            </button>

            <button
              onClick={() => setActiveTab('expiration')}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'expiration'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-rose-300" />
              <span>Batch Expiry & FEFO</span>
            </button>
          </>
        )}

        {showLabTabs && (
          <button
            onClick={() => setActiveTab('laboratory')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'laboratory'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Microscope className="w-3.5 h-3.5 text-cyan-300" />
            <span>Specimen Chain of Custody</span>
          </button>
        )}

        {showPharmacyTabs && (
          <button
            onClick={() => setActiveTab('counterfeit')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeTab === 'counterfeit'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
            <span>Counterfeit Sentinel</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('referrals')}
          className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeTab === 'referrals'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Share2 className="w-3.5 h-3.5 text-indigo-200" />
          <span>Referral Engine</span>
        </button>

        {showLabTabs && (
          <>
            <button
              onClick={() => setActiveTab('coldchain')}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                activeTab === 'coldchain'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-sky-200" />
              <span>Solar Cold Chain</span>
            </button>

            <button
              onClick={() => setActiveTab('benchmarks')}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                activeTab === 'benchmarks'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-200" />
              <span>PCR Benchmarks</span>
            </button>
          </>
        )}
      </div>

      {/* REAL-TIME CRITICAL STOCK ALERT BANNER (Pharmacy & Super Admin only) */}
      {showPharmacyTabs && !stockAlertDismissed && criticalShortageItems.length > 0 && (
        <div className="bg-gradient-to-r from-rose-950 via-rose-900 to-slate-900 border-2 border-rose-500 text-white p-4 sm:p-5 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500 text-white px-2 py-0.5 rounded">
                  Critical Stockout Emergency
                </span>
                <span className="text-[11px] text-rose-200 font-mono">
                  Threshold: &le;{criticalThreshold} units
                </span>
                <span className="flex items-center gap-1 text-[10px] bg-rose-800/80 px-2 py-0.5 rounded-full text-rose-100">
                  {connectivityMode === 'online' ? (
                    <>
                      <Wifi className="w-2.5 h-2.5 text-emerald-400" />
                      <span>Live Sync</span>
                    </>
                  ) : connectivityMode === 'low-bandwidth' ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-sky-400" />
                      <span>Low-Bandwidth Relay</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-2.5 h-2.5 text-amber-400" />
                      <span>Offline Queued</span>
                    </>
                  )}
                </span>
              </div>

              <h4 className="font-extrabold text-sm sm:text-base text-white">
                {criticalShortageItems.length} Essential Medications Below Safe Reserve Threshold
              </h4>
              <p className="text-xs text-rose-200 max-w-2xl leading-relaxed">
                {criticalShortageItems.map((m) => `${m.name} (${m.quantity} left)`).join(' • ')}.
                Immediate cross-depot reallocation or emergency shipment required.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('expiration')}
              className="px-3.5 py-2 bg-rose-700 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>FEFO Redistribution</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleSyncAlerts}
              disabled={isSyncingAlerts}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAlerts ? 'animate-spin' : ''}`} />
              <span>{isSyncingAlerts ? 'Broadcasting...' : 'Sync Regional Mesh'}</span>
            </button>

            <button
              onClick={() => setStockAlertDismissed(true)}
              className="p-2 text-rose-300 hover:text-white transition"
              title="Acknowledge & dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Alert sync confirmation toast */}
      {alertSyncNotice && (
        <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{alertSyncNotice}</span>
          </div>
          <button onClick={() => setAlertSyncNotice(null)} className="font-bold text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: MEDICINE SHORTAGE INTELLIGENCE */}
      {activeTab === 'pharmacy' && (
        <div className="space-y-6">
          {/* Top Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-rose-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-bold text-rose-700 uppercase tracking-wider">
                <span>Critical Shortages</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-3xl font-black text-rose-600 mt-2 font-mono">
                {criticalShortageItems.length}
              </p>
              <span className="text-[11px] text-rose-800 font-medium">Immediate procurement triggered</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-bold text-amber-700 uppercase tracking-wider">
                <span>Low Stock Watchlist</span>
                <TrendingDown className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-3xl font-black text-amber-600 mt-2 font-mono">42</p>
              <span className="text-[11px] text-amber-800 font-medium">&lt; 5 days buffer remaining</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700 uppercase tracking-wider">
                <span>Stable Inventory</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-3xl font-black text-emerald-600 mt-2 font-mono">318</p>
              <span className="text-[11px] text-emerald-800 font-medium">91% overall availability index</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-teal-200 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-bold text-teal-800 uppercase tracking-wider">
                <span>Predictive Forecasting</span>
                <TrendingUp className="w-4 h-4 text-[#00A88F]" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 mt-1">Short Rains Wave</p>
                <span className="text-[11px] text-slate-500">+45% malaria demand projected</span>
              </div>
              <button
                onClick={() => setActiveTab('forecasting')}
                className="mt-2 text-[11px] font-bold text-[#00A88F] hover:underline flex items-center gap-1"
              >
                <span>Open Recharts Model</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Quick-Access Deep Links to New Enhancements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => setActiveTab('forecasting')}
              className="p-5 rounded-2xl bg-gradient-to-r from-teal-900 to-[#071A2B] text-white border border-teal-600/40 shadow-sm cursor-pointer hover:shadow-md transition group flex items-center justify-between"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300 bg-teal-500/20 px-2 py-0.5 rounded">
                  Recharts Visualization
                </span>
                <h4 className="font-bold text-base text-white group-hover:text-teal-300 transition">
                  Historical Medication Usage & Seasonal Demand Trends
                </h4>
                <p className="text-xs text-slate-300 max-w-md">
                  18-month historical and AI predictive forecast models correlating rainfall and disease transmission patterns.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-teal-400 group-hover:translate-x-1 transition shrink-0" />
            </div>

            <div
              onClick={() => setActiveTab('expiration')}
              className="p-5 rounded-2xl bg-gradient-to-r from-rose-950 to-slate-900 text-white border border-rose-600/40 shadow-sm cursor-pointer hover:shadow-md transition group flex items-center justify-between"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded">
                  FEFO Waste Prevention
                </span>
                <h4 className="font-bold text-base text-white group-hover:text-rose-300 transition">
                  Medication Expiration & Batch Redistribution Dashboard
                </h4>
                <p className="text-xs text-slate-300 max-w-md">
                  Track real-time expiry dates and batch serials; 1-click dispatch to high-burn referral centers.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-rose-400 group-hover:translate-x-1 transition shrink-0" />
            </div>
          </div>

          {/* Detailed Medicine Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Essential Medicine National Stock Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Tracked across regional supply hubs and remote dispensaries
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">Alert threshold:</span>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  step="50"
                  value={criticalThreshold}
                  onChange={(e) => setCriticalThreshold(parseInt(e.target.value) || 0)}
                  className="w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono font-bold text-xs focus:outline-none focus:border-[#00A88F]"
                />
                <span className="text-slate-400 text-[11px]">units</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                    <th className="pb-3">Medicine & Formulation</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Stock Units</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Primary Supplier Hub</th>
                    <th className="pb-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medicines.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        <div className="max-w-sm mx-auto space-y-2">
                          <Pill className="w-8 h-8 text-slate-400 mx-auto" />
                          <p className="font-bold text-slate-800 text-sm">Pharmacy Stock Registry is Clear</p>
                          <p className="text-xs text-slate-500">
                            Zero batches in stock. Platform running in clean operational mode with mock records purged.
                          </p>
                          <div className="pt-2 flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => resetToStandardRegistry()}
                              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl"
                            >
                              Load Benchmark Stock
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    medicines.map((med) => {
                    const isBelowThreshold = med.quantity <= criticalThreshold;
                    return (
                      <tr
                        key={med.id}
                        className={`hover:bg-slate-50/80 transition ${
                          isBelowThreshold ? 'bg-rose-50/30' : ''
                        }`}
                      >
                        <td className="py-3.5 font-bold text-slate-900">
                          {med.name}
                          {med.prescriptionRequired && (
                            <span className="ml-1.5 text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              Rx
                            </span>
                          )}
                          {isBelowThreshold && (
                            <span className="ml-1.5 text-[9px] bg-rose-600 text-white px-1.5 py-0.5 rounded font-black uppercase">
                              Alert
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 text-slate-600">{med.category}</td>
                        <td className="py-3.5 font-mono font-bold text-slate-800">
                          {med.quantity.toLocaleString()} units
                        </td>
                        <td className="py-3.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              med.stockStatus === 'in-stock'
                                ? 'bg-emerald-100 text-emerald-800'
                                : med.stockStatus === 'low-stock'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {med.stockStatus.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 text-slate-600">{med.nearestPharmacy}</td>
                        <td className="py-3.5 text-right">
                          <button
                            onClick={() => setActiveTab('forecasting')}
                            className="px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-[#00A88F] hover:text-white rounded-lg text-xs font-semibold transition"
                          >
                            Forecast
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HISTORICAL USAGE TRENDS & SEASONAL FORECAST (RECHARTS) */}
      {activeTab === 'forecasting' && (
        <MedicationSeasonalDemandForecast selectedCountry={selectedCountry} />
      )}

      {/* TAB 3: BATCH EXPIRATION & FEFO REDISTRIBUTION DASHBOARD */}
      {activeTab === 'expiration' && (
        <MedicationExpirationDashboard selectedCountry={selectedCountry} />
      )}

      {/* TAB 4: LABORATORY PLATFORM & SPECIMEN CHAIN OF CUSTODY */}
      {activeTab === 'laboratory' && (
        <div className="space-y-6">
          {/* Enhanced Drag and Drop Chain of Custody System */}
          <LabSpecimenChainOfCustody selectedCountry={selectedCountry} />

          {/* LIMS Specimen Reference Log */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Legacy LIMS / HL7 FHIR Diagnostic Queue
                </h3>
                <p className="text-xs text-slate-500">
                  Automated laboratory accession numbers synchronized with patient electronic medical records
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                LOINC & SNOMED CT Mapped
              </span>
            </div>

            <div className="space-y-3">
              {specimens.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                  <Microscope className="w-8 h-8 text-slate-400 mx-auto" />
                  <h4 className="font-bold text-slate-800 text-sm">Laboratory Specimen Queue is Clear</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Zero diagnostic specimens currently accessioned. Real-time laboratory intake ready.
                  </p>
                  <div className="pt-2 flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => resetToStandardRegistry()}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl"
                    >
                      Load Benchmark Specimens
                    </button>
                  </div>
                </div>
              ) : (
                specimens.map((sample) => (
                <div
                  key={sample.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                    sample.status === 'critical'
                      ? 'bg-rose-50/60 border-rose-300'
                      : sample.status === 'processing'
                      ? 'bg-cyan-50/40 border-cyan-200'
                      : 'bg-slate-50/50 border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs bg-slate-200 text-slate-800 px-2 py-0.5 rounded">
                        {sample.id}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{sample.patientName}</h4>
                      <span className="text-xs text-slate-600 font-medium">• {sample.specimen} specimen</span>
                    </div>
                    <p className="text-xs font-medium text-slate-700">{sample.testType}</p>
                    {sample.result && (
                      <p
                        className={`text-xs font-semibold ${
                          sample.flag === 'critical' ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        Result: {sample.result}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                        sample.status === 'critical'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : sample.status === 'processing'
                          ? 'bg-cyan-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {sample.status}
                    </span>

                    {sample.status === 'processing' && (
                      <button
                        type="button"
                        onClick={() => setSpecimens(validateLabSpecimen(sample.id))}
                        className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
                      >
                        Validate Result
                      </button>
                    )}
                  </div>
                </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: COUNTERFEIT SENTINEL WORKSPACE */}
      {activeTab === 'counterfeit' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                    Africa CDC Falsified & Substandard Medicine Surveillance
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 font-['Manrope']">
                  Serialization Authentication & Spectroscopic Verification
                </h3>
                <p className="text-xs text-slate-600">
                  Direct API link to the National Medicine Regulatory Authority (NMRA) and GS1 Healthcare Data Pool
                </p>
              </div>

              <button
                onClick={() => setIsScannerModalOpen(true)}
                className="px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition active:scale-95 shrink-0"
              >
                <Camera className="w-4 h-4 text-amber-200" />
                <span>Open Optical Scanning Camera</span>
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Verified Batches Today</span>
                <p className="text-2xl font-black text-slate-900 font-mono">1,482</p>
                <span className="text-[10px] text-emerald-600 font-medium">99.1% authentication rate</span>
              </div>

              <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 space-y-1">
                <span className="text-xs text-rose-700 font-medium">Intercepted Counterfeits</span>
                <p className="text-2xl font-black text-rose-600 font-mono">14</p>
                <span className="text-[10px] text-rose-800 font-medium">Falsified packaging seized</span>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-1">
                <span className="text-xs text-amber-700 font-medium">Cold-Chain Excursions</span>
                <p className="text-2xl font-black text-amber-600 font-mono">3</p>
                <span className="text-[10px] text-amber-800 font-medium">Transit heat flag triggered</span>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-xs text-slate-500 font-medium">Average Verification Latency</span>
                <p className="text-2xl font-black text-[#00A88F] font-mono">1.2s</p>
                <span className="text-[10px] text-slate-500 font-medium">Sub-second spectroscopic AI</span>
              </div>
            </div>

            {/* Recent Serialization Audit Log */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Recent Serialization Interceptions & Audited Shipments
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                {[
                  {
                    batch: 'AL-99214-KE',
                    product: 'Coartem 20/120mg Dispersible',
                    facility: 'Kenyatta National Hospital Pharmacy',
                    result: 'GENUINE',
                    activeAssay: '99.8% Active API',
                    date: '12 mins ago',
                  },
                  {
                    batch: 'AMX-0041-FAKED',
                    product: 'Amoxicillin 500mg Capsules',
                    facility: 'Nairobi West Retail Dispensary',
                    result: 'COUNTERFEIT',
                    activeAssay: '4.2% API (Chalk filler)',
                    date: '38 mins ago',
                  },
                  {
                    batch: 'CEF-8812-DIVERT',
                    product: 'Ceftriaxone Sodium 1g Injection',
                    facility: 'Eldoret Regional Depot',
                    result: 'RECALLED',
                    activeAssay: 'Cold-chain excursion (38°C)',
                    date: '2 hours ago',
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{item.batch}</span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            item.result === 'GENUINE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.result === 'COUNTERFEIT'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.result}
                        </span>
                      </div>
                      <p className="text-slate-700 font-medium">{item.product}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.facility} • {item.date}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {item.activeAssay}
                      </span>
                      <button
                        onClick={() => setIsScannerModalOpen(true)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: REFERRAL ENGINE */}
      {activeTab === 'referrals' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-teal-100 text-teal-800 rounded">
              AI-Supported Facility Matching
            </span>
            <h3 className="text-base font-bold text-slate-900 font-['Manrope'] mt-1">
              Intelligent Regional Referral Matchmaker
            </h3>
            <p className="text-xs text-slate-600">
              Correlates specialty requirements, travel distance, equipment readiness, insurance compatibility, and bed availability.
            </p>
          </div>

          {/* Sample Referral Case */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-900">Active Referral Request: REF-2026-901</span>
              <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded font-bold">URGENT</span>
            </div>
            <p className="text-slate-700">
              Patient: <strong>Samuel Ochieng (46y)</strong> • Requires: <strong>Pulmonology & GeneXpert MDR-TB Isolation</strong>
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Top Matched Receiving Facilities:
            </h4>

            <div className="p-4 rounded-xl border-2 border-[#00A88F] bg-teal-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h5 className="font-bold text-slate-900 text-sm">
                    {selectedCountry.primaryHospital} (Referral Ward)
                  </h5>
                  <span className="text-[10px] font-bold bg-[#00A88F] text-white px-2 py-0.5 rounded">
                    98% Match
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Distance: <strong>12 km</strong> • Estimated Travel: <strong>32 minutes</strong> • Specialist On-Duty: <strong>Tomorrow 08:00</strong>
                </p>
                <p className="text-[11px] text-emerald-800 font-semibold">
                  Negative pressure isolation room available • Public insurance (NHIF/SHA) accepted
                </p>
              </div>

              <button
                type="button"
                disabled={Boolean(referralSentMap['primary'])}
                onClick={() => {
                  sendSharedEvent({
                    senderRole: currentRole === 'lab' ? 'lab' : 'pharmacist',
                    senderName: currentRole === 'lab' ? 'Diagnostic Lab Team' : 'Pharmacy Referral Desk',
                    targetRole: 'doctor',
                    category: 'referral',
                    title: `Urgent Pulmonology Referral: REF-2026-901 → ${selectedCountry.primaryHospital}`,
                    patientName: 'Samuel Ochieng (46y)',
                    content: 'Requires Pulmonology & GeneXpert MDR-TB Isolation. Negative pressure room matched (98%).',
                    priority: 'urgent',
                  });
                  setReferralSentMap((prev) => {
                    const next = { ...prev, primary: true };
                    try {
                      localStorage.setItem('ihealth_referral_sent_map_v1', JSON.stringify(next));
                    } catch {
                      // ignore
                    }
                    return next;
                  });
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 shadow transition flex items-center gap-1.5 ${
                  referralSentMap['primary']
                    ? 'bg-emerald-600 text-white cursor-default'
                    : 'bg-[#00A88F] hover:bg-[#008f7a] text-white active:scale-95 cursor-pointer'
                }`}
              >
                {referralSentMap['primary'] ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    <span>Transmitted to Ward (#REF-8841)</span>
                  </>
                ) : (
                  <span>Send Electronic Referral</span>
                )}
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h5 className="font-bold text-slate-900 text-sm">
                    St. Jude Sub-County Hospital
                  </h5>
                  <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                    84% Match
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Distance: <strong>18 km</strong> • Estimated Travel: <strong>48 minutes</strong>
                </p>
                <p className="text-[11px] text-slate-600">
                  General beds available; pulmonology specialist on consultation call.
                </p>
              </div>

              <button
                onClick={() => {
                  setActiveFacilityDetails(
                    activeFacilityDetails === 'st-jude' ? null : 'st-jude'
                  );
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-slate-600" />
                <span>{activeFacilityDetails === 'st-jude' ? 'Hide Facility Specs' : 'Review Facility Details'}</span>
              </button>
            </div>

            {/* Expanded Facility Details View */}
            {activeFacilityDetails === 'st-jude' && (
              <div className="p-4 bg-white border border-teal-200 rounded-xl space-y-3 animate-fade-in shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h6 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#00A88F]" />
                    <span>St. Jude Sub-County Hospital — Clinical Specs</span>
                  </h6>
                  <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                    Operational (Level 4 Facility)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Bed Status</span>
                    <strong className="text-slate-800">14 General • 2 Pediatric</strong>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Cold Chain Capacity</span>
                    <strong className="text-slate-800">2°C–8°C Certified Solar Vault</strong>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Emergency Line</span>
                    <strong className="text-teal-700">+254 20 790 1200</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: SOLAR COLD CHAIN TELEMETRY */}
      {activeTab === 'coldchain' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-['Manrope']">
                Solar Cold-Chain Storage Telemetry
              </h3>
              <p className="text-xs text-slate-600">
                Continuous reagent, vaccine, and specimen refrigeration monitoring across {selectedCountry.name} units.
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 font-semibold">
              Target range: 2.0°C – 8.0°C
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { unit: 'Vaccine Vault A-1', temp: '4.1°C', battery: '94%', status: 'Nominal', location: 'Central Lab Wing' },
              { unit: 'Reagent Freezer B-2', temp: '-18.6°C', battery: '88%', status: 'Nominal', location: 'Molecular PCR Bay' },
              { unit: 'Field Carrier C-4', temp: '6.8°C', battery: '61%', status: 'Monitor', location: 'Mobile Dispatch Route' },
            ].map((vault) => (
              <div key={vault.unit} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{vault.unit}</span>
                  <span className={vault.status === 'Nominal' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {vault.status}
                  </span>
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">{vault.temp}</p>
                <p className="text-[11px] text-slate-500">
                  {vault.location} · Solar reserve {vault.battery}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: PCR ASSAY TURNAROUND BENCHMARKS */}
      {activeTab === 'benchmarks' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-['Manrope']">
                Molecular Assay &amp; PCR Turnaround Benchmarks
              </h3>
              <p className="text-xs text-slate-600">
                Active specimen workload compared against target turnaround SLAs.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              {specimens.length} active {specimens.length === 1 ? 'specimen' : 'specimens'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Assay Panel</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Target SLA</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Observed Median</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">QC Concordance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {[
                  { assay: 'GeneXpert MTB/RIF', sla: '2.0 hrs', observed: '1.6 hrs', qc: '99.4%' },
                  { assay: 'Malaria Rapid / Microscopy', sla: '0.5 hrs', observed: '0.4 hrs', qc: '98.9%' },
                  { assay: 'HIV Viral Load PCR', sla: '24.0 hrs', observed: '19.2 hrs', qc: '99.7%' },
                  { assay: 'Comprehensive Metabolic Panel', sla: '4.0 hrs', observed: '3.1 hrs', qc: '99.2%' },
                ].map((row) => (
                  <tr key={row.assay} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-medium">{row.assay}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{row.sla}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700 font-semibold">{row.observed}</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-emerald-700">{row.qc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Counterfeit Scanner Modal */}
      <CounterfeitDrugScannerModal
        selectedCountry={selectedCountry}
        isOpen={isScannerModalOpen}
        onClose={() => setIsScannerModalOpen(false)}
      />
    </div>
  );
};
