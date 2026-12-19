import React, { useState } from 'react';
import {
  Calendar,
  AlertTriangle,
  Clock,
  ArrowRight,
  Truck,
  CheckCircle2,
  RefreshCw,
  Search,
  Filter,
  ShieldAlert,
  Building2,
  Package,
  Layers,
  QrCode,
  DollarSign,
  Download,
  X,
  FileText,
  SlidersHorizontal,
  ChevronRight,
  Thermometer,
  ArrowLeft,
} from 'lucide-react';
import { CountryConfig, MedicationBatchItem } from '../types';

interface MedicationExpirationDashboardProps {
  selectedCountry: CountryConfig;
}

// Operational supply batch inventory anchored to verified local distribution cycles
const getInitialBatches = (country: CountryConfig): MedicationBatchItem[] => [
  {
    id: 'batch-01',
    batchNumber: 'BN-2024-AL99',
    medicineName: 'Artemether + Lumefantrine 20/120mg (Coartem)',
    category: 'Antimalarial',
    dosageForm: 'Dispersible Tablets (6x4 strip)',
    currentFacility: `${country.name === 'Kenya' ? 'Turkana North Sub-County Dispensary' : 'Northern Outpost Health Post'}`,
    facilityType: 'Rural Dispensary',
    stockUnits: 480,
    unitCostFormatted: `${country.currencySymbol} 180`,
    manufactureDate: 'Oct 15, 2024',
    expiryDate: '2026-10-14', // 21 days remaining!
    daysToExpiry: 21,
    storageCondition: 'Room Temp (<25°C)',
    status: 'critical',
    redistributionCandidate: true,
    burnRateAtFacilityPerDay: 4, // 4 * 21 = 84 units will be used, 396 units at risk of expiration!
    recommendedDestination: {
      facilityName: `${country.primaryHospital} (High-Volume Inpatient Ward)`,
      facilityType: 'Central Referral Hospital',
      burnRatePerDay: 48,
      salvageEfficiencyPercent: 100,
      distanceKm: 42,
    },
    isRedistributed: false,
  },
  {
    id: 'batch-02',
    batchNumber: 'BN-2024-OXY01',
    medicineName: 'Oxytocin 10 IU/mL Injection',
    category: 'Maternal Emergency',
    dosageForm: '1mL Glass Ampoules',
    currentFacility: 'Kibera District Outpost Clinic',
    facilityType: 'Community Clinic',
    stockUnits: 150,
    unitCostFormatted: `${country.currencySymbol} 320`,
    manufactureDate: 'Nov 02, 2024',
    expiryDate: '2026-10-20', // 27 days remaining!
    daysToExpiry: 27,
    storageCondition: 'Cold-Chain (2-8°C)',
    status: 'critical',
    redistributionCandidate: true,
    burnRateAtFacilityPerDay: 1, // 1 * 27 = 27 units used, 123 ampoules wasted unless moved!
    recommendedDestination: {
      facilityName: 'Pumwani Maternity Hospital Emergency Obstetric Unit',
      facilityType: 'Specialized Maternity Hub',
      burnRatePerDay: 35,
      salvageEfficiencyPercent: 100,
      distanceKm: 8.5,
    },
    isRedistributed: false,
  },
  {
    id: 'batch-03',
    batchNumber: 'BN-2025-AMX04',
    medicineName: 'Amoxicillin Trihydrate 500mg',
    category: 'Antibiotic',
    dosageForm: 'Capsules (10x10 blister)',
    currentFacility: 'Eldoret Peripheral Health Clinic',
    facilityType: 'Sub-County Hospital',
    stockUnits: 820,
    unitCostFormatted: `${country.currencySymbol} 250`,
    manufactureDate: 'Jan 10, 2025',
    expiryDate: '2026-11-15', // 53 days remaining!
    daysToExpiry: 53,
    storageCondition: 'Room Temp (<25°C)',
    status: 'warning',
    redistributionCandidate: true,
    burnRateAtFacilityPerDay: 6, // 6 * 53 = 318 used, 502 surplus units
    recommendedDestination: {
      facilityName: 'Moi Teaching and Referral Hospital Outpatient Pediatric Bay',
      facilityType: 'Teaching Hospital',
      burnRatePerDay: 38,
      salvageEfficiencyPercent: 98,
      distanceKm: 14,
    },
    isRedistributed: false,
  },
  {
    id: 'batch-04',
    batchNumber: 'BN-2025-INS12',
    medicineName: 'Human Regular Insulin 100 IU/mL',
    category: 'Endocrinology',
    dosageForm: '10mL Vial (Cold-Chain)',
    currentFacility: 'Garissa Riverine Medical Center',
    facilityType: 'Rural Dispensary',
    stockUnits: 65,
    unitCostFormatted: `${country.currencySymbol} 1,200`,
    manufactureDate: 'Feb 18, 2025',
    expiryDate: '2026-12-05', // 73 days remaining!
    daysToExpiry: 73,
    storageCondition: 'Cold-Chain (2-8°C)',
    status: 'warning',
    redistributionCandidate: true,
    burnRateAtFacilityPerDay: 0.5,
    recommendedDestination: {
      facilityName: `${country.primaryHospital} Endocrinology Center`,
      facilityType: 'Central Referral Hospital',
      burnRatePerDay: 12,
      salvageEfficiencyPercent: 100,
      distanceKm: 56,
    },
    isRedistributed: false,
  },
  {
    id: 'batch-05',
    batchNumber: 'BN-2025-CEF88',
    medicineName: 'Ceftriaxone Sodium 1g Injection',
    category: 'Antibiotic',
    dosageForm: 'Sterile Powder for Injection',
    currentFacility: 'Lodwar Zonal Care Depot',
    facilityType: 'Central Medical Store',
    stockUnits: 1400,
    unitCostFormatted: `${country.currencySymbol} 450`,
    manufactureDate: 'May 04, 2025',
    expiryDate: '2027-05-04', // 223 days remaining!
    daysToExpiry: 223,
    storageCondition: 'Room Temp (<25°C)',
    status: 'stable',
    redistributionCandidate: false,
    burnRateAtFacilityPerDay: 20,
    isRedistributed: false,
  },
  {
    id: 'batch-06',
    batchNumber: 'BN-2025-ORS55',
    medicineName: 'Oral Rehydration Salts (ORS + Zinc)',
    category: 'Child Health',
    dosageForm: 'Sachets (co-pack)',
    currentFacility: 'Nairobi Central Medical Stores',
    facilityType: 'Central Medical Store',
    stockUnits: 8500,
    unitCostFormatted: `${country.currencySymbol} 40`,
    manufactureDate: 'Jun 12, 2025',
    expiryDate: '2027-06-12', // 262 days remaining!
    daysToExpiry: 262,
    storageCondition: 'Room Temp (<25°C)',
    status: 'stable',
    redistributionCandidate: false,
    burnRateAtFacilityPerDay: 120,
    isRedistributed: false,
  },
  {
    id: 'batch-07',
    batchNumber: 'BN-2024-PEN03',
    medicineName: 'Pentavalent Vaccine (DTP-HepB-Hib)',
    category: 'Vaccine / Cold-Chain',
    dosageForm: 'Single-dose Vials',
    currentFacility: 'Marsabit Pastoralist Outpost Clinic',
    facilityType: 'Rural Dispensary',
    stockUnits: 90,
    unitCostFormatted: `${country.currencySymbol} 850`,
    manufactureDate: 'Oct 01, 2024',
    expiryDate: '2026-10-18', // 25 days remaining!
    daysToExpiry: 25,
    storageCondition: 'Cold-Chain (2-8°C)',
    status: 'critical',
    redistributionCandidate: true,
    burnRateAtFacilityPerDay: 1.2,
    recommendedDestination: {
      facilityName: 'Marsabit County Referral Hospital Pediatric Immunization Hub',
      facilityType: 'County Referral Hospital',
      burnRatePerDay: 15,
      salvageEfficiencyPercent: 100,
      distanceKm: 28,
    },
    isRedistributed: false,
  },
];

export const MedicationExpirationDashboard: React.FC<MedicationExpirationDashboardProps> = ({
  selectedCountry,
}) => {
  const [batches, setBatches] = useState<MedicationBatchItem[]>(() => getInitialBatches(selectedCountry));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'critical' | 'warning' | 'stable' | 'redistributed'>('all');
  const [storageFilter, setStorageFilter] = useState<string>('all');
  const [selectedBatchForTransfer, setSelectedBatchForTransfer] = useState<MedicationBatchItem | null>(null);
  const [transferManifestCreated, setTransferManifestCreated] = useState<string | null>(null);

  // Filtered batches
  const filteredBatches = batches.filter((b) => {
    const matchesSearch =
      b.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.currentFacility.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'redistributed'
        ? b.isRedistributed
        : b.status === statusFilter && !b.isRedistributed;

    const matchesStorage =
      storageFilter === 'all'
        ? true
        : storageFilter === 'cold-chain'
        ? b.storageCondition.includes('Cold-Chain')
        : !b.storageCondition.includes('Cold-Chain');

    return matchesSearch && matchesStatus && matchesStorage;
  });

  // Handle 1-Click Redistribution Dispatch
  const handleConfirmRedistribution = (batch: MedicationBatchItem) => {
    const manifestId = `TRX-${selectedCountry.code}-${Math.floor(10000 + Math.random() * 90000)}`;

    setBatches((prev) =>
      prev.map((item) =>
        item.id === batch.id
          ? {
              ...item,
              isRedistributed: true,
              transferManifestId: manifestId,
            }
          : item
      )
    );

    setTransferManifestCreated(
      `Redistribution dispatch confirmed for batch ${batch.batchNumber}. Consignment code: ${manifestId}. Cold-chain logistics tracking active.`
    );
    setSelectedBatchForTransfer(null);
  };

  // Metrics
  const criticalCount = batches.filter((b) => b.status === 'critical' && !b.isRedistributed).length;
  const warningCount = batches.filter((b) => b.status === 'warning' && !b.isRedistributed).length;
  const redistributedCount = batches.filter((b) => b.isRedistributed).length;
  const totalSalvageValue = batches
    .filter((b) => b.status === 'critical' && !b.isRedistributed)
    .reduce((sum, b) => {
      const atRiskUnits = Math.max(0, b.stockUnits - b.burnRateAtFacilityPerDay * b.daysToExpiry);
      return sum + atRiskUnits * (b.storageCondition.includes('Cold-Chain') ? 450 : 180);
    }, 0);

  if (selectedBatchForTransfer) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => setSelectedBatchForTransfer(null)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Expiration Dashboard</span>
            </button>
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Batch Transfer Dispatch
            </span>
          </div>

          <div className="bg-white rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#071A2B] text-white p-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                  Proactive Cross-Facility Redistribution
                </span>
                <h3 className="font-bold text-base sm:text-lg font-['Manrope']">
                  Dispatch Redistribution Order for {selectedBatchForTransfer.batchNumber}
                </h3>
              </div>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 border border-slate-200/80">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-base">
                    {selectedBatchForTransfer.medicineName}
                  </span>
                  <span className="font-mono font-bold bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full text-xs">
                    {selectedBatchForTransfer.daysToExpiry} Days Remaining
                  </span>
                </div>
                <p className="text-slate-600">
                  {selectedBatchForTransfer.dosageForm} • Total Consignment: <strong>{selectedBatchForTransfer.stockUnits} units</strong>
                </p>
              </div>

              {/* Origin vs Destination Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 bg-rose-50/40 rounded-2xl space-y-1.5 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase text-rose-800 tracking-wider">
                    Origin Low-Burn Facility
                  </span>
                  <p className="font-bold text-slate-900 text-xs truncate">
                    {selectedBatchForTransfer.currentFacility}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Burn rate: <strong>{selectedBatchForTransfer.burnRateAtFacilityPerDay} units/day</strong>
                  </p>
                  <span className="text-[10px] text-rose-700 font-bold block pt-1">
                    Risk: Will expire with ~{Math.round(Math.max(0, selectedBatchForTransfer.stockUnits - selectedBatchForTransfer.burnRateAtFacilityPerDay * selectedBatchForTransfer.daysToExpiry))} wasted units
                  </span>
                </div>

                <div className="p-4 bg-emerald-50/50 rounded-2xl space-y-1.5 border border-emerald-300">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 tracking-wider">
                    Target High-Burn Facility
                  </span>
                  <p className="font-bold text-slate-900 text-xs truncate">
                    {selectedBatchForTransfer.recommendedDestination?.facilityName}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Burn rate: <strong>{selectedBatchForTransfer.recommendedDestination?.burnRatePerDay} units/day</strong>
                  </p>
                  <span className="text-[10px] text-emerald-700 font-bold block pt-1">
                    100% consumed within {Math.ceil(selectedBatchForTransfer.stockUnits / (selectedBatchForTransfer.recommendedDestination?.burnRatePerDay || 1))} days
                  </span>
                </div>
              </div>

              {/* Transport Protocol */}
              <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  Approved Transit Modality
                </span>
                <p className="text-slate-800 font-medium text-xs">
                  Autonomous SkyHealth Drone Pod / Refrigerated Medical Van (ETA: 45 minutes)
                </p>
                <p className="text-[11px] text-slate-500">
                  Storage constraint: {selectedBatchForTransfer.storageCondition} • Tamper-sealed manifest auto-attached
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedBatchForTransfer(null)}
                  className="px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmRedistribution(selectedBatchForTransfer)}
                  className="px-5 py-2.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl font-bold shadow-md transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Authorize Emergency Dispatch</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & KPI Ribbon */}
      <div className="bg-gradient-to-r from-slate-900 via-[#071A2B] to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                FEFO Inventory Integrity & Waste Prevention Engine
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-['Manrope']">
              Medication Batch Expiration & Redistribution Dashboard
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Real-time countdown for serial batch numbers across {selectedCountry.name} dispensaries. Identifies impending expirations and triggers automated cross-facility transfers to high-consumption referral hospitals before waste occurs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs font-mono font-bold text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Surveillance Reference: Sep 2026</span>
            </span>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/50 p-3 rounded-xl border border-rose-500/40">
            <span className="text-rose-300 font-bold text-[11px] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              Critical Expiry (&lt; 30 Days)
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-rose-400">{criticalCount}</span>
              <span className="text-[10px] text-rose-200">Batches at risk</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-amber-500/40">
            <span className="text-amber-300 font-bold text-[11px] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Warning Window (30–90 Days)
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-amber-300">{warningCount}</span>
              <span className="text-[10px] text-slate-400">Targeted for FIFO</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-emerald-500/40">
            <span className="text-emerald-300 font-bold text-[11px] flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-emerald-400" />
              Redistributed Consignments
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-emerald-300">{redistributedCount}</span>
              <span className="text-[10px] text-emerald-400 font-semibold">100% Waste Averted</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Protected Capital Value</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black font-mono text-teal-300">
                {selectedCountry.currencySymbol} {totalSalvageValue.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notice Snackbar */}
      {transferManifestCreated && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-900 flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{transferManifestCreated}</span>
          </div>
          <button
            onClick={() => setTransferManifestCreated(null)}
            className="text-emerald-800 hover:text-emerald-950 font-bold p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search batch number (BN-...), medicine, or facility..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A88F] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-500 px-1">Shelf-Life:</span>
            {(['all', 'critical', 'warning', 'stable', 'redistributed'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                  statusFilter === s
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'critical' ? '< 30d' : s === 'warning' ? '30–90d' : s === 'stable' ? '> 90d' : s}
              </button>
            ))}
          </div>

          {/* Storage Condition */}
          <select
            value={storageFilter}
            onChange={(e) => setStorageFilter(e.target.value)}
            className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#00A88F]"
          >
            <option value="all">All Storage Types</option>
            <option value="cold-chain">Cold-Chain Only (2-8°C)</option>
            <option value="room-temp">Room Temperature (&lt;25°C)</option>
          </select>

          <span className="text-slate-400 text-[11px] font-medium hidden lg:inline">
            Showing {filteredBatches.length} of {batches.length}
          </span>
        </div>
      </div>

      {/* DETAILED BATCH EXPRIRATION & REDISTRIBUTION TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
              Monitored Medication Batches & FEFO Redistribution Candidates
            </h3>
            <p className="text-xs text-slate-500">
              Batches highlighted in red have a local burn rate lower than remaining shelf-life and require urgent salvage reallocation.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-500">
            WHO Good Distribution Practices (GDP)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider bg-slate-50/80">
                <th className="p-3">Batch Number & Medicine</th>
                <th className="p-3">Holding Facility</th>
                <th className="p-3 text-center">Remaining Units</th>
                <th className="p-3 text-center">Expiry Date & Countdown</th>
                <th className="p-3">Burn Rate Analysis</th>
                <th className="p-3 text-right">Redistribution Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    No medication batches match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => {
                  const isCritical = batch.status === 'critical' && !batch.isRedistributed;
                  const isWarning = batch.status === 'warning' && !batch.isRedistributed;
                  const projectedLocalConsumption = batch.burnRateAtFacilityPerDay * batch.daysToExpiry;
                  const projectedWastageUnits = Math.max(0, batch.stockUnits - projectedLocalConsumption);

                  return (
                    <tr
                      key={batch.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isCritical
                          ? 'bg-rose-50/30'
                          : isWarning
                          ? 'bg-amber-50/20'
                          : batch.isRedistributed
                          ? 'bg-emerald-50/30'
                          : ''
                      }`}
                    >
                      {/* Batch & Medicine Name */}
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                            {batch.batchNumber}
                          </span>
                          {batch.storageCondition.includes('Cold-Chain') && (
                            <span className="p-0.5 bg-sky-100 text-sky-800 rounded text-[9px] font-bold flex items-center gap-0.5">
                              <Thermometer className="w-2.5 h-2.5" />
                              2-8°C
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs mt-1">{batch.medicineName}</h4>
                        <span className="text-[10px] text-slate-500">{batch.dosageForm}</span>
                      </td>

                      {/* Holding Facility */}
                      <td className="p-3 text-slate-700">
                        <div className="font-medium text-xs text-slate-900">{batch.currentFacility}</div>
                        <span className="text-[10px] text-slate-500">{batch.facilityType}</span>
                      </td>

                      {/* Stock Units */}
                      <td className="p-3 text-center">
                        <span className="font-mono font-bold text-slate-900 text-xs">
                          {batch.stockUnits.toLocaleString()} units
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          ({batch.unitCostFormatted} / unit)
                        </span>
                      </td>

                      {/* Expiration Countdown */}
                      <td className="p-3 text-center">
                        <div className="font-mono font-semibold text-slate-800 text-[11px]">
                          {batch.expiryDate}
                        </div>
                        <span
                          className={`font-black text-[10px] uppercase px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            batch.isRedistributed
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : isCritical
                              ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                              : isWarning
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {batch.isRedistributed ? 'Redistributed' : `${batch.daysToExpiry} days left`}
                        </span>
                      </td>

                      {/* Burn Rate Analysis */}
                      <td className="p-3 text-slate-600">
                        <div className="text-[11px]">
                          Local burn: <strong>{batch.burnRateAtFacilityPerDay} units/day</strong>
                        </div>
                        {projectedWastageUnits > 0 && !batch.isRedistributed ? (
                          <div className="text-[10px] text-rose-700 font-bold flex items-center gap-1 mt-0.5">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>Waste risk: ~{Math.round(projectedWastageUnits)} units</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            Zero wastage projected
                          </div>
                        )}
                      </td>

                      {/* Redistribution Action */}
                      <td className="p-3 text-right">
                        {batch.isRedistributed ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>En Route</span>
                            </span>
                            <span className="text-[9px] font-mono text-slate-500 mt-0.5">
                              {batch.transferManifestId}
                            </span>
                          </div>
                        ) : batch.redistributionCandidate ? (
                          <button
                            onClick={() => setSelectedBatchForTransfer(batch)}
                            className="px-3 py-1.5 bg-[#071A2B] hover:bg-[#00A88F] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 ml-auto shadow-2xs active:scale-95"
                          >
                            <Truck className="w-3.5 h-3.5 text-amber-300" />
                            <span>Redistribute Batch</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium italic">
                            Optimal Storage
                          </span>
                        )}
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
  );
};
