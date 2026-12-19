import React, { useState, useEffect } from 'react';
import {
  Eye,
  Upload,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Ruler,
  Layers,
  Scan,
  AlertCircle,
  Share2,
  CheckCircle2,
  Clock,
  Send,
  FileText,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { ImagingScan, CountryConfig } from '../types';
import {
  getImagingScans,
  subscribeToStore,
  resetToStandardRegistry,
} from '../data/clinicalDataStore';
import { IMAGES } from '../assets/images';

interface RadiologyViewProps {
  selectedCountry: CountryConfig;
}

export const RadiologyView: React.FC<RadiologyViewProps> = ({ selectedCountry }) => {
  const [scans, setScans] = useState<ImagingScan[]>(() => getImagingScans());
  const [selectedScan, setSelectedScan] = useState<ImagingScan | null>(() => scans[0] || null);
  const [showAiOverlays, setShowAiOverlays] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isComparing, setIsComparing] = useState(false);
  const [showSpecialistModal, setShowSpecialistModal] = useState(false);
  const [specialistSubmitted, setSpecialistSubmitted] = useState(false);
  const [activeTab, setActiveTab] = useState<'viewer' | 'specialist-network'>('viewer');
  const [focusedFindingId, setFocusedFindingId] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToStore(() => {
      const nextScans = getImagingScans();
      setScans(nextScans);
      setSelectedScan((prev) => {
        if (!prev && nextScans.length > 0) return nextScans[0];
        if (prev && !nextScans.find((s) => s.id === prev.id)) return nextScans[0] || null;
        return prev;
      });
    });
  }, []);

  const handleSpecialistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSpecialistSubmitted(true);
    setTimeout(() => {
      setSpecialistSubmitted(false);
      setShowSpecialistModal(false);
    }, 2200);
  };

  if (showSpecialistModal) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Top navigation */}
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSpecialistModal(false)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-400" />
                <span>Back to Diagnostic Workstation</span>
              </button>
            </div>
            <span className="text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-800 px-2.5 py-1 rounded-full uppercase tracking-wider">
              Remote Specialist Network
            </span>
          </div>

          {/* Webpage Content */}
          <div className="bg-white rounded-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight font-['Manrope']">
                Request Specialist Tele-Review
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Escalate complex DICOM imaging findings to certified consultant radiologists across the Pan-African Grid
              </p>
            </div>

            <form onSubmit={handleSpecialistSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Case Type</label>
                  <input
                    type="text"
                    readOnly
                    value="Thoracic / Pulmonary Radiology"
                    className="w-full p-3 bg-slate-100 rounded-xl text-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority</label>
                  <input
                    type="text"
                    readOnly
                    value="URGENT (2-Hour SLA)"
                    className="w-full p-3 bg-rose-50 text-rose-800 font-bold rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Originating Facility</label>
                <input
                  type="text"
                  readOnly
                  value={`Turkana Frontier District Health Centre (${selectedCountry.name})`}
                  className="w-full p-3 bg-slate-100 rounded-xl text-slate-800 font-medium"
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl space-y-2">
                <span className="font-bold text-slate-900 block text-xs">Attachments Verified:</span>
                <div className="text-slate-600 space-y-1 text-xs">
                  <p>• High-resolution DICOM PA Chest scan</p>
                  <p>• Patient history (46yo male, progressive weight loss, cough 3w)</p>
                  <p>• Baseline vitals (Temp 38.2°C, SpO2 93%)</p>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Send className="w-4 h-4" />
                <span>Submit Case to Regional Radiologist Queue</span>
              </button>

              {specialistSubmitted && (
                <div className="p-3.5 bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                  <span>Case dispatched to on-call consultant radiologist (Dr. Chilufya, Lusaka). Response requested within 2 hours.</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Radiology Header */}
      <div className="bg-[#071A2B] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Computer-Aided Diagnostic Imaging • Pan-African Radiology Grid
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            Imaging AI & Tele-Specialist Workstation
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Trained on multi-center African clinical cohorts • Tuberculosis, Pneumonia, Obstetric Ultrasound, Mammography
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSpecialistModal(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition"
          >
            <Share2 className="w-4 h-4" />
            <span>Request Specialist Review (2h SLA)</span>
          </button>
        </div>
      </div>

      {/* If no scans exist, show empty state */}
      {!selectedScan ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-[#00A88F] flex items-center justify-center mx-auto shadow-2xs">
            <Scan className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-lg font-bold text-slate-900 font-['Manrope']">Radiology Imaging Registry is Clear</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Zero imaging studies currently queued. The platform is running clean with mock records purged.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => resetToStandardRegistry()}
              className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Load Benchmark Imaging Studies</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Select Scan & Modality Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center space-x-2 text-xs font-bold">
              <span className="text-slate-600">Active Study:</span>
              {scans.map((scan) => (
                <button
                  key={scan.id}
                  onClick={() => {
                    setSelectedScan(scan);
                    setIsComparing(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg border transition ${
                    selectedScan.id === scan.id
                      ? 'bg-[#071A2B] text-white border-[#071A2B]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {scan.modality} - {scan.patientName}
                </button>
              ))}
            </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => setShowAiOverlays(!showAiOverlays)}
            className={`px-3 py-1.5 rounded-lg font-bold border transition flex items-center gap-1.5 ${
              showAiOverlays
                ? 'bg-teal-50 text-teal-800 border-teal-300'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <Scan className="w-3.5 h-3.5 text-[#00A88F]" />
            <span>AI Regions: {showAiOverlays ? 'Visible' : 'Hidden'}</span>
          </button>

          <button
            onClick={() => setIsComparing(!isComparing)}
            className={`px-3 py-1.5 rounded-lg font-bold border transition ${
              isComparing
                ? 'bg-indigo-50 text-indigo-800 border-indigo-300'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {isComparing ? 'Close Comparison' : 'Compare Previous Scan'}
          </button>
        </div>
      </div>

      {/* Main Professional Viewer Canvas (Section 21) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Center: Medical Image Canvas (8 cols) */}
        <div className="lg:col-span-8 bg-black rounded-2xl border border-slate-800 overflow-hidden shadow-xl flex flex-col">
          {/* Viewer Toolbar */}
          <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 text-xs text-slate-300 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="font-mono text-teal-400 font-bold">{selectedScan.id}</span>
              <span>{selectedScan.patientName} ({selectedScan.patientAge}y)</span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">{selectedScan.modality} • {selectedScan.bodyPart}</span>
            </div>

            <div className="flex items-center space-x-2 text-slate-400">
              <button
                onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                className="p-1 hover:text-white"
                title="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono text-[11px] text-slate-300">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
                className="p-1 hover:text-white"
                title="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel(1)}
                className="p-1 hover:text-white text-[11px]"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Interactive DICOM Simulation Stage */}
          <div className="relative flex-1 min-h-[420px] max-h-[550px] bg-slate-950 flex items-center justify-center overflow-hidden p-4">
            <div
              className={`relative transition-transform duration-200 ${
                isComparing ? 'grid grid-cols-2 gap-4 w-full h-full' : ''
              }`}
              style={{ transform: isComparing ? 'none' : `scale(${zoomLevel})` }}
            >
              {/* Primary Current Scan */}
              <div className="relative rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center bg-black">
                <img
                  src={selectedScan.imageUrl}
                  alt={selectedScan.bodyPart}
                  referrerPolicy="no-referrer"
                  className="max-h-[460px] object-contain select-none"
                />

                {/* AI Detection Heatmap Bounding Boxes (Section 20 & 21) */}
                {showAiOverlays &&
                  selectedScan.findings.map((f) =>
                    f.box ? (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setFocusedFindingId(focusedFindingId === f.id ? null : f.id)
                        }
                        className={`absolute border-2 rounded-sm transition cursor-pointer text-left ${
                          focusedFindingId === f.id
                            ? 'ring-4 ring-cyan-400 border-white z-30 scale-[1.02]'
                            : ''
                        } ${
                          f.severity === 'high'
                            ? 'border-rose-500 bg-rose-500/20 hover:bg-rose-500/35'
                            : 'border-amber-400 bg-amber-400/20 hover:bg-amber-400/35'
                        }`}
                        style={{
                          left: `${f.box.x}%`,
                          top: `${f.box.y}%`,
                          width: `${f.box.w}%`,
                          height: `${f.box.h}%`,
                        }}
                        title={`Click to focus finding: ${f.label}`}
                      >
                        <span
                          className={`absolute -top-5 left-0 px-1.5 py-0.5 text-[9px] font-bold rounded text-white ${
                            f.severity === 'high' ? 'bg-rose-600' : 'bg-amber-600'
                          }`}
                        >
                          {f.label} ({f.confidence}%)
                        </span>
                      </button>
                    ) : null
                  )}

                <span className="absolute bottom-2 left-2 bg-black/70 text-slate-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  Study Date: {selectedScan.date}
                </span>
              </div>

              {/* Side-by-Side Prior Scan for comparison */}
              {isComparing && (
                <div className="relative rounded-lg overflow-hidden border border-slate-700 flex items-center justify-center bg-black">
                  <img
                    src={IMAGES.xrayChestScan}
                    alt="Prior scan"
                    referrerPolicy="no-referrer"
                    className="max-h-[460px] object-contain opacity-70"
                  />
                  <span className="absolute bottom-2 left-2 bg-black/80 text-amber-300 text-[10px] px-2 py-0.5 rounded font-mono">
                    Prior Study: March 12, 2026 (-6 Months)
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-950 px-4 py-2 border-t border-slate-800 text-[11px] text-slate-400 flex justify-between items-center">
            <span>Window/Level: Chest Lung Preset (W:1500 L:-600)</span>
            <span className="text-teal-400 font-mono">DICOM 3.0 / HL7 Interoperable</span>
          </div>
        </div>

        {/* Right: AI Analysis Complete & Specialist Escalation (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-[#00A88F]/10 text-[#00A88F] flex items-center justify-center font-bold">
                  <Scan className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    AI Analysis Complete
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Model: Pan-African ChestNet v3.1
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-base font-black text-slate-900 font-mono">
                  {selectedScan.overallConfidence}%
                </span>
                <p className="text-[10px] text-slate-600">Confidence</p>
              </div>
            </div>

            {/* Findings requiring review (Section 20) */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Findings Requiring Review:
              </h4>

              {selectedScan.findings.map((finding) => (
                <button
                  key={finding.id}
                  type="button"
                  onClick={() =>
                    setFocusedFindingId(
                      focusedFindingId === finding.id ? null : finding.id
                    )
                  }
                  className={`w-full text-left p-3.5 rounded-xl border text-xs space-y-1.5 transition cursor-pointer ${
                    focusedFindingId === finding.id
                      ? 'ring-2 ring-cyan-500 shadow-md scale-[1.01]'
                      : 'hover:shadow-xs'
                  } ${
                    finding.severity === 'high'
                      ? 'bg-rose-50/60 border-rose-200 hover:border-rose-400'
                      : 'bg-amber-50/60 border-amber-200 hover:border-amber-400'
                  }`}
                  title="Click to highlight on X-ray scan"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-900">{finding.label}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        finding.severity === 'high'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {finding.severity === 'high' ? 'High Attention' : 'Moderate'}
                    </span>
                  </div>

                  <p className="text-slate-600 leading-relaxed">
                    {finding.description}
                  </p>
                </button>
              ))}
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1 text-slate-700">
              <p className="font-bold text-slate-900">Radiologist Assessment Notes:</p>
              <p>{selectedScan.notes}</p>
            </div>

            {/* Action buttons */}
            <div className="space-y-2 pt-2">
              <button
                onClick={() => setShowSpecialistModal(true)}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow transition cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Escalate to Remote Radiologist (Tele-Review)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
