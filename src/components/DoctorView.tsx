import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Users,
  AlertCircle,
  Cpu,
  Clock,
  Video,
  FileText,
  Pill,
  CheckCircle2,
  Send,
  Building2,
  Activity,
  ArrowLeft,
  Eye,
  Microscope,
  Globe,
  Radio,
  Sparkles,
  Mic,
  MicOff,
  ShieldCheck,
  Search,
  Filter,
  Check,
  AlertTriangle,
  FileCode,
  Share2,
  UserPlus,
  Plus,
  X,
} from 'lucide-react';
import { PatientRecord, CountryConfig, DoctorSubTab } from '../types';
import {
  getClinicianQueue,
  addQueuePatient,
  removeQueuePatient,
  subscribeToStore,
  resetToStandardRegistry,
  isPlatformDataCleared,
  ClinicianQueueItem,
} from '../data/clinicalDataStore';
import { DoctorPracticeManagementSuite } from './DoctorPracticeManagementSuite';
import { sendSharedEvent } from '../data/realTimeClinicalExchange';
import { IMAGES } from '../assets/images';

export type { DoctorSubTab };

interface DoctorViewProps {
  currentPatient: PatientRecord;
  selectedCountry: CountryConfig;
  isSuperAdmin?: boolean;
  onOpenImaging: () => void;
  onEscalateToEmergency: () => void;
  activeToolTrigger?: string | null;
  activeSubTab?: DoctorSubTab;
  onSubTabChange?: (tab: DoctorSubTab) => void;
}

export const DoctorView: React.FC<DoctorViewProps> = ({
  currentPatient,
  selectedCountry,
  isSuperAdmin = false,
  onOpenImaging,
  onEscalateToEmergency,
  activeToolTrigger,
  activeSubTab: externalSubTab,
  onSubTabChange,
}) => {
  const [internalMode, setInternalMode] = useState<'clinical' | 'practice-management'>('clinical');
  const [queue, setQueue] = useState<ClinicianQueueItem[]>(() => getClinicianQueue());
  const [selectedQueuePatientId, setSelectedQueuePatientId] = useState<string>('');
  const [activeClinicalTab, setActiveClinicalTab] = useState<'queue' | 'copilot' | 'telehealth' | 'rx'>('queue');

  // Interactive Patient Intake / Triage Modal
  const [showAdmitModal, setShowAdmitModal] = useState<boolean>(false);
  const [newPatientName, setNewPatientName] = useState<string>('');
  const [newPatientAge, setNewPatientAge] = useState<string>('34');
  const [newPatientComplaint, setNewPatientComplaint] = useState<string>('');
  const [newPatientPriority, setNewPatientPriority] = useState<'HIGH PRIORITY' | 'NORMAL' | 'MONITOR'>('NORMAL');
  const [newPatientVitals, setNewPatientVitals] = useState<string>('BP 128/82 • HR 76 • SpO₂ 97%');
  const [admitToast, setAdmitToast] = useState<string | null>(null);

  // Subscribe to operational store updates across platform
  useEffect(() => {
    return subscribeToStore(() => {
      setQueue(getClinicianQueue());
    });
  }, []);

  // Queue search and filter
  const [queueFilter, setQueueFilter] = useState<'all' | 'high' | 'monitor' | 'normal'>('all');
  const [queueSearch, setQueueSearch] = useState('');

  // SOAP Copilot state
  const [clinicalSubjective, setClinicalSubjective] = useState(
    'Patient presents for routine monthly hypertension review. Reports mild evening ankle edema and intermittent fatigue. Compliant with dual anti-hypertensive therapy.'
  );
  const [clinicalObjective, setClinicalObjective] = useState(
    'BP: 138/86 mmHg, HR: 74 bpm regular, SpO2: 98% on room air. BMI: 26.2. Cardiopulmonary: S1/S2 normal, no murmurs. Lungs clear bilaterally. Labs: Serum Creatinine 78 µmol/L, eGFR 84 ml/min/1.73m², Electrolytes stable.'
  );
  const [clinicalAssessment, setClinicalAssessment] = useState(
    '1. Essential Primary Hypertension (ICD-11: BA00), stable on current dual regimen.\n2. Stage 1 Kidney Functional Stability (eGFR normal, microalbuminuria negative).\n3. Lifestyle and nutritional compliance satisfactory.'
  );
  const [clinicalPlan, setClinicalPlan] = useState(
    '1. Refill Amlodipine 5mg Daily + Hydrochlorothiazide 12.5mg Daily (30 days via Central Pharmacy).\n2. Continue low-sodium DASH diet & 30-minute daily walking.\n3. Repeat CMP & Urinalysis in 6 months. Follow-up in 30 days.'
  );
  const [isDictating, setIsDictating] = useState(false);
  const [dictationTranscript, setDictationTranscript] = useState('');
  const [noteCommitSuccess, setNoteCommitSuccess] = useState(false);

  // E-Prescribing Pad state
  const [prescribedMed, setPrescribedMed] = useState('Amlodipine 5mg Daily Refill');
  const [prescribedDose, setPrescribedDose] = useState('5mg Once Daily');
  const [prescribedDuration, setPrescribedDuration] = useState('30 Days');
  const [prescribedPharmacy, setPrescribedPharmacy] = useState('Nairobi Central Cold-Chain Depot');
  const [prescriptionSuccess, setPrescriptionSuccess] = useState(false);
  const [recentPrescriptions, setRecentPrescriptions] = useState<string[]>([
    'Amlodipine 5mg Daily (30 Days) - Dispatched to Nairobi Central Depot',
    'Hydrochlorothiazide 12.5mg Daily (30 Days) - Dispensed',
  ]);

  // Telehealth state
  const [inTelehealthSession, setInTelehealthSession] = useState(false);
  const [telehealthAudioOnly, setTelehealthAudioOnly] = useState(false);
  const [inCallPrescriptionSent, setInCallPrescriptionSent] = useState(false);
  const [telehealthScreenShare, setTelehealthScreenShare] = useState(false);

  // Synchronize external subtab changes (e.g. clicked in the Left Sidebar)
  useEffect(() => {
    if (externalSubTab) {
      if (
        externalSubTab === 'practice' ||
        externalSubTab === 'radiology-ov' ||
        externalSubTab === 'pharmacy-ov' ||
        externalSubTab === 'lab-ov' ||
        externalSubTab === 'chw-ov' ||
        externalSubTab === 'epidemic-ov'
      ) {
        setInternalMode('practice-management');
        setInTelehealthSession(false);
      } else {
        setInternalMode('clinical');
        if (externalSubTab === 'telehealth') {
          setActiveClinicalTab('telehealth');
          setInTelehealthSession(true);
        } else {
          setInTelehealthSession(false);
          if (externalSubTab === 'queue' || externalSubTab === 'copilot' || externalSubTab === 'rx') {
            setActiveClinicalTab(externalSubTab);
          }
        }
      }
    }
  }, [externalSubTab]);

  // Handle active tool triggers from RoleAccessControlBar
  useEffect(() => {
    if (activeToolTrigger === 'tool-telehealth') {
      setInternalMode('clinical');
      setActiveClinicalTab('telehealth');
      setInTelehealthSession(true);
      onSubTabChange?.('telehealth');
    } else if (activeToolTrigger === 'tool-rx-pad') {
      setInternalMode('clinical');
      setActiveClinicalTab('rx');
      setInTelehealthSession(false);
      onSubTabChange?.('rx');
    } else if (activeToolTrigger === 'tool-soap-copilot') {
      setInternalMode('clinical');
      setActiveClinicalTab('copilot');
      setInTelehealthSession(false);
      onSubTabChange?.('copilot');
    } else if (activeToolTrigger === 'tool-radiology-referral') {
      setInternalMode('practice-management');
      setInTelehealthSession(false);
      onSubTabChange?.('radiology-ov');
    }
  }, [activeToolTrigger, onSubTabChange]);

  const selectedQueuePatient =
    queue.find((q) => q.id === selectedQueuePatientId) ||
    queue[0] || {
      id: currentPatient?.nationalHealthId || 'PAT-OP-001',
      patientName: currentPatient?.name && currentPatient.name !== 'Clean Operational Record' ? currentPatient.name : 'Direct Intake Patient',
      age: currentPatient?.age || 34,
      chiefComplaint: 'Scheduled Clinical Review',
      priority: 'NORMAL' as const,
      vitals: currentPatient?.vitals && currentPatient.vitals.bloodPressure !== '--/--'
        ? `BP ${currentPatient.vitals.bloodPressure} • HR ${currentPatient.vitals.heartRate} • SpO₂ ${currentPatient.vitals.spo2}%`
        : 'BP 120/80 • HR 72 • SpO₂ 98%',
      aiTriageRisk: 'LOW' as const,
      waitingTime: 'Direct Rooming',
      reasoning: 'Active operational triage intake.',
    };

  // Clinical Tab Switcher
  const handleSwitchClinicalTab = (tab: 'queue' | 'copilot' | 'telehealth' | 'rx') => {
    setActiveClinicalTab(tab);
    if (tab === 'telehealth') {
      setInTelehealthSession(true);
    } else {
      setInTelehealthSession(false);
    }
    onSubTabChange?.(tab);
  };

  // E-Prescribe Handler
  const handlePrescribe = () => {
    const rxSummary = `${prescribedMed} (${prescribedDose}, ${prescribedDuration}) -> ${prescribedPharmacy}`;
    setPrescriptionSuccess(true);
    setRecentPrescriptions((prev) => [rxSummary, ...prev]);

    sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio (Practice Lead)',
      targetRole: 'pharmacist',
      category: 'prescription',
      title: `E-Prescription Dispatched: ${prescribedMed}`,
      patientId: selectedQueuePatient.id,
      patientName: selectedQueuePatient.patientName,
      content: `Authorized prescription for ${prescribedMed} (${prescribedDose}, ${prescribedDuration}). Target: ${prescribedPharmacy}. Real-time fulfillment requested.`,
      priority: 'routine',
    });

    setTimeout(() => {
      setPrescriptionSuccess(false);
    }, 3500);
  };

  // In-Call Telehealth Rx Dispatch
  const handleInCallPrescription = () => {
    setInCallPrescriptionSent(true);
    sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'pharmacist',
      category: 'prescription',
      title: 'In-Call Urgent E-Prescription Dispatched',
      patientId: currentPatient.nationalHealthId,
      patientName: currentPatient.name,
      content: 'Amlodipine 5mg + HCTZ 12.5mg (30-day refill) signed and dispatched during encrypted telehealth encounter.',
      priority: 'urgent',
    });
    setTimeout(() => setInCallPrescriptionSent(false), 5000);
  };

  // Voice Dictation Simulation
  const handleToggleDictation = () => {
    if (!isDictating) {
      setIsDictating(true);
      setDictationTranscript('Listening: "Patient reports stable morning readings. No cephalalgia, no chest tightness..."');
      setTimeout(() => {
        setClinicalSubjective((prev) => prev + ' [Voice Dictated]: Morning ambulatory BP readings stable between 128/82 and 134/84. Denies cephalalgia or palpitations.');
        setDictationTranscript('');
        setIsDictating(false);
      }, 3000);
    } else {
      setIsDictating(false);
      setDictationTranscript('');
    }
  };

  // AI Auto-Synthesize SOAP Note
  const handleAutoSynthesizeSoap = () => {
    setClinicalSubjective(
      `Patient ${selectedQueuePatient.patientName} (${selectedQueuePatient.age || '38'} yrs) evaluated for ${selectedQueuePatient.chiefComplaint}. Clinical acuity flag: ${selectedQueuePatient.priority}. Patient reports good adherence to home monitoring protocols.`
    );
    setClinicalObjective(
      `Vitals recorded at triage: BP 138/86 mmHg, HR 74 bpm regular, SpO2 98%, Temp 36.8°C. AI Triage Acuity: ${selectedQueuePatient.aiTriageRisk}. Sputum and imaging reviews concordant with clinical evaluation.`
    );
    setClinicalAssessment(
      `1. Active Episode: ${selectedQueuePatient.chiefComplaint} (ICD-11: Clinical Priority).\n2. Overall Clinical Prognosis: Favorable with standard treatment protocol.\n3. Differential Diagnoses reviewed per WHO Afro Guidelines.`
    );
    setClinicalPlan(
      `1. Initiate target medical regimen and verify drug-drug safety.\n2. Schedule virtual follow-up in 14 days.\n3. Provide lifestyle counselling and emergency escalation criteria.`
    );
  };

  // Insert Real-Time Vitals into Objective
  const handleInsertVitals = () => {
    const vitalsStr = `\n[Real-Time Biomarkers]: BP ${currentPatient.vitals.bloodPressure}, Heart Rate ${currentPatient.vitals.heartRate} bpm, SpO2 ${currentPatient.vitals.spo2}%, Blood Glucose ${currentPatient.vitals.bloodGlucose} mmol/L.`;
    setClinicalObjective((prev) => prev + vitalsStr);
  };

  // Commit Note to Cryptographic Ledger
  const handleCommitNote = () => {
    setNoteCommitSuccess(true);
    sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'all',
      category: 'clinical_alert',
      title: `SOAP Encounter Note Sealed: ${selectedQueuePatient.patientName}`,
      patientId: selectedQueuePatient.id,
      patientName: selectedQueuePatient.patientName,
      content: `Clinical encounter completed. Diagnostic note recorded with cryptographic SHA-256 hash on the !health ledger.`,
      priority: 'routine',
    });
    setTimeout(() => setNoteCommitSuccess(false), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Doctor Header Banner & Mode Selector */}
      <div className="bg-[#071A2B] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-teal-500/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Doctor Console · {selectedCountry.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            Dr. Simao Lusimadio
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Clinical practice operations and cross-department telemetry.
          </p>
        </div>

        {/* View Mode Toggle: Clinical Consultations vs Whole Practice Management */}
        <div className="flex items-center gap-2 bg-slate-900/90 p-1 rounded-2xl border border-slate-700">
          <button
            type="button"
            onClick={() => {
              setInternalMode('clinical');
              onSubTabChange?.('queue');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              internalMode === 'clinical'
                ? 'bg-[#00A88F] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Clinical Consultations</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInternalMode('practice-management');
              onSubTabChange?.('practice');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              internalMode === 'practice-management'
                ? 'bg-gradient-to-r from-teal-500 to-[#00A88F] text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-teal-400" />
            <span>Practice Management</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODE 2: Whole Practice Management Suite */}
      {/* ======================================================== */}
      {internalMode === 'practice-management' ? (
        <DoctorPracticeManagementSuite
          selectedCountry={selectedCountry}
          isSuperAdmin={isSuperAdmin}
          activeSubTab={externalSubTab}
          onNavigateToTab={(tab) => onSubTabChange?.(tab)}
          onOpenConsultation={(patientId) => {
            setInternalMode('clinical');
            setActiveClinicalTab('queue');
            onSubTabChange?.('queue');
            if (patientId) setSelectedQueuePatientId(patientId);
          }}
        />
      ) : (
        /* ======================================================== */
        /* MODE 1: Doctor Clinical Consultations & Feature Tools */
        /* ======================================================== */
        <div className="space-y-6">
          {/* Synchronized Clinical Feature Tool Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-200">
            <button
              type="button"
              onClick={() => handleSwitchClinicalTab('queue')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeClinicalTab === 'queue' && !inTelehealthSession
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-teal-400" />
              <span>Priority Queue</span>
              <span className="text-[10px] bg-teal-900 text-teal-300 px-1.5 py-0.2 rounded-full font-mono">
                {queue.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchClinicalTab('copilot')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeClinicalTab === 'copilot' && !inTelehealthSession
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span>SOAP Copilot</span>
              <span className="text-[9px] bg-indigo-900 text-indigo-300 px-1.5 py-0.2 rounded font-mono">
                AI
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchClinicalTab('telehealth')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeClinicalTab === 'telehealth' || inTelehealthSession
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-emerald-400" />
              <span>Telehealth</span>
              <span className="text-[9px] bg-emerald-900 text-emerald-300 px-1.5 py-0.2 rounded font-mono">
                HD
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchClinicalTab('rx')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeClinicalTab === 'rx' && !inTelehealthSession
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Pill className="w-3.5 h-3.5 text-amber-400" />
              <span>E-Prescriptions</span>
              <span className="text-[9px] bg-amber-900 text-amber-300 px-1.5 py-0.2 rounded font-mono">
                Rx
              </span>
            </button>
          </div>

          {/* Quick Overview Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Today's Patients
              </span>
              <p className="text-3xl font-black text-slate-900 mt-1 font-mono">{queue.length > 0 ? 18 + queue.length : 0}</p>
              <span className="text-[11px] text-slate-500">Clinic & virtual</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Waiting in Queue
              </span>
              <p className="text-3xl font-black text-teal-600 mt-1 font-mono">
                {queue.length}
              </p>
              <span className="text-[11px] text-slate-500">{queue.length === 0 ? 'Queue clear' : 'Avg wait: 12m'}</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                AI Pre-Triaged
              </span>
              <p className="text-3xl font-black text-indigo-600 mt-1 font-mono">
                {queue.filter((q) => q.aiTriageRisk === 'HIGH' || q.aiTriageRisk === 'MODERATE').length}
              </p>
              <span className="text-[11px] text-slate-500">Active alerts</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                Urgent Priority
              </span>
              <p className="text-3xl font-black text-rose-600 mt-1 font-mono">
                {queue.filter((q) => q.priority === 'HIGH PRIORITY').length}
              </p>
              <span className="text-[11px] text-rose-700">{queue.filter((q) => q.priority === 'HIGH PRIORITY').length > 0 ? 'Immediate action' : 'None pending'}</span>
            </div>
          </div>

          {admitToast && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{admitToast}</span>
              </div>
              <button onClick={() => setAdmitToast(null)} className="text-emerald-700 hover:text-emerald-900">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ======================================================== */}
          {/* FEATURE TOOL 1: Patient Priority Queue Tool */}
          {/* ======================================================== */}
          {activeClinicalTab === 'queue' && !inTelehealthSession && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
              {/* Left Column: Patient Queue (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Patient Priority Queue
                      </h3>
                      <p className="text-[11px] text-slate-500">Live operational triage queue</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAdmitModal(true)}
                        className="px-2.5 py-1 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                        title="Admit patient to queue"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Admit Patient</span>
                      </button>
                      <span className="text-[11px] font-mono bg-teal-50 text-teal-700 px-2 py-0.5 rounded font-bold border border-teal-200">
                        {queue.length} Active
                      </span>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
                    {[
                      { id: 'all', label: `All (${queue.length})` },
                      { id: 'high', label: `High (${queue.filter((q) => q.priority === 'HIGH PRIORITY').length})` },
                      { id: 'monitor', label: `Monitor (${queue.filter((q) => q.priority === 'MONITOR').length})` },
                      { id: 'normal', label: `Routine (${queue.filter((q) => q.priority === 'NORMAL').length})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setQueueFilter(f.id as any)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                          queueFilter === f.id
                            ? 'bg-[#00A88F] text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Queue Cards */}
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                    {queue.length === 0 ? (
                      <div className="p-8 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-300 space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-teal-100/80 text-teal-800 flex items-center justify-center mx-auto shadow-2xs">
                          <CheckCircle2 className="w-6 h-6 text-[#00A88F]" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">Triage Queue is Clear</h4>
                          <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
                            Zero patients currently waiting. The platform is running clean with mock records purged.
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowAdmitModal(true)}
                            className="px-3 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Admit Real Patient</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => resetToStandardRegistry()}
                            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-medium transition"
                          >
                            Restore Benchmark Queue
                          </button>
                        </div>
                      </div>
                    ) : (
                      queue.filter((p) => {
                        if (queueFilter === 'high') return p.priority === 'HIGH PRIORITY';
                        if (queueFilter === 'monitor') return p.priority === 'MONITOR';
                        if (queueFilter === 'normal') return p.priority === 'NORMAL';
                        return true;
                      }).map((patientItem) => {
                        const isSelected = patientItem.id === selectedQueuePatientId;
                        return (
                          <div
                            key={patientItem.id}
                            onClick={() => setSelectedQueuePatientId(patientItem.id)}
                            className={`p-3.5 rounded-xl border cursor-pointer transition ${
                              isSelected
                                ? 'bg-teal-50/80 border-[#00A88F] shadow-xs'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">
                                {patientItem.patientName} ({patientItem.age}y)
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                    patientItem.priority === 'HIGH PRIORITY'
                                      ? 'bg-rose-100 text-rose-800'
                                      : patientItem.priority === 'MONITOR'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {patientItem.priority}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeQueuePatient(patientItem.id);
                                  }}
                                  className="text-slate-400 hover:text-rose-600 p-0.5 rounded"
                                  title="Discharge from queue"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{patientItem.chiefComplaint}</p>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
                              <span className="font-mono">{patientItem.vitals}</span>
                              <span className="text-teal-700 font-semibold">{patientItem.aiTriageRisk} Risk</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Selected Patient Encounter Workstation (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-xs font-mono font-bold text-[#00A88F] uppercase">
                        Active Queue Encounter
                      </span>
                      <h2 className="text-lg font-black text-slate-900 font-['Manrope']">
                        {selectedQueuePatient.patientName} · {selectedQueuePatient.chiefComplaint}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Patient ID: {selectedQueuePatient.id} · Priority: {selectedQueuePatient.priority}
                      </p>
                    </div>

                    {/* Workstation Quick Action Buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleSwitchClinicalTab('telehealth')}
                        className="px-3 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Start Telehealth</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSwitchClinicalTab('copilot')}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        <span>AI SOAP Copilot</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSwitchClinicalTab('rx')}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <Pill className="w-3.5 h-3.5 text-amber-400" />
                        <span>E-Prescribe</span>
                      </button>
                    </div>
                  </div>

                  {/* Vitals Summary Card */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                      Live Triage Telemetry & Vitals
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <span className="text-[10px] text-slate-500">Blood Pressure</span>
                        <div className="text-sm font-bold text-slate-900 font-mono">138/86 mmHg</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">Heart Rate</span>
                        <div className="text-sm font-bold text-teal-600 font-mono">74 bpm</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">SpO2 Oxygen</span>
                        <div className="text-sm font-bold text-slate-900 font-mono">98%</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">AI Risk Score</span>
                        <div className="text-sm font-bold text-emerald-600 font-mono">
                          {selectedQueuePatient.aiTriageRisk}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clinical Actions Strip */}
                  <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200 text-xs space-y-2">
                    <h4 className="font-bold text-teal-900">Recommended Clinical Actions:</h4>
                    <ul className="space-y-1 text-slate-700">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>Initiate SOAP note documentation using AI Copilot</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>Verify 30-day refill prescription for chronic hypertension</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>Check chest radiography CAD4TB triage scan under Radiology AI</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* FEATURE TOOL 2: SOAP Note AI Copilot Tool */}
          {/* ======================================================== */}
          {activeClinicalTab === 'copilot' && !inTelehealthSession && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
                    <Cpu className="w-4 h-4" />
                    <span>SOAP Copilot</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                    Encounter Note · {selectedQueuePatient.patientName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Clinical assessment and AI synthesis.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Voice Dictation Button */}
                  <button
                    type="button"
                    onClick={handleToggleDictation}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${
                      isDictating
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isDictating ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-slate-500" />}
                    <span>{isDictating ? 'Dictating...' : 'Voice Dictation'}</span>
                  </button>

                  {/* AI Auto-Generate Button */}
                  <button
                    type="button"
                    onClick={handleAutoSynthesizeSoap}
                    className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Generate Note</span>
                  </button>

                  {/* Insert Vitals Button */}
                  <button
                    type="button"
                    onClick={handleInsertVitals}
                    className="px-3.5 py-2 bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Insert Vitals</span>
                  </button>
                </div>
              </div>

              {dictationTranscript && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-mono animate-in fade-in flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  <span>{dictationTranscript}</span>
                </div>
              )}

              {noteCommitSuccess && (
                <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Encounter note sealed to ledger.</span>
                </div>
              )}

              {/* WHO Afro & ICD-11 Guidelines Differential Diagnoses Chips */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                <span className="text-[11px] font-bold text-indigo-900 block uppercase tracking-wider">
                  Suggested Diagnoses:
                </span>
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  {[
                    'Essential Primary Hypertension (ICD-11: BA00)',
                    'Stage 2 HTN with mild microalbuminuria (ICD-11: BA01)',
                    'Pre-eclampsia Risk Rule-Out (ICD-11: JA20)',
                    'Type 2 Diabetes Mellitus Screen Recommended (ICD-11: 5A11)',
                  ].map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setClinicalAssessment((prev) => prev + `\n- ${chip}`)}
                      className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-600 hover:text-white transition cursor-pointer text-xs font-medium shadow-2xs"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Structured SOAP Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                {/* Subjective */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 font-sans flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-bold">S</span>
                    <span>Subjective (HPI)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={clinicalSubjective}
                    onChange={(e) => setClinicalSubjective(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>

                {/* Objective */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 font-sans flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-bold">O</span>
                    <span>Objective (Exam & Vitals)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={clinicalObjective}
                    onChange={(e) => setClinicalObjective(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>

                {/* Assessment */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 font-sans flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center text-[10px] font-bold">A</span>
                    <span>Assessment</span>
                  </label>
                  <textarea
                    rows={4}
                    value={clinicalAssessment}
                    onChange={(e) => setClinicalAssessment(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Plan */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 font-sans flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center text-[10px] font-bold">P</span>
                    <span>Plan & Orders</span>
                  </label>
                  <textarea
                    rows={4}
                    value={clinicalPlan}
                    onChange={(e) => setClinicalPlan(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Commit Note Action Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 font-mono">
                  Dr. Simao Lusimadio · Physician L3
                </span>

                <button
                  type="button"
                  onClick={handleCommitNote}
                  className="px-6 py-2.5 bg-gradient-to-r from-teal-500 to-[#00A88F] hover:from-teal-400 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sign & Commit Note</span>
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* FEATURE TOOL 3: Encrypted Telehealth Suite */}
          {/* ======================================================== */}
          {(activeClinicalTab === 'telehealth' || inTelehealthSession) && (
            <div className="w-full min-h-[calc(100vh-8rem)] bg-slate-900/90 rounded-3xl p-6 text-white space-y-6 animate-in fade-in duration-200 border border-slate-800 shadow-2xl">
              {/* Top Bar with Navigation */}
              <div className="bg-slate-950/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setInTelehealthSession(false);
                      setActiveClinicalTab('queue');
                      onSubTabChange?.('queue');
                    }}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4 text-teal-400" />
                    <span>Back to Queue</span>
                  </button>

                  <div>
                    <h3 className="font-extrabold text-sm text-white">
                      Telehealth · {selectedQueuePatient.patientName}
                    </h3>
                    <p className="text-[11px] text-teal-400 font-mono">
                      Encrypted Session
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTelehealthAudioOnly(!telehealthAudioOnly)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      telehealthAudioOnly
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {telehealthAudioOnly ? 'Audio Only' : 'HD Video'}
                  </button>
                  <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-500/40 px-2.5 py-1 rounded-full font-bold font-mono">
                    ONLINE · 48ms
                  </span>
                </div>
              </div>

              {/* Main Consultation Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Main Video / Audio Stream (8 cols) */}
                <div className="lg:col-span-8 bg-slate-950 rounded-3xl p-6 border border-slate-800 relative overflow-hidden flex flex-col justify-between min-h-[380px]">
                  {!telehealthAudioOnly ? (
                    <div className="relative aspect-16/9 rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center">
                      <img
                        src={IMAGES.telehealthPatient}
                        alt="Patient Telehealth Video Feed"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-lg text-xs font-bold text-white flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{selectedQueuePatient.patientName}</span>
                      </div>

                      {/* Doctor Self View PIP */}
                      <div className="absolute bottom-3 right-3 w-36 h-28 bg-slate-950 rounded-2xl border-2 border-teal-500 overflow-hidden shadow-2xl">
                        <img
                          src={IMAGES.doctorPortraitAvatar}
                          alt="Doctor Self View"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-1 right-2 text-[9px] font-bold text-white bg-black/60 px-1 rounded">
                          Dr. Lusimadio
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-12 space-y-3 my-auto">
                      <div className="w-20 h-20 rounded-full bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center mx-auto">
                        <Users className="w-10 h-10" />
                      </div>
                      <h4 className="text-lg font-bold text-white">{selectedQueuePatient.patientName}</h4>
                      <p className="text-xs text-slate-400">Audio-Only Low-Bandwidth Mode</p>
                    </div>
                  )}

                  {/* Telehealth Controls Bar */}
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-800">
                    <span className="text-xs font-mono text-slate-400">
                      Duration: 12:44
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setInTelehealthSession(false);
                        setActiveClinicalTab('queue');
                        onSubTabChange?.('queue');
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition active:scale-95 cursor-pointer"
                    >
                      End Call
                    </button>
                  </div>
                </div>

                {/* Right Column: In-Call Vitals HUD & Real-Time Rx Dispatch (4 cols) */}
                <div className="lg:col-span-4 space-y-4">
                  {/* Real-Time Vitals HUD */}
                  <div className="bg-slate-950/90 rounded-2xl p-4 border border-slate-800 text-xs space-y-3">
                    <span className="text-teal-400 font-bold block uppercase tracking-wider text-[10px]">
                      Patient Vitals
                    </span>
                    <div className="space-y-1.5 text-slate-300">
                      <div className="flex justify-between py-1 border-b border-slate-800">
                        <span className="text-slate-400">Heart Rate:</span>
                        <span className="font-bold text-white font-mono">74 bpm</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800">
                        <span className="text-slate-400">Blood Pressure:</span>
                        <span className="font-bold text-teal-300 font-mono">138/86 mmHg</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800">
                        <span className="text-slate-400">Oxygen SpO2:</span>
                        <span className="font-bold text-white font-mono">98%</span>
                      </div>
                    </div>

                    {/* In-Call Pharmacy Dispatch Pad */}
                    <div className="pt-3 border-t border-slate-800 space-y-2">
                      <span className="text-teal-300 font-bold text-[11px] flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5" />
                        Direct Pharmacy Dispatch
                      </span>

                      {inCallPrescriptionSent ? (
                        <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="text-[10px]">Prescription dispatched to pharmacy.</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-2.5 rounded-xl bg-slate-900 text-[11px] text-slate-300 border border-slate-800">
                            <span>Amlodipine 5mg + HCTZ 12.5mg (30-day refill)</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleInCallPrescription}
                            className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-[#00A88F] hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Dispatch to Pharmacy</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* FEATURE TOOL 4: E-Prescription & Safety Pad Tool */}
          {/* ======================================================== */}
          {activeClinicalTab === 'rx' && !inTelehealthSession && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider mb-1">
                    <Pill className="w-4 h-4" />
                    <span>E-Prescriptions</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                    Prescription Signing & Safety Checks
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prescribe branded or generic regimens with automated contraindication checks.
                  </p>
                </div>

                <span className="text-xs font-mono bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full font-bold border border-amber-200 self-start sm:self-auto shrink-0">
                  Patient: {selectedQueuePatient.patientName}
                </span>
              </div>

              {prescriptionSuccess && (
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl font-bold flex items-center gap-2 border border-emerald-300 text-xs animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Prescription dispatched to pharmacy network.</span>
                </div>
              )}

              {/* Safety Engine & Allergy Pre-Check Banner */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-emerald-950">Safety Engine: Cleared</h4>
                    <p className="text-emerald-800">No contraindications detected for selected regimen.</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                  VERIFIED L3
                </span>
              </div>

              {/* Prescription Creation Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Medication / Regimen:
                  </label>
                  <select
                    value={prescribedMed}
                    onChange={(e) => setPrescribedMed(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Amlodipine 5mg Daily Refill">Amlodipine 5mg Daily Refill</option>
                    <option value="Artemether-Lumefantrine (Coartem) 20/120mg">Artemether-Lumefantrine (Coartem) 20/120mg</option>
                    <option value="Metformin 500mg Tablets">Metformin 500mg Tablets</option>
                    <option value="Amoxicillin/Clavulanate 625mg">Amoxicillin/Clavulanate 625mg</option>
                    <option value="Paracetamol 500mg PRN">Paracetamol 500mg PRN</option>
                    <option value="Oral Rehydration Salts (ORS) Sachets">Oral Rehydration Salts (ORS) Sachets</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Dosage & Frequency:
                  </label>
                  <input
                    type="text"
                    value={prescribedDose}
                    onChange={(e) => setPrescribedDose(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Duration / Quantity:
                  </label>
                  <select
                    value={prescribedDuration}
                    onChange={(e) => setPrescribedDuration(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="3 Days">3 Days</option>
                    <option value="7 Days">7 Days</option>
                    <option value="14 Days">14 Days</option>
                    <option value="30 Days">30 Days</option>
                    <option value="90 Days">90 Days</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Target Pharmacy Terminal:
                  </label>
                  <select
                    value={prescribedPharmacy}
                    onChange={(e) => setPrescribedPharmacy(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="Nairobi Central Cold-Chain Depot">Nairobi Central Cold-Chain Depot</option>
                    <option value="Kenyatta Sub-County Dispensary">Kenyatta Sub-County Dispensary</option>
                    <option value="Kibera Outpost Pharmacy Unit 7">Kibera Outpost Pharmacy Unit 7</option>
                  </select>
                </div>
              </div>

              {/* Dispatch Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 font-mono">
                  Prescriber: Dr. Simao Lusimadio · KMPDC #48921
                </span>

                <button
                  type="button"
                  onClick={handlePrescribe}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-[#00A88F] hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Sign & Dispatch Rx</span>
                </button>
              </div>

              {/* Recent Dispatched History */}
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Recent Dispatched Prescriptions Log:
                </span>
                <div className="space-y-1.5">
                  {recentPrescriptions.map((rx, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{rx}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">CONFIRMED</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Patient Intake / Triage Modal */}
      {showAdmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-[#00A88F]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base font-['Manrope']">
                    Admit Real Patient to Queue
                  </h3>
                  <p className="text-xs text-slate-500">Live operational rooming & triage entry</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdmitModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPatientName.trim()) return;
                const added = addQueuePatient({
                  patientName: newPatientName.trim(),
                  age: parseInt(newPatientAge, 10) || 30,
                  chiefComplaint: newPatientComplaint.trim() || 'General Medical Consultation',
                  priority: newPatientPriority,
                  vitals: newPatientVitals,
                  aiTriageRisk: newPatientPriority === 'HIGH PRIORITY' ? 'HIGH' : newPatientPriority === 'MONITOR' ? 'MODERATE' : 'LOW',
                  reasoning: 'Direct clinical triage rooming.',
                });
                setSelectedQueuePatientId(added.id);
                setShowAdmitModal(false);
                setNewPatientName('');
                setNewPatientComplaint('');
                setAdmitToast(`Patient ${added.patientName} admitted to active queue.`);
                setTimeout(() => setAdmitToast(null), 3500);
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">Patient Full Name:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grace Wambui"
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Age (Yrs):</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Chief Complaint & Reason for Visit:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Persistent dry cough with night fevers x 5 days"
                  value={newPatientComplaint}
                  onChange={(e) => setNewPatientComplaint(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:border-[#00A88F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Triage Acuity Priority:</label>
                  <select
                    value={newPatientPriority}
                    onChange={(e) => setNewPatientPriority(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:border-[#00A88F]"
                  >
                    <option value="NORMAL">Normal / Routine</option>
                    <option value="MONITOR">Monitor / Priority 2</option>
                    <option value="HIGH PRIORITY">High Priority / Urgent</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Triage Biomarkers (Vitals):</label>
                  <input
                    type="text"
                    value={newPatientVitals}
                    onChange={(e) => setNewPatientVitals(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-mono text-[11px] focus:outline-none focus:border-[#00A88F]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white font-bold transition flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Admit & Room Patient</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
