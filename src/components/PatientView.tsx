import React, { useState } from 'react';
import {
  Heart,
  Calendar,
  Pill,
  FileText,
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Compass,
  Shield,
  Eye,
  Clock,
  Search,
  MapPin,
  Share2,
  Phone,
  Video,
  Smartphone,
  Info,
  Fingerprint,
  Lock,
  Unlock,
  ShieldCheck,
  KeyRound,
  FileCode,
  Droplets,
  Wind,
  ArrowLeft,
  X,
} from 'lucide-react';
import { PatientRecord, CountryConfig, HealthTimelineEvent } from '../types';
import { PHARMACY_MEDICINES } from '../data/mockData';
import { BiometricAuthModal } from './BiometricAuthModal';
import { VitalsHistoryChart } from './VitalsHistoryChart';
import { FhirR4ExportModal } from './FhirR4ExportModal';
import { PatientDashboard } from './PatientDashboard';
import { useIsMobileOrTablet } from '../utils/device';

export type PatientSubTab = 'dashboard' | 'overview' | 'timeline' | 'medicines' | 'wearable' | 'consent';

interface PatientViewProps {
  patient: PatientRecord;
  selectedCountry: CountryConfig;
  onOpenAiNavigator: () => void;
  onOpenEmergency: () => void;
  onSelectDoctorRole?: () => void;
  activeToolTrigger?: string | null;
  activeSubTab?: PatientSubTab;
  onSubTabChange?: (tab: PatientSubTab) => void;
}

export const PatientView: React.FC<PatientViewProps> = ({
  patient,
  selectedCountry,
  onOpenAiNavigator,
  onOpenEmergency,
  onSelectDoctorRole,
  activeToolTrigger,
  activeSubTab: externalSubTab,
  onSubTabChange,
}) => {
  const [selectedTimelineEvent, setSelectedTimelineEvent] = useState<HealthTimelineEvent | null>(null);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [medicineSearch, setMedicineSearch] = useState('');
  const [reservedMedicines, setReservedMedicines] = useState<string[]>([]);
  const [showHealthAlert, setShowHealthAlert] = useState(false);
  const [consentSettings, setConsentSettings] = useState(patient.dataConsent);
  const [internalSubTab, setInternalSubTab] = useState<PatientSubTab>('dashboard');

  const activeSubTab = externalSubTab !== undefined ? externalSubTab : internalSubTab;
  const setActiveSubTab = (tab: PatientSubTab) => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  };

  // FHIR R4 Export State
  const [isFhirExportModalOpen, setIsFhirExportModalOpen] = useState<boolean>(false);

  React.useEffect(() => {
    if (activeToolTrigger === 'tool-fhir-export') {
      setIsFhirExportModalOpen(true);
    } else if (activeToolTrigger === 'tool-consent-gate') {
      setActiveSubTab('consent');
    } else if (activeToolTrigger === 'tool-vitals-logger') {
      setActiveSubTab('wearable');
    } else if (activeToolTrigger === 'tool-wallet' || activeToolTrigger === 'tool-biometric-pay') {
      setActiveSubTab('dashboard');
    }
  }, [activeToolTrigger]);

  // Biometric Security State for Longitudinal Health Records (mobile & tablet only)
  const isMobileOrTablet = useIsMobileOrTablet();
  const [isBiometricAuthenticated, setIsBiometricAuthenticated] = useState<boolean>(false);
  const [isBiometricModalOpen, setIsBiometricModalOpen] = useState<boolean>(false);
  const [biometricAuthSuccessMsg, setBiometricAuthSuccessMsg] = useState<string | null>(null);

  const filteredMedicines = PHARMACY_MEDICINES.filter((m) =>
    m.name.toLowerCase().includes(medicineSearch.toLowerCase()) ||
    m.category.toLowerCase().includes(medicineSearch.toLowerCase())
  );

  const toggleReservation = (id: string) => {
    if (reservedMedicines.includes(id)) {
      setReservedMedicines(reservedMedicines.filter((i) => i !== id));
    } else {
      setReservedMedicines([...reservedMedicines, id]);
    }
  };

  if (selectedTimelineEvent) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => setSelectedTimelineEvent(null)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Timeline</span>
            </button>
            <span className="text-xs font-mono font-bold text-teal-300">
              {selectedTimelineEvent.date}
            </span>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
            <div>
              <span className="text-xs font-mono font-bold text-[#00A88F] uppercase tracking-wider block mb-1">
                Clinical Encounter Record
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-['Manrope']">
                {selectedTimelineEvent.title}
              </h2>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl text-xs space-y-3 text-slate-700">
              <p><strong className="text-slate-900">Facility:</strong> {selectedTimelineEvent.facility}</p>
              <p><strong className="text-slate-900">Provider:</strong> {selectedTimelineEvent.provider}</p>
              <p><strong className="text-slate-900">Encounter Summary:</strong> {selectedTimelineEvent.summary}</p>
              {selectedTimelineEvent.evidenceId && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[11px] text-slate-500 font-semibold block mb-0.5">Digital Signature / Evidence ID:</span>
                  <p className="font-mono text-xs text-teal-800 break-all bg-teal-50 p-2.5 rounded-xl border border-teal-200">
                    {selectedTimelineEvent.evidenceId}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedTimelineEvent(null)}
              className="w-full py-3 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer transition active:scale-98"
            >
              Done & Return
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showEvidenceModal) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => setShowEvidenceModal(false)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Health Profile</span>
            </button>
            <span className="text-xs font-bold text-teal-300 uppercase tracking-wider">
              Cryptographic Audit
            </span>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-['Manrope']">
                AI Summary Evidence Provenance
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Every inference produced by the !health platform links directly to cryptographically authenticated source records:
              </p>
            </div>

            <div className="space-y-3">
              {patient.aiSummary.evidence.map((ev, idx) => (
                <div key={idx} className="p-4 bg-teal-50 rounded-xl text-xs font-mono text-teal-900 flex items-center justify-between">
                  <span>Record: {ev}</span>
                  <span className="font-bold text-[#00A88F] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowEvidenceModal(false)}
              className="w-full py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold cursor-pointer transition active:scale-98"
            >
              Close & Return
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Patient Feature Sub-Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs font-bold overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveSubTab('dashboard')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'dashboard'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-teal-400" />
          <span>Dashboard & Wallet</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'overview'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-teal-400" />
          <span>Health Profile</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('timeline')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'timeline'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-teal-400" />
          <span>Timeline</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('medicines')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'medicines'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Pill className="w-3.5 h-3.5 text-amber-400" />
          <span>Pharmacy & Refills</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('wearable')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'wearable'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
          <span>Wearables</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('consent')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeSubTab === 'consent'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-3.5 h-3.5 text-purple-400" />
          <span>Data Consent</span>
        </button>
      </div>

      {/* TAB CONTENT 0: DASHBOARD (PERSONAL HEALTH SPACE) */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Patient Personal Health Space Banner */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Personal Health Space • {selectedCountry.name}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#071A2B] font-['Manrope'] mt-1">
                Good morning, {patient.name}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                National Health ID: <span className="font-mono font-semibold text-slate-800">{patient.nationalHealthId}</span> • Registered at Kibera Health Hub
              </p>
            </div>

            {/* Action button cluster */}
            <div className="flex flex-wrap items-center gap-2">
              {isMobileOrTablet && (
                <button
                  type="button"
                  onClick={() => {
                    if (isBiometricAuthenticated) {
                      setIsBiometricAuthenticated(false);
                      setBiometricAuthSuccessMsg(null);
                    } else {
                      setIsBiometricModalOpen(true);
                    }
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    isBiometricAuthenticated
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  title="Biometric Authentication for Longitudinal Health Records"
                >
                  {isBiometricAuthenticated ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Biometric Active</span>
                    </>
                  ) : (
                    <>
                      <Fingerprint className="w-3.5 h-3.5 text-[#00A88F]" />
                      <span>Verify Biometrics</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFhirExportModalOpen(true)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-300 transition active:scale-95 cursor-pointer"
                title="Export standardized cross-border HL7 FHIR R4 Bundle"
              >
                <FileCode className="w-3.5 h-3.5 text-[#00A88F]" />
                <span>Export FHIR R4</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHealthAlert(!showHealthAlert)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  showHealthAlert
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>{showHealthAlert ? 'Hide Alert' : 'Simulate Health Alert'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAiNavigator}
                className="px-4 py-2 bg-gradient-to-r from-[#00A88F] to-teal-700 hover:from-teal-600 hover:to-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition active:scale-95 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-teal-200" />
                <span>Ask AI Health</span>
              </button>
            </div>
          </div>

          {/* Persistent AI Health Alert if triggered */}
          {showHealthAlert && (
            <div className="p-4 bg-amber-50 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">
                      Calm Health Alert
                    </span>
                    <span className="text-xs text-amber-800">Connected Device Sync</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mt-0.5">
                    A significant change in your recent readings was detected.
                  </h4>
                  <p className="text-xs text-slate-700">
                    Your systolic blood pressure reading registered at 144 mmHg yesterday evening. Your primary care team (Dr. Simao) has been notified according to your continuous monitoring plan.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('wearable')}
                  className="px-3 py-1.5 bg-white text-slate-800 rounded-lg text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  View Readings
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDoctorRole?.()}
                  className="px-3 py-1.5 bg-[#071A2B] text-white rounded-lg text-xs font-bold hover:bg-slate-900 cursor-pointer"
                >
                  Contact Care Team
                </button>
              </div>
            </div>
          )}

          {/* Quick Action Navigation Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <button
              type="button"
              onClick={onOpenAiNavigator}
              className="p-3.5 bg-white rounded-xl text-left transition flex items-center gap-3 shadow-2xs group cursor-pointer border border-slate-200 hover:border-[#00A88F]"
            >
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-[#00A88F] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">Check symptoms</p>
                <p className="text-[11px] text-slate-600">AI Triage</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('dashboard')}
              className="p-3.5 bg-white border border-slate-200 hover:border-[#00A88F] rounded-xl text-left transition flex items-center gap-3 shadow-2xs group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">Book & Pay Care</p>
                <p className="text-[11px] text-slate-600">Dr. Simao (10:30)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('medicines')}
              className="p-3.5 bg-white border border-slate-200 hover:border-[#00A88F] rounded-xl text-left transition flex items-center gap-3 shadow-2xs group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Pill className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">Refill Medicine</p>
                <p className="text-[11px] text-slate-600">3 active refills</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('timeline')}
              className="p-3.5 bg-white border border-slate-200 hover:border-[#00A88F] rounded-xl text-left transition flex items-center gap-3 shadow-2xs group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">Lab results</p>
                <p className="text-[11px] text-slate-600">Sep 03 CMP Verified</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenEmergency}
              className="col-span-2 sm:col-span-1 p-3.5 bg-rose-50 border border-rose-200 hover:border-rose-400 rounded-xl text-left transition flex items-center gap-3 shadow-2xs group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-rose-950 leading-tight">Emergency</p>
                <p className="text-[11px] text-rose-700">SOS 1-Tap</p>
              </div>
            </button>
          </div>

          <PatientDashboard
            patient={patient}
            selectedCountry={selectedCountry}
            onOpenAiNavigator={onOpenAiNavigator}
            onOpenEmergency={onOpenEmergency}
            onSelectDoctorRole={onSelectDoctorRole}
            activeToolTrigger={activeToolTrigger}
          />
        </div>
      )}

      {/* TAB CONTENT 1: OVERVIEW (HEALTH PROFILE) */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Health Profile • {selectedCountry.name}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#071A2B] font-['Manrope'] mt-1">
                Clinical Vitals & Health Summary
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Longitudinal metrics, documented conditions, and active prescriptions for {patient.name}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFhirExportModalOpen(true)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-300 transition cursor-pointer"
              >
                <FileCode className="w-3.5 h-3.5 text-[#00A88F]" />
                <span>Export FHIR R4</span>
              </button>
            </div>
          </div>
          {/* Key Vitals Matrix (Section 12) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Blood Pressure</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                  {patient?.vitals?.bloodPressure && patient.vitals.bloodPressure !== '--/--' ? 'Stable' : 'Unrecorded'}
                </span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 mt-2 font-mono">
                {patient?.vitals?.bloodPressure || '--/--'}
              </p>
              <p className="text-[11px] text-slate-600 mt-1">mmHg • Target &lt; 130/85</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Blood Glucose</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                  {patient?.vitals?.bloodGlucose ? 'Recorded' : 'Baseline Pending'}
                </span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 mt-2 font-mono">
                {patient?.vitals?.bloodGlucose || '--'} <span className="text-sm font-normal text-slate-500">mmol/L</span>
              </p>
              <p className="text-[11px] text-slate-600 mt-1">Fasting baseline (CMP)</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Active Medications</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full">
                  {(patient?.medications || []).length} active
                </span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 mt-2 font-mono">
                {(patient?.medications || []).length > 0 ? '87%' : '100%'} <span className="text-sm font-normal text-slate-500">adherence</span>
              </p>
              <p className="text-[11px] text-slate-600 mt-1">{(patient?.medications || []).length > 0 ? 'Refill authorized' : 'No prescriptions'}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Upcoming Care</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full">
                  {(patient?.upcomingAppointments || []).length > 0 ? 'Confirmed' : 'None Scheduled'}
                </span>
              </div>
              <p className="text-base font-black tracking-tight text-slate-900 mt-2">
                {(patient?.upcomingAppointments || [])[0]?.time ? `${(patient?.upcomingAppointments || [])[0].date}, ${(patient?.upcomingAppointments || [])[0].time}` : 'No Appointments'}
              </p>
              <p className="text-[11px] text-slate-600 mt-1">{(patient?.upcomingAppointments || [])[0]?.doctor || 'Care booking available'}</p>
            </div>
          </div>

          {/* Clinician-Facing AI Health Summary with Provenance (Section 14) */}
          <div className="bg-white rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-[#00A88F]/10 text-[#00A88F] flex items-center justify-center font-bold">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                    AI Health Summary
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Synthesized from authorized records • Last audited: {patient?.aiSummary?.lastUpdated || 'Current Session'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEvidenceModal(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#00A88F]" />
                <span>View Evidence & Records</span>
              </button>
            </div>

            <div className="text-sm text-slate-800 leading-relaxed font-medium bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
              "{patient?.aiSummary?.text || 'Platform running in clean operational mode. No adverse clinical symptoms reported.'}"
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Recent Clinical Observations:
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {(patient?.aiSummary?.observations || []).length === 0 ? (
                  <p className="text-xs text-slate-500 italic p-2">Zero clinical risk observations recorded in clean state.</p>
                ) : (
                  (patient?.aiSummary?.observations || []).map((obs, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-slate-100 bg-white text-xs text-slate-700 flex items-start gap-2 shadow-2xs"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#00A88F] shrink-0 mt-0.5" />
                      <span>{obs}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                <strong>Important Notice:</strong> AI-generated summary. Clinicians must review original laboratory records and physical measurements before making clinical decisions.
              </p>
            </div>
          </div>

          {/* Conditions & Active Prescriptions List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Conditions & Allergies */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500" />
                <span>Diagnosed Conditions & Allergies</span>
              </h3>

              <div className="space-y-2">
                {(patient?.conditions || []).length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center italic">
                    No active chronic conditions documented on file.
                  </div>
                ) : (
                  patient.conditions.map((cond, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 flex justify-between items-center">
                      <span>{cond}</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        Monitored
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2">
                <h5 className="text-xs font-bold text-rose-700 uppercase tracking-wider mb-2">
                  Documented Adverse Reactions
                </h5>
                <div className="flex flex-wrap gap-2">
                  {(patient?.allergies || []).length === 0 ? (
                    <span className="text-xs text-slate-500 italic">No known drug allergies (NKDA)</span>
                  ) : (
                    patient.allergies.map((allergy, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-rose-50 text-rose-800 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        <span>{allergy}</span>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Current Medications */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Pill className="w-4 h-4 text-amber-600" />
                <span>Active Prescriptions & Adherence</span>
              </h3>

              <div className="space-y-2.5">
                {(patient?.medications || []).length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center italic">
                    No active pharmaceutical prescriptions currently dispensed.
                  </div>
                ) : (
                  patient.medications.map((med, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">{med.name}</span>
                        <span className="text-xs font-mono font-bold text-teal-700">{med.dosage}</span>
                      </div>
                      <div className="flex justify-between text-slate-600 text-[11px]">
                        <span>{med.frequency}</span>
                        <span>{med.remainingDays} days remaining</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1">
                        <div
                          className="bg-[#00A88F] h-1.5 rounded-full"
                          style={{ width: `${med.adherence}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: LONGITUDINAL HEALTH TIMELINE (Section 13) */}
      {activeSubTab === 'timeline' && (
        <div className="space-y-4">
          {!isBiometricAuthenticated ? (
            /* Biometric Security Barrier Gate */
            <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center max-w-2xl mx-auto space-y-6">
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-teal-500/10 animate-ping" />
                <div className="relative w-20 h-20 rounded-2xl bg-[#071A2B] text-[#00A88F] flex items-center justify-center shadow-xl">
                  {isMobileOrTablet ? (
                    <Fingerprint className="w-10 h-10" />
                  ) : (
                    <Lock className="w-9 h-9" />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#00A88F]">
                  Privacy &amp; Access Protection
                </p>
                <h3 className="text-xl font-bold text-slate-900 font-['Manrope']">
                  {isMobileOrTablet
                    ? 'Biometric Identification Required'
                    : 'Protected Health Records'}
                </h3>
                <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
                  {isMobileOrTablet
                    ? "Longitudinal health records contain sensitive clinical summaries and hospital encounters. Verify with your device biometric sensor to unlock Grace Achieng's full medical history."
                    : "Longitudinal health records contain sensitive clinical summaries and hospital encounters. Confirm your active session to unlock Grace Achieng's full medical history."}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {isMobileOrTablet && (
                  <button
                    onClick={() => setIsBiometricModalOpen(true)}
                    className="w-full sm:w-auto px-6 py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Fingerprint className="w-4 h-4" />
                    <span>Authenticate with Biometrics</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setIsBiometricAuthenticated(true);
                    setBiometricAuthSuccessMsg(
                      isMobileOrTablet ? 'Unlocked via session confirmation' : 'Records unlocked for this session'
                    );
                  }}
                  className={`w-full sm:w-auto px-5 py-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    isMobileOrTablet
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-[#00A88F] hover:bg-[#008f7a] text-white shadow-sm'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isMobileOrTablet ? 'Session Unlock' : 'Unlock Medical History'}</span>
                </button>
              </div>

              {/* Masked / Encrypted records preview */}
              <div className="pt-4 border-t border-slate-100 text-left space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block text-center">
                  Protected Chronological Enclave (4 Encounters Encrypted):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 opacity-50 filter blur-[1px] select-none pointer-events-none">
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-[10px] font-mono text-teal-600">2026-03-01 • Primary Care</span>
                    <p className="text-xs font-bold text-slate-800">Kibera Health Center Visit</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-[10px] font-mono text-teal-600">2026-02-14 • Diagnostics</span>
                    <p className="text-xs font-bold text-slate-800">Complete Metabolic Panel</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Unlocked Longitudinal Health Timeline */
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
              {/* Authenticated Session Banner */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-emerald-900 block">
                      {isMobileOrTablet
                        ? 'Biometric Session Verified'
                        : 'Active Protected Session'}
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      National Health ID: <strong>{patient.nationalHealthId}</strong> (Grace Achieng) • AES-256 Encrypted Stream
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsBiometricAuthenticated(false);
                    setBiometricAuthSuccessMsg(null);
                  }}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[11px] font-bold self-start sm:self-auto flex items-center gap-1.5 transition"
                >
                  <Lock className="w-3 h-3" />
                  <span>Lock Records</span>
                </button>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-['Manrope']">
                    Longitudinal Health Timeline
                  </h3>
                  <p className="text-xs text-slate-600">
                    Clicking any chronological clinical encounter opens full authenticated records & metadata.
                  </p>
                </div>
                <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md font-semibold">
                  Year 2026
                </span>
              </div>

              <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(patient?.timeline || []).length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                    <Clock className="w-8 h-8 text-slate-400 mx-auto" />
                    <h4 className="font-bold text-slate-800 text-sm">No Health Encounters Recorded</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Zero consultations, lab records, or vitals logs recorded for this patient file. Clean operational state active.
                    </p>
                  </div>
                ) : (
                  patient.timeline.map((event) => (
                    <div
                      key={event.id}
                      onClick={() => setSelectedTimelineEvent(event)}
                      className="relative cursor-pointer group"
                    >
                    {/* Timeline Dot */}
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white border-4 border-[#00A88F] group-hover:scale-125 transition shadow-xs" />

                    <div className="p-4 rounded-xl border border-slate-200 hover:border-[#00A88F] bg-slate-50/50 hover:bg-teal-50/20 transition space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#00A88F] font-mono">
                          {event.date}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                          {event.type}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-[#00A88F] transition">
                        {event.title}
                      </h4>

                      <p className="text-xs text-slate-600">
                        {event.summary}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px] text-slate-600">
                        <span>{event.facility} • {event.provider}</span>
                        <span className="font-semibold text-[#00A88F] group-hover:underline flex items-center gap-1">
                          View details <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: MEDICINES SEARCH & RESERVATION (Section 25) */}
      {activeSubTab === 'medicines' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-['Manrope']">
                Find Medicine & Pharmacy Network
              </h3>
              <p className="text-xs text-slate-600">
                Check stock across community dispensers and clinic pharmacies in {selectedCountry.name}.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={medicineSearch}
                onChange={(e) => setMedicineSearch(e.target.value)}
                placeholder="Search Paracetamol, Amoxicillin..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#00A88F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMedicines.map((item) => {
              const isReserved = reservedMedicines.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/50 flex flex-col justify-between space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                      <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#00A88F]" />
                        {item.nearestPharmacy} ({item.distanceKm} km away)
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.stockStatus === 'in-stock'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.stockStatus === 'low-stock'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.stockStatus === 'in-stock'
                        ? 'In Stock'
                        : item.stockStatus === 'low-stock'
                        ? 'Low Stock'
                        : 'Out of Stock'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                    <span className="text-xs font-extrabold text-slate-900">
                      {item.priceFormatted}
                    </span>

                    <button
                      onClick={() => toggleReservation(item.id)}
                      disabled={item.stockStatus === 'out-of-stock'}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        isReserved
                          ? 'bg-emerald-600 text-white'
                          : item.stockStatus === 'out-of-stock'
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-[#00A88F] text-white hover:bg-[#008f7a]'
                      }`}
                    >
                      {isReserved ? 'Reserved' : 'Reserve at Pharmacy'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: CONNECTED WEARABLES (Section 15) */}
      {activeSubTab === 'wearable' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#00A88F] flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-['Manrope']">
                  Connected Medical Devices & Wearables
                </h3>
                <p className="text-xs text-slate-600">
                  Continuous Bluetooth synchronization • Last sync: <strong>2 minutes ago</strong>
                </p>
              </div>
            </div>
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Active Telemetry
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50/70 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Heart Rate</span>
                <Activity className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {patient.vitals.heartRate} <span className="text-xs font-normal text-slate-500">BPM</span>
              </p>
              <p className="text-[10px] text-emerald-600 font-medium">Normal resting rhythm</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/70 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Blood Pressure</span>
                <Activity className="w-4 h-4 text-teal-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {patient.vitals.bloodPressure}
              </p>
              <p className="text-[10px] text-emerald-600 font-medium">Omron Evolv Connected</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/70 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Oxygen (SpO₂)</span>
                <Wind className="w-4 h-4 text-cyan-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {patient.vitals.spo2}%
              </p>
              <p className="text-[10px] text-emerald-600 font-medium">Pulse Oximeter Hub</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/70 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Glucose Sensor</span>
                <Droplets className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {patient.vitals.bloodGlucose} <span className="text-xs font-normal text-slate-500">mmol/L</span>
              </p>
              <p className="text-[10px] text-emerald-600 font-medium">CGM Patch Sensor</p>
            </div>
          </div>

          {/* 7-Day Interactive Telemetry & Vital Signs Trend Visualization */}
          <VitalsHistoryChart />
        </div>
      )}

      {/* TAB CONTENT 5: DATA CONSENT CENTER (Section 38) */}
      {activeSubTab === 'consent' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900 font-['Manrope']">
              Your Health Data Sovereignty & Consent Center
            </h3>
            <p className="text-xs text-slate-600">
              You own your health record. Configure explicit revocable permissions for authorized entities.
            </p>
          </div>

          {/* Sovereign FHIR R4 Export Banner */}
          <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#00A88F] text-white flex items-center justify-center shrink-0">
                <FileCode className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-200/80 text-teal-950 px-2 py-0.5 rounded">
                    HL7 FHIR R4 Specification
                  </span>
                  <span className="text-xs text-teal-900 font-semibold">Africa CDC Data Passport</span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Export Standardized Clinical Health Bundle
                </h4>
                <p className="text-xs text-slate-600">
                  Generate and download your complete medical record in standard FHIR JSON format for cross-border hospital transfer.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsFhirExportModalOpen(true)}
              className="px-4 py-2 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95"
            >
              <FileCode className="w-3.5 h-3.5 text-teal-300" />
              <span>Export Record (.json)</span>
            </button>
          </div>

          <div className="space-y-4">
            {[
              {
                key: 'clinicalCare' as const,
                title: 'Clinical Care & Emergency Response',
                description: 'Allows verified doctors, nurses, and emergency paramedics to view vital signs and allergies during treatment encounters.',
                badge: 'Essential',
              },
              {
                key: 'research' as const,
                title: 'African Health Research (De-identified)',
                description: 'Contribute anonymized statistics to the African Union Health Data Lab for malaria and hypertension treatment efficacy.',
                badge: 'Opt-in',
              },
              {
                key: 'aiImprovement' as const,
                title: 'AI Diagnostic Validation',
                description: 'Permit local African validation benchmarking to ensure AI models do not suffer regional bias.',
                badge: 'Opt-in',
              },
              {
                key: 'publicHealth' as const,
                title: 'Public Health & Epidemic Surveillance',
                description: 'Enables early disease cluster detection by the Ministry of Health without exposing personal identifying tokens.',
                badge: 'Public Safeguard',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-4 bg-slate-50/50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{item.description}</p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={consentSettings[item.key]}
                    onChange={(e) =>
                      setConsentSettings({
                        ...consentSettings,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00A88F]" />
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dummy Biometric Identification Modal */}
      <BiometricAuthModal
        isOpen={isBiometricModalOpen}
        onClose={() => setIsBiometricModalOpen(false)}
        onSuccess={() => {
          setIsBiometricAuthenticated(true);
          setBiometricAuthSuccessMsg('Identity verified via Biometric Sensor');
        }}
        patientName={patient.name}
        nationalHealthId={patient.nationalHealthId}
      />

      {/* Sovereign FHIR R4 Export Modal */}
      <FhirR4ExportModal
        patient={patient}
        selectedCountry={selectedCountry}
        isOpen={isFhirExportModalOpen}
        onClose={() => setIsFhirExportModalOpen(false)}
      />
    </div>
  );
};
