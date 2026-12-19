import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Activity,
  Bed,
  DollarSign,
  Calendar,
  AlertTriangle,
  Stethoscope,
  Eye,
  Pill,
  Microscope,
  Globe,
  Radio,
  CheckCircle2,
  Clock,
  Send,
  ArrowRight,
  TrendingUp,
  FileText,
  ShieldCheck,
  Share2,
  Search,
  Thermometer,
  Layers,
  Sparkles,
  QrCode,
  AlertCircle,
} from 'lucide-react';
import { CountryConfig, DoctorSubTab } from '../types';
import {
  PHARMACY_MEDICINES,
  LAB_SPECIMENS,
  EPIDEMIC_CLUSTERS,
} from '../data/mockData';
import {
  getSharedEvents,
  sendSharedEvent,
  ClinicalSharedEvent,
} from '../data/realTimeClinicalExchange';
import { IMAGES } from '../assets/images';

interface DoctorPracticeManagementSuiteProps {
  selectedCountry: CountryConfig;
  isSuperAdmin?: boolean;
  activeSubTab?: DoctorSubTab;
  onNavigateToTab?: (tab: DoctorSubTab) => void;
  onOpenConsultation?: (patientId?: string) => void;
}

export type PracticeTabType =
  | 'practice-summary'
  | 'radiology-overview'
  | 'pharmacy-overview'
  | 'lab-overview'
  | 'chw-overview'
  | 'epidemic-overview';

const subTabToPracticeTab: Record<string, PracticeTabType> = {
  practice: 'practice-summary',
  'radiology-ov': 'radiology-overview',
  'pharmacy-ov': 'pharmacy-overview',
  'lab-ov': 'lab-overview',
  'chw-ov': 'chw-overview',
  'epidemic-ov': 'epidemic-overview',
};

const practiceTabToSubTab: Record<PracticeTabType, DoctorSubTab> = {
  'practice-summary': 'practice',
  'radiology-overview': 'radiology-ov',
  'pharmacy-overview': 'pharmacy-ov',
  'lab-overview': 'lab-ov',
  'chw-overview': 'chw-ov',
  'epidemic-overview': 'epidemic-ov',
};

export const DoctorPracticeManagementSuite: React.FC<DoctorPracticeManagementSuiteProps> = ({
  selectedCountry,
  isSuperAdmin = false,
  activeSubTab,
  onNavigateToTab,
  onOpenConsultation,
}) => {
  const isAllowedPracticeTab = (tab: PracticeTabType) => {
    if (isSuperAdmin) return true;
    return tab === 'practice-summary' || tab === 'radiology-overview';
  };
  const [activePracticeTab, setActivePracticeTab] = useState<PracticeTabType>(() => {
    if (activeSubTab && subTabToPracticeTab[activeSubTab]) {
      const candidate = subTabToPracticeTab[activeSubTab];
      return isAllowedPracticeTab(candidate) ? candidate : 'practice-summary';
    }
    return 'practice-summary';
  });

  // Keep practice tab in sync with external subtab selection (e.g. from Left Sidebar)
  useEffect(() => {
    if (activeSubTab && subTabToPracticeTab[activeSubTab]) {
      const candidate = subTabToPracticeTab[activeSubTab];
      if (isAllowedPracticeTab(candidate)) {
        setActivePracticeTab(candidate);
      } else {
        setActivePracticeTab('practice-summary');
      }
    }
  }, [activeSubTab, isSuperAdmin]);

  const handleTabClick = (tab: PracticeTabType) => {
    if (!isAllowedPracticeTab(tab)) return;
    setActivePracticeTab(tab);
    onNavigateToTab?.(practiceTabToSubTab[tab]);
  };

  // Shared events for real-time tracking
  const [sharedEvents, setSharedEvents] = useState<ClinicalSharedEvent[]>(() => getSharedEvents());
  const [quickOrderText, setQuickOrderText] = useState('');
  const [quickOrderRole, setQuickOrderRole] = useState<'pharmacist' | 'lab' | 'government' | 'chw'>('pharmacist');
  const [orderSentMessage, setOrderSentMessage] = useState<string | null>(null);

  // --- Radiology AI Overview Tool States ---
  const [selectedScanId, setSelectedScanId] = useState<'scan-1' | 'scan-2' | 'scan-3'>('scan-1');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [radiologyActionFeedback, setRadiologyActionFeedback] = useState<string | null>(null);

  // --- Pharmacy Tool States ---
  const [pharmacySearch, setPharmacySearch] = useState('');
  const [pharmacyCategory, setPharmacyCategory] = useState<string>('all');
  const [pharmacyOrderMed, setPharmacyOrderMed] = useState('Artemether-Lumefantrine 20/120mg');
  const [pharmacyOrderQty, setPharmacyOrderQty] = useState('500');
  const [pharmacyActionFeedback, setPharmacyActionFeedback] = useState<string | null>(null);

  // --- Diagnostic Lab Tool States ---
  const [labFilterStatus, setLabFilterStatus] = useState<'all' | 'completed' | 'processing'>('all');
  const [orderLabPatient, setOrderLabPatient] = useState('Sarah Mutua (PAT-001)');
  const [orderLabPanel, setOrderLabPanel] = useState('Complete Blood Count (CBC) + Platelets');
  const [orderLabPriority, setOrderLabPriority] = useState<'stat' | 'routine'>('stat');
  const [labActionFeedback, setLabActionFeedback] = useState<string | null>(null);

  // --- CHW Outpost Tool States ---
  const [chwDirectiveText, setChwDirectiveText] = useState('');
  const [chwActionFeedback, setChwActionFeedback] = useState<string | null>(null);

  // --- Epidemic Grid Tool States ---
  const [selectedClusterId, setSelectedClusterId] = useState<string>('EPI-01');
  const [epidemicActionFeedback, setEpidemicActionFeedback] = useState<string | null>(null);

  // Generic directive dispatcher
  const handleSendRealTimeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickOrderText.trim()) return;

    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio (Practice Director)',
      targetRole: quickOrderRole,
      category:
        quickOrderRole === 'pharmacist'
          ? 'prescription'
          : quickOrderRole === 'lab'
          ? 'lab_result'
          : quickOrderRole === 'government'
          ? 'clinical_alert'
          : 'referral',
      title: `Practice Clinical Directive -> ${quickOrderRole.toUpperCase()}`,
      content: quickOrderText.trim(),
      priority: 'urgent',
    });

    setSharedEvents([newEvt, ...sharedEvents]);
    setQuickOrderText('');
    setOrderSentMessage(`Real-time directive dispatched to ${quickOrderRole.toUpperCase()} terminal.`);
    setTimeout(() => setOrderSentMessage(null), 3500);
  };

  // Radiology Peer Review Request
  const handleRequestRadiologyPeerReview = () => {
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'doctor',
      category: 'radiology_report',
      title: 'Peer Review Requested: Chest Radiograph CAD4TB Review',
      content: 'Requesting expert diagnostic confirmation from Dr. Amina Bello for CAD4TB risk score assessment.',
      priority: 'urgent',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setRadiologyActionFeedback('Radiology peer review requisition dispatched to Dr. Amina Bello (Edge DICOM Node).');
    setTimeout(() => setRadiologyActionFeedback(null), 3500);
  };

  // Sputum Gene-Xpert Requisition
  const handleOrderGeneXpert = () => {
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'lab',
      category: 'lab_result',
      title: 'STAT Sputum Gene-Xpert & Acid-Fast Bacilli Order',
      content: 'Urgent sputum PCR Gene-Xpert assay requested following high-risk CAD4TB chest radiography triage.',
      priority: 'urgent',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setRadiologyActionFeedback('STAT Sputum Gene-Xpert test panel dispatched to Diagnostic Laboratory Technologist.');
    setTimeout(() => setRadiologyActionFeedback(null), 3500);
  };

  // Pharmacy Emergency Restock Requisition
  const handleOrderPharmacyRestock = (e: React.FormEvent) => {
    e.preventDefault();
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio (Practice Director)',
      targetRole: 'pharmacist',
      category: 'prescription',
      title: `Emergency Requisition: ${pharmacyOrderQty} Units of ${pharmacyOrderMed}`,
      content: `Director authorization: Urgent depot allocation requested for ${pharmacyOrderMed} (${pharmacyOrderQty} units) to replenish practice reserves.`,
      priority: 'urgent',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setPharmacyActionFeedback(`Restock requisition for ${pharmacyOrderQty} units dispatched to Nairobi Central Depot.`);
    setTimeout(() => setPharmacyActionFeedback(null), 3500);
  };

  // STAT Lab Order Form Submission
  const handleOrderStatLab = (e: React.FormEvent) => {
    e.preventDefault();
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'lab',
      category: 'lab_result',
      title: `${orderLabPriority.toUpperCase()} Lab Diagnostic Order: ${orderLabPanel}`,
      content: `Patient: ${orderLabPatient}. Clinical panel: ${orderLabPanel}. Turnaround priority: ${orderLabPriority.toUpperCase()}.`,
      priority: orderLabPriority === 'stat' ? 'urgent' : 'routine',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setLabActionFeedback(`${orderLabPriority.toUpperCase()} test order for ${orderLabPanel} sent to Diagnostic Laboratory.`);
    setTimeout(() => setLabActionFeedback(null), 3500);
  };

  // CHW Directive Submission
  const handleSendChwDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chwDirectiveText.trim()) return;
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio',
      targetRole: 'chw',
      category: 'referral',
      title: 'Clinical Protocol Directive -> Frontline CHW Units',
      content: chwDirectiveText.trim(),
      priority: 'routine',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setChwDirectiveText('');
    setChwActionFeedback('Directive broadcast to all 14 CHW field tablets.');
    setTimeout(() => setChwActionFeedback(null), 3500);
  };

  // Epidemic Early Alert Broadcast
  const handleBroadcastEpidemicAlert = () => {
    const selectedCluster = EPIDEMIC_CLUSTERS.find((c) => c.id === selectedClusterId) || EPIDEMIC_CLUSTERS[0];
    if (!selectedCluster) return;
    const newEvt = sendSharedEvent({
      senderRole: 'doctor',
      senderName: 'Dr. Simao Lusimadio (Practice Director)',
      targetRole: 'government',
      category: 'clinical_alert',
      title: `Practice Outbreak Advisory: ${selectedCluster.disease} Alert in ${selectedCluster.region}`,
      content: `Clinical director escalation: Cluster ${selectedCluster.id} showing ${selectedCluster.trend} trend (${selectedCluster.caseCount} active cases). District bed surge protocol triggered.`,
      priority: 'urgent',
    });
    setSharedEvents([newEvt, ...sharedEvents]);
    setEpidemicActionFeedback(`Public health advisory for ${selectedCluster.disease} broadcast to National Command Center.`);
    setTimeout(() => setEpidemicActionFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Practice Header & KPI Strip */}
      <div className="bg-gradient-to-br from-[#071A2B] via-slate-900 to-[#071A2B] text-white p-6 rounded-3xl border border-teal-500/30 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-950/80 text-teal-300 text-xs font-bold border border-teal-500/40 mb-2">
              <Building2 className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Practice Management Hub</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-['Manrope'] tracking-tight">
              Kenyatta Central Referral Practice
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Practice operations, bed capacity, and department telemetry.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono text-emerald-300 font-bold">
              Operational · Node {selectedCountry.name}
            </span>
          </div>
        </div>

        {/* 4 Practice KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold mb-1">
              <span>Bed Occupancy</span>
              <Activity className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-black text-white font-['Manrope']">48 / 58</div>
            <div className="text-[11px] text-teal-300 mt-0.5">82.7% · 10 Available</div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold mb-1">
              <span>On-Duty Staff</span>
              <Users className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-white font-['Manrope']">18 Active</div>
            <div className="text-[11px] text-emerald-300 mt-0.5">Clinical roster active</div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold mb-1">
              <span>Settled Billing</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-white font-['Manrope']">KSh 52,400</div>
            <div className="text-[11px] text-amber-300 mt-0.5">32 Encounters cleared</div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold mb-1">
              <span>Real-Time Events</span>
              <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
            </div>
            <div className="text-2xl font-black text-white font-['Manrope']">{sharedEvents.length} Active</div>
            <div className="text-[11px] text-cyan-300 mt-0.5">Inter-role feed active</div>
          </div>
        </div>
      </div>

      {/* Synchronized Sub-Tabs Bar: Practice Management & Department Overviews */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleTabClick('practice-summary')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activePracticeTab === 'practice-summary'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 text-teal-400" />
          <span>Practice Operations</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabClick('radiology-overview')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activePracticeTab === 'radiology-overview'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-indigo-400" />
          <span>Radiology Overview</span>
        </button>

        {isSuperAdmin && (
          <>
            <button
              type="button"
              onClick={() => handleTabClick('pharmacy-overview')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activePracticeTab === 'pharmacy-overview'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Pill className="w-3.5 h-3.5 text-amber-400" />
              <span>Pharmacy Overview</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick('lab-overview')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activePracticeTab === 'lab-overview'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Microscope className="w-3.5 h-3.5 text-cyan-400" />
              <span>Lab Overview</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick('chw-overview')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activePracticeTab === 'chw-overview'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>CHW Overview</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick('epidemic-overview')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activePracticeTab === 'epidemic-overview'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>Epidemic Overview</span>
            </button>
          </>
        )}
      </div>

      {/* ======================================================== */}
      {/* 1. Practice Operations & Roster Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'practice-summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
          {/* Practice Roster & Shift Status (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                    Multi-Disciplinary Practice Roster & Terminal Activity
                  </h3>
                  <p className="text-xs text-slate-500">Live operational status across all practice nodes</p>
                </div>
                <span className="text-[11px] font-mono bg-teal-50 text-teal-700 px-2.5 py-1 rounded-full font-bold border border-teal-200">
                  Full Practice Sync
                </span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    name: 'Dr. Simao Lusimadio',
                    role: 'Chief Physician / Lead Clinician',
                    status: 'Active in Queue · Consulting',
                    icon: Stethoscope,
                    color: 'text-teal-600 bg-teal-50',
                    node: 'Central Telehealth Suite',
                  },
                  {
                    name: 'Dr. Amina Bello',
                    role: 'Consultant Radiologist',
                    status: 'CAD4TB Triage Live · 4 Scans Queued',
                    icon: Eye,
                    color: 'text-indigo-600 bg-indigo-50',
                    node: 'Edge DICOM Node (Lagos Hub)',
                  },
                  {
                    name: 'Pharm. David Mwangi',
                    role: 'Chief Dispensary Pharmacist',
                    status: 'Dispensing Refills · FEFO Active',
                    icon: Pill,
                    color: 'text-amber-600 bg-amber-50',
                    node: 'Nairobi Central Cold-Chain Depot',
                  },
                  {
                    name: 'Tariro Moyo',
                    role: 'Diagnostic Laboratory Technologist',
                    status: 'Accessioning Blood & PCR Specimen',
                    icon: Microscope,
                    color: 'text-cyan-600 bg-cyan-50',
                    node: 'Specimen Intake Barcode Station',
                  },
                  {
                    name: 'Mama Fatuma Odhiambo',
                    role: 'Community Health Worker Lead',
                    status: 'Field Syncing · 85 Households Surveyed',
                    icon: Users,
                    color: 'text-emerald-600 bg-emerald-50',
                    node: 'Kibera Outpost Roster Unit 7',
                  },
                  {
                    name: 'Director Kwesi Mensah',
                    role: 'National Public Health Liaison',
                    status: 'District Epidemic Grid Synchronized',
                    icon: Building2,
                    color: 'text-blue-600 bg-blue-50',
                    node: 'Command Center Node #0492',
                  },
                ].map((staff, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 hover:border-teal-400/60 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${staff.color}`}>
                        <staff.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900">{staff.name}</h4>
                          <span className="text-[10px] text-slate-500 font-medium">· {staff.role}</span>
                        </div>
                        <p className="text-[11px] text-emerald-700 font-semibold">{staff.status}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 hidden sm:inline-block">
                      {staff.node}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* In-Clinic Ward & Emergency Bed Tracking */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  In-Clinic Ward & Emergency Bed Tracking
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Real-Time Occupancy Sensor</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">General Ward</span>
                  <div className="text-lg font-black text-slate-900 mt-1">32 / 38</div>
                  <span className="text-[10px] text-emerald-600 font-semibold">6 Free Beds</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Maternal Ward</span>
                  <div className="text-lg font-black text-slate-900 mt-1">10 / 12</div>
                  <span className="text-[10px] text-emerald-600 font-semibold">2 Free Beds</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">ICU & HDU</span>
                  <div className="text-lg font-black text-amber-600 mt-1">5 / 6</div>
                  <span className="text-[10px] text-amber-700 font-semibold">1 Vent Available</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Isolation (Infectious)</span>
                  <div className="text-lg font-black text-slate-900 mt-1">1 / 4</div>
                  <span className="text-[10px] text-emerald-600 font-semibold">Negative Pressure</span>
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Directive Dispatcher & Live Inter-Role Log (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Live Inter-Role Directive Dispatcher */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <Send className="w-4 h-4 text-[#00A88F]" />
                <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Real-Time Clinical Directive Dispatch
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Send an immediate clinical directive that broadcasts directly into the targeted role's terminal.
              </p>

              {orderSentMessage && (
                <div className="mb-3 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-300 flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{orderSentMessage}</span>
                </div>
              )}

              <form onSubmit={handleSendRealTimeOrder} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Target Role Terminal:
                  </label>
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-semibold">
                    {[
                      { role: 'pharmacist', label: 'Pharmacy' },
                      { role: 'lab', label: 'Lab' },
                      { role: 'government', label: 'Command' },
                      { role: 'chw', label: 'CHW Field' },
                    ].map((t) => (
                      <button
                        key={t.role}
                        type="button"
                        onClick={() => setQuickOrderRole(t.role as any)}
                        className={`py-1.5 px-2 rounded-xl border text-center transition cursor-pointer text-[11px] ${
                          quickOrderRole === t.role
                            ? 'bg-[#00A88F] text-white border-[#00A88F] font-bold shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Directive or Order Details:
                  </label>
                  <textarea
                    rows={3}
                    value={quickOrderText}
                    onChange={(e) => setQuickOrderText(e.target.value)}
                    placeholder="e.g. Stat blood chemistry on patient PAT-001; Dispense pediatric malaria kit for sector 3..."
                    className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00A88F] resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-[#00A88F] hover:from-teal-400 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Broadcast Live Directive</span>
                </button>
              </form>
            </div>

            {/* Live Shared Event Stream */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Real-Time Clinical Event Feed
                </h3>
                <span className="text-[10px] font-mono text-teal-600 font-bold bg-teal-50 px-2 py-0.5 rounded-full">
                  LIVE INTER-ROLE
                </span>
              </div>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {sharedEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1 hover:border-slate-300 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{evt.title}</span>
                      <span className="text-[10px] text-slate-400">{evt.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{evt.content}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200/60 font-mono">
                      <span>From: {evt.senderName}</span>
                      <span className="text-teal-700 font-semibold uppercase">{evt.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. Radiology AI Overview Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'radiology-overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Top Headline & Quick Metrics */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Eye className="w-4 h-4" />
                  <span>Radiology AI</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Chest Radiography & CAD4TB Triage
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review edge AI scans, inspect heatmaps, and request radiologist peer reviews.
                </p>
              </div>
              <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full font-bold border border-indigo-200 self-start sm:self-auto shrink-0 font-mono">
                DICOM Ready
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-xs font-bold text-slate-600">Total Scans Evaluated Today</span>
                <div className="text-2xl font-black text-slate-900 mt-1">24 Scans</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Average AI inference latency: 1.8s</p>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200">
                <span className="text-xs font-bold text-rose-800">Tuberculosis High-Risk Flags</span>
                <div className="text-2xl font-black text-rose-600 mt-1">2 Flagged</div>
                <p className="text-[11px] text-rose-700 mt-0.5">CAD4TB score &gt; 60; sputum gene-Xpert ordered</p>
              </div>
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200">
                <span className="text-xs font-bold text-indigo-800">Specialist Peer Reviews</span>
                <div className="text-2xl font-black text-indigo-600 mt-1">5 Verified</div>
                <p className="text-[11px] text-indigo-700 mt-0.5">Dr. Amina Bello signed clinical impressions</p>
              </div>
            </div>
          </div>

          {/* Interactive Scan Inspection Tool */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Interactive CAD4TB DICOM Scan Viewer & Analysis Tool
                </h4>
                <p className="text-xs text-slate-500">Select a patient radiograph to examine AI pulmonary findings</p>
              </div>

              {/* Patient Scan Selector */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'scan-1', label: 'Sarah Mutua (Normal)' },
                  { id: 'scan-2', label: 'John Ochieng (High Risk)' },
                  { id: 'scan-3', label: 'Mary Wanjiku (Pneumonia)' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedScanId(s.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedScanId === s.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {radiologyActionFeedback && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{radiologyActionFeedback}</span>
              </div>
            )}

            {/* Scan Viewer Simulation */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Radiograph display (7 cols) */}
              <div className="lg:col-span-7 bg-slate-950 rounded-2xl p-4 text-white relative overflow-hidden border border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3 border-b border-slate-800 pb-2">
                  <span className="font-mono font-bold text-teal-400">
                    {selectedScanId === 'scan-1' && 'PAT-001 · PA View Chest Radiograph (120 kVp, 3.2 mAs)'}
                    {selectedScanId === 'scan-2' && 'PAT-008 · Apical Chest View (125 kVp, 4.0 mAs)'}
                    {selectedScanId === 'scan-3' && 'PAT-012 · Bilateral Basilar View (115 kVp, 3.0 mAs)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHeatmap(!showHeatmap)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      showHeatmap
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>{showHeatmap ? 'Saliency Heatmap: ON' : 'Saliency Heatmap: OFF'}</span>
                  </button>
                </div>

                <div className="relative aspect-4/3 w-full bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center">
                  <img
                    src={IMAGES.xrayChestScan}
                    alt="DICOM X-Ray View"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover filter contrast-125 brightness-90"
                  />
                  {showHeatmap && (
                    <div
                      className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
                        selectedScanId === 'scan-2'
                          ? 'bg-gradient-to-tr from-transparent via-rose-500/30 to-amber-500/40 mix-blend-screen'
                          : selectedScanId === 'scan-3'
                          ? 'bg-gradient-to-b from-transparent via-cyan-500/20 to-blue-500/40 mix-blend-screen'
                          : 'bg-gradient-to-r from-emerald-500/10 via-teal-500/15 to-transparent mix-blend-screen'
                      }`}
                    />
                  )}
                  {showHeatmap && selectedScanId === 'scan-2' && (
                    <div className="absolute top-1/4 right-1/3 w-24 h-24 rounded-full border-2 border-rose-500 border-dashed animate-pulse flex items-center justify-center bg-rose-500/20">
                      <span className="text-[10px] bg-rose-950 text-rose-300 px-1 rounded font-mono font-bold">
                        CAD4TB: 78
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-800 font-mono">
                  <span>Pixel Spacing: 0.143mm · Window Center: 40 · Window Width: 400</span>
                  <span className="text-emerald-400">Lossless Compressed</span>
                </div>
              </div>

              {/* AI Diagnostic Findings & Quick Tools (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                      AI Diagnostic Inference
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono uppercase ${
                        selectedScanId === 'scan-1'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedScanId === 'scan-2'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedScanId === 'scan-1' && 'NORMAL (SCORE 14/100)'}
                      {selectedScanId === 'scan-2' && 'SUSPICIOUS TB (SCORE 78/100)'}
                      {selectedScanId === 'scan-3' && 'BACTERIAL INFILTRATE (54/100)'}
                    </span>
                  </div>

                  <p className="text-slate-700 leading-relaxed text-xs">
                    {selectedScanId === 'scan-1' &&
                      'Apical lung fields clear bilaterally without nodular densities or cavitations. Cardiothoracic ratio 0.48 (Normal). Stable cardiovascular findings correlating with hypertension management.'}
                    {selectedScanId === 'scan-2' &&
                      'Right apical pulmonary consolidation with early cavitation suspicious for active Mycobacterium tuberculosis. Prompt sputum Gene-Xpert and contact tracing recommended.'}
                    {selectedScanId === 'scan-3' &&
                      'Left lower lobe alveolar opacification with air bronchograms, consistent with community-acquired bacterial pneumonia. No pleural effusion.'}
                  </p>

                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <span className="text-[11px] font-bold text-slate-600 block">
                      Doctor Direct Clinical Tools:
                    </span>
                    <button
                      type="button"
                      onClick={handleRequestRadiologyPeerReview}
                      className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Request Peer Review (Dr. Bello)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOrderGeneXpert}
                      className="w-full py-2 px-3 bg-cyan-700 hover:bg-cyan-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95"
                    >
                      <Microscope className="w-3.5 h-3.5" />
                      <span>Order Sputum Gene-Xpert to Lab</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. Pharmacy & Supply Overview Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'pharmacy-overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Pill className="w-4 h-4" />
                  <span>Pharmacy Stock</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Medicine Reserves & Cold-Chain
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monitor essential drugs, track cold-chain telemetry, and request emergency restocks.
                </p>
              </div>
              <span className="text-xs bg-amber-50 text-amber-700 px-3 py-1.5 rounded-full font-bold border border-amber-200 self-start sm:self-auto shrink-0 font-mono">
                Depot Active
              </span>
            </div>

            {/* Cold-Chain IoT Status Card */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Thermometer className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Solar IoT Cold-Chain Telemetry: Depots #1 & #2</h4>
                  <p className="text-slate-600">Vaccine & insulin temperature: <strong>+3.8°C</strong> (Safe 2°C–8°C). Solar battery backup: <strong>98%</strong>.</p>
                </div>
              </div>
              <span className="text-[11px] font-mono bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">
                COLD-CHAIN SECURE
              </span>
            </div>
          </div>

          {pharmacyActionFeedback && (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{pharmacyActionFeedback}</span>
            </div>
          )}

          {/* Interactive Pharmacy Tools Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Inventory List & Search (8 cols) */}
            <div className="lg:col-span-8 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={pharmacySearch}
                    onChange={(e) => setPharmacySearch(e.target.value)}
                    placeholder="Search medicines by name or category..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
                  {['all', 'Antimalarial', 'Cardiovascular', 'Antibiotic'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPharmacyCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer capitalize text-[11px] ${
                        pharmacyCategory === cat
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {PHARMACY_MEDICINES.filter((med) => {
                  const matchSearch =
                    med.name.toLowerCase().includes(pharmacySearch.toLowerCase()) ||
                    med.category.toLowerCase().includes(pharmacySearch.toLowerCase());
                  const matchCategory =
                    pharmacyCategory === 'all' ||
                    med.category.toLowerCase().includes(pharmacyCategory.toLowerCase());
                  return matchSearch && matchCategory;
                }).map((med) => (
                  <div
                    key={med.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between hover:border-amber-400 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900 truncate">{med.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            med.quantity < 200
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {med.quantity < 200 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{med.category} · Batch LOT-{med.id}</p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-600">Stock: <strong>{med.quantity}</strong> units</span>
                      <span className="text-amber-700 font-bold">{med.priceFormatted}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Emergency Replenishment Dispatch Form (4 cols) */}
            <div className="lg:col-span-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Send className="w-4 h-4 text-amber-600" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Emergency Restock Order
                </h4>
              </div>

              <form onSubmit={handleOrderPharmacyRestock} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Regimen to Replenish:
                  </label>
                  <select
                    value={pharmacyOrderMed}
                    onChange={(e) => setPharmacyOrderMed(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="Artemether-Lumefantrine 20/120mg">Artemether-Lumefantrine 20/120mg</option>
                    <option value="Amlodipine 5mg Tablets">Amlodipine 5mg Tablets</option>
                    <option value="Amoxicillin/Clavulanate 625mg">Amoxicillin/Clavulanate 625mg</option>
                    <option value="Metformin 500mg Tablets">Metformin 500mg Tablets</option>
                    <option value="Oral Rehydration Salts (ORS) Sachets">Oral Rehydration Salts (ORS) Sachets</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Requested Order Quantity:
                  </label>
                  <input
                    type="number"
                    value={pharmacyOrderQty}
                    onChange={(e) => setPharmacyOrderQty(e.target.value)}
                    min="50"
                    max="5000"
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Dispatch Requisition to Pharmacy</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. Diagnostic Lab Overview Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'lab-overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-cyan-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Microscope className="w-4 h-4" />
                  <span>Doctor Practice Overview · Diagnostic Laboratory Hub</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Specimen Barcode Custody, PCR Analyzers & STAT Orders
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct doctor authority: Order urgent clinical diagnostic panels and track turnaround time across blood and molecular specimen.
                </p>
              </div>
              <span className="text-xs bg-cyan-50 text-cyan-700 px-3 py-1.5 rounded-full font-bold border border-cyan-200 self-start sm:self-auto shrink-0 font-mono">
                PCR & Chemistry Live
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Roche Cobas Analyzer</span>
                <div className="text-base font-bold text-slate-900 mt-0.5">Online · 99.2% Calibrated</div>
                <span className="text-[10px] text-emerald-600 font-semibold">Chemistry & Electrolytes</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">GeneXpert 16-Module</span>
                <div className="text-base font-bold text-slate-900 mt-0.5">14 Active · 2 Idle</div>
                <span className="text-[10px] text-emerald-600 font-semibold">TB & Viral Load PCR</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Sysmex Automated Hematology</span>
                <div className="text-base font-bold text-slate-900 mt-0.5">Turnaround: 18 mins</div>
                <span className="text-[10px] text-emerald-600 font-semibold">CBC & Differential Count</span>
              </div>
            </div>
          </div>

          {labActionFeedback && (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{labActionFeedback}</span>
            </div>
          )}

          {/* Tools Grid: STAT Lab Order Form & Specimen Tracker */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Specimen Custody List (7 cols) */}
            <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Laboratory Specimen Intake & Barcode Custody
                </h4>
                <div className="flex items-center gap-1 text-[11px] font-bold">
                  {(['all', 'processing', 'completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLabFilterStatus(st)}
                      className={`px-2.5 py-1 rounded-lg capitalize transition cursor-pointer ${
                        labFilterStatus === st
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {LAB_SPECIMENS.filter((sp) => labFilterStatus === 'all' || sp.status === labFilterStatus).map((specimen) => (
                  <div
                    key={specimen.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          LAB-{specimen.id}
                        </span>
                        <h4 className="font-bold text-slate-900">{specimen.testType}</h4>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            specimen.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {specimen.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Sample: {specimen.specimen} · Patient: {specimen.patientName} · {specimen.collectedAt}
                      </p>
                    </div>

                    <div className="text-right sm:shrink-0">
                      <span className="font-bold text-slate-800 block text-[11px]">
                        {specimen.result ? specimen.result : 'Processing in Analyzer'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Flag: {specimen.flag?.toUpperCase() || 'NORMAL'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Order STAT Clinical Laboratory Panel Tool (5 cols) */}
            <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Microscope className="w-4 h-4 text-cyan-600" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Order Clinical Lab Diagnostic Panel
                </h4>
              </div>

              <form onSubmit={handleOrderStatLab} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Patient:
                  </label>
                  <select
                    value={orderLabPatient}
                    onChange={(e) => setOrderLabPatient(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="Sarah Mutua (PAT-001)">Sarah Mutua (PAT-001)</option>
                    <option value="John Ochieng (PAT-008)">John Ochieng (PAT-008)</option>
                    <option value="Mary Wanjiku (PAT-012)">Mary Wanjiku (PAT-012)</option>
                    <option value="David Kimani (PAT-024)">David Kimani (PAT-024)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Diagnostic Panel:
                  </label>
                  <select
                    value={orderLabPanel}
                    onChange={(e) => setOrderLabPanel(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="Complete Blood Count (CBC) + Platelets">Complete Blood Count (CBC) + Platelets</option>
                    <option value="Comprehensive Metabolic Panel (CMP) + eGFR">Comprehensive Metabolic Panel (CMP) + eGFR</option>
                    <option value="Sputum Gene-Xpert MTB/RIF Molecular Assay">Sputum Gene-Xpert MTB/RIF Molecular Assay</option>
                    <option value="Rapid Malaria Antigen + Peripheral Blood Smear">Rapid Malaria Antigen + Peripheral Blood Smear</option>
                    <option value="CD4 T-Cell Count & Viral Load Quantitative">CD4 T-Cell Count & Viral Load Quantitative</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Urgency Priority:
                  </label>
                  <div className="grid grid-cols-2 gap-2 font-semibold">
                    <button
                      type="button"
                      onClick={() => setOrderLabPriority('stat')}
                      className={`p-2 rounded-xl border text-center transition cursor-pointer text-xs ${
                        orderLabPriority === 'stat'
                          ? 'bg-rose-600 text-white border-rose-600 font-bold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      STAT (30-min Urgent)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderLabPriority('routine')}
                      className={`p-2 rounded-xl border text-center transition cursor-pointer text-xs ${
                        orderLabPriority === 'routine'
                          ? 'bg-cyan-600 text-white border-cyan-600 font-bold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Routine (4-Hour)
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Authorize & Dispatch to Laboratory</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. CHW Field Outpost Overview Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'chw-overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Users className="w-4 h-4" />
                  <span>CHW Outposts</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Rural Screenings & Field Referrals
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review urgent referrals, launch tele-consultations, and issue frontline directives.
                </p>
              </div>
              <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full font-bold border border-emerald-200 self-start sm:self-auto shrink-0 font-mono">
                14 Field Tablets
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-xs font-bold text-slate-600">Households Evaluated</span>
                <div className="text-2xl font-black text-slate-900 mt-1">310 Homes</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Kibera, Mathare & Kangemi rural corridors</p>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200">
                <span className="text-xs font-bold text-rose-800">Pending Urgent Doctor Referrals</span>
                <div className="text-2xl font-black text-rose-600 mt-1">3 Referrals</div>
                <p className="text-[11px] text-rose-700 mt-0.5">High fever, dehydration & infant coughs</p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                <span className="text-xs font-bold text-emerald-800">Offline Caching Sync Rate</span>
                <div className="text-2xl font-black text-emerald-600 mt-1">100% Synced</div>
                <p className="text-[11px] text-emerald-700 mt-0.5">P2P Bluetooth mesh synchronization healthy</p>
              </div>
            </div>
          </div>

          {chwActionFeedback && (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{chwActionFeedback}</span>
            </div>
          )}

          {/* Tools Grid: Pending Field Referrals & Directive Broadcaster */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Urgent Field Referrals (7 cols) */}
            <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope'] border-b border-slate-100 pb-3">
                Urgent Rural Referrals Awaiting Doctor Action
              </h4>

              <div className="space-y-3">
                {[
                  {
                    id: 'REF-01',
                    patient: 'Baby Amani (14 months)',
                    complaint: 'Severe Acute Malnutrition (MUAC 11.2cm, Red Zone), Persistent Diarrhea',
                    chw: 'CHW Mama Fatuma',
                    outpost: 'Kibera Outpost Unit 7',
                    urgency: 'HIGH PRIORITY',
                  },
                  {
                    id: 'REF-02',
                    patient: 'Zainab Hassan (28 yrs)',
                    complaint: 'Antepartum Hemorrhage 32 weeks, elevated BP 155/95',
                    chw: 'CHW Joseph Ouko',
                    outpost: 'Kangemi Clinic Sub-Center',
                    urgency: 'CRITICAL',
                  },
                  {
                    id: 'REF-03',
                    patient: 'Kiprono Cheruiyot (62 yrs)',
                    complaint: 'Diabetic Foot Ulcer with localized erythema, fasting glucose 18.2 mmol/L',
                    chw: 'CHW Grace Muthoni',
                    outpost: 'Mathare North Sector 4',
                    urgency: 'MODERATE',
                  },
                ].map((ref) => (
                  <div
                    key={ref.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900">{ref.patient}</h4>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            ref.urgency === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ref.urgency}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">{ref.complaint}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1 font-mono">
                        <span>Reported by: {ref.chw}</span>
                        <span>· {ref.outpost}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenConsultation?.();
                        setChwActionFeedback(`Accepted referral for ${ref.patient}. Loading clinical consultation workstation.`);
                      }}
                      className="px-3.5 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition self-start sm:self-center shrink-0 cursor-pointer shadow-xs active:scale-95"
                    >
                      Accept & Teleconsult
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Directive Broadcaster to Field Tablets (5 cols) */}
            <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Send className="w-4 h-4 text-emerald-600" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Broadcast Directive to CHW Tablets
                </h4>
              </div>

              <form onSubmit={handleSendChwDirective} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Guidance / Clinical Directive for Outposts:
                  </label>
                  <textarea
                    rows={4}
                    value={chwDirectiveText}
                    onChange={(e) => setChwDirectiveText(e.target.value)}
                    placeholder="e.g. Prioritize maternal blood pressure screenings in Sector 3; Administer Vitamin A supplements for children under 5..."
                    className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-[#00A88F] hover:from-emerald-500 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Broadcast to 14 Field Tablets</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. Epidemic Surveillance Overview Toolset */}
      {/* ======================================================== */}
      {activePracticeTab === 'epidemic-overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-blue-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Globe className="w-4 h-4" />
                  <span>Epidemic Surveillance</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Outbreak Clusters & Early Warnings
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monitor outbreak indicators, bed strain, and dispatch clinical advisories.
                </p>
              </div>
              <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full font-bold border border-blue-200 self-start sm:self-auto shrink-0 font-mono">
                WHO Afro & AU-CDC Sync
              </span>
            </div>
          </div>

          {epidemicActionFeedback && (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{epidemicActionFeedback}</span>
            </div>
          )}

          {/* Interactive Outbreak Cluster Cards & Advisory Tool */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cluster List (8 cols) */}
            <div className="lg:col-span-8 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope'] border-b border-slate-100 pb-3">
                Active Pan-African Outbreak Surveillance Clusters
              </h4>

              <div className="space-y-3">
                {EPIDEMIC_CLUSTERS.map((cluster) => {
                  const isSelected = selectedClusterId === cluster.id;
                  return (
                    <div
                      key={cluster.id}
                      onClick={() => setSelectedClusterId(cluster.id)}
                      className={`p-4 rounded-2xl border transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue-500 shadow-xs'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{cluster.disease}</span>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                cluster.trend === 'increasing'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {cluster.trend.toUpperCase()} ({cluster.percentageChange > 0 ? `+${cluster.percentageChange}%` : `${cluster.percentageChange}%`})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Region: {cluster.region} · Active Case Index: {cluster.caseCount.toLocaleString()} cases
                          </p>
                        </div>

                        <div className="text-right sm:shrink-0 font-mono text-xs">
                          <span className="text-teal-800 font-bold block">
                            Confidence: {cluster.confidence}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Alert: {cluster.alertLevel.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Outbreak Containment Actions & Broadcast (4 cols) */}
            <div className="lg:col-span-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Clinical Outbreak Action
                </h4>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-700 block mb-1">Selected Cluster:</span>
                  <div className="text-xs font-bold text-slate-900">
                    {EPIDEMIC_CLUSTERS.find((c) => c.id === selectedClusterId)?.disease} · {EPIDEMIC_CLUSTERS.find((c) => c.id === selectedClusterId)?.region}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Risk classification: High alert. Water testing and oral rehydration supplies pre-positioned.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleBroadcastEpidemicAlert}
                  className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Broadcast Advisory to Command</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
