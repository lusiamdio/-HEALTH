import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  BookOpen,
  Sparkles,
  ShieldCheck,
  Activity,
  Wifi,
  WifiOff,
  Search,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Layers,
  Lock,
  Mail,
  KeyRound,
  User,
  Users,
  Stethoscope,
  Pill,
  Microscope,
  Building2,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Zap,
  AlertTriangle,
  Heart,
  Radio,
  Clock,
  Compass,
  Check,
  Eye,
  Sliders,
  Share2,
} from 'lucide-react';
import { UserRole } from '../types';
import { UserAccount } from '../data/userProfileStore';

interface HelpTutorialSectionProps {
  onClose: () => void;
  currentUser?: UserAccount;
  onNavigateToRoleTab?: (tabId: string) => void;
  onOpenAuthModal?: (mode: 'login' | 'register' | 'forgot-password' | 'verify') => void;
}

type TabKey = 'overview' | 'features' | 'getting-started' | 'faq' | 'auth-guide';
type FaqCategory = 'all' | 'auth' | 'clinical' | 'offline' | 'pharmacy' | 'privacy';

interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  keyPoints?: string[];
}

export const HelpTutorialSection: React.FC<HelpTutorialSectionProps> = ({
  onClose,
  currentUser,
  onNavigateToRoleTab,
  onOpenAuthModal,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFaqCategory, setSelectedFaqCategory] = useState<FaqCategory>('all');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>('faq-1');

  // Interactive Getting Started Checklist State
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const saved = localStorage.getItem('health_getting_started_checklist');
      return saved ? JSON.parse(saved) : { step1: true };
    } catch {
      return { step1: true };
    }
  });

  const toggleStep = (stepKey: string) => {
    setCompletedSteps((prev) => {
      const updated = { ...prev, [stepKey]: !prev[stepKey] };
      try {
        localStorage.setItem('health_getting_started_checklist', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const faqItems: FaqItem[] = [
    {
      id: 'faq-1',
      category: 'auth',
      question: 'How do I register a new clinical account and verify my email?',
      answer:
        'To register, click "Sign Up" from the Clinical Terminal or the profile menu. Provide your professional full name, email, password (minimum 8 characters with numbers and symbols), and select your clinical role. Once submitted, a 6-digit verification code is dispatched to your email. You can enter the code on the verification screen or click the instant verification button in the in-app notification to immediately verify your sovereign identity and earn +100 XP.',
      keyPoints: [
        'Registration is protected against duplicate emails',
        'Verification codes are 6-digit cryptographic tokens valid for 24 hours',
        'Verified accounts receive the "Verified Sovereign Identity" clearance badge',
      ],
    },
    {
      id: 'faq-2',
      category: 'auth',
      question: 'What should I do if I forgot my clinical password?',
      answer:
        'Navigate to the login screen and click "Forgot Password?". Enter the email address registered with your account. A 6-digit password reset code will be generated. Enter the code and set your new password (minimum 8 characters). Once reset, your credential record is updated securely in persistent storage, and you can sign in right away with your new credentials.',
      keyPoints: [
        'Fast 3-step reset: Request Code → Enter Code & New Password → Confirmation',
        'Includes live password strength meter to ensure secure passphrases',
        'Demo reset bypass code 882244 is also supported for rapid evaluation',
      ],
    },
    {
      id: 'faq-3',
      category: 'clinical',
      question: 'How does the Priority Clinician Queue and AI SOAP Copilot work?',
      answer:
        'The Doctor Priority Queue displays admitted patients sorted by urgency (High Priority, Moderate, Normal, Monitor). Clinicians can admit new patients with chief complaints and vital signs on-the-fly. The integrated AI SOAP Copilot analyzes vitals and symptoms to suggest Subjective, Objective, Assessment, and Plan notes, which clinicians can review, modify, and commit to the patient medical record.',
      keyPoints: [
        'Real-time triage scoring calibrated to African clinical burden benchmarks',
        '1-click patient admission modal with vitals and provisional diagnosis',
        'Zero-mock operational state: queue reflects real admitted patient records',
      ],
    },
    {
      id: 'faq-4',
      category: 'offline',
      question: 'How does !HEALTH operate without cellular or internet connectivity?',
      answer:
        'The platform is built on an offline-first architecture. When internet connectivity drops, !HEALTH seamlessly switches to Offline Mode. Field screenings, vitals, prescriptions, and lab accessions are recorded locally in encrypted IndexedDB/LocalStorage. When connectivity is restored—via cellular edge, Starlink LEO satellite, or LoRaWAN mesh relay—records are synchronized and verified with a cryptographic SHA-256 Merkle audit trail.',
      keyPoints: [
        'No data loss during remote field expeditions or power outages',
        'Real-time offline queue counter displays pending records',
        'Cryptographic audit ledger provides verifiable tamper-proof sync receipts',
      ],
    },
    {
      id: 'faq-5',
      category: 'pharmacy',
      question: 'What is the FEFO redistribution dashboard and anti-counterfeit sentinel?',
      answer:
        'FEFO stands for First-Expired, First-Out. The dashboard tracks batch expiration countdowns across district health posts and referral hospitals. When a rural clinic has surplus units that will expire before local burn rates consume them, the system generates an urgent salvage transfer manifest to move stock to high-volume referral centers. Additionally, the Counterfeit Sentinel uses spectroscopic barcode analysis to intercept counterfeit and degraded medicines.',
      keyPoints: [
        'Automated salvage efficiency calculations prevent medicine waste',
        'Cold-chain temperature excursion alerts (2–8°C monitoring)',
        '2D GS1 serialization scanning flags compromised medication batches',
      ],
    },
    {
      id: 'faq-6',
      category: 'privacy',
      question: 'How is patient privacy and role isolation enforced?',
      answer:
        'The platform implements Zero-Trust Role-Based Access Control (RBAC). A Patient can only view their personal health space, appointments, and prescriptions. Community Health Workers access field household triage. Doctors access practice management and clinical queues. Government personnel see aggregated disease cluster trends with differential privacy noise (ε=0.5) to guarantee individual patient anonymity.',
      keyPoints: [
        'Strict clearance levels from Level 1 (Community) to Level 5 (Super Admin)',
        'Patient Personal Health Space is strictly restricted to the patient dashboard',
        'HL7 FHIR R4 standard export with de-identification options',
      ],
    },
    {
      id: 'faq-7',
      category: 'clinical',
      question: 'How do Community Health Workers (CHWs) conduct offline household screenings?',
      answer:
        'CHWs equip tablets with the CHW Field Module. They can record household GPS coordinates, evaluate Mid-Upper Arm Circumference (MUAC) for acute malnutrition, administer rapid diagnostic tests (RDTs for Malaria/HIV), and issue digital referrals directly to sub-county physicians.',
      keyPoints: [
        'MUAC color-coded measurement (Red: SAM, Yellow: MAM, Green: Normal)',
        'Offline GPS geotagging for epidemiological cluster discovery',
        'Direct electronic referral dispatch with specialist routing',
      ],
    },
    {
      id: 'faq-8',
      category: 'clinical',
      question: 'Which African languages are supported in the AI Health Navigator?',
      answer:
        'The multilingual clinical navigator supports 12 regional languages: Swahili (Kiswahili), Amharic (አማርኛ), Hausa, Yoruba, Zulu (isiZulu), Xhosa (isiXhosa), Lingala, Kinyarwanda, Arabic, English, French, and Portuguese. It translates medical symptoms into clinical terminology and escalates red-flag symptoms to 24/7 emergency dispatch.',
      keyPoints: [
        'Native voice-to-text and clinical symptom lexicon',
        'Cultural symptom terminology adaptation for East, West, and Central Africa',
        'One-touch SOS button with nearest ambulance dispatch coordinates',
      ],
    },
  ];

  const filteredFaqs = useMemo(() => {
    return faqItems.filter((item) => {
      const matchesCategory = selectedFaqCategory === 'all' || item.category === selectedFaqCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.keyPoints && item.keyPoints.some((kp) => kp.toLowerCase().includes(searchQuery.toLowerCase())));
      return matchesCategory && matchesSearch;
    });
  }, [selectedFaqCategory, searchQuery]);

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-4 sm:py-6 px-3 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl border border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm border border-slate-700"
              title="Return to clinical workspace"
            >
              <ArrowLeft className="w-4 h-4 text-[#00A88F]" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-['Manrope'] font-black text-white text-sm sm:text-base tracking-tight">
                  <span className="text-[#00A88F]">!</span>Health Knowledge Base & Guide
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono border border-teal-500/30">
                  DOCS V2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Core functionalities, clinical workflows, getting started checklist & FAQ
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-700"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#00A88F]" />
                <span>Auth Portal</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('faq')}
              className="px-3.5 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-extrabold transition shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Browse FAQ</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-[#071A2B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4 text-[#00A88F]" />
            <span>Architecture & Roles</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('features')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'features'
                ? 'bg-[#071A2B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4 text-teal-400" />
            <span>Core Functionalities (8)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('getting-started')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'getting-started'
                ? 'bg-[#071A2B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Compass className="w-4 h-4 text-amber-500" />
            <span>Getting Started & Tips</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('faq')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'faq'
                ? 'bg-[#071A2B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-sky-500" />
            <span>Frequently Asked Questions</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('auth-guide')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'auth-guide'
                ? 'bg-[#071A2B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Lock className="w-4 h-4 text-purple-500" />
            <span>Authentication & Security Guide</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW & SYSTEM ARCHITECTURE */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Mission Hero Banner */}
            <div className="bg-gradient-to-br from-[#071A2B] via-[#0B253D] to-[#040D17] text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-950/80 border border-teal-500/30 text-teal-300 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#00A88F]" />
                  <span>Sovereign Health Intelligence Framework</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black font-['Manrope'] text-white tracking-tight">
                  Welcome to <span className="text-[#00A88F]">!HEALTH</span> Platform
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  !HEALTH is an all-in-one clinical intelligence, diagnostic accession, and rural healthcare access grid designed for high-availability healthcare delivery across African health systems. It bridges rural health outposts, community health workers, and national referral tertiary centers with offline mesh synchronization.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00A88F]" />
                    <span>8 Specialized Role Clearances</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00A88F]" />
                    <span>Zero-Data Loss Offline Architecture</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00A88F]" />
                    <span>12 Regional African Languages</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Role Spectrum Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
                    Role Clearances & Separation of Duty
                  </h3>
                  <p className="text-xs text-slate-500">
                    Each clinical actor operates within a strictly segregated, zero-trust workspace.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    role: 'doctor',
                    title: 'Doctor / Clinician',
                    icon: Stethoscope,
                    color: 'text-teal-600 bg-teal-50 border-teal-200',
                    features: ['Priority Triage Queue', 'AI SOAP Copilot', 'E-Prescription Pad', 'Telemedicine Suite'],
                    tabId: 'queue',
                  },
                  {
                    role: 'patient',
                    title: 'Patient & Family',
                    icon: Heart,
                    color: 'text-rose-600 bg-rose-50 border-rose-200',
                    features: ['Personal Health Space', 'Appointment Booking', 'Prescription Tracking', 'Lab Records'],
                    tabId: 'dashboard',
                  },
                  {
                    role: 'chw',
                    title: 'Community Health Worker',
                    icon: Users,
                    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
                    features: ['Household GPS Screening', 'MUAC Child Triage', 'Rapid Diagnostic Tests', 'Specialist Referrals'],
                    tabId: 'household',
                  },
                  {
                    role: 'pharmacist',
                    title: 'Pharmacy & Cold-Chain',
                    icon: Pill,
                    color: 'text-amber-600 bg-amber-50 border-amber-200',
                    features: ['FEFO Expiration Tracking', 'Salvage Redistribution', '2D Barcode Verification', 'Supply Depletion'],
                    tabId: 'pharmacy',
                  },
                  {
                    role: 'lab',
                    title: 'Diagnostic Laboratory',
                    icon: Microscope,
                    color: 'text-cyan-600 bg-cyan-50 border-cyan-200',
                    features: ['LIMS Specimen Chain', 'HL7 FHIR Accession', 'QR Barcode Intake', 'Critical Results Flagging'],
                    tabId: 'laboratory',
                  },
                  {
                    role: 'government',
                    title: 'National Command Center',
                    icon: Building2,
                    color: 'text-blue-600 bg-blue-50 border-blue-200',
                    features: ['Outbreak Surveillance', 'Bed Occupancy Matrix', 'Epidemic Hotspots', 'Inter-Facility Alerts'],
                    tabId: 'outbreak',
                  },
                  {
                    role: 'researcher',
                    title: 'Health Data Lab',
                    icon: FileSpreadsheet,
                    color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
                    features: ['Differential Privacy (ε=0.5)', 'Longitudinal Cohorts', 'Climate-Disease Regression', 'k-Anonymity'],
                    tabId: 'research',
                  },
                  {
                    role: 'admin',
                    title: 'Super Admin & AI Ethics',
                    icon: ShieldCheck,
                    color: 'text-purple-600 bg-purple-50 border-purple-200',
                    features: ['Multi-Role Governance', 'Model Bias Auditing', 'Node Key Rotation', 'Access Control Logs'],
                    tabId: 'roles',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.role}
                      className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3 hover:border-slate-300 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${item.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">
                          Level {item.role === 'admin' ? 5 : item.role === 'doctor' ? 3 : 2}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900">{item.title}</h4>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600">
                        {item.features.map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-slate-400" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CORE FUNCTIONALITIES DEEP DIVE */}
        {activeTab === 'features' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
                Core Clinical Modules & Operational Mechanics
              </h3>
              <p className="text-xs text-slate-500">
                Detailed breakdown of the 8 signature operational capabilities powering !HEALTH.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Feature 1 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#00A88F]">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      1. Clinician Priority Queue & AI SOAP Copilot
                    </h4>
                    <span className="text-[10px] text-teal-700 font-mono font-semibold">Doctor Perspective</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Allows physicians to admit emergency and outpatient walk-ins into a prioritized queue. The integrated AI engine assists by drafting structured Subjective, Objective, Assessment, and Plan (SOAP) clinical documentation from raw chief complaints and vital signs.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Real triage scoring: High, Moderate, Normal, and Monitor levels</div>
                  <div>• One-click patient admission modal with vitals recording</div>
                  <div>• Direct dispatch of e-prescriptions to district pharmacies</div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      2. Household GPS Screening & MUAC Triage
                    </h4>
                    <span className="text-[10px] text-emerald-700 font-mono font-semibold">CHW Perspective</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Community Health Workers use the screener in the field to log household evaluations. It records GPS coordinates, rapid diagnostic test (RDT) results for Malaria and HIV, and Mid-Upper Arm Circumference (MUAC) for acute malnutrition.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Fully functional offline with zero cellular connectivity</div>
                  <div>• Color-coded MUAC band (Red: SAM, Yellow: MAM, Green: Healthy)</div>
                  <div>• Direct referral transmission with specialist ward routing</div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      3. FEFO Expiration Redistribution & 2D Anti-Counterfeit
                    </h4>
                    <span className="text-[10px] text-amber-700 font-mono font-semibold">Pharmacist Perspective</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Calculates local medication burn rates against expiry dates (First-Expired, First-Out). When low-volume rural posts hold stock that would otherwise expire, the system creates automated salvage manifests to transfer units to high-volume referral hospitals.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Salvage efficiency calculations preventing stock wastage</div>
                  <div>• Real-time cold-chain temperature (2–8°C) monitoring</div>
                  <div>• 2D barcode scanner with chemical active API authentication</div>
                </div>
              </div>

              {/* Feature 4 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-600">
                    <Microscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      4. LIMS Specimen Chain of Custody & HL7/FHIR
                    </h4>
                    <span className="text-[10px] text-cyan-700 font-mono font-semibold">Lab Perspective</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Automated laboratory accession numbers mapped to international LOINC and SNOMED CT clinical codes. Provides an interactive drag-and-drop chain of custody from specimen collection at rural dispensaries to central reference lab verification.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Multi-assay PCR, GeneXpert, and blood culture workflows</div>
                  <div>• Automated critical result flagging with physician notification</div>
                  <div>• Seamless HL7/FHIR interoperability with legacy hospital databases</div>
                </div>
              </div>

              {/* Feature 5 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      5. Radiology DICOM Viewer & AI Heatmap Diagnostic
                    </h4>
                    <span className="text-[10px] text-purple-700 font-mono font-semibold">Doctor / Radiology Perspective</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Web-native DICOM radiologic imaging inspection suite with windowing, zoom, digital calipers, and deep-learning lung consolidation / tuberculosis heatmaps. Enables rural clinics to transmit X-rays for remote consultant radiologist sign-off.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Supports Chest X-ray, Obstetric Ultrasound, and CT modalities</div>
                  <div>• Grad-CAM activation overlays highlighting abnormal opacities</div>
                  <div>• Synchronous tele-consultation second opinion reviews</div>
                </div>
              </div>

              {/* Feature 6 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      6. Sovereign Mesh Sync & Merkle Audit Ledger
                    </h4>
                    <span className="text-[10px] text-slate-600 font-mono font-semibold">Platform Infrastructure</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Multi-protocol transmission engine supporting Cellular Edge (mTLS 1.3), Starlink LEO Satellite relays, and LoRaWAN long-range mesh radio. Every batch of records is cryptographically stamped with SHA-256 Merkle root hashes for zero-tamper auditability.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Multi-stage progress indicators during payload encryption</div>
                  <div>• Auditable hash verification against national DHIS2 nodes</div>
                  <div>• 1-click ledger download for regulatory health compliance</div>
                </div>
              </div>

              {/* Feature 7 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#00A88F]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      7. Multilingual AI Health Navigator (12 African Languages)
                    </h4>
                    <span className="text-[10px] text-teal-700 font-mono font-semibold">Patient & Public Access</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Conversational clinical navigator providing symptom triaging in Swahili, Amharic, Hausa, Yoruba, Zulu, Xhosa, Lingala, Kinyarwanda, Arabic, English, French, and Portuguese. Adapts cultural idioms and clinical inquiries into actionable advice.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Real-time speech synthesis and localized audio playback</div>
                  <div>• Red-flag symptom detection triggering emergency escalation</div>
                  <div>• Direct appointment scheduling with matched medical specialists</div>
                </div>
              </div>

              {/* Feature 8 */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                      8. SOS Emergency 24/7 Dispatch Grid
                    </h4>
                    <span className="text-[10px] text-rose-700 font-mono font-semibold">Emergency Services</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  One-tap emergency broadcast system connecting acute medical emergencies with the nearest county referral ambulances, maternal triage units, and trauma bays. Calculates road distance, estimated transit time, and bed availability.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono text-slate-700">
                  <div className="font-bold text-slate-900 text-[11px]">Key Highlights:</div>
                  <div>• Automated SMS and cellular dispatch to on-call response teams</div>
                  <div>• Live GPS patient tracking and real-time transit telemetry</div>
                  <div>• Integrated clinical handover note ready on hospital arrival</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GETTING STARTED & CLINICAL FIELD TIPS */}
        {activeTab === 'getting-started' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Interactive Orientation Checklist */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
                    Interactive Orientation Checklist
                  </h3>
                  <p className="text-xs text-slate-500">
                    Follow these 4 essential steps to configure your clinical terminal and verify operation.
                  </p>
                </div>
                <div className="text-xs font-mono text-[#00A88F] font-bold">
                  {Object.values(completedSteps).filter(Boolean).length} / 4 Completed
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'step1',
                    title: '1. Authenticate & Verify Your Identity',
                    desc: 'Sign up for a clinical account with your email and password, or use the pre-enrolled Dr. Simao Lusimadio credentials. Verify your email to earn the Verified Identity badge.',
                  },
                  {
                    key: 'step2',
                    title: '2. Select Your Country Node & Connectivity Mode',
                    desc: 'Open the left sidebar "Node & Network" menu. Choose between 12 Pan-African country nodes (Kenya, Nigeria, South Africa, etc.) and toggle between Online, Low-BW, or Offline mode.',
                  },
                  {
                    key: 'step3',
                    title: '3. Explore Your Role-Specific Operational Tools',
                    desc: 'Review the Role Access Control Bar at the top of your workspace. Try admitting a patient to the Queue (Doctor), recording a household visit (CHW), or reviewing FEFO batch expiration (Pharmacist).',
                  },
                  {
                    key: 'step4',
                    title: '4. Test Offline Mesh Sync & Audit Ledger',
                    desc: 'Simulate switching to Offline mode, queue changes, and click the Sync Offline button to watch the cryptographic Merkle root handshake and SHA-256 audit log generation.',
                  },
                ].map((step) => {
                  const isDone = completedSteps[step.key] || false;
                  return (
                    <div
                      key={step.key}
                      onClick={() => toggleStep(step.key)}
                      className={`p-4 rounded-xl border transition cursor-pointer flex items-start gap-3.5 ${
                        isDone ? 'bg-teal-50/40 border-teal-200' : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                          isDone ? 'bg-[#00A88F] text-white shadow-xs' : 'border border-slate-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className={`text-xs font-bold ${isDone ? 'text-teal-900 line-through' : 'text-slate-900'}`}>
                          {step.title}
                        </h4>
                        <p className="text-xs text-slate-600">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Field Operation Tips Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
                  <WifiOff className="w-4 h-4" />
                  <span>Remote Outpost Tip</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">Low-Bandwidth Optimization</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  In areas with 2G/EDGE cellular connections, toggle <strong>Low-Bandwidth Mode</strong> in the sidebar. This disables non-essential imagery, suppresses large background telemetry, and compresses FHIR JSON payloads by over 75%.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 text-[#00A88F] font-bold text-xs uppercase tracking-wider">
                  <Zap className="w-4 h-4" />
                  <span>Battery & Field Power</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">Solar & Power Preservation</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  When deployed on solar-powered mobile clinical vans, enable Dark Terminal mode and local caching. Database reads hit the local IndexedDB tier directly without waking the device radio transceiver.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 text-blue-600 font-bold text-xs uppercase tracking-wider">
                  <Sliders className="w-4 h-4" />
                  <span>Role Access Switcher</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">Multi-Perspective Testing</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Click <strong>Role Scope</strong> or <strong>Onboarding</strong> in the Role Access Control Bar to inspect permissions or switch perspectives (Doctor $\to$ Pharmacist $\to$ CHW) to test end-to-end clinical handoffs.
                </p>
              </div>
            </div>

            {/* Keyboard Shortcuts Reference */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                Clinical Fast-Navigation Shortcuts
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="text-slate-500 text-[11px]">Toggle Sidebar</span>
                  <kbd className="px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-slate-800 self-start mt-1">
                    Alt + S
                  </kbd>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="text-slate-500 text-[11px]">Emergency SOS</span>
                  <kbd className="px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-rose-600 self-start mt-1">
                    Alt + E
                  </kbd>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="text-slate-500 text-[11px]">AI Health Navigator</span>
                  <kbd className="px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-teal-600 self-start mt-1">
                    Alt + A
                  </kbd>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="text-slate-500 text-[11px]">Sync Offline Mesh</span>
                  <kbd className="px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-emerald-600 self-start mt-1">
                    Alt + M
                  </kbd>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FREQUENTLY ASKED QUESTIONS (FAQ) */}
        {activeTab === 'faq' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* FAQ Search & Filter Bar */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search clinical topics, email verification, offline sync, FEFO, passwords..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00A88F] focus:bg-white transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Category Filter Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-1">
                  {[
                    { id: 'all', label: 'All FAQs' },
                    { id: 'auth', label: 'Auth & Accounts' },
                    { id: 'clinical', label: 'Clinical Ops' },
                    { id: 'offline', label: 'Offline & Sync' },
                    { id: 'pharmacy', label: 'Pharmacy & Labs' },
                    { id: 'privacy', label: 'Security & Privacy' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedFaqCategory(cat.id as FaqCategory)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                        selectedFaqCategory === cat.id
                          ? 'bg-[#00A88F] text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* FAQ Accordion List */}
            <div className="space-y-3">
              {filteredFaqs.length === 0 ? (
                <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-2">
                  <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
                  <h4 className="font-bold text-slate-800 text-sm">No Matching Questions Found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try adjusting your search query or clear the filter to browse all clinical documentation topics.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedFaqCategory('all');
                    }}
                    className="px-4 py-2 bg-[#00A88F] text-white rounded-xl text-xs font-bold cursor-pointer transition hover:bg-[#008f7a]"
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isExpanded = expandedFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden transition"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaqId(isExpanded ? null : faq.id)}
                        className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-[#00A88F] flex items-center justify-center shrink-0">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 font-['Manrope']">
                            {faq.question}
                          </h4>
                        </div>
                        <div className="p-1 rounded-lg text-slate-400 hover:text-slate-600 shrink-0">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-5 pb-5 pt-1 text-xs text-slate-600 border-t border-slate-100 space-y-3 animate-in fade-in duration-150">
                          <p className="leading-relaxed">{faq.answer}</p>
                          {faq.keyPoints && faq.keyPoints.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 font-mono text-[11px] text-slate-700">
                              <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider">
                                Key Operational Takeaways:
                              </span>
                              {faq.keyPoints.map((point, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00A88F] shrink-0" />
                                  <span>{point}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 5: AUTHENTICATION & SECURITY GUIDE */}
        {activeTab === 'auth-guide' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
                  Complete User Authentication System Guide
                </h3>
                <p className="text-xs text-slate-500">
                  How !HEALTH manages secure registration, email verification, login credentials, and password resets.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Step 1 */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="flex items-center gap-2 text-teal-800 font-bold text-xs uppercase tracking-wider">
                    <User className="w-4 h-4 text-[#00A88F]" />
                    <span>1. User Registration</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">Email & Password Enrollment</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Practitioners register with their professional email, chosen clinical role, and password. The system checks for password complexity (minimum 8 characters, upper/lowercase, numbers, and symbols) and verifies that the email address is unique.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                    <Mail className="w-4 h-4 text-emerald-600" />
                    <span>2. Email Verification</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">6-Digit OTP & 1-Click Verification</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Upon signup, a 6-digit verification code is generated. The interactive in-app dispatch preview displays the simulated inbox message with a 1-click verify shortcut or code entry. Once confirmed, your account is marked as Verified Sovereign Identity.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-800 font-bold text-xs uppercase tracking-wider">
                    <KeyRound className="w-4 h-4 text-indigo-600" />
                    <span>3. Clinical Terminal Login</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">Credentials & Biometric WebAuthn</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Login authenticates using your registered email and password. Alternatively, hardware WebAuthn (Touch ID, Windows Hello, Face ID, or YubiKey) can be used for zero-password biometric authentication. Quick test account selectors are also available for reviewers.
                  </p>
                </div>

                {/* Step 4 */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="flex items-center gap-2 text-purple-800 font-bold text-xs uppercase tracking-wider">
                    <RefreshCw className="w-4 h-4 text-purple-600" />
                    <span>4. Password Reset</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">Self-Service Recovery Workflow</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    If credentials are lost, click "Forgot Password?". Enter your email address to receive a secure password reset code. Enter the reset code and establish a new password to restore full access immediately.
                  </p>
                </div>
              </div>

              {/* Action Banner */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 bg-teal-50/60 p-4 rounded-xl border border-teal-200">
                <div className="space-y-0.5">
                  <h5 className="font-bold text-xs text-teal-950 font-['Manrope']">
                    Test the Authentication System Live
                  </h5>
                  <p className="text-[11px] text-teal-800">
                    You can test registration, verification, login, and password reset right now.
                  </p>
                </div>
                {onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('register')}
                    className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-extrabold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Open Registration</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
