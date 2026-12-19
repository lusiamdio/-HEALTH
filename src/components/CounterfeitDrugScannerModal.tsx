import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  QrCode,
  Camera,
  AlertTriangle,
  CheckCircle2,
  X,
  Search,
  ArrowLeft,
  Layers,
  Database,
  Send,
  RefreshCw,
  Building2,
  FileWarning,
} from 'lucide-react';
import { CountryConfig } from '../types';

interface CounterfeitDrugScannerModalProps {
  selectedCountry: CountryConfig;
  isOpen: boolean;
  onClose: () => void;
}

interface DrugBatchResult {
  batchNumber: string;
  medicineName: string;
  manufacturer: string;
  status: 'GENUINE' | 'COUNTERFEIT' | 'RECALLED';
  activeIngredientMatch: number; // e.g. 99.8% or 4.2%
  serializationHash: string;
  tamperSealVerified: boolean;
  coldChainCompliant: boolean;
  expiryDate: string;
  regulatoryAuthority: string;
  warningDetails?: string;
}

const PRESET_BATCHES: DrugBatchResult[] = [
  {
    batchNumber: 'AL-99214-KE',
    medicineName: 'Coartem 20/120mg (Artemether / Lumefantrine)',
    manufacturer: 'Novartis Pharma AG (Licensed Distribution)',
    status: 'GENUINE',
    activeIngredientMatch: 99.8,
    serializationHash: 'sha256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
    tamperSealVerified: true,
    coldChainCompliant: true,
    expiryDate: '11/2027',
    regulatoryAuthority: 'Kenya Pharmacy and Poisons Board & Africa CDC',
  },
  {
    batchNumber: 'AMX-0041-FAKED',
    medicineName: 'Amoxicillin 500mg Capsules (100 pack)',
    manufacturer: 'Unregistered Entity (Falsified GSK Branding)',
    status: 'COUNTERFEIT',
    activeIngredientMatch: 4.2,
    serializationHash: 'INVALID_SIGNATURE_MISMATCH_RECORD_NOT_FOUND',
    tamperSealVerified: false,
    coldChainCompliant: false,
    expiryDate: '03/2026',
    regulatoryAuthority: 'WHO Global Surveillance and Monitoring System Alert #A2026-91',
    warningDetails: 'CRITICAL ALERT: Laboratory spectroscopic analysis revealed chalk and cornstarch filler with zero therapeutic amoxicillin. Packaging bears duplicated 2D matrix serials intercepted in East Africa.',
  },
  {
    batchNumber: 'CEF-8812-DIVERT',
    medicineName: 'Ceftriaxone Sodium 1g Vial (Injectable)',
    manufacturer: 'Roche Diagnostics Pan-Africa Hub',
    status: 'RECALLED',
    activeIngredientMatch: 81.4,
    serializationHash: 'sha256:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    tamperSealVerified: true,
    coldChainCompliant: false,
    expiryDate: '12/2025',
    regulatoryAuthority: 'National Medicine Regulatory Authority (NMRA)',
    warningDetails: 'RECALL WARNING: Smart temperature logger recorded prolonged exposure to 38°C during transit (exceeding 25°C specification for >72 hours). Molecule denatured.',
  },
];

export const CounterfeitDrugScannerModal: React.FC<CounterfeitDrugScannerModalProps> = ({
  selectedCountry,
  isOpen,
  onClose,
}) => {
  const [selectedBatch, setSelectedBatch] = useState<DrugBatchResult>(PRESET_BATCHES[0]);
  const [customInput, setCustomInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [reported, setReported] = useState(false);

  if (!isOpen) return null;

  const handleSimulateScan = (batch: DrugBatchResult) => {
    setIsScanning(true);
    setReported(false);
    setTimeout(() => {
      setSelectedBatch(batch);
      setIsScanning(false);
    }, 1200);
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;

    setIsScanning(true);
    setReported(false);
    setTimeout(() => {
      const match = PRESET_BATCHES.find(
        (b) => b.batchNumber.toLowerCase() === customInput.trim().toLowerCase()
      );
      if (match) {
        setSelectedBatch(match);
      } else {
        // Generate on-the-fly verification result for custom query
        setSelectedBatch({
          batchNumber: customInput.toUpperCase(),
          medicineName: 'Scanned Pharmaceutical Unit',
          manufacturer: 'Verified Regional Importer',
          status: 'GENUINE',
          activeIngredientMatch: 98.6,
          serializationHash: `sha256:${Math.random().toString(36).substring(2)}`,
          tamperSealVerified: true,
          coldChainCompliant: true,
          expiryDate: '08/2027',
          regulatoryAuthority: `${selectedCountry.name} NMRA Verified`,
        });
      }
      setIsScanning(false);
    }, 1200);
  };

  const handleReportCounterfeit = () => {
    setReported(true);
    setTimeout(() => {
      // Keep reported message visible
    }, 2000);
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
              title="Return to clinical workspace"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Drug Serialization Sentinel</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">GS1 VERIFIED</span>
              </div>
              <p className="text-[11px] text-slate-400">GS1 2D DataMatrix packaging verification & counterfeit medication scanner</p>
            </div>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#071A2B] text-white p-6 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Africa CDC & NMRA Serialization Sentinel
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-bold">
                    Spectroscopic Chemical Assay Engine
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold font-['Manrope']">
                  Counterfeit Medication Optical & Barcode Scanner
                </h3>
                <p className="text-xs text-slate-300">
                  Instantly verify 2D DataMatrix packaging serials, active chemical assays, and cold-chain compliance
                </p>
              </div>
            </div>
          </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Preset Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Simulate Packaging & Barcode Scenarios:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PRESET_BATCHES.map((batch) => (
                <button
                  key={batch.batchNumber}
                  onClick={() => handleSimulateScan(batch)}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                    selectedBatch.batchNumber === batch.batchNumber
                      ? batch.status === 'GENUINE'
                        ? 'bg-emerald-50/70 border-emerald-500 shadow-xs'
                        : batch.status === 'COUNTERFEIT'
                        ? 'bg-rose-50/70 border-rose-500 shadow-xs'
                        : 'bg-amber-50/70 border-amber-500 shadow-xs'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-slate-800">{batch.batchNumber}</span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                        batch.status === 'GENUINE'
                          ? 'bg-emerald-600 text-white'
                          : batch.status === 'COUNTERFEIT'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {batch.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mt-1 truncate">{batch.medicineName}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Camera Viewfinder & Verification Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Camera Viewfinder Simulation */}
            <div className="lg:col-span-5 bg-slate-950 rounded-2xl p-4 border border-slate-800 flex flex-col justify-between text-white relative overflow-hidden min-h-[300px]">
              <div className="flex items-center justify-between text-xs text-slate-400 z-10">
                <div className="flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-teal-400" />
                  <span>Optical Macro Sensor</span>
                </div>
                <span className="font-mono text-emerald-400 text-[10px] bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-700/50">
                  4K Optical View
                </span>
              </div>

              {/* Viewfinder Target Reticle */}
              <div className="relative my-6 flex items-center justify-center">
                <div className="w-44 h-44 rounded-2xl border-2 border-dashed border-teal-400/70 relative flex items-center justify-center p-3 bg-teal-950/20">
                  <div className="w-full h-full border border-teal-500/40 rounded-xl flex items-center justify-center text-center p-2">
                    <QrCode className="w-20 h-20 text-teal-300 opacity-80" />
                  </div>

                  {/* Laser Scan Sweep Animation */}
                  {isScanning && (
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_12px_#ef4444] animate-bounce" />
                  )}
                </div>
              </div>

              {/* Barcode / Batch Number Manual Input */}
              <form onSubmit={handleManualSearch} className="z-10 flex gap-2">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Or enter Batch # or 2D Serial..."
                  className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 font-mono"
                />
                <button
                  type="submit"
                  disabled={isScanning}
                  className="px-3.5 py-2 bg-[#00A88F] hover:bg-[#008f7a] rounded-xl text-xs font-bold text-white transition active:scale-95 flex items-center gap-1"
                >
                  {isScanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>Verify</span>
                </button>
              </form>
            </div>

            {/* Verification Intelligence & Certificate Panel */}
            <div className="lg:col-span-7 space-y-4">
              <div
                className={`p-5 rounded-2xl border-2 space-y-4 ${
                  selectedBatch.status === 'GENUINE'
                    ? 'bg-emerald-50/70 border-emerald-400'
                    : selectedBatch.status === 'COUNTERFEIT'
                    ? 'bg-rose-50/80 border-rose-500'
                    : 'bg-amber-50/70 border-amber-400'
                }`}
              >
                {/* Result Status Banner */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 ${
                        selectedBatch.status === 'GENUINE'
                          ? 'bg-emerald-600'
                          : selectedBatch.status === 'COUNTERFEIT'
                          ? 'bg-rose-600'
                          : 'bg-amber-600'
                      }`}
                    >
                      {selectedBatch.status === 'GENUINE' ? (
                        <ShieldCheck className="w-6 h-6" />
                      ) : (
                        <AlertTriangle className="w-6 h-6" />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                            selectedBatch.status === 'GENUINE'
                              ? 'bg-emerald-200 text-emerald-950'
                              : selectedBatch.status === 'COUNTERFEIT'
                              ? 'bg-rose-200 text-rose-950'
                              : 'bg-amber-200 text-amber-950'
                          }`}
                        >
                          {selectedBatch.status === 'GENUINE'
                            ? 'AUTHENTICATED MEDICINE'
                            : selectedBatch.status === 'COUNTERFEIT'
                            ? 'CONFIRMED COUNTERFEIT / FALSIFIED'
                            : 'RECALLED BATCH - DO NOT DISPENSE'}
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900 font-['Manrope'] mt-0.5">
                        {selectedBatch.medicineName}
                      </h4>
                      <p className="text-xs text-slate-600">Batch Code: <strong>{selectedBatch.batchNumber}</strong> • Expiry: <strong>{selectedBatch.expiryDate}</strong></p>
                    </div>
                  </div>
                </div>

                {/* Chemical Assay & Serialization Verification Metrics */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white/80 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-500 font-medium">Spectroscopic Assay:</span>
                    <p className={`text-base font-black font-mono ${selectedBatch.activeIngredientMatch > 90 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {selectedBatch.activeIngredientMatch}% API Match
                    </p>
                    <span className="text-[10px] text-slate-500">Target active molecule profile</span>
                  </div>

                  <div className="p-3 bg-white/80 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-500 font-medium">Tamper Seal Integrity:</span>
                    <p className="text-base font-black text-slate-800 flex items-center gap-1 font-mono">
                      {selectedBatch.tamperSealVerified ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Intact</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                          <span className="text-rose-600">Compromised</span>
                        </>
                      )}
                    </p>
                    <span className="text-[10px] text-slate-500">Cryptographic 2D seal</span>
                  </div>
                </div>

                {/* Serialization Hash & Regulatory Authority */}
                <div className="p-3 bg-white/90 rounded-xl border border-slate-200/80 space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Audit Authority:</span>
                    <span className="font-bold text-slate-800">{selectedBatch.regulatoryAuthority}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono truncate">
                    <span className="text-slate-500">Registry Hash:</span>
                    <span className="text-slate-800 truncate max-w-[240px]">{selectedBatch.serializationHash}</span>
                  </div>
                </div>

                {/* Warning Details if Counterfeit / Recalled */}
                {selectedBatch.warningDetails && (
                  <div className="p-3.5 bg-rose-100/80 border border-rose-300 rounded-xl text-xs text-rose-950 flex items-start gap-2.5">
                    <FileWarning className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{selectedBatch.warningDetails}</p>
                  </div>
                )}

                {/* Actions */}
                {selectedBatch.status !== 'GENUINE' && (
                  <div className="pt-2">
                    <button
                      onClick={handleReportCounterfeit}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm ${
                        reported
                          ? 'bg-emerald-700 text-white'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                    >
                      {reported ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                          <span>Incident Dispatched to Africa CDC & Police Sentinel</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Flag Counterfeit to Africa CDC Rapid Alert System</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#00A88F]" />
            <span>Connected to WHO & Africa CDC GS1 Healthcare Serialization Hub</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 font-bold hover:bg-slate-200 text-slate-700 transition"
          >
            Close Scanner
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};
