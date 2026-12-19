import React, { useState, useEffect } from 'react';
import {
  Globe,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Cpu,
  Building2,
  Users,
  Activity,
  MapPin,
  Compass,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldAlert,
  Truck,
  Satellite,
  Navigation,
  Radio,
  Package,
  HeartPulse,
  Send,
  Plus,
  Clock,
  Check,
  Search,
  Filter,
  Flame,
  ShieldCheck,
  FileText,
  Bed,
} from 'lucide-react';
import {
  CountryConfig,
  EpidemicCluster,
  HealthEquityRegion,
  CHWVisit,
  GovernmentSubTab,
} from '../types';
import { EPIDEMIC_CLUSTERS, HEALTH_EQUITY_REGIONS } from '../data/mockData';
import { MedicineSupplyMap } from './MedicineSupplyMap';
import { RuralDiseaseTrendChart } from './RuralDiseaseTrendChart';
import { sendSharedEvent } from '../data/realTimeClinicalExchange';

interface NationalCommandViewProps {
  selectedCountry: CountryConfig;
  ruralGpsVisits?: CHWVisit[];
  activeSubTab?: GovernmentSubTab;
  onSubTabChange?: (tab: GovernmentSubTab) => void;
  activeToolTrigger?: string | null;
}

export const NationalCommandView: React.FC<NationalCommandViewProps> = ({
  selectedCountry,
  ruralGpsVisits = [],
  activeSubTab,
  onSubTabChange,
  activeToolTrigger,
}) => {
  const [activeTab, setActiveTab] = useState<GovernmentSubTab>(() => activeSubTab || 'outbreak');
  const [selectedCluster, setSelectedCluster] = useState<EpidemicCluster | null>(() => EPIDEMIC_CLUSTERS[0] || null);
  const [investigationAssigned, setInvestigationAssigned] = useState(false);
  const [activeDiseaseFilter, setActiveDiseaseFilter] = useState<string>('All');
  const [selectedHubAlert, setSelectedHubAlert] = useState<string | null>(null);
  const [approvedAllocations, setApprovedAllocations] = useState<string[]>([]);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // Synchronize with external activeSubTab
  useEffect(() => {
    if (activeSubTab) {
      setActiveTab(activeSubTab);
    }
  }, [activeSubTab]);

  // Handle active tool triggers from RoleAccessControlBar
  useEffect(() => {
    if (activeToolTrigger === 'tool-ewars-map') {
      handleTabSwitch('outbreak');
    } else if (activeToolTrigger === 'tool-bed-capacity') {
      handleTabSwitch('icu');
    } else if (activeToolTrigger === 'tool-stockpile-monitor') {
      handleTabSwitch('stockpile');
    } else if (activeToolTrigger === 'tool-policy-broadcast') {
      handleTabSwitch('directives');
    }
  }, [activeToolTrigger]);

  const handleTabSwitch = (tab: GovernmentSubTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  // --- Feature 3: District Bed & ICU Capacity States ---
  const [hospitalBeds, setHospitalBeds] = useState([
    {
      id: 'HOSP-01',
      name: 'Kenyatta National Referral Hospital',
      region: 'Nairobi Central',
      totalBeds: 1800,
      occupiedBeds: 1602,
      occupancyRate: 89,
      icuTotal: 64,
      icuAvailable: 8,
      ventilatorsTotal: 42,
      ventilatorsAvailable: 12,
      isolationBeds: 50,
      isolationAvailable: 14,
      status: 'High Demand',
    },
    {
      id: 'HOSP-02',
      name: 'Lagos University Teaching Hospital (LUTH)',
      region: 'Lagos Mainland',
      totalBeds: 1200,
      occupiedBeds: 1104,
      occupancyRate: 92,
      icuTotal: 48,
      icuAvailable: 4,
      ventilatorsTotal: 30,
      ventilatorsAvailable: 6,
      isolationBeds: 40,
      isolationAvailable: 6,
      status: 'Critical Surge',
    },
    {
      id: 'HOSP-03',
      name: 'Chris Hani Baragwanath Academic Hospital',
      region: 'Gauteng / Soweto',
      totalBeds: 3200,
      occupiedBeds: 2688,
      occupancyRate: 84,
      icuTotal: 96,
      icuAvailable: 18,
      ventilatorsTotal: 68,
      ventilatorsAvailable: 20,
      isolationBeds: 80,
      isolationAvailable: 25,
      status: 'Operational',
    },
    {
      id: 'HOSP-04',
      name: 'King Faisal National Hospital',
      region: 'Kigali Urban Corridor',
      totalBeds: 650,
      occupiedBeds: 494,
      occupancyRate: 76,
      icuTotal: 32,
      icuAvailable: 10,
      ventilatorsTotal: 24,
      ventilatorsAvailable: 9,
      isolationBeds: 30,
      isolationAvailable: 18,
      status: 'Stable Buffer',
    },
    {
      id: 'HOSP-05',
      name: 'Korle Bu Teaching Hospital',
      region: 'Greater Accra',
      totalBeds: 2000,
      occupiedBeds: 1760,
      occupancyRate: 88,
      icuTotal: 52,
      icuAvailable: 7,
      ventilatorsTotal: 36,
      ventilatorsAvailable: 8,
      isolationBeds: 45,
      isolationAvailable: 11,
      status: 'High Demand',
    },
  ]);

  const [selectedHospitalForSurge, setSelectedHospitalForSurge] = useState<string>('HOSP-01');
  const [surgeBedsCount, setSurgeBedsCount] = useState<number>(20);

  const handleAuthorizeSurgeBeds = () => {
    const hosp = hospitalBeds.find((h) => h.id === selectedHospitalForSurge);
    if (!hosp) return;

    setHospitalBeds((prev) =>
      prev.map((h) =>
        h.id === selectedHospitalForSurge
          ? {
              ...h,
              totalBeds: h.totalBeds + surgeBedsCount,
              isolationBeds: h.isolationBeds + surgeBedsCount,
              isolationAvailable: h.isolationAvailable + surgeBedsCount,
            }
          : h
      )
    );

    sendSharedEvent({
      senderRole: 'government',
      senderName: 'National Epidemic Command PHEOC',
      targetRole: 'doctor',
      category: 'clinical_alert',
      title: `Surge Bed Allocation: +${surgeBedsCount} Isolation Beds at ${hosp.name}`,
      content: `National Command authorization: Added ${surgeBedsCount} temporary emergency isolation beds to ${hosp.name} (${hosp.region}) following regional viral monitoring directive.`,
      priority: 'urgent',
    });

    setActionToast(`Authorized +${surgeBedsCount} surge isolation beds for ${hosp.name}.`);
    setTimeout(() => setActionToast(null), 4000);
  };

  // --- Feature 4: Strategic Stockpile Tracker States ---
  const [stockpileItems, setStockpileItems] = useState([
    {
      id: 'STK-01',
      name: "Ringer's Lactate & Normal Saline IV Fluids",
      quantity: 84000,
      unit: 'Liters',
      bufferDays: 34,
      status: 'Optimal',
      depot: 'Central Medical Stores, Nairobi',
      temperature: 'Ambient (20-25°C)',
    },
    {
      id: 'STK-02',
      name: 'Cholera Oral Rehydration Salts (ORS) Sachets',
      quantity: 240000,
      unit: 'Sachets',
      bufferDays: 48,
      status: 'Optimal',
      depot: 'Lake Basin Emergency Depot, Kisumu',
      temperature: 'Dry Storage',
    },
    {
      id: 'STK-03',
      name: 'Rabies Post-Exposure Prophylaxis Vaccines',
      quantity: 6200,
      unit: 'Vials',
      bufferDays: 14,
      status: 'Low Reserve',
      depot: 'Cold Chain Hub, Entebbe Corridor',
      temperature: 'Solar Cold-Chain 3.8°C',
    },
    {
      id: 'STK-04',
      name: 'Artemisinin Dual Combination (Coartem) Courses',
      quantity: 180000,
      unit: 'Treatments',
      bufferDays: 42,
      status: 'Optimal',
      depot: 'Strategic Health Reserve, Lagos',
      temperature: 'Climate-Controlled',
    },
    {
      id: 'STK-05',
      name: 'Maternal Oxytocin 10 IU Injection',
      quantity: 32000,
      unit: 'Ampoules',
      bufferDays: 22,
      status: 'Good',
      depot: 'Maternal Health Depot, Kigali',
      temperature: 'Solar Direct Drive 4.1°C',
    },
    {
      id: 'STK-06',
      name: 'Medical Liquid Oxygen Cylinders (40L)',
      quantity: 4800,
      unit: 'Cylinders',
      bufferDays: 28,
      status: 'Optimal',
      depot: 'District Compressed Gas Reserve, Accra',
      temperature: 'Pressurized Storage',
    },
  ]);

  const [selectedStockpileItem, setSelectedStockpileItem] = useState<string>('STK-02');
  const [releaseQuantity, setReleaseQuantity] = useState<number>(10000);
  const [releaseDestination, setReleaseDestination] = useState<string>('Northern Province Lake Basin Cluster');

  const handleAuthorizeStockpileRelease = (e: React.FormEvent) => {
    e.preventDefault();
    const item = stockpileItems.find((s) => s.id === selectedStockpileItem);
    if (!item) return;

    setStockpileItems((prev) =>
      prev.map((s) =>
        s.id === selectedStockpileItem
          ? {
              ...s,
              quantity: Math.max(0, s.quantity - releaseQuantity),
              bufferDays: Math.max(5, s.bufferDays - Math.ceil(releaseQuantity / 5000)),
            }
          : s
      )
    );

    sendSharedEvent({
      senderRole: 'government',
      senderName: 'National Epidemic Command PHEOC',
      targetRole: 'pharmacist',
      category: 'clinical_alert',
      title: `Emergency Stockpile Dispatch: ${releaseQuantity} ${item.unit} ${item.name}`,
      content: `Dispatched from sovereign reserves to ${releaseDestination}. Priority transit authorized under National Health Emergency Act.`,
      priority: 'urgent',
    });

    setActionToast(`Dispatched ${releaseQuantity} ${item.unit} of ${item.name} to ${releaseDestination}.`);
    setTimeout(() => setActionToast(null), 4000);
  };

  // --- Feature 5: Emergency Policy Directives States ---
  const [directivesList, setDirectivesList] = useState([
    {
      id: 'DIR-2026-08',
      title: 'Mandatory Waterborne Rapid Diagnostic Screening at Primary Sentinel Sites',
      category: 'Outbreak Protocol',
      urgency: 'LEVEL 3 URGENT',
      target: 'All Registered District Clinics & CHW Mobile Hubs',
      timestamp: 'Today · 08:30 EAT',
      issuedBy: 'Director Kwesi Appiah (PHEOC Director)',
      content: 'Following localized spikes in watery diarrhea in Sector 4 and Lake Basin tributaries, all presenting patients with dehydration must receive immediate point-of-care cholera dipsticks before routine discharge.',
      acknowledgedCount: 4218,
      totalTargets: 4821,
    },
    {
      id: 'DIR-2026-07',
      title: 'Antimalarial Artemisinin First-Line Stock Conservation Directive',
      category: 'Supply Preservation',
      urgency: 'LEVEL 2 ADVISORY',
      target: 'Secondary District Hospitals & Retail Dispensaries',
      timestamp: '3 Days Ago · 14:15 EAT',
      issuedBy: 'Ministry of Health Pharmacy Directorate',
      content: 'Prescription of parenteral artesunate is restricted to microscopic/RDT confirmed severe falciparum cases with signs of cerebral involvement or persistent vomiting to conserve regional reserves.',
      acknowledgedCount: 4790,
      totalTargets: 4821,
    },
    {
      id: 'DIR-2026-06',
      title: 'Inter-District Healthcare Worker Mobile Task Force Relocation',
      category: 'Workforce Deployment',
      urgency: 'LEVEL 1 OPERATIONAL',
      target: 'Mobile Health Vans & County Health Boards',
      timestamp: '1 Week Ago · 11:00 EAT',
      issuedBy: 'National Epidemic Response Coordinator',
      content: 'Authorizing the redeployment of 40 frontline Community Health Worker trainers to Northern Frontier pastoralist migration routes for preemptive vaccination ring fencing.',
      acknowledgedCount: 4821,
      totalTargets: 4821,
    },
  ]);

  const [newDirectiveTitle, setNewDirectiveTitle] = useState('');
  const [newDirectiveCategory, setNewDirectiveCategory] = useState('Outbreak Containment');
  const [newDirectiveUrgency, setNewDirectiveUrgency] = useState('LEVEL 3 URGENT');
  const [newDirectiveTarget, setNewDirectiveTarget] = useState('All Registered Clinicians & Facilities');
  const [newDirectiveContent, setNewDirectiveContent] = useState('');

  const handleBroadcastDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDirectiveTitle || !newDirectiveContent) return;

    const newDir = {
      id: `DIR-2026-${Math.floor(Math.random() * 80 + 10)}`,
      title: newDirectiveTitle,
      category: newDirectiveCategory,
      urgency: newDirectiveUrgency,
      target: newDirectiveTarget,
      timestamp: 'Just now',
      issuedBy: 'Director Kwesi Appiah · National Epidemic Command',
      content: newDirectiveContent,
      acknowledgedCount: 1,
      totalTargets: 4821,
    };

    setDirectivesList([newDir, ...directivesList]);

    sendSharedEvent({
      senderRole: 'government',
      senderName: 'National Epidemic Command PHEOC',
      targetRole: 'all',
      category: 'clinical_alert',
      title: `EMERGENCY DIRECTIVE: ${newDirectiveTitle}`,
      content: `${newDirectiveContent} [Urgency: ${newDirectiveUrgency} · Target: ${newDirectiveTarget}]`,
      priority: 'urgent',
    });

    setActionToast(`Emergency Directive Broadcasted to 4,821 facilities & mobile tablets across ${selectedCountry.name}.`);
    setNewDirectiveTitle('');
    setNewDirectiveContent('');
    setTimeout(() => setActionToast(null), 4500);
  };

  const filteredClusters =
    activeDiseaseFilter === 'All'
      ? EPIDEMIC_CLUSTERS
      : EPIDEMIC_CLUSTERS.filter((c) => c.disease === activeDiseaseFilter);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Toast Notification */}
      {actionToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#071A2B] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-blue-500/40 text-xs font-bold flex items-center gap-2.5 animate-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Command Header Banner */}
      <div className="bg-[#071A2B] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-500/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-blue-300">
              Command Center · {selectedCountry.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            Director Kwesi Appiah · PHEOC
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Africa CDC & WHO Afro reporting nodes synchronized.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-blue-950/80 border border-blue-500/40 text-blue-300 text-xs font-mono font-bold flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            <span>CONNECTED</span>
          </span>
        </div>
      </div>

      {/* High-Level Command Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Covered Population
          </span>
          <p className="text-3xl font-black text-slate-900 mt-1 font-mono">12.8M</p>
          <span className="text-[11px] text-slate-500">Registered IDs</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Connected Facilities
          </span>
          <p className="text-3xl font-black text-blue-600 mt-1 font-mono">4,821</p>
          <span className="text-[11px] text-slate-500">Hospitals & clinics</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-teal-700 uppercase tracking-wider flex items-center gap-1">
            <Bed className="w-3.5 h-3.5 text-teal-600" />
            Regional ICU Beds
          </span>
          <p className="text-3xl font-black text-teal-600 mt-1 font-mono">292 Total</p>
          <span className="text-[11px] text-teal-700">39 Available</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Active EWARS Alerts
          </span>
          <p className="text-3xl font-black text-amber-600 mt-1 font-mono">3 Active</p>
          <span className="text-[11px] text-slate-500">Automated active</span>
        </div>
      </div>

      {/* Synchronized 7 Government Feature Sub-Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-200 scrollbar-none">
        <button
          type="button"
          onClick={() => handleTabSwitch('outbreak')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'outbreak'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-3.5 h-3.5 text-blue-400" />
          <span>Outbreak Map</span>
          <span className="text-[10px] bg-blue-950 text-blue-300 px-1.5 py-0.2 rounded font-mono">
            {EPIDEMIC_CLUSTERS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('surveillance')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'surveillance'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>Early Alerts (EWARS)</span>
          <span className="text-[9px] bg-amber-950 text-amber-300 px-1.5 py-0.2 rounded font-mono">
            EWARS
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('icu')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'icu'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 text-teal-400" />
          <span>Bed & ICU Capacity</span>
          <span className="text-[9px] bg-teal-950 text-teal-300 px-1.5 py-0.2 rounded font-mono">
            5 HOSP
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('stockpile')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'stockpile'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-400" />
          <span>Strategic Reserves</span>
          <span className="text-[9px] bg-indigo-950 text-indigo-300 px-1.5 py-0.2 rounded font-mono">
            DEPOT
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('directives')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'directives'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Radio className="w-3.5 h-3.5 text-rose-400" />
          <span>Emergency Directives</span>
          <span className="text-[10px] bg-rose-950 text-rose-300 px-1.5 py-0.2 rounded-full font-mono">
            {directivesList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('supply-chain')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'supply-chain'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Truck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Supply Chain Map</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('equity')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'equity'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5 text-cyan-400" />
          <span>Health Equity</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* FEATURE 1: Pan-African Outbreak Map */}
      {/* ======================================================== */}
      {activeTab === 'outbreak' && (
        <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider mb-1">
                <Globe className="w-4 h-4" />
                <span>Geospatial Surveillance</span>
              </div>
              <h3 className="text-xl font-extrabold text-white font-['Manrope']">
                Epidemic Outbreak Map
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live cluster surveillance across clinics and field units.
              </p>
            </div>

            {/* Map Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Normal
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> Monitoring
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" /> Emerging
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" /> Outbreak
              </span>
            </div>
          </div>

          {/* Interactive Outbreak Visualization Stage */}
          <div className="relative w-full h-[400px] bg-slate-900/90 rounded-2xl overflow-hidden border border-slate-800 p-6 flex flex-col justify-between">
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#00A88F_1px,transparent_1px)] [background-size:20px_20px]" />

            {/* African Map Clusters */}
            <div className="relative z-10 w-full h-full">
              {/* Cluster 1: Cholera (Zambia/DRC border) */}
              <div
                onClick={() => setSelectedCluster(EPIDEMIC_CLUSTERS[0])}
                className="absolute top-1/2 left-1/2 -translate-x-6 translate-y-8 cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-full bg-amber-500 text-black flex items-center justify-center font-bold text-xs shadow-lg shadow-amber-500/50 animate-bounce">
                  <Activity className="w-4 h-4 text-black" />
                </div>
                <div className="hidden group-hover:block absolute bottom-9 left-1/2 -translate-x-1/2 bg-black/95 text-amber-200 border border-amber-500/50 text-[11px] p-2.5 rounded-xl whitespace-nowrap shadow-xl z-20 font-bold">
                  Cholera Cluster · Northern Province (420 cases, +17%) · Click to Inspect
                </div>
              </div>

              {/* Cluster 2: Malaria (Lake Victoria Basin) */}
              <div
                onClick={() => setSelectedCluster(EPIDEMIC_CLUSTERS[1])}
                className="absolute top-1/2 left-2/3 -translate-x-12 translate-y-2 cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs shadow-lg shadow-rose-600/50 animate-pulse">
                  <AlertTriangle className="w-4.5 h-4.5 text-white" />
                </div>
                <div className="hidden group-hover:block absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/95 text-rose-200 border border-rose-500/50 text-[11px] p-2.5 rounded-xl whitespace-nowrap shadow-xl z-20 font-bold">
                  Malaria Surge · Lake Victoria Basin (2,840 cases, +12%) · Click to Inspect
                </div>
              </div>

              {/* Cluster 3: Respiratory (Sahel/Northern Nigeria) */}
              <div
                onClick={() => setSelectedCluster(EPIDEMIC_CLUSTERS[3])}
                className="absolute top-1/4 left-1/3 cursor-pointer group"
              >
                <div className="w-7 h-7 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-xs shadow">
                  <Radio className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="hidden group-hover:block absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/95 text-blue-200 border border-blue-500/50 text-[11px] p-2.5 rounded-xl whitespace-nowrap shadow-xl z-20 font-bold">
                  Acute Respiratory · Sahel PM2.5 monitoring · Click to Inspect
                </div>
              </div>

              {/* Cluster 4: TB (Southern Corridor) */}
              <div
                onClick={() => setSelectedCluster(EPIDEMIC_CLUSTERS[2])}
                className="absolute bottom-1/4 left-1/2 translate-x-4 cursor-pointer group"
              >
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow">
                  <MapPin className="w-3 h-3 text-white" />
                </div>
                <div className="hidden group-hover:block absolute bottom-7 left-1/2 -translate-x-1/2 bg-black/95 text-emerald-200 border border-emerald-500/50 text-[11px] p-2.5 rounded-xl whitespace-nowrap shadow-xl z-20 font-bold">
                  Tuberculosis · Controlled stable rates (-3.2%) · Click to Inspect
                </div>
              </div>
            </div>

            {/* Selected cluster drawer at bottom of map */}
            {selectedCluster && (
              <div className="relative z-10 bg-slate-950/95 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-blue-400 text-sm font-['Manrope']">
                      Inspecting Cluster: {selectedCluster.disease} ({selectedCluster.region})
                    </span>
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono">
                      Confidence: {selectedCluster.confidence}
                    </span>
                  </div>
                  <p className="text-slate-300 mt-1 line-clamp-1">
                    Signals: {selectedCluster.signals.join(' • ')}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('surveillance')}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition cursor-pointer"
                  >
                    Triage Signals
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('directives')}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition cursor-pointer"
                  >
                    Draft Advisory
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 2: Epidemic Early Alerts & Signals */}
      {/* ======================================================== */}
      {activeTab === 'surveillance' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Disease Activity Vectors */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-1">
              <span className="text-xs text-slate-600 font-medium">Malaria Transmission</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-black text-rose-600 font-mono">↑ 12%</span>
                <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded">
                  Spike
                </span>
              </div>
              <p className="text-[10px] text-slate-600">Lake Victoria basin rain patterns</p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-1">
              <span className="text-xs text-slate-600 font-medium">Cholera Risk Signal</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-black text-amber-600 font-mono">↑ 7%</span>
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                  Early Alert
                </span>
              </div>
              <p className="text-[10px] text-slate-600">Northern Province water tests</p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-1">
              <span className="text-xs text-slate-600 font-medium">Tuberculosis Incidence</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-black text-slate-800 font-mono">→ Stable</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                  Controlled
                </span>
              </div>
              <p className="text-[10px] text-slate-600">91% treatment completion</p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-1">
              <span className="text-xs text-slate-600 font-medium">Acute Respiratory</span>
              <div className="flex items-center justify-between">
                <span className="text-xl font-black text-blue-600 font-mono">↑ 4%</span>
                <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded">
                  Monitoring
                </span>
              </div>
              <p className="text-[10px] text-slate-600">Sahel dust particulate exposure</p>
            </div>
          </div>

          {/* AI OUTBREAK EARLY WARNING ALERT BANNER */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-400 p-6 rounded-3xl space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-200 text-amber-900 rounded">
                      EWARS EARLY SIGNAL
                    </span>
                    <span className="text-xs text-amber-900 font-semibold">
                      Assessment: HIGH ALERT
                    </span>
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-lg font-['Manrope'] mt-0.5">
                    Potential Cholera & Acute Waterborne Activity Detected
                  </h3>
                </div>
              </div>

              <span className="text-xs font-bold text-amber-900 bg-white/90 px-3 py-1.5 rounded-xl border border-amber-300">
                Region: Northern Province & Border Corridor
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
                Triangulated Sensor & Health Signals:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-white rounded-xl border border-amber-200 text-xs text-slate-800 shadow-2xs">
                  <span className="font-bold text-amber-700 block text-base font-mono">+17%</span>
                  <span>Gastrointestinal primary clinic visits across 18 sentinel sites</span>
                </div>
                <div className="p-3.5 bg-white rounded-xl border border-amber-200 text-xs text-slate-800 shadow-2xs">
                  <span className="font-bold text-amber-700 block text-base font-mono">+22%</span>
                  <span>District laboratory stool antigen confirmation requests</span>
                </div>
                <div className="p-3.5 bg-white rounded-xl border border-amber-200 text-xs text-slate-800 shadow-2xs">
                  <span className="font-bold text-amber-700 block text-base font-mono">+11%</span>
                  <span>Pharmacy drawdown on ORS rehydration sachets & ciprofloxacin</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-amber-900 font-medium">
                Clinical Protocol: Early-warning intelligence to trigger rapid field verification, not an automated unilateral quarantine.
              </p>

              <button
                type="button"
                onClick={() => {
                  setInvestigationAssigned(true);
                  sendSharedEvent({
                    senderRole: 'government',
                    senderName: 'National Epidemic Command PHEOC',
                    targetRole: 'chw',
                    category: 'clinical_alert',
                    title: 'Rapid Field Investigation Team Deployed (Cholera Cluster)',
                    content: 'Field epidemiologists deployed to Northern Province sentinel sites with rapid diagnostic kits and water testing reagents.',
                    priority: 'urgent',
                  });
                  setActionToast('Rapid Field Investigation Team deployed to Northern Province.');
                  setTimeout(() => setActionToast(null), 4000);
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
              >
                {investigationAssigned ? 'Investigation Field Team Dispatched ✓' : 'Assign Rapid Field Investigation'}
              </button>
            </div>
          </div>

          {/* RURAL GEOLOCATION EPIDEMIC SURVEILLANCE FEED */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Satellite className="w-4 h-4 text-teal-600" />
                  <h4 className="text-sm font-bold text-slate-900 font-['Manrope']">
                    Rural Geolocation Surveillance Stream (Live Coordinate Metadata)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Automated GPS metadata captured during community household screenings feeds real-time spatial clustering
                </p>
              </div>

              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-emerald-600 animate-pulse" />
                <span>Sub-County GPS Sensor Feeds Active</span>
              </span>
            </div>

            {/* List of recent rural records captured with coordinates */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  id: 'RUR-GPS-108',
                  patient: 'Baby Kiprono (18mo)',
                  location: 'Zone 4, Kibera West Sector',
                  coords: { lat: -1.314205, lng: 36.786512, acc: 4.8, alt: 1678 },
                  condition: 'High fever (38.9°C), Chills, RDT+ Malaria',
                  time: '12 mins ago',
                  priority: 'urgent',
                },
                {
                  id: 'RUR-GPS-109',
                  patient: 'Mama Fatuma',
                  location: 'Kibera Outskirts Settlement B',
                  coords: { lat: -1.317892, lng: 36.789124, acc: 5.2, alt: 1682 },
                  condition: 'Mild fever (37.8°C), dehydration observation',
                  time: '34 mins ago',
                  priority: 'routine',
                },
                {
                  id: 'RUR-GPS-110',
                  patient: 'Ezekiel Omwamba',
                  location: 'Deep Rural Sector Cluster 7',
                  coords: { lat: -1.320411, lng: 36.782015, acc: 3.9, alt: 1671 },
                  condition: 'Persistent cough, sputum tracking, vitals stable',
                  time: '52 mins ago',
                  priority: 'routine',
                },
                ...ruralGpsVisits.map((v) => ({
                  id: v.id,
                  patient: v.headOfHousehold,
                  location: v.location,
                  coords: {
                    lat: v.coordinates?.latitude ?? -1.314205,
                    lng: v.coordinates?.longitude ?? 36.786512,
                    acc: v.coordinates?.accuracyMeters ?? 4.8,
                    alt: v.coordinates?.altitudeMeters ?? 1678,
                  },
                  condition: v.lastScreeningNotes || 'Screening note recorded',
                  time: 'Just now',
                  priority: v.priority,
                })),
              ].slice(0, 3).map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-teal-50/30 transition space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{item.patient}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.priority === 'urgent'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.priority.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {item.condition}
                  </p>

                  <div className="pt-2 border-t border-slate-200 text-[11px] space-y-1">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>{item.location}</span>
                      <span className="font-mono text-teal-700">{item.time}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200 flex items-center justify-between font-mono text-[10px] text-slate-700">
                      <span className="flex items-center gap-1 text-[#00A88F] font-semibold">
                        <MapPin className="w-3 h-3" />
                        {item.coords.lat}°, {item.coords.lng}°
                      </span>
                      <span className="text-slate-500">±{item.coords.acc}m</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RURAL DISEASE OUTBREAK TREND LINE CHART */}
          <RuralDiseaseTrendChart />
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 3: District Hospital Bed & ICU Capacity Tracker */}
      {/* ======================================================== */}
      {activeTab === 'icu' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-teal-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Building2 className="w-4 h-4" />
                  <span>Hospital Capacity</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Bed & ICU Capacity Tracker
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bed, isolation ward, and ventilator status across tertiary centers.
                </p>
              </div>

              {/* Quick Surge Allocation Action */}
              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
                <select
                  value={selectedHospitalForSurge}
                  onChange={(e) => setSelectedHospitalForSurge(e.target.value)}
                  className="p-2 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                >
                  {hospitalBeds.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAuthorizeSurgeBeds}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-extrabold rounded-xl transition cursor-pointer"
                >
                  + Add 20 Surge Beds
                </button>
              </div>
            </div>

            {/* Hospital Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {hospitalBeds.map((hosp) => (
                <div
                  key={hosp.id}
                  className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-md transition space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 block">
                        {hosp.region}
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-base font-['Manrope']">
                        {hosp.name}
                      </h4>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                        hosp.occupancyRate > 90
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : hosp.occupancyRate > 80
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {hosp.status} ({hosp.occupancyRate}%)
                    </span>
                  </div>

                  {/* Occupancy Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                      <span>Total Bed Occupancy</span>
                      <span className="font-mono font-bold text-slate-900">
                        {hosp.occupiedBeds} / {hosp.totalBeds} beds
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          hosp.occupancyRate > 90
                            ? 'bg-rose-600'
                            : hosp.occupancyRate > 80
                            ? 'bg-amber-500'
                            : 'bg-teal-500'
                        }`}
                        style={{ width: `${hosp.occupancyRate}%` }}
                      />
                    </div>
                  </div>

                  {/* Sub-Metric Cards: ICU, Ventilators, Isolation */}
                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">
                        ICU Beds Free
                      </span>
                      <p className="text-xl font-black text-teal-700 font-mono">
                        {hosp.icuAvailable} <span className="text-xs text-slate-400 font-normal">/ {hosp.icuTotal}</span>
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">
                        Ventilators
                      </span>
                      <p className="text-xl font-black text-blue-700 font-mono">
                        {hosp.ventilatorsAvailable} <span className="text-xs text-slate-400 font-normal">/ {hosp.ventilatorsTotal}</span>
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">
                        Isolation Beds
                      </span>
                      <p className="text-xl font-black text-amber-700 font-mono">
                        {hosp.isolationAvailable} <span className="text-xs text-slate-400 font-normal">/ {hosp.isolationBeds}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 4: National Strategic Sovereign Stockpile Tracker */}
      {/* ======================================================== */}
      {activeTab === 'stockpile' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Layers className="w-4 h-4" />
                  <span>Strategic Reserves</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  National Stockpile Tracker
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reserve levels for IV fluids, rehydration packs, vaccines, and oxygen.
                </p>
              </div>

              <span className="text-xs font-mono bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full font-bold border border-indigo-200">
                PHEOC Strategic Reserve
              </span>
            </div>

            {/* Stockpile Inventory Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {stockpileItems.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 hover:bg-white transition space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        item.status === 'Optimal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'Good'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.status} ({item.bufferDays} Days Buffer)
                    </span>

                    <span className="text-[10px] font-mono text-slate-400">{item.id}</span>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm font-['Manrope']">
                      {item.name}
                    </h4>
                    <p className="text-2xl font-black text-slate-900 font-mono mt-1">
                      {item.quantity.toLocaleString()} <span className="text-xs text-slate-500 font-normal">{item.unit}</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Depot:</span>
                      <span className="font-semibold text-slate-700">{item.depot}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Storage Telemetry:</span>
                      <span className="font-mono text-teal-700">{item.temperature}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Emergency Stockpile Release Tool Form */}
            <div className="bg-gradient-to-br from-indigo-50 to-slate-50 p-6 rounded-3xl border border-indigo-200 space-y-4">
              <div className="flex items-center gap-2 border-b border-indigo-200 pb-3">
                <Package className="w-5 h-5 text-indigo-600" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Authorize Emergency Strategic Stockpile Release
                </h4>
              </div>

              <form onSubmit={handleAuthorizeStockpileRelease} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Stockpile Resource:
                  </label>
                  <select
                    value={selectedStockpileItem}
                    onChange={(e) => setSelectedStockpileItem(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    {stockpileItems.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.quantity.toLocaleString()} {s.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Release Quantity:
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={releaseQuantity}
                    onChange={(e) => setReleaseQuantity(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Destination Region / Sentinel Cluster:
                  </label>
                  <input
                    type="text"
                    required
                    value={releaseDestination}
                    onChange={(e) => setReleaseDestination(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Authorize & Dispatch Emergency Reserves</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 5: Emergency Policy Directives Broadcaster */}
      {/* ======================================================== */}
      {activeTab === 'directives' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Radio className="w-4 h-4" />
                  <span>Policy Directives</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Emergency Health Directives
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Broadcast priority advisories and protocol alerts to clinical terminals.
                </p>
              </div>

              <span className="text-xs font-mono bg-rose-50 text-rose-700 px-3 py-1.5 rounded-full font-bold border border-rose-200">
                Pushes to 4,821 Connected Hubs
              </span>
            </div>

            {/* Broadcast Creation Tool */}
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <Plus className="w-4 h-4 text-rose-600" />
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Issue New Emergency Health Directive
                </h4>
              </div>

              <form onSubmit={handleBroadcastDirective} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Directive Title:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ring-Fencing Quarantine Advisory in Lake Basin Sector 3..."
                      value={newDirectiveTitle}
                      onChange={(e) => setNewDirectiveTitle(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Urgency Acuity:
                    </label>
                    <select
                      value={newDirectiveUrgency}
                      onChange={(e) => setNewDirectiveUrgency(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                    >
                      <option value="LEVEL 4 CRITICAL EMERGENCY">LEVEL 4 CRITICAL EMERGENCY</option>
                      <option value="LEVEL 3 URGENT">LEVEL 3 URGENT</option>
                      <option value="LEVEL 2 ADVISORY">LEVEL 2 ADVISORY</option>
                      <option value="LEVEL 1 OPERATIONAL">LEVEL 1 OPERATIONAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Category:
                    </label>
                    <input
                      type="text"
                      value={newDirectiveCategory}
                      onChange={(e) => setNewDirectiveCategory(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Target Audience:
                    </label>
                    <input
                      type="text"
                      value={newDirectiveTarget}
                      onChange={(e) => setNewDirectiveTarget(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Full Directive Text & Binding Protocol:
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Enter explicit binding clinical directions, quarantine measures, and treatment algorithms..."
                    value={newDirectiveContent}
                    onChange={(e) => setNewDirectiveContent(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs resize-none focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span>Broadcast Directive to All Registered Clinical Devices</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Existing Directives Log */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                Active Enforced Directives Log ({directivesList.length})
              </h4>

              <div className="space-y-3">
                {directivesList.map((dir) => (
                  <div
                    key={dir.id}
                    className="p-5 rounded-3xl border border-slate-200 bg-white shadow-2xs space-y-3 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-400 font-bold">{dir.id}</span>
                        <span className="font-extrabold text-slate-900 text-sm">{dir.title}</span>
                      </div>

                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          dir.urgency.includes('CRITICAL') || dir.urgency.includes('LEVEL 3')
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {dir.urgency}
                      </span>
                    </div>

                    <p className="text-slate-700 leading-relaxed text-xs">{dir.content}</p>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div>
                        <span>Target: <strong>{dir.target}</strong></span> • <span>Issued by: {dir.issuedBy}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {dir.acknowledgedCount} / {dir.totalTargets} devices acknowledged ({((dir.acknowledgedCount / dir.totalTargets) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 6: Medicine Supply Chain Map */}
      {/* ======================================================== */}
      {activeTab === 'supply-chain' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <MedicineSupplyMap
            onInvestigateHub={(hub) => setSelectedHubAlert(hub.name)}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 7: Health Equity Gap & Resource Allocator */}
      {/* ======================================================== */}
      {activeTab === 'equity' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-amber-100 text-amber-900 rounded">
              Strategic Resource Allocation
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope'] mt-1">
              Healthcare Access Gap & Resource Optimization Engine
            </h3>
            <p className="text-xs text-slate-600">
              Correlates population density vs clinical workforce, travel time to care, and local burden to prioritize infrastructure deployment.
            </p>
          </div>

          {/* AI Optimization Simulation */}
          <div className="p-5 bg-slate-900 text-white rounded-3xl space-y-3">
            <div className="flex items-center gap-2 text-xs text-teal-400 font-semibold">
              <Cpu className="w-4 h-4" />
              <span>Ministry Query: "Where should we deploy the next mobile clinic fleet?"</span>
            </div>

            <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 text-xs text-slate-200 space-y-2">
              <h5 className="font-bold text-amber-300 text-sm">
                AI Optimization Recommendation:
              </h5>
              <p>
                Three regional corridors demonstrate the greatest projected healthcare access gap based on population growth, doctor density under 0.4 per 1,000, and travel times exceeding 120 minutes:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-semibold">
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-700">
                  <span className="text-[#00A88F]">01 — Priority A:</span> Turkana West (Score: 94)
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-700">
                  <span className="text-amber-400">02 — Priority B:</span> Kasai Oriental (Score: 98)
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-700">
                  <span className="text-slate-400">03 — Priority C:</span> Eastern Cape Deep Rural (Score: 78)
                </div>
              </div>
            </div>
          </div>

          {/* Health Equity Regions Breakdown */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Health Access Gap Matrix (By District):
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HEALTH_EQUITY_REGIONS.map((region) => (
                <div
                  key={region.id}
                  className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 space-y-3 flex flex-col justify-between shadow-2xs"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold text-slate-600 uppercase">
                          {region.country}
                        </span>
                        <h5 className="font-bold text-slate-900 text-sm">{region.name}</h5>
                      </div>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                        Score: {region.priorityScore}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600 bg-white p-3 rounded-2xl border border-slate-200">
                      <p><strong>Population:</strong> {region.population}</p>
                      <p><strong>Clinician Ratio:</strong> <span className="text-rose-700 font-bold">{region.doctorRatio}</span> (Critical Deficit)</p>
                      <p><strong>Avg Travel Time:</strong> {region.avgTravelTimeMinutes} minutes</p>
                      <p><strong>Facility Density:</strong> {region.facilityDensity}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                        AI Recommended Interventions:
                      </span>
                      <ul className="text-[11px] text-slate-700 space-y-1">
                        {region.recommendedInterventions.map((intv, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-[#00A88F] font-bold">•</span>
                            <span>{intv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (approvedAllocations.includes(region.id)) {
                        setApprovedAllocations(approvedAllocations.filter((id) => id !== region.id));
                      } else {
                        setApprovedAllocations([...approvedAllocations, region.id]);
                        sendSharedEvent({
                          senderRole: 'government',
                          senderName: 'National Epidemic Command PHEOC',
                          targetRole: 'all',
                          category: 'clinical_alert',
                          title: `Resource Allocation Approved for ${region.name}`,
                          content: `PHEOC approved mobile clinic and diagnostic hub deployment for ${region.name} (${region.country}). Priority Score: ${region.priorityScore}.`,
                          priority: 'urgent',
                        });
                        setActionToast(`Resource allocation approved and dispatched for ${region.name}.`);
                        setTimeout(() => setActionToast(null), 4000);
                      }
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      approvedAllocations.includes(region.id)
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-[#071A2B] hover:bg-slate-900 text-white'
                    }`}
                  >
                    {approvedAllocations.includes(region.id) ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Allocation Dispatched & Approved</span>
                      </>
                    ) : (
                      <span>Approve Resource Allocation</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
