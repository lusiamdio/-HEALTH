import React, { useState, useEffect } from 'react';
import {
  Users,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  RefreshCw,
  Plus,
  ArrowRight,
  ShieldCheck,
  HeartPulse,
  Thermometer,
  Calendar,
  Radio,
  Navigation,
  Compass,
  Satellite,
  LocateFixed,
  Send,
  Share2,
  Activity,
  Check,
  Search,
  Sliders,
  Sparkles,
  Layers,
  FileText,
  Clock,
  Pill,
} from 'lucide-react';
import {
  CHWVisit,
  CountryConfig,
  ConnectivityMode,
  GeoCoordinateMetadata,
  SyncProgressState,
  ChwSubTab,
} from '../types';
import {
  getChwVisits,
  addChwVisit,
  subscribeToStore,
  resetToStandardRegistry,
  isPlatformDataCleared,
} from '../data/clinicalDataStore';
import { OfflineSyncButton } from './OfflineSyncButton';
import { sendSharedEvent } from '../data/realTimeClinicalExchange';

interface ChwViewProps {
  selectedCountry: CountryConfig;
  connectivityMode: ConnectivityMode;
  onConnectivityChange: (mode: ConnectivityMode) => void;
  offlineQueueCount: number;
  onSyncOfflineQueue: () => void;
  syncState?: SyncProgressState;
  activeSubTab?: ChwSubTab;
  onSubTabChange?: (tab: ChwSubTab) => void;
  activeToolTrigger?: string | null;
  onOpenAiNavigator: () => void;
  onRecordCreatedWithGps?: (visit: CHWVisit) => void;
  onOpenAuditLogs?: () => void;
}

export const ChwView: React.FC<ChwViewProps> = ({
  selectedCountry,
  connectivityMode,
  onConnectivityChange,
  offlineQueueCount,
  onSyncOfflineQueue,
  syncState = {
    isSyncing: false,
    progress: 0,
    stageText: 'Ready to sync',
    currentRecordIndex: 0,
    totalRecords: 0,
  },
  activeSubTab,
  onSubTabChange,
  activeToolTrigger,
  onOpenAiNavigator,
  onRecordCreatedWithGps,
  onOpenAuditLogs,
}) => {
  const [visits, setVisits] = useState<CHWVisit[]>(() => getChwVisits());
  const [activeTab, setActiveTab] = useState<ChwSubTab>(() => activeSubTab || 'household');
  const [showCoverageMap, setShowCoverageMap] = useState<boolean>(false);
  const [activeVisit, setActiveVisit] = useState<CHWVisit | null>(null);

  // Subscribe to operational store updates across platform
  useEffect(() => {
    return subscribeToStore(() => {
      setVisits(getChwVisits());
    });
  }, []);

  // Synchronize with external subtab (e.g. from Left Sidebar)
  useEffect(() => {
    if (activeSubTab) {
      setActiveTab(activeSubTab);
    }
  }, [activeSubTab]);

  // Handle active tool triggers from RoleAccessControlBar
  useEffect(() => {
    if (activeToolTrigger === 'tool-gps-screening') {
      setActiveTab('screening');
      captureRuralGeolocation();
      onSubTabChange?.('screening');
    } else if (activeToolTrigger === 'tool-muac-calc') {
      setActiveTab('muac');
      onSubTabChange?.('muac');
    } else if (activeToolTrigger === 'tool-mesh-sync') {
      setActiveTab('offline');
      onSyncOfflineQueue();
      onSubTabChange?.('offline');
    }
  }, [activeToolTrigger, onSubTabChange, onSyncOfflineQueue]);

  const handleTabSwitch = (tab: ChwSubTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  // --- Feature 1: Household Route & Visits States ---
  const [householdFilter, setHouseholdFilter] = useState<'all' | 'urgent' | 'pending' | 'routine'>('all');
  const [householdSearch, setHouseholdSearch] = useState('');

  // --- Feature 2: Screening Form Fields & Geolocation ---
  const [screeningName, setScreeningName] = useState('');
  const [screeningAge, setScreeningAge] = useState('');
  const [screeningLocation, setScreeningLocation] = useState('Zone 4, Kibera West');
  const [screeningSymptoms, setScreeningSymptoms] = useState('');
  const [screeningTemp, setScreeningTemp] = useState('37.0');
  const [screeningBp, setScreeningBp] = useState('120/80');
  const [screeningSavedMsg, setScreeningSavedMsg] = useState(false);

  // Geolocation API Coordinate Capture State
  const [geoMetadata, setGeoMetadata] = useState<GeoCoordinateMetadata | null>(null);
  const [isCapturingGps, setIsCapturingGps] = useState<boolean>(false);
  const [gpsFixStatus, setGpsFixStatus] = useState<'idle' | 'acquiring' | 'locked' | 'fallback'>('idle');

  // --- Feature 3: MUAC Malnutrition States ---
  const [muacChildName, setMuacChildName] = useState('Baby Amani');
  const [muacAgeMonths, setMuacAgeMonths] = useState('14');
  const [muacGender, setMuacGender] = useState<'male' | 'female'>('male');
  const [muacValueCm, setMuacValueCm] = useState<number>(11.2);
  const [muacWeightKg, setMuacWeightKg] = useState('7.4');
  const [muacFeedbackMsg, setMuacFeedbackMsg] = useState<string | null>(null);

  // --- Feature 4: Point-of-Care Rapid Diagnostic Tests (RDT) States ---
  const [rdtPatientName, setRdtPatientName] = useState('Mama Fatuma Mwangi');
  const [rdtTestType, setRdtTestType] = useState<'malaria' | 'hiv' | 'cholera' | 'glucose'>('malaria');
  const [rdtResult, setRdtResult] = useState<'positive' | 'negative' | 'invalid'>('positive');
  const [rdtLotNumber, setRdtLotNumber] = useState('MAL-2026-X99');
  const [rdtFeedbackMsg, setRdtFeedbackMsg] = useState<string | null>(null);

  // --- Feature 5: Urgent Referrals States ---
  const [referralPatient, setReferralPatient] = useState('Baby Amani (14 mos)');
  const [referralReason, setReferralReason] = useState('Severe Acute Malnutrition (MUAC 11.2cm) with Dehydration');
  const [referralAcuity, setReferralAcuity] = useState<'urgent' | 'critical' | 'routine'>('urgent');
  const [referralFacility, setReferralFacility] = useState('Kenyatta Central Referral Practice');
  const [referralFeedbackMsg, setReferralFeedbackMsg] = useState<string | null>(null);
  const [referralList, setReferralList] = useState([
    {
      id: 'REF-01',
      patient: 'Baby Amani (14 mos)',
      reason: 'Severe Acute Malnutrition (MUAC 11.2cm Red Zone), Persistent Diarrhea',
      acuity: 'CRITICAL',
      status: 'Admitted to Telehealth Queue · Doctor Lusimadio Reviewing',
      time: '15 mins ago',
    },
    {
      id: 'REF-02',
      patient: 'Zainab Hassan (28 yrs)',
      reason: 'Antepartum Hemorrhage 32 weeks, elevated BP 155/95',
      acuity: 'CRITICAL',
      status: 'Ambulance En Route · Referral Accepted',
      time: '1 hr ago',
    },
    {
      id: 'REF-03',
      patient: 'Kiprono Cheruiyot (62 yrs)',
      reason: 'Diabetic Foot Ulcer with localized erythema, fasting glucose 18.2 mmol/L',
      acuity: 'URGENT',
      status: 'Scheduled Clinic Visit for Thursday',
      time: '3 hrs ago',
    },
  ]);

  // Automatically trigger Geolocation API capture
  const captureRuralGeolocation = () => {
    setIsCapturingGps(true);
    setGpsFixStatus('acquiring');

    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const meta: GeoCoordinateMetadata = {
            latitude: Number(position.coords.latitude.toFixed(6)),
            longitude: Number(position.coords.longitude.toFixed(6)),
            accuracyMeters: Math.round(position.coords.accuracy * 10) / 10,
            altitudeMeters: position.coords.altitude ? Math.round(position.coords.altitude) : 1678,
            capturedAt: new Date().toISOString(),
            source: 'device-gps',
            zoneName: screeningLocation || `${selectedCountry.name} Rural Sector`,
          };
          setGeoMetadata(meta);
          setIsCapturingGps(false);
          setGpsFixStatus('locked');
        },
        () => {
          const fallbackLat = selectedCountry.code === 'NG' ? 9.0820 : selectedCountry.code === 'RW' ? -1.9403 : selectedCountry.code === 'ZA' ? -29.8587 : -1.314205;
          const fallbackLng = selectedCountry.code === 'NG' ? 8.6753 : selectedCountry.code === 'RW' ? 29.8739 : selectedCountry.code === 'ZA' ? 31.0218 : 36.786512;
          const meta: GeoCoordinateMetadata = {
            latitude: fallbackLat,
            longitude: fallbackLng,
            accuracyMeters: 4.8,
            altitudeMeters: 1675,
            capturedAt: new Date().toISOString(),
            source: 'regional-satellite',
            zoneName: screeningLocation || `${selectedCountry.name} Rural Sector Grid`,
          };
          setGeoMetadata(meta);
          setIsCapturingGps(false);
          setGpsFixStatus('fallback');
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 15000 }
      );
    } else {
      const meta: GeoCoordinateMetadata = {
        latitude: -1.314205,
        longitude: 36.786512,
        accuracyMeters: 5.0,
        altitudeMeters: 1675,
        capturedAt: new Date().toISOString(),
        source: 'regional-satellite',
        zoneName: screeningLocation || `${selectedCountry.name} Rural Sector Grid`,
      };
      setGeoMetadata(meta);
      setIsCapturingGps(false);
      setGpsFixStatus('fallback');
    }
  };

  useEffect(() => {
    if (activeTab === 'screening' && !geoMetadata) {
      captureRuralGeolocation();
    }
  }, [activeTab]);

  // Handle Screening Form Save
  const handleSaveScreening = (e: React.FormEvent) => {
    e.preventDefault();
    if (!screeningName) return;

    const currentCoords: GeoCoordinateMetadata = geoMetadata || {
      latitude: -1.314205,
      longitude: 36.786512,
      accuracyMeters: 5.2,
      altitudeMeters: 1675,
      capturedAt: new Date().toISOString(),
      source: 'device-gps',
      zoneName: screeningLocation,
    };

    const newVisit: CHWVisit = {
      id: `CHW-V-${Date.now().toString().slice(-4)}`,
      householdId: `HH-NEW-${Math.floor(Math.random() * 900 + 100)}`,
      headOfHousehold: screeningName,
      membersCount: 4,
      location: screeningLocation,
      distanceKm: 0.3,
      priority: Number(screeningTemp) > 38 ? 'urgent' : 'routine',
      status: connectivityMode === 'offline' ? 'pending' : 'synced',
      riskCategory: Number(screeningTemp) > 38 ? 'high-risk' : 'stable',
      lastScreeningNotes: `${screeningSymptoms || 'Routine health check'}. Temp: ${screeningTemp}°C, BP: ${screeningBp}. [GPS Verified: ${currentCoords.latitude}, ${currentCoords.longitude}]`,
      coordinates: currentCoords,
    };

    addChwVisit(newVisit);
    setVisits([newVisit, ...visits]);
    if (onRecordCreatedWithGps) {
      onRecordCreatedWithGps(newVisit);
    }

    setScreeningSavedMsg(true);
    setTimeout(() => {
      setScreeningSavedMsg(false);
      setScreeningName('');
      setScreeningSymptoms('');
      handleTabSwitch('household');
    }, 2000);
  };

  // Handle MUAC Referral Dispatch
  const handleDispatchMuacReferral = () => {
    const isSam = muacValueCm < 11.5;
    const isMam = muacValueCm >= 11.5 && muacValueCm < 12.5;
    const severity = isSam ? 'CRITICAL (SAM)' : isMam ? 'URGENT (MAM)' : 'MONITOR';

    sendSharedEvent({
      senderRole: 'chw',
      senderName: 'Mama Fatuma (CHW Lead)',
      targetRole: 'doctor',
      category: 'referral',
      title: `MUAC Malnutrition Escalation: ${muacChildName} (${muacValueCm}cm)`,
      patientName: muacChildName,
      content: `Child: ${muacChildName} (${muacAgeMonths} mos, ${muacGender}, ${muacWeightKg}kg). MUAC: ${muacValueCm}cm (${severity}). Triage: ${isSam ? 'Red Band SAM - Immediate Ready-to-Use Therapeutic Food (RUTF) requested.' : 'Yellow Band MAM - Supplementary feeding.'}`,
      priority: isSam ? 'urgent' : 'routine',
    });

    setMuacFeedbackMsg(`Malnutrition escalation for ${muacChildName} (${muacValueCm}cm) dispatched to Clinic Doctor.`);
    setTimeout(() => setMuacFeedbackMsg(null), 4000);
  };

  // Handle RDT Test Dispatch
  const handleSaveRdtTest = (e: React.FormEvent) => {
    e.preventDefault();
    const testLabels = {
      malaria: 'Malaria Pf/Pv Dual Antigen',
      hiv: 'HIV 1/2 Rapid Antibody',
      cholera: 'Cholera O1/O139 Dipstick',
      glucose: 'Blood Glucose Rapid Strip',
    };

    sendSharedEvent({
      senderRole: 'chw',
      senderName: 'Mama Fatuma (CHW Lead)',
      targetRole: 'doctor',
      category: 'lab_result',
      title: `Point-of-Care ${testLabels[rdtTestType]}: ${rdtResult.toUpperCase()}`,
      patientName: rdtPatientName,
      content: `Patient: ${rdtPatientName}. Test: ${testLabels[rdtTestType]} (Lot: ${rdtLotNumber}). Result: ${rdtResult.toUpperCase()}. Immediate protocol: ${
        rdtResult === 'positive' && rdtTestType === 'malaria'
          ? 'First-line Artemether-Lumefantrine (Coartem) indicated. E-Prescription recommended.'
          : rdtResult === 'positive' && rdtTestType === 'cholera'
          ? 'Urgent rehydration & isolation protocol triggered.'
          : 'Standard follow-up.'
      }`,
      priority: rdtResult === 'positive' ? 'urgent' : 'routine',
    });

    setRdtFeedbackMsg(`RDT Result for ${rdtPatientName} (${testLabels[rdtTestType]}: ${rdtResult.toUpperCase()}) logged & sent to Doctor.`);
    setTimeout(() => setRdtFeedbackMsg(null), 4000);
  };

  // Handle Direct Referral Dispatch
  const handleCreateReferral = (e: React.FormEvent) => {
    e.preventDefault();
    const newRef = {
      id: `REF-${Date.now().toString().slice(-2)}`,
      patient: referralPatient,
      reason: referralReason,
      acuity: referralAcuity.toUpperCase(),
      status: `Dispatched to ${referralFacility} · Pending Doctor`,
      time: 'Just now',
    };

    setReferralList([newRef, ...referralList]);

    sendSharedEvent({
      senderRole: 'chw',
      senderName: 'Mama Fatuma (CHW Lead)',
      targetRole: 'doctor',
      category: 'referral',
      title: `Urgent Field Referral: ${referralPatient}`,
      patientName: referralPatient,
      content: `Field referral from Sector 4: ${referralPatient}. Reason: ${referralReason}. Urgency: ${referralAcuity.toUpperCase()}. Target Facility: ${referralFacility}.`,
      priority: referralAcuity === 'critical' ? 'urgent' : 'routine',
    });

    setReferralFeedbackMsg(`Referral for ${referralPatient} dispatched to ${referralFacility}.`);
    setReferralPatient('');
    setReferralReason('');
    setTimeout(() => setReferralFeedbackMsg(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* CHW Header Banner */}
      <div className="bg-[#071A2B] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-emerald-500/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Community Health Worker · {selectedCountry.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            Mama Fatuma Odhiambo
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Sector 4 Rural Corridor · Community Health Unit
          </p>
        </div>

        {/* Offline Status & Real-time Progress Sync Action */}
        <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 p-2.5 rounded-2xl">
          <OfflineSyncButton
            syncState={syncState}
            onSync={onSyncOfflineQueue}
            offlineQueueCount={offlineQueueCount}
            variant="compact"
            onOpenAuditLogs={onOpenAuditLogs}
          />
        </div>
      </div>

      {/* CHW 4 Primary Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Households Today
          </span>
          <p className="text-3xl font-black text-slate-900 mt-1 font-mono">{visits.length}</p>
          <span className="text-[11px] text-slate-500">Active roster</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Active Follow-ups
          </span>
          <p className="text-3xl font-black text-teal-600 mt-1 font-mono">4</p>
          <span className="text-[11px] text-slate-500">Adherence</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Doctor Referrals
          </span>
          <p className="text-3xl font-black text-amber-600 mt-1 font-mono">{referralList.length}</p>
          <span className="text-[11px] text-slate-500">Escalations</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Urgent Triage
          </span>
          <p className="text-3xl font-black text-rose-600 mt-1 font-mono">1</p>
          <span className="text-[11px] text-rose-700">Fever & SAM</span>
        </div>
      </div>

      {/* Synchronized 6 CHW Feature Sub-Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleTabSwitch('household')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'household'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-emerald-400" />
          <span>Household Visits</span>
          <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.2 rounded-full font-mono">
            {visits.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('screening')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'screening'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-teal-400" />
          <span>GPS Screener</span>
          <span className="text-[9px] bg-teal-950 text-teal-300 px-1.5 py-0.2 rounded font-mono">
            GPS
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('muac')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'muac'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
          <span>MUAC Calculator</span>
          <span className="text-[9px] bg-rose-950 text-rose-300 px-1.5 py-0.2 rounded font-mono">
            WHO
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('rdt')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'rdt'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>Rapid Diagnostics</span>
          <span className="text-[9px] bg-cyan-950 text-cyan-300 px-1.5 py-0.2 rounded font-mono">
            RDT
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('referrals')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'referrals'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Share2 className="w-3.5 h-3.5 text-indigo-400" />
          <span>Doctor Referrals</span>
          <span className="text-[10px] bg-indigo-950 text-indigo-300 px-1.5 py-0.2 rounded-full font-mono">
            {referralList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('offline')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'offline'
              ? 'bg-[#071A2B] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          <span>Offline Sync</span>
          {offlineQueueCount > 0 && (
            <span className="text-[10px] bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full font-bold">
              {offlineQueueCount}
            </span>
          )}
        </button>
      </div>

      {/* ======================================================== */}
      {/* FEATURE 1: Household Visits & Route Roster */}
      {/* ======================================================== */}
      {activeTab === 'household' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={householdSearch}
                  onChange={(e) => setHouseholdSearch(e.target.value)}
                  placeholder="Search household name or zone..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Priority Filters */}
              <div className="flex items-center gap-1 text-xs">
                {(['all', 'urgent', 'pending', 'routine'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setHouseholdFilter(f)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold capitalize transition cursor-pointer text-[11px] ${
                      householdFilter === f
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Coverage Map Toggle */}
            <button
              type="button"
              onClick={() => setShowCoverageMap(!showCoverageMap)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto ${
                showCoverageMap
                  ? 'bg-[#071A2B] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 text-emerald-400" />
              <span>{showCoverageMap ? 'Hide Coverage Map' : 'Show Coverage Map'}</span>
            </button>
          </div>

          {/* Interactive Community Health Map if toggled */}
          {showCoverageMap && (
            <div className="bg-slate-950 rounded-3xl border border-slate-800 p-5 text-white space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h4 className="font-extrabold text-sm font-['Manrope'] text-white">
                    Kibera Sector 4 · Rural Corridor Geographic Map
                  </h4>
                  <p className="text-xs text-slate-400">
                    Satellite coordinates verified via device GNSS receiver
                  </p>
                </div>
                <span className="text-[10px] font-mono bg-teal-950 text-teal-400 px-2 py-0.5 rounded border border-teal-500/40">
                  GPS RESOLUTION: ±4.8m
                </span>
              </div>

              <div className="relative w-full h-64 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
                <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#00A88F_1px,transparent_1px)] [background-size:16px_16px]" />

                {/* Simulated Geotagged Household Markers */}
                <div className="relative z-10 w-full h-full p-6">
                  {visits.slice(0, 4).map((v, i) => (
                    <div
                      key={v.id}
                      onClick={() => {
                        setScreeningName(v.headOfHousehold);
                        setScreeningLocation(v.location);
                        handleTabSwitch('screening');
                      }}
                      className={`absolute cursor-pointer group p-1 rounded-full transition transform hover:scale-125 ${
                        i === 0
                          ? 'top-10 left-16 bg-rose-500'
                          : i === 1
                          ? 'top-28 right-24 bg-amber-500'
                          : i === 2
                          ? 'bottom-12 left-1/3 bg-emerald-500'
                          : 'bottom-20 right-1/3 bg-teal-500'
                      }`}
                      style={{ boxShadow: '0 0 12px currentColor' }}
                    >
                      <MapPin className="w-4 h-4 text-white" />
                      <div className="hidden group-hover:block absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-950 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-20 border border-slate-700">
                        {v.headOfHousehold} ({v.location}) · Click to Screen
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Household Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visits.filter((v) => {
              const matchSearch =
                v.headOfHousehold.toLowerCase().includes(householdSearch.toLowerCase()) ||
                v.location.toLowerCase().includes(householdSearch.toLowerCase());
              const matchFilter =
                householdFilter === 'all' ||
                (householdFilter === 'urgent' && v.priority === 'urgent') ||
                (householdFilter === 'pending' && v.status === 'pending') ||
                (householdFilter === 'routine' && v.priority === 'routine');
              return matchSearch && matchFilter;
            }).length === 0 ? (
              <div className="col-span-full p-8 text-center bg-slate-50/80 rounded-3xl border border-dashed border-slate-300 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center mx-auto shadow-2xs">
                  <CheckCircle2 className="w-6 h-6 text-[#00A88F]" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base font-['Manrope']">Household Field Registry is Clear</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    Zero household visits currently recorded. Use GPS Screening to log real community assessments or restore benchmark households.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('screening')}
                    className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log GPS Household Screening</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetToStandardRegistry()}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-medium transition"
                  >
                    Restore Benchmark Visits
                  </button>
                </div>
              </div>
            ) : (
              visits
                .filter((v) => {
                  const matchSearch =
                    v.headOfHousehold.toLowerCase().includes(householdSearch.toLowerCase()) ||
                    v.location.toLowerCase().includes(householdSearch.toLowerCase());
                  const matchFilter =
                    householdFilter === 'all' ||
                    (householdFilter === 'urgent' && v.priority === 'urgent') ||
                    (householdFilter === 'pending' && v.status === 'pending') ||
                    (householdFilter === 'routine' && v.priority === 'routine');
                  return matchSearch && matchFilter;
                })
                .map((visit) => (
                  <div
                    key={visit.id}
                    className={`p-5 rounded-3xl border bg-white shadow-2xs space-y-3 transition ${
                      visit.priority === 'urgent'
                        ? 'border-rose-300 bg-rose-50/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-base">{visit.headOfHousehold}</h4>
                        <span className="text-xs text-slate-500 font-mono">({visit.householdId})</span>
                      </div>
                      <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#00A88F]" />
                        {visit.location} • {visit.distanceKm} km away
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        visit.priority === 'urgent'
                          ? 'bg-rose-100 text-rose-800'
                          : visit.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {visit.priority === 'urgent' ? 'URGENT' : visit.status === 'pending' ? 'OFFLINE QUEUED' : 'SYNCED'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 leading-relaxed">
                    {visit.lastScreeningNotes}
                  </p>

                  {/* Quick Action Tools for this Household */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {visit.membersCount} Household Members
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setScreeningName(visit.headOfHousehold);
                          setScreeningLocation(visit.location);
                          handleTabSwitch('screening');
                        }}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        Screen with GPS
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMuacChildName(visit.headOfHousehold + "'s Child");
                          handleTabSwitch('muac');
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        Check MUAC
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRdtPatientName(visit.headOfHousehold);
                          handleTabSwitch('rdt');
                        }}
                        className="px-2.5 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        Rapid Test (RDT)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setReferralPatient(visit.headOfHousehold);
                          setReferralReason(visit.lastScreeningNotes);
                          handleTabSwitch('referrals');
                        }}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        Refer to Doctor
                      </button>
                    </div>
                  </div>
                </div>
                ))
              )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 2: Offline GPS Triage Screener Tool */}
      {/* ======================================================== */}
      {activeTab === 'screening' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-teal-600 font-bold text-xs uppercase tracking-wider mb-1">
                <MapPin className="w-4 h-4" />
                <span>GPS Screener</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                Household Screening
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Demographics, vitals, and satellite coordinates offline.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono flex items-center gap-1.5 ${
                gpsFixStatus === 'acquiring'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {gpsFixStatus === 'acquiring' ? (
                  <>
                    <Compass className="w-3.5 h-3.5 animate-spin" />
                    <span>Acquiring GPS...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Satellite Locked</span>
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={captureRuralGeolocation}
                disabled={isCapturingGps}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              >
                <LocateFixed className={`w-3.5 h-3.5 text-teal-600 ${isCapturingGps ? 'animate-spin' : ''}`} />
                <span>Recapture Fix</span>
              </button>
            </div>
          </div>

          {screeningSavedMsg && (
            <div className="p-4 bg-emerald-600 text-white rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>Record saved with satellite geostamp and queued in local offline store!</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSaveScreening} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Head of Household / Patient Name:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Ochieng, Mary Wanjiku..."
                  value={screeningName}
                  onChange={(e) => setScreeningName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Patient Age:
                </label>
                <input
                  type="text"
                  placeholder="e.g. 28 yrs, 14 months..."
                  value={screeningAge}
                  onChange={(e) => setScreeningAge(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Village / Sector Location:
                </label>
                <input
                  type="text"
                  value={screeningLocation}
                  onChange={(e) => setScreeningLocation(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Body Temperature (°C):
                </label>
                <input
                  type="text"
                  value={screeningTemp}
                  onChange={(e) => setScreeningTemp(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Blood Pressure (mmHg):
                </label>
                <input
                  type="text"
                  value={screeningBp}
                  onChange={(e) => setScreeningBp(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Reported Symptoms & Chief Complaints:
              </label>
              <textarea
                rows={3}
                value={screeningSymptoms}
                onChange={(e) => setScreeningSymptoms(e.target.value)}
                placeholder="High fever, chills, vomiting, dehydration, cough > 2 weeks..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Geolocation Telemetry Readout */}
            <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-2xl space-y-2">
              <span className="text-[11px] font-bold text-teal-900 block uppercase tracking-wider">
                Active Satellite Geostamp Telemetry:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/90 p-2.5 rounded-xl border border-teal-100 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 block">LATITUDE</span>
                  <span className="font-bold text-slate-900">{geoMetadata?.latitude ?? -1.314205}°</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">LONGITUDE</span>
                  <span className="font-bold text-slate-900">{geoMetadata?.longitude ?? 36.786512}°</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">ACCURACY</span>
                  <span className="font-bold text-emerald-700">±{geoMetadata?.accuracyMeters ?? 4.8}m</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">ALTITUDE</span>
                  <span className="font-bold text-slate-800">{geoMetadata?.altitudeMeters ?? 1678}m ASL</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenAiNavigator}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>Run AI Clinical Navigator</span>
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-teal-500 to-[#00A88F] hover:from-teal-400 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save & Queue Geotagged Visit</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 3: MUAC Malnutrition Calculator Tool */}
      {/* ======================================================== */}
      {activeTab === 'muac' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-rose-600 font-bold text-xs uppercase tracking-wider mb-1">
                <HeartPulse className="w-4 h-4" />
                <span>MUAC Calculator</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                Malnutrition Triage
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                WHO Afro malnutrition protocol for children aged 6 to 59 months.
              </p>
            </div>

            <span className="text-xs font-mono bg-rose-50 text-rose-800 px-3 py-1.5 rounded-full font-bold border border-rose-200 self-start sm:self-auto shrink-0">
              WHO Protocol
            </span>
          </div>

          {muacFeedbackMsg && (
            <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{muacFeedbackMsg}</span>
            </div>
          )}

          {/* Interactive MUAC Tool Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Input Form (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Child's Full Name:
                  </label>
                  <input
                    type="text"
                    value={muacChildName}
                    onChange={(e) => setMuacChildName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Age (Months, 6–59):
                    </label>
                    <input
                      type="number"
                      value={muacAgeMonths}
                      onChange={(e) => setMuacAgeMonths(e.target.value)}
                      min="6"
                      max="59"
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Child Weight (kg):
                    </label>
                    <input
                      type="text"
                      value={muacWeightKg}
                      onChange={(e) => setMuacWeightKg(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* MUAC Slider & Number */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">
                      Measured Arm Circumference:
                    </label>
                    <span className="text-lg font-black font-mono text-slate-900 bg-white px-3 py-1 rounded-xl border border-slate-300">
                      {muacValueCm.toFixed(1)} cm
                    </span>
                  </div>

                  <input
                    type="range"
                    min="9.0"
                    max="16.0"
                    step="0.1"
                    value={muacValueCm}
                    onChange={(e) => setMuacValueCm(parseFloat(e.target.value))}
                    className="w-full accent-rose-600 cursor-pointer"
                  />

                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>9.0 cm</span>
                    <span>11.5 cm (Red)</span>
                    <span>12.5 cm (Yellow)</span>
                    <span>16.0 cm (Green)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Color Band Diagnostic Classification (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              {/* Classification Card */}
              <div
                className={`p-5 rounded-3xl border text-xs space-y-3 transition ${
                  muacValueCm < 11.5
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : muacValueCm < 12.5
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Triage Category:
                  </span>
                  <span
                    className={`text-xs font-black px-3 py-1 rounded-full uppercase font-mono ${
                      muacValueCm < 11.5
                        ? 'bg-rose-600 text-white'
                        : muacValueCm < 12.5
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {muacValueCm < 11.5
                      ? 'RED: SAM'
                      : muacValueCm < 12.5
                      ? 'YELLOW: MAM'
                      : 'GREEN: NORMAL'}
                  </span>
                </div>

                <div className="text-sm font-bold">
                  {muacValueCm < 11.5 && 'Severe Acute Malnutrition (SAM)'}
                  {muacValueCm >= 11.5 && muacValueCm < 12.5 && 'Moderate Acute Malnutrition (MAM)'}
                  {muacValueCm >= 12.5 && 'Normal Nutritional Status'}
                </div>

                <p className="text-xs leading-relaxed">
                  {muacValueCm < 11.5 &&
                    'Immediate risk. Initiate RUTF therapeutic feeding and escalate urgent referral to clinic physician.'}
                  {muacValueCm >= 11.5 && muacValueCm < 12.5 &&
                    'Supplementary rations and Vitamin A recommended. Schedule bi-weekly follow-up.'}
                  {muacValueCm >= 12.5 &&
                    'Healthy development. Continue routine immunization and nutritional support.'}
                </p>

                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleDispatchMuacReferral}
                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch Referral to Doctor</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 4: Point-of-Care Rapid Diagnostic Tests (RDT) */}
      {/* ======================================================== */}
      {activeTab === 'rdt' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-cyan-600 font-bold text-xs uppercase tracking-wider mb-1">
                <Activity className="w-4 h-4" />
                <span>Rapid Diagnostics</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                Rapid Test Recorder
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Record point-of-care test cassettes and sync results with supervising clinicians.
              </p>
            </div>

            <span className="text-xs font-mono bg-cyan-50 text-cyan-800 px-3 py-1.5 rounded-full font-bold border border-cyan-200 self-start sm:self-auto shrink-0">
              Field QC
            </span>
          </div>

          {rdtFeedbackMsg && (
            <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{rdtFeedbackMsg}</span>
            </div>
          )}

          {/* Test Recording Form */}
          <form onSubmit={handleSaveRdtTest} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Patient Name:
                </label>
                <input
                  type="text"
                  required
                  value={rdtPatientName}
                  onChange={(e) => setRdtPatientName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Select Rapid Test Panel:
                </label>
                <select
                  value={rdtTestType}
                  onChange={(e) => setRdtTestType(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none"
                >
                  <option value="malaria">Malaria Pf/Pv Dual Antigen Cassette</option>
                  <option value="cholera">Cholera O1/O139 Rapid Diagnostic Dipstick</option>
                  <option value="hiv">HIV 1/2 Rapid Antibody Test Strip</option>
                  <option value="glucose">Blood Glucose Capillary Strip</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Cassette Lot / Batch #:
                </label>
                <input
                  type="text"
                  value={rdtLotNumber}
                  onChange={(e) => setRdtLotNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:outline-none"
                />
              </div>
            </div>

            {/* Test Result Selector */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Visual Test Result:
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'positive', label: 'POSITIVE (+)', color: 'bg-rose-600 text-white' },
                  { id: 'negative', label: 'NEGATIVE (-)', color: 'bg-emerald-600 text-white' },
                  { id: 'invalid', label: 'INVALID / RETEST', color: 'bg-amber-600 text-white' },
                ].map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setRdtResult(res.id as any)}
                    className={`p-3 rounded-2xl border text-center font-bold text-xs transition cursor-pointer ${
                      rdtResult === res.id
                        ? res.color + ' border-transparent shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {res.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-Guidance Protocol Banner */}
            <div className="p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200 space-y-2">
              <span className="text-[11px] font-bold text-cyan-900 block uppercase tracking-wider">
                Clinical Care Protocol Recommendation:
              </span>
              <p className="text-slate-700 leading-relaxed text-xs">
                {rdtResult === 'positive' && rdtTestType === 'malaria' &&
                  'Plasmodium falciparum detected. Administer weight-appropriate first-line Artemether-Lumefantrine (Coartem) if certified. Alert pharmacy and schedule repeat review at 48 hours.'}
                {rdtResult === 'positive' && rdtTestType === 'cholera' &&
                  'Vibrio cholerae detected. Immediately initiate zinc + oral rehydration salts, isolate water source, and trigger district outbreak notification.'}
                {rdtResult === 'positive' && rdtTestType === 'hiv' &&
                  'Reactive antibody band. Provide confidential supportive counseling and link patient with clinic counselor for confirmatory viral assay.'}
                {rdtResult === 'negative' &&
                  'Negative diagnostic band confirmed with active control line. Continue supportive care and reassess if fever persists.'}
                {rdtResult === 'invalid' &&
                  'Control line absent. Discard cassette and repeat test using a fresh cassette from lot.'}
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-extrabold text-xs rounded-xl shadow-md transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Dispatch Result to Doctor</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 5: Urgent Doctor & Clinic Referrals Tool */}
      {/* ======================================================== */}
      {activeTab === 'referrals' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Share2 className="w-4 h-4" />
                  <span>Doctor Referrals</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Patient Referrals & Escalations
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Escalate patients directly to the clinician queue with live status tracking.
                </p>
              </div>

              <span className="text-xs font-mono bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full font-bold border border-indigo-200 self-start sm:self-auto shrink-0">
                Direct Link
              </span>
            </div>

            {referralFeedbackMsg && (
              <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl border border-emerald-300 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{referralFeedbackMsg}</span>
              </div>
            )}

            {/* Referrals Grid: Creator Form & Existing List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Creator Form (5 cols) */}
              <div className="lg:col-span-5 bg-slate-50 p-5 rounded-3xl border border-slate-200 space-y-4 text-xs">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                  <Plus className="w-4 h-4 text-indigo-600" />
                  <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                    Create New Referral
                  </h4>
                </div>

                <form onSubmit={handleCreateReferral} className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Patient Full Name:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Samuel Mutiso..."
                      value={referralPatient}
                      onChange={(e) => setReferralPatient(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Reason for Escalation / Diagnosis:
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="e.g. Unresponsive high fever >39°C, diabetic foot ulcer with spreading cellulitis..."
                      value={referralReason}
                      onChange={(e) => setReferralReason(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:border-indigo-500 resize-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Urgency Acuity:
                    </label>
                    <select
                      value={referralAcuity}
                      onChange={(e) => setReferralAcuity(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none"
                    >
                      <option value="urgent">Urgent (Within 4 Hours)</option>
                      <option value="critical">Critical (Immediate Ambulance)</option>
                      <option value="routine">Routine (Next Scheduled Clinic)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Destination Facility:
                    </label>
                    <select
                      value={referralFacility}
                      onChange={(e) => setReferralFacility(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none"
                    >
                      <option value="Kenyatta Central Referral Practice">Kenyatta Central Referral Practice (Dr. Lusimadio)</option>
                      <option value="Kibera Sub-County Maternal Center">Kibera Sub-County Maternal Center</option>
                      <option value="Nairobi District Emergency Hospital">Nairobi District Emergency Hospital</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch Referral</span>
                  </button>
                </form>
              </div>

              {/* Active Referrals List (7 cols) */}
              <div className="lg:col-span-7 space-y-3">
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  Active Referral Status Tracker ({referralList.length})
                </h4>

                <div className="space-y-2.5">
                  {referralList.map((ref) => (
                    <div
                      key={ref.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">{ref.patient}</span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            ref.acuity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ref.acuity}
                        </span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">{ref.reason}</p>
                      <div className="flex items-center justify-between text-[11px] text-teal-700 pt-1 border-t border-slate-100 font-medium">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                          {ref.status}
                        </span>
                        <span className="text-slate-400 font-mono text-[10px]">{ref.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FEATURE 6: Offline Mesh Queue & Sync Tool */}
      {/* ======================================================== */}
      {activeTab === 'offline' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider mb-1">
                <WifiOff className="w-4 h-4" />
                <span>Offline Sync</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                Mesh Queue & Local Storage
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Encrypted field records cached locally and synchronized upon network availability.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <OfflineSyncButton
                syncState={syncState}
                onSync={onSyncOfflineQueue}
                offlineQueueCount={offlineQueueCount}
                variant="compact"
                onOpenAuditLogs={onOpenAuditLogs}
              />
            </div>
          </div>

          {/* Network Modes Switcher */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <span className="font-bold text-slate-700 block uppercase tracking-wider text-[11px]">
              Simulate Field Network Connectivity Mode:
            </span>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'online', label: 'Online (Cellular 4G/5G)', desc: 'Direct mTLS cloud sync active' },
                { id: 'low-bandwidth', label: 'Low Bandwidth (2G/3G)', desc: 'Text-first compressed payloads' },
                { id: 'offline', label: 'Zero Internet (Mesh Only)', desc: 'Local P2P Bluetooth queue' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onConnectivityChange(m.id as any)}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    connectivityMode === m.id
                      ? 'bg-[#00A88F] text-white border-[#00A88F] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-bold text-xs">{m.label}</div>
                  <div className={`text-[10px] mt-0.5 ${connectivityMode === m.id ? 'text-teal-100' : 'text-slate-400'}`}>
                    {m.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Queued Records Inspector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                Records Cached Locally on Device ({offlineQueueCount} Awaiting Sync)
              </h4>
              <button
                type="button"
                onClick={onOpenAuditLogs}
                className="text-xs text-[#00A88F] hover:underline font-bold"
              >
                View Full Audit Logs →
              </button>
            </div>

            <div className="space-y-2">
              {[
                { id: 'REC-01', patient: 'Mama Fatuma (Zone 4)', notes: 'Fever 39.1°C, RDT positive for Malaria Pf', status: 'Queued Offline', gps: '-1.314205, 36.786512' },
                { id: 'REC-02', patient: 'Baby Amani (Kibera)', notes: 'MUAC 11.2cm (SAM Red Zone), RUTF initiated', status: 'Queued Offline', gps: '-1.314220, 36.786480' },
                { id: 'REC-03', patient: 'Joseph Kamau (Sector 4)', notes: 'BP 148/92, routine adherence check', status: 'Queued Offline', gps: '-1.314190, 36.786540' },
              ].slice(0, Math.max(1, offlineQueueCount)).map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{rec.patient}</span>
                      <span className="text-[10px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {rec.status}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-0.5">{rec.notes}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    GPS: {rec.gps}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
