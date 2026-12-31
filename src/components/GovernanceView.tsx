import React, { useState, useEffect } from 'react';
import {
  Shield,
  FileSpreadsheet,
  Share2,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Database,
  Search,
  Download,
  Key,
  Clock,
  BarChart3,
  Users,
  UserPlus,
  Trash2,
  Edit,
  Activity,
  Heart,
  Stethoscope,
  Pill,
  Microscope,
  Building2,
  RefreshCw,
  Award,
  Radio,
  Sliders,
  Eye,
  Check,
  X,
  Plus,
  FileText,
  TrendingUp,
  Cpu,
  MapPin,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  CountryConfig,
  UserRole,
  AdminSubTab,
  CHWVisit,
} from '../types';
import {
  AI_GOVERNANCE_DATA,
  EPIDEMIC_CLUSTERS,
  CLINICIAN_QUEUE,
  CHW_VISITS_TODAY,
  PRIMARY_PATIENT,
} from '../data/mockData';
import { UserAccount } from '../data/userProfileStore';
import { SYSTEM_ROLE_DEFINITIONS } from '../data/roleDefinitions';
import { getSharedEvents, ClinicalSharedEvent, sendSharedEvent } from '../data/realTimeClinicalExchange';
import {
  getSupabaseAccessToken,
  supabaseAdminListProfiles,
  supabaseAdminSetUserRole,
  supabaseDecideRoleRequest,
  supabaseListRoleRequests,
  type SupabaseRoleRequestRow,
} from '../lib/supabaseApi';

interface GovernanceViewProps {
  currentRole: UserRole;
  selectedCountry: CountryConfig;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  activeToolTrigger?: string | null;
  allUsers: UserAccount[];
  onUpdateUser: (updated: UserAccount) => void;
  onAddUser?: (newUser: UserAccount) => void;
  onDeleteUser?: (userId: string) => void;
  ruralGpsVisits?: CHWVisit[];
}

export const GovernanceView: React.FC<GovernanceViewProps> = ({
  currentRole,
  selectedCountry,
  activeTab: externalTab,
  onTabChange,
  activeToolTrigger,
  allUsers,
  onUpdateUser,
  onAddUser,
  onDeleteUser,
  ruralGpsVisits = [],
}) => {
  const isAdmin = currentRole === 'admin';
  const isResearcher = currentRole === 'researcher';

  // Internal tab state default
  const [internalTab, setInternalTab] = useState<string>(
    isAdmin ? 'roles' : 'research'
  );

  const activeTab = externalTab !== undefined ? externalTab : internalTab;

  const handleTabSwitch = (tab: string) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  // Sync external tab
  useEffect(() => {
    if (externalTab) {
      setInternalTab(externalTab);
    }
  }, [externalTab]);

  // Handle active tool triggers from RoleAccessControlBar
  useEffect(() => {
    if (activeToolTrigger === 'tool-role-admin') {
      handleTabSwitch('roles');
    } else if (activeToolTrigger === 'tool-role-monitor') {
      handleTabSwitch('all-data');
    } else if (activeToolTrigger === 'tool-bias-audit') {
      handleTabSwitch('governance');
    } else if (activeToolTrigger === 'tool-sovereignty-cert') {
      handleTabSwitch('malabo');
    } else if (activeToolTrigger === 'tool-ethical-killswitch') {
      handleTabSwitch('killswitch');
    } else if (activeToolTrigger === 'tool-data-query') {
      handleTabSwitch('research');
    } else if (activeToolTrigger === 'tool-irb-token') {
      handleTabSwitch('cohorts');
    }
  }, [activeToolTrigger]);

  const [actionToast, setActionToast] = useState<string | null>(null);

  // ==========================================
  // SUPER ADMIN FEATURE 1: ALL-ROLES MANAGEMENT
  // ==========================================
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | UserRole>('all');
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserAccount | null>(null);
  const [liveProfiles, setLiveProfiles] = useState<UserAccount[] | null>(null);
  const [roleRequests, setRoleRequests] = useState<SupabaseRoleRequestRow[]>([]);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const hasSupabaseSession = Boolean(getSupabaseAccessToken());

  const refreshAdminSupabaseData = async () => {
    if (!isAdmin || !getSupabaseAccessToken()) return;
    const [profiles, reqs] = await Promise.all([
      supabaseAdminListProfiles(),
      supabaseListRoleRequests(),
    ]);
    if (profiles.length > 0) setLiveProfiles(profiles);
    setRoleRequests(reqs as SupabaseRoleRequestRow[]);
  };

  useEffect(() => {
    if (!isAdmin || !getSupabaseAccessToken()) return;
    void refreshAdminSupabaseData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const effectiveUsers = liveProfiles && liveProfiles.length > 0 ? liveProfiles : allUsers;

  const handleRoleRequestDecision = async (
    requestId: string,
    decision: 'approved' | 'rejected'
  ) => {
    setProcessingRequestId(requestId);
    const ok = await supabaseDecideRoleRequest(
      requestId,
      decision,
      decision === 'approved' ? 'Approved by Super Admin' : 'Declined by Super Admin'
    );
    setProcessingRequestId(null);
    if (ok) {
      setActionToast(`Role request ${decision}.`);
      await refreshAdminSupabaseData();
    } else {
      setActionToast('Unable to process role request. Please try again.');
    }
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleChangeUserRole = async (user: UserAccount, nextRole: UserRole) => {
    if (!isAdmin || user.role === nextRole) return;
    if (getSupabaseAccessToken()) {
      const ok = await supabaseAdminSetUserRole(user.id, nextRole, 'Changed in Role Administration');
      if (!ok) {
        setActionToast(`Failed to update role for ${user.fullName}.`);
        setTimeout(() => setActionToast(null), 4000);
        return;
      }
      await refreshAdminSupabaseData();
    }
    onUpdateUser({ ...user, role: nextRole });
    setActionToast(`Updated ${user.fullName} role to ${nextRole.toUpperCase()}.`);
    setTimeout(() => setActionToast(null), 3500);
  };

  // New User Form State
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('doctor');
  const [newFacility, setNewFacility] = useState('Central Referral Medical Center');
  const [newLicense, setNewLicense] = useState('LIC-2026-REG');
  const [newBio, setNewBio] = useState('Frontline clinical professional.');

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!newFullName || !newEmail) return;

    const createdUser: UserAccount = {
      id: `usr-${Date.now().toString().slice(-4)}-${newRole}`,
      email: newEmail,
      fullName: newFullName,
      role: newRole,
      countryCode: selectedCountry.code,
      countryName: selectedCountry.name,
      healthFacility: newFacility,
      nationalHealthIdOrLicense: newLicense,
      bio: newBio,
      joinedDate: 'Today',
      settings: {
        offlineFirstMode: true,
        lowBandwidthOptimization: false,
        biometricGateRequired: true,
        soundAlertsEnabled: true,
        highContrastMode: false,
        autoSyncWhenOnline: true,
        telemedicinePushNotifications: true,
        defaultLanguage: 'en',
      },
      gamification: {
        level: 3,
        levelTitle: 'Certified Practitioner',
        currentXp: 450,
        nextLevelXp: 800,
        dailyStreak: 1,
        screeningsCompleted: 0,
        triageReviewsCount: 0,
        syncsPushed: 0,
        badges: [],
      },
      savedPatientIds: [],
      pinnedDiseaseAlerts: [],
      createdNotes: [],
    };

    if (onAddUser) {
      onAddUser(createdUser);
    }

    sendSharedEvent({
      senderRole: 'admin',
      senderName: 'Super Admin Directorate',
      targetRole: 'all',
      category: 'clinical_alert',
      title: `New User Provisioned: ${newFullName} (${SYSTEM_ROLE_DEFINITIONS[newRole]?.title || newRole})`,
      content: `Super Admin provisioned ${newFullName} with role ${newRole} at ${newFacility}. License: ${newLicense}. Clearance verified.`,
      priority: 'routine',
    });

    setActionToast(`Successfully provisioned account for ${newFullName} (${newRole.toUpperCase()}).`);
    setIsAddingUser(false);
    setNewFullName('');
    setNewEmail('');
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleConfirmDeleteUser = () => {
    if (!isAdmin || !userToDelete) return;

    if (onDeleteUser) {
      onDeleteUser(userToDelete.id);
    }

    sendSharedEvent({
      senderRole: 'admin',
      senderName: 'Super Admin Directorate',
      targetRole: 'all',
      category: 'clinical_alert',
      title: `Account Revoked: ${userToDelete.fullName} (${userToDelete.role})`,
      content: `Super Admin revoked access and decommissioned credentials for ${userToDelete.fullName} (${userToDelete.email}).`,
      priority: 'urgent',
    });

    setActionToast(`Decommissioned account: ${userToDelete.fullName}.`);
    setUserToDelete(null);
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleToggleUserStatus = (user: UserAccount) => {
    if (!isAdmin) return;
    const isOffline = user.settings.offlineFirstMode;
    const updated: UserAccount = {
      ...user,
      settings: {
        ...user.settings,
        offlineFirstMode: !isOffline,
      },
    };
    onUpdateUser(updated);
    setActionToast(`Updated network protocol profile for ${user.fullName}.`);
    setTimeout(() => setActionToast(null), 3000);
  };

  // ==========================================
  // SUPER ADMIN FEATURE 2: ALL-ROLES REAL-TIME DATA VAULT
  // ==========================================
  const [dataVaultCategory, setDataVaultCategory] = useState<
    'events' | 'patients' | 'doctors' | 'chws' | 'pharmacy' | 'lab' | 'government'
  >('events');

  const [liveEvents, setLiveEvents] = useState<ClinicalSharedEvent[]>(getSharedEvents());

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveEvents([...getSharedEvents()]);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // ==========================================
  // SUPER ADMIN FEATURE 3: AI MODEL BIAS AUDIT & ETHICS
  // ==========================================
  const [selectedCohort, setSelectedCohort] = useState('Yoruba (West Africa)');
  const [isAuditingModel, setIsAuditingModel] = useState(false);
  const [auditScoreResult, setAuditScoreResult] = useState<{
    disparateImpactRatio: number;
    falsePositiveRate: number;
    falseNegativeRate: number;
    africanValidation: number;
    status: 'Fair & Certified' | 'Bias Flagged';
  } | null>(null);

  const handleRunBiasEvaluation = () => {
    setIsAuditingModel(true);
    setTimeout(() => {
      setIsAuditingModel(false);
      setAuditScoreResult({
        disparateImpactRatio: 0.94,
        falsePositiveRate: 2.8,
        falseNegativeRate: 0.7,
        africanValidation: 95.2,
        status: 'Fair & Certified',
      });
      setActionToast(`Algorithmic fairness evaluation complete for ${selectedCohort}: Model Certified (0.94 Disparate Impact).`);
      setTimeout(() => setActionToast(null), 4000);
    }, 1200);
  };

  // ==========================================
  // SUPER ADMIN FEATURE 4: MALABO DATA SOVEREIGNTY
  // ==========================================
  const [sovereigntyVerified, setSovereigntyVerified] = useState(false);

  const handleCertifySovereignty = () => {
    setSovereigntyVerified(true);
    setActionToast('Cryptographic compliance certificate issued: 100% on-device boundary adherence under AU Malabo Convention.');
    setTimeout(() => setActionToast(null), 4000);
  };

  // ==========================================
  // SUPER ADMIN FEATURE 5: MODEL ROLLBACK & ETHICAL KILLSWITCH
  // ==========================================
  const [activeKillswitches, setActiveKillswitches] = useState<{
    cad4tb: boolean;
    soapCopilot: boolean;
    triageVector: boolean;
    epidemicForecaster: boolean;
  }>({
    cad4tb: false,
    soapCopilot: false,
    triageVector: false,
    epidemicForecaster: false,
  });

  const handleToggleKillswitch = (modelKey: keyof typeof activeKillswitches, label: string) => {
    const nextState = !activeKillswitches[modelKey];
    setActiveKillswitches((prev) => ({ ...prev, [modelKey]: nextState }));

    sendSharedEvent({
      senderRole: 'admin',
      senderName: 'Bioethics Council Killswitch Authority',
      targetRole: 'all',
      category: 'clinical_alert',
      title: `${nextState ? 'EMERGENCY KILLSWITCH ACTIVATED' : 'MODEL RESTORED'}: ${label}`,
      content: nextState
        ? `Super Admin ethics killswitch deactivated ${label}. All clinical terminals falling back to manual clinician assessment.`
        : `Super Admin cleared ${label}. Automated inferences reactivated.`,
      priority: nextState ? 'stat' : 'routine',
    });

    setActionToast(`${nextState ? 'DEACTIVATED' : 'RESTORED'}: ${label}.`);
    setTimeout(() => setActionToast(null), 4000);
  };

  // ==========================================
  // RESEARCHER TAB STATES
  // ==========================================
  const [researchRequested, setResearchRequested] = useState<string | null>(null);

  const researchDatasets = [
    {
      id: 'DS-MAL-01',
      title: 'Pan-African Malaria RDT & Climate Correlation (2024-2026)',
      records: '1.2M Records',
      deIdentificationLevel: 'k-Anonymity (k=50)',
      governanceBoard: 'Africa CDC & AU Ethics Review Board',
      license: 'Approved Research Use Only',
    },
    {
      id: 'DS-HTN-02',
      title: 'Longitudinal Hypertension & Adherence in Peri-Urban Centers',
      records: '480K Records',
      deIdentificationLevel: 'Differential Privacy (ε=0.5)',
      governanceBoard: 'Kenya Medical Research Institute (KEMRI)',
      license: 'Approved Research Use Only',
    },
    {
      id: 'DS-IMG-03',
      title: 'Multi-Center Chest Radiograph Benchmark (TB & Pneumonia)',
      records: '94K Scans',
      deIdentificationLevel: 'De-identified DICOM ISO-19944',
      governanceBoard: 'Pan-African Radiology Consortium',
      license: 'Approved Research Use Only',
    },
    {
      id: 'DS-MAT-04',
      title: 'Maternal Care Transitions & Antenatal Ultrasound Registry',
      records: '320K Encounters',
      deIdentificationLevel: 'Full Cryptographic Pseudonymization',
      governanceBoard: 'WHO Afro Collaborating Centre',
      license: 'Approved Research Use Only',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Toast Notification */}
      {actionToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#071A2B] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-purple-500/40 text-xs font-bold flex items-center gap-2.5 animate-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Confirmation Modal for Deleting User */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-rose-200 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 font-['Manrope']">
                Revoke Role Clearance & Decommission?
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to delete account for <strong>{userToDelete.fullName}</strong> ({userToDelete.role.toUpperCase()})? This revokes all cryptographic clearances across the platform immediately.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition"
              >
                Yes, Delete User Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#071A2B] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-purple-500/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
              {isAdmin ? 'Super Admin · AI Governance' : 'Health Data Lab'} · {selectedCountry.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Manrope'] mt-1">
            {isAdmin ? 'Dr. Zola Mthembu · Super Admin' : 'Dr. Nneka Eze · Data Scientist'}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            {isAdmin
              ? 'Role provisioning, live data monitoring, and AI model audits.'
              : 'Privacy-protected queries and epidemiological research.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-purple-400" />
            <span>{isAdmin ? 'SOVEREIGN L5' : 'RESEARCH L4'}</span>
          </span>
        </div>
      </div>

      {/* Top Navigation Sub-Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-200 scrollbar-none">
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => handleTabSwitch('roles')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'roles'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-purple-400" />
              <span>Role Management</span>
              <span className="text-[10px] bg-purple-950 text-purple-300 px-1.5 py-0.2 rounded-full font-mono">
                {effectiveUsers.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('all-data')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'all-data'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-teal-400" />
              <span>Real-Time Data</span>
              <span className="text-[9px] bg-teal-950 text-teal-300 px-1.5 py-0.2 rounded font-mono">
                LIVE
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('governance')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'governance'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Model Bias Audits</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('malabo')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'malabo'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-blue-400" />
              <span>Data Sovereignty</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('killswitch')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'killswitch'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span>Model Killswitch</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('audit')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'audit'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Audit Ledger</span>
            </button>
          </>
        )}

        {isResearcher && (
          <>
            <button
              type="button"
              onClick={() => handleTabSwitch('research')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'research'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-purple-400" />
              <span>De-Identified Datasets</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('cohorts')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'cohorts'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-teal-400" />
              <span>Privacy Query Lab</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('export')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'export'
                  ? 'bg-[#071A2B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-400" />
              <span>Query Benchmarks</span>
            </button>
          </>
        )}
      </div>

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 1: ALL-ROLES MANAGEMENT & PROVISIONING */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'roles' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-purple-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Users className="w-4 h-4" />
                  <span>Role Administration</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  User & Role Management
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Provision, update clearances, monitor activity, or decommission accounts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddingUser(!isAddingUser)}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isAddingUser ? 'Close Form' : '+ Provision Account'}</span>
              </button>
            </div>

            {/* Quick Provisioning Form (Collapsible) */}
            {isAddingUser && (
              <div className="bg-gradient-to-br from-purple-50 to-slate-50 p-6 rounded-3xl border border-purple-200 space-y-4 animate-in slide-in-from-top-2 duration-200 text-xs">
                <div className="flex items-center gap-2 border-b border-purple-200 pb-2">
                  <UserPlus className="w-4 h-4 text-purple-600" />
                  <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                    Provision New User Account & Set Role Clearance
                  </h4>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Full Name & Title:
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dr. John Omondi..."
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Email Address:
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. j.omondi@africa-health.org"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Assign Platform Role:
                      </label>
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value as UserRole)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold capitalize"
                      >
                        <option value="doctor">Doctor / Clinician (L3)</option>
                        <option value="chw">Community Health Worker (L2)</option>
                        <option value="patient">Patient & Family Vault (L1)</option>
                        <option value="pharmacist">Pharmacist & Cold-Chain (L3)</option>
                        <option value="lab">Diagnostic Lab Technologist (L3)</option>
                        <option value="government">National Epidemic Command (L5)</option>
                        <option value="researcher">Health Data Lab Scientist (L4)</option>
                        <option value="admin">Super Admin / Bioethics Fellow (L5)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Primary Facility / Operational Hub:
                      </label>
                      <input
                        type="text"
                        required
                        value={newFacility}
                        onChange={(e) => setNewFacility(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        National Health ID / License:
                      </label>
                      <input
                        type="text"
                        required
                        value={newLicense}
                        onChange={(e) => setNewLicense(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Role Bio / Operational Specialty:
                      </label>
                      <input
                        type="text"
                        value={newBio}
                        onChange={(e) => setNewBio(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Issue Clearance & Save Account</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="relative flex-1 sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search user by name, facility or role..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Role Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                {(['all', 'doctor', 'chw', 'patient', 'pharmacist', 'lab', 'government', 'researcher', 'admin'] as const).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRoleFilter(r)}
                      className={`px-3 py-1.5 rounded-lg font-bold capitalize transition cursor-pointer text-[11px] whitespace-nowrap ${
                        selectedRoleFilter === r
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Pending Role Approval Requests from Supabase */}
            {hasSupabaseSession && roleRequests.some((r) => r.status === 'pending') && (
              <div className="bg-amber-50/70 rounded-2xl p-5 space-y-3 border border-amber-200/80">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                      Pending Role Approval Requests
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      Users who requested elevated clinical, lab, pharmacy, or research access during sign-up.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-amber-800">
                    {roleRequests.filter((r) => r.status === 'pending').length} pending
                  </span>
                </div>
                <div className="space-y-2">
                  {roleRequests
                    .filter((r) => r.status === 'pending')
                    .map((req) => {
                      const requester = effectiveUsers.find((u) => u.id === req.user_id);
                      return (
                        <div
                          key={req.id}
                          className="bg-white rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-900">
                              {requester?.fullName || req.user_id} →{' '}
                              <span className="uppercase text-purple-700">{req.requested_role}</span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {req.institution_name || 'No facility supplied'}
                              {req.license_or_id ? ` · License: ${req.license_or_id}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={processingRequestId === req.id}
                              onClick={() => handleRoleRequestDecision(req.id, 'approved')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px] transition cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={processingRequestId === req.id}
                              onClick={() => handleRoleRequestDecision(req.id, 'rejected')}
                              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-50 text-slate-700 font-bold text-[11px] transition cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Registered Users Table / Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {effectiveUsers
                .filter((u) => {
                  const matchSearch =
                    u.fullName.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                    u.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                    u.healthFacility.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                    u.role.toLowerCase().includes(userSearchTerm.toLowerCase());
                  const matchRole =
                    selectedRoleFilter === 'all' || u.role === selectedRoleFilter;
                  return matchSearch && matchRole;
                })
                .map((u) => {
                  const roleDef = SYSTEM_ROLE_DEFINITIONS[u.role];
                  return (
                    <div
                      key={u.id}
                      className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-md transition space-y-3 flex flex-col justify-between text-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                                roleDef?.colorScheme.bgBadge || 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {roleDef?.badge || u.role.toUpperCase()}
                            </span>
                            <h4 className="font-extrabold text-slate-900 text-sm font-['Manrope'] mt-1">
                              {u.fullName}
                            </h4>
                            <p className="text-[11px] text-slate-500 font-mono">{u.email}</p>
                          </div>

                          <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {u.countryCode}
                          </span>
                        </div>

                        <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1 text-[11px] text-slate-600">
                          <p>
                            <strong>Facility:</strong> {u.healthFacility}
                          </p>
                          <p>
                            <strong>License/ID:</strong> <span className="font-mono text-purple-700">{u.nationalHealthIdOrLicense}</span>
                          </p>
                          <p className="line-clamp-1">
                            <strong>Clearance:</strong> {roleDef?.clearanceLevel || 'Level 1'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="text-[10px] font-semibold text-slate-500">Role:</label>
                          <select
                            value={u.role}
                            onChange={(e) => void handleChangeUserRole(u, e.target.value as UserRole)}
                            className="flex-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-800 capitalize"
                          >
                            <option value="patient">patient</option>
                            <option value="chw">chw</option>
                            <option value="doctor">doctor</option>
                            <option value="pharmacist">pharmacist</option>
                            <option value="lab">lab</option>
                            <option value="government">government</option>
                            <option value="researcher">researcher</option>
                            <option value="admin">admin</option>
                          </select>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
                            title="Toggle offline-first mode profile"
                          >
                            Mode: {u.settings.offlineFirstMode ? 'Offline-First' : 'Cloud Direct'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setUserToDelete(u)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                            title="Revoke clearance and delete account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 2: REAL-TIME ALL-ROLES DATA STREAM & VAULT */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'all-data' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-teal-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Activity className="w-4 h-4 animate-pulse" />
                  <span>Data Vault</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Cross-Role Data Stream
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live encrypted telemetry across patient records, queues, field visits, and pharmacy reserves.
                </p>
              </div>

              <span className="text-xs font-mono bg-teal-50 text-teal-800 px-3 py-1.5 rounded-full font-bold border border-teal-200 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
                <span>LIVE STREAM</span>
              </span>
            </div>

            {/* Category Selector for Live Vaults */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold border-b border-slate-100 scrollbar-none">
              <button
                type="button"
                onClick={() => setDataVaultCategory('events')}
                className={`px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
                  dataVaultCategory === 'events'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Events ({liveEvents.length})
              </button>

              <button
                type="button"
                onClick={() => setDataVaultCategory('patients')}
                className={`px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
                  dataVaultCategory === 'patients'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Patients & Sovereign Vitals
              </button>

              <button
                type="button"
                onClick={() => setDataVaultCategory('doctors')}
                className={`px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
                  dataVaultCategory === 'doctors'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Clinician Consultations & SOAP Notes
              </button>

              <button
                type="button"
                onClick={() => setDataVaultCategory('chws')}
                className={`px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
                  dataVaultCategory === 'chws'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                CHW Field Screenings & GPS Geotags
              </button>

              <button
                type="button"
                onClick={() => setDataVaultCategory('pharmacy')}
                className={`px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
                  dataVaultCategory === 'pharmacy'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Pharmacy Cold-Chain & Drug Reserves
              </button>
            </div>

            {/* Category 1: Live Event Stream */}
            {dataVaultCategory === 'events' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                  <span>Cryptographically verified events dispatched between roles:</span>
                  <span className="font-mono text-teal-700">Auto-refreshing every 2s</span>
                </div>

                <div className="space-y-2.5">
                  {liveEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2 text-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400 font-bold">{evt.id}</span>
                          <span className="font-extrabold text-slate-900 text-sm font-['Manrope']">
                            {evt.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              evt.priority === 'stat'
                                ? 'bg-rose-100 text-rose-800'
                                : evt.priority === 'urgent'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {evt.priority.toUpperCase()}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{evt.timestamp}</span>
                        </div>
                      </div>

                      <p className="text-slate-700 leading-relaxed text-xs">{evt.content}</p>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                        <div>
                          <span>From: <strong className="text-slate-800">{evt.senderName} ({evt.senderRole.toUpperCase()})</strong></span> •{' '}
                          <span>To: <strong className="text-slate-800">{evt.targetRole.toUpperCase()}</strong></span>
                        </div>
                        {evt.patientName && (
                          <span className="text-teal-700 font-semibold">Patient: {evt.patientName}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Category 2: Patients Data Vault */}
            {dataVaultCategory === 'patients' && (
              <div className="space-y-4">
                <div className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-base font-['Manrope']">
                        {PRIMARY_PATIENT.name} ({PRIMARY_PATIENT.id})
                      </h4>
                      <p className="text-slate-500">
                        {PRIMARY_PATIENT.age}y • {PRIMARY_PATIENT.sex} • Digital Health ID: {PRIMARY_PATIENT.nationalHealthId}
                      </p>
                    </div>
                    <span className="text-xs font-mono bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold">
                      Phone: {PRIMARY_PATIENT.phone}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="p-3 bg-white rounded-2xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Blood Pressure</span>
                      <p className="text-base font-black text-slate-900 font-mono mt-0.5">{PRIMARY_PATIENT.vitals.bloodPressure}</p>
                    </div>
                    <div className="p-3 bg-white rounded-2xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Heart Rate</span>
                      <p className="text-base font-black text-slate-900 font-mono mt-0.5">{PRIMARY_PATIENT.vitals.heartRate} <span className="text-xs text-slate-400 font-normal">bpm</span></p>
                    </div>
                    <div className="p-3 bg-white rounded-2xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Oxygen Saturation</span>
                      <p className="text-base font-black text-slate-900 font-mono mt-0.5">{PRIMARY_PATIENT.vitals.spo2} <span className="text-xs text-slate-400 font-normal">%</span></p>
                    </div>
                    <div className="p-3 bg-white rounded-2xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Blood Glucose</span>
                      <p className="text-base font-black text-slate-900 font-mono mt-0.5">{PRIMARY_PATIENT.vitals.bloodGlucose} <span className="text-xs text-slate-400 font-normal">mg/dL</span></p>
                    </div>
                    <div className="p-3 bg-white rounded-2xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Temperature</span>
                      <p className="text-base font-black text-slate-900 font-mono mt-0.5">{PRIMARY_PATIENT.vitals.temperature} <span className="text-xs text-slate-400 font-normal">°C</span></p>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1 text-slate-700">
                    <p><strong>Primary Diagnosis:</strong> {PRIMARY_PATIENT.conditions.join(', ')}</p>
                    <p><strong>Active Medications:</strong> {PRIMARY_PATIENT.medications.map((m) => `${m.name} ${m.dosage}`).join(' • ')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Category 3: Doctor Consultations Vault */}
            {dataVaultCategory === 'doctors' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {CLINICIAN_QUEUE.map((pat) => (
                    <div
                      key={pat.id}
                      className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-3 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-slate-900 text-sm font-['Manrope']">
                          {pat.patientName} ({pat.id})
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 uppercase">
                          {pat.priority}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed text-xs">
                        <strong>Chief Complaint:</strong> {pat.chiefComplaint}
                      </p>
                      <div className="p-3 bg-white rounded-2xl border border-slate-200 text-[11px] text-slate-700 space-y-1">
                        <p><strong>AI Triage Risk:</strong> <span className="font-bold text-amber-700">{pat.aiTriageRisk}</span> • Vitals: {pat.vitals}</p>
                        <p><strong>Clinical Reasoning:</strong> {pat.reasoning}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Category 4: CHW Field Screenings Vault */}
            {dataVaultCategory === 'chws' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  {[...ruralGpsVisits, ...CHW_VISITS_TODAY].slice(0, 6).map((visit) => (
                    <div
                      key={visit.id}
                      className="p-4 rounded-3xl border border-slate-200 bg-slate-50 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{visit.headOfHousehold}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {visit.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        {visit.lastScreeningNotes}
                      </p>
                      <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-teal-700">
                        GPS: {visit.coordinates?.latitude || -1.3142}°, {visit.coordinates?.longitude || 36.7865}°
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Category 5: Pharmacy Cold-Chain */}
            {dataVaultCategory === 'pharmacy' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    Solar Cold-Chain Sensor 1
                  </span>
                  <p className="text-2xl font-black text-slate-900 font-mono">3.8°C</p>
                  <span className="text-emerald-700 font-bold">Status: Compliant (2°C - 8°C)</span>
                </div>
                <div className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    Solar Cold-Chain Sensor 2
                  </span>
                  <p className="text-2xl font-black text-slate-900 font-mono">4.1°C</p>
                  <span className="text-emerald-700 font-bold">Status: Compliant (2°C - 8°C)</span>
                </div>
                <div className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    GS1 Counterfeit Scans
                  </span>
                  <p className="text-2xl font-black text-slate-900 font-mono">1,420</p>
                  <span className="text-slate-500 font-bold">Zero verified anomalies today</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 3: AI MODEL BIAS AUDITS */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'governance' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-amber-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Shield className="w-4 h-4" />
                  <span>Model Fairness Audit</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Demographic Bias Evaluator
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Audits diagnostic models against disparate impact thresholds across cohorts.
                </p>
              </div>

              <span className="text-xs font-mono bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full font-bold border border-amber-200">
                80% Impact Rule
              </span>
            </div>

            {/* Interactive Model Audit Testing Suite */}
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4 text-xs">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                Demographic Stress-Test
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Target Model:
                  </label>
                  <select className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-xs">
                    <option>CAD4TB Deep Learning Chest Radiograph CNN</option>
                    <option>Clinical SOAP Copilot LLM (12 African Dialects)</option>
                    <option>Community Malnutrition MUAC Risk Classifier</option>
                    <option>Pan-African Triage Engine v4.2</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    African Demographic Cohort:
                  </label>
                  <select
                    value={selectedCohort}
                    onChange={(e) => setSelectedCohort(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                  >
                    <option>Yoruba (West Africa)</option>
                    <option>Kikuyu & Luo (East Africa)</option>
                    <option>Zulu & Xhosa (Southern Africa)</option>
                    <option>Amhara & Oromo (Horn of Africa)</option>
                    <option>Hausa & Fulani (Sahel Corridor)</option>
                    <option>Lingala & Kongo (Central Africa)</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={isAuditingModel}
                    onClick={handleRunBiasEvaluation}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Cpu className="w-4 h-4" />
                    <span>{isAuditingModel ? 'Evaluating...' : 'Run Bias Stress-Test'}</span>
                  </button>
                </div>
              </div>

              {auditScoreResult && (
                <div className="p-4 rounded-2xl bg-white border border-amber-300 space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-emerald-800 text-sm">
                      Result for {selectedCohort}: {auditScoreResult.status} ✓
                    </span>
                    <span className="text-[11px] font-mono bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded font-bold">
                      Disparate Impact: {auditScoreResult.disparateImpactRatio} (&gt;0.80)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-slate-700 text-[11px]">
                    <p><strong>Cohort Validation:</strong> {auditScoreResult.africanValidation}%</p>
                    <p><strong>False Positive:</strong> {auditScoreResult.falsePositiveRate}%</p>
                    <p><strong>False Negative:</strong> {auditScoreResult.falseNegativeRate}%</p>
                  </div>
                </div>
              )}
            </div>

            {/* Historical Model Audit Performance Table */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                Diagnostic Models Ledger
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {AI_GOVERNANCE_DATA.models.map((model, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm font-['Manrope']">
                        {model.name}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {model.status}
                      </span>
                    </div>
                    <div className="space-y-1 text-slate-600 text-[11px]">
                      <p>Validation: <strong>{model.africanValidation}</strong></p>
                      <p>Regional Variance: <strong>{model.regionalVariance}</strong></p>
                      <p>Last Audited: <span className="font-mono text-slate-500">{model.lastAudited}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 4: MALABO SOVEREIGNTY COMPLIANCE */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'malabo' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Award className="w-4 h-4" />
                  <span>Data Sovereignty</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Data Boundary Certification
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compliance with Malabo Convention, NDPR, and Kenya DPA data residency standards.
                </p>
              </div>

              <span className="text-xs font-mono bg-blue-50 text-blue-800 px-3 py-1.5 rounded-full font-bold border border-blue-200">
                Sovereign Residency
              </span>
            </div>

            {/* Interactive Compliance Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-5 rounded-3xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>On-Device Neural Embeddings</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Patient biometric prints stay in hardware secure enclaves on mobile devices.
                </p>
              </div>

              <div className="p-5 rounded-3xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>In-Country Storage</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  All clinical databases reside strictly within sovereign domestic boundaries.
                </p>
              </div>

              <div className="p-5 rounded-3xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Revocable Consent</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Citizens hold cryptographic rights to revoke clinician chart access anytime.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                  National Data Sovereignty Certificate ({sovereigntyVerified ? 'Certified Valid' : 'Audit Ready'})
                </h4>
                <p className="text-slate-600 mt-0.5">
                  Validated against African Union Commission & ECOWAS Data Protection Acts.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCertifySovereignty}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition cursor-pointer self-start sm:self-auto shrink-0"
              >
                {sovereigntyVerified ? 'Certificate Issued ✓' : 'Issue Certificate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 5: MODEL ROLLBACK & ETHICAL KILLSWITCH */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'killswitch' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Safety · Model Deactivation</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Emergency Rollback & Killswitch
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Instant deactivation of diagnostic algorithms with fallback to manual clinical protocols.
                </p>
              </div>

              <span className="text-xs font-mono bg-rose-50 text-rose-700 px-3 py-1.5 rounded-full font-bold border border-rose-200">
                Safety Killswitch
              </span>
            </div>

            {/* Killswitches Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className={`p-5 rounded-3xl border transition space-y-3 ${
                activeKillswitches.cad4tb ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/50'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                      CAD4TB Chest Radiograph CNN
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Edge-compiled convolutional network for tuberculosis & pneumonia triage
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    activeKillswitches.cad4tb ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {activeKillswitches.cad4tb ? 'KILLSWITCH ACTIVE' : 'ONLINE'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-[11px] text-slate-600">
                    Fallback: Standard radiologist visual read & GeneXpert sputum assay
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleKillswitch('cad4tb', 'CAD4TB Diagnostic CNN')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      activeKillswitches.cad4tb
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    {activeKillswitches.cad4tb ? 'Restore Model' : 'Deactivate Model'}
                  </button>
                </div>
              </div>

              <div className={`p-5 rounded-3xl border transition space-y-3 ${
                activeKillswitches.soapCopilot ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/50'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                      Clinical Auto-SOAP Note Copilot LLM
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Speech-to-note clinical transformer synthesiser
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    activeKillswitches.soapCopilot ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {activeKillswitches.soapCopilot ? 'KILLSWITCH ACTIVE' : 'ONLINE'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-[11px] text-slate-600">
                    Fallback: Manual clinician keyboard entry
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleKillswitch('soapCopilot', 'Clinical Auto-SOAP Copilot')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      activeKillswitches.soapCopilot
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    {activeKillswitches.soapCopilot ? 'Restore Model' : 'Deactivate Model'}
                  </button>
                </div>
              </div>

              <div className={`p-5 rounded-3xl border transition space-y-3 ${
                activeKillswitches.triageVector ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/50'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                      Community MUAC & Fever Triage Classifier
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Frontline rapid urgency prioritization calculator
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    activeKillswitches.triageVector ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {activeKillswitches.triageVector ? 'KILLSWITCH ACTIVE' : 'ONLINE'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-[11px] text-slate-600">
                    Fallback: WHO standard physical tape color band guidelines
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleKillswitch('triageVector', 'MUAC Triage Classifier')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      activeKillswitches.triageVector
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    {activeKillswitches.triageVector ? 'Restore Model' : 'Deactivate Model'}
                  </button>
                </div>
              </div>

              <div className={`p-5 rounded-3xl border transition space-y-3 ${
                activeKillswitches.epidemicForecaster ? 'border-rose-400 bg-rose-50/70' : 'border-slate-200 bg-slate-50/50'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 font-['Manrope']">
                      EWARS R-Effective Transmission Forecaster
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      National geospatial outbreak prediction engine
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    activeKillswitches.epidemicForecaster ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {activeKillswitches.epidemicForecaster ? 'KILLSWITCH ACTIVE' : 'ONLINE'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-[11px] text-slate-600">
                    Fallback: Sentinel site laboratory case counts
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleKillswitch('epidemicForecaster', 'EWARS R-Effective Forecaster')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      activeKillswitches.epidemicForecaster
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    {activeKillswitches.epidemicForecaster ? 'Restore Model' : 'Deactivate Model'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUPER ADMIN TAB 6: CRYPTOGRAPHIC AUDIT LEDGER */}
      {/* ======================================================== */}
      {isAdmin && activeTab === 'audit' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <RefreshCw className="w-4 h-4" />
                  <span>Audit Trail · Hash Chain</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Audit Ledger & Proofs
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verifiable SHA-256 hash digests of clinical prescriptions, encounters, and admin actions.
                </p>
              </div>

              <span className="text-xs font-mono bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full font-bold border border-indigo-200">
                Audit Ledger
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {[
                {
                  id: 'AUD-9021',
                  event: 'SOAP Encounter Note Sealed & Signed',
                  actor: 'Dr. Simao Lusimadio (Doctor L3)',
                  patient: 'Sarah Mutua (PAT-001)',
                  hash: '0x8f2a49b014ce2289f81014a09c21845bb08c',
                  timestamp: '14 mins ago',
                },
                {
                  id: 'AUD-9020',
                  event: 'Emergency Isolation Bed Surge Authorized',
                  actor: 'Director Kwesi Appiah (PHEOC L5)',
                  patient: 'Regional Hospital Capacity',
                  hash: '0x17d91244ab092147cc10892a0149021e90ac',
                  timestamp: '32 mins ago',
                },
                {
                  id: 'AUD-9019',
                  event: 'Malabo Data Sovereignty Boundary Check Passed',
                  actor: 'Dr. Zola Mthembu (Super Admin L5)',
                  patient: 'AU Commission Node',
                  hash: '0x321948bb0104921ca8892149b0104889c210',
                  timestamp: '1 hour ago',
                },
                {
                  id: 'AUD-9018',
                  event: 'CAD4TB Model Demographic Fairness Stress-Test Passed',
                  actor: 'Bioethics Council Fellow',
                  patient: 'West African Cohort Benchmark',
                  hash: '0x99201488c9102488a014029411bb2014981a',
                  timestamp: '2 hours ago',
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 text-sm font-['Manrope']">
                      {item.event}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{item.timestamp}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span>Actor: <strong>{item.actor}</strong> • Scope: {item.patient}</span>
                    <span className="font-mono text-[10px] text-teal-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {item.hash}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* RESEARCHER TABS: HEALTH DATA LAB & DIFFERENTIAL PRIVACY */}
      {/* ======================================================== */}
      {isResearcher && activeTab === 'research' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-purple-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Research · Data Lab</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  De-Identified Clinical Datasets
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Anonymized healthcare records protected by k-anonymity (k=50) for academic and WHO research.
                </p>
              </div>

              <span className="text-xs font-mono bg-purple-50 text-purple-700 px-3 py-1.5 rounded-full font-bold border border-purple-200">
                k-Anonymity (k=50)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {researchDatasets.map((ds) => (
                <div
                  key={ds.id}
                  className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 hover:bg-white transition space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-purple-700 font-bold block">
                        {ds.id}
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-sm font-['Manrope'] mt-0.5">
                        {ds.title}
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                      {ds.records}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1 text-[11px] text-slate-600">
                    <p><strong>Privacy:</strong> {ds.deIdentificationLevel}</p>
                    <p><strong>Governance:</strong> {ds.governanceBoard}</p>
                    <p><strong>License:</strong> {ds.license}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setResearchRequested(ds.id);
                      setActionToast(`Research token generated for ${ds.title}. Differential privacy noise (ε=0.5) injected.`);
                      setTimeout(() => setActionToast(null), 4000);
                    }}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl transition cursor-pointer text-xs"
                  >
                    {researchRequested === ds.id ? 'Access Key Granted (ε=0.5) ✓' : 'Request Differential Privacy Token'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isResearcher && activeTab === 'cohorts' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-teal-600 text-xs font-bold uppercase tracking-wider mb-1">
                  <Lock className="w-4 h-4" />
                  <span>Differential Privacy · Epsilon Noise</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Differential Privacy Query Lab (ε=0.5)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Statistical querying across 1.2M clinical records with mathematical proof of individual re-identification impossibility.
                </p>
              </div>

              <span className="text-xs font-mono bg-teal-50 text-teal-800 px-3 py-1.5 rounded-full font-bold border border-teal-200">
                Laplace Mechanism
              </span>
            </div>

            <div className="bg-slate-900 text-white p-6 rounded-3xl space-y-4 text-xs font-mono">
              <span className="text-teal-400 block font-bold">
                // AU Medical Research Differential Privacy Console
              </span>
              <p className="text-slate-300">
                SQL: SELECT COUNT(*), AVG(fever_celsius), AVG(recovery_days) FROM pediatric_cohort WHERE region = 'Lake Basin' AND rainfall_mm &gt; 60;
              </p>
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1 text-slate-200">
                <p>Result: 28,490 Encounters (with Laplace Noise ±0.03% applied)</p>
                <p>Average Temperature: 38.6°C ± 0.05</p>
                <p>Mean Recovery Time: 3.4 Days ± 0.02</p>
                <p className="text-emerald-400">Privacy Budget Exhaustion: 0.12 / 1.0 ε</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isResearcher && activeTab === 'export' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 font-['Manrope']">
                  Query Benchmarks &amp; Cohort Exports
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Download de-identified benchmark summaries compliant with k-Anonymity thresholds.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const summary = {
                    platform: '!health',
                    exportedAt: new Date().toISOString(),
                    privacyBudgetEpsilon: 0.5,
                    cohorts: [
                      { name: 'Lake Basin Pediatric Fever', records: 28490, latencyMs: 142 },
                      { name: 'National Hypertension Longitudinal', records: 14210, latencyMs: 118 },
                      { name: 'RDT Positivity vs Rainfall', records: 19380, latencyMs: 164 },
                    ],
                  };
                  const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ihealth-research-benchmarks-${new Date().toISOString().slice(0, 10)}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                  setActionToast('Exported de-identified benchmark summary JSON.');
                  setTimeout(() => setActionToast(null), 3500);
                }}
                className="px-4 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                Export JSON Summary
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Cohort Query</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Records</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Execution Time</th>
                    <th className="py-2.5 pl-4 font-semibold text-right">Privacy Mechanism</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {[
                    { query: 'Lake Basin Pediatric Fever', records: '28,490', latency: '142 ms', mechanism: 'Laplace (ε=0.5)' },
                    { query: 'Hypertension Longitudinal Adherence', records: '14,210', latency: '118 ms', mechanism: 'k-Anonymity (k=12)' },
                    { query: 'RDT Positivity vs Seasonal Rainfall', records: '19,380', latency: '164 ms', mechanism: 'Laplace (ε=0.4)' },
                  ].map((item) => (
                    <tr key={item.query} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium">{item.query}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{item.records}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700">{item.latency}</td>
                      <td className="py-3 pl-4 text-right text-slate-600">{item.mechanism}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
