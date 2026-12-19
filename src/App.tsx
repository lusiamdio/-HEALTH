import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import {
  Activity,
  AlertTriangle,
  WifiOff,
  SignalLow,
  Compass,
  RefreshCw,
  Shield,
  CheckCircle2,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  User,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  UserRole,
  CountryConfig,
  ConnectivityMode,
  AfricanLanguage,
  PatientRecord,
  SyncProgressState,
  CHWVisit,
  ChwSubTab,
  GovernmentSubTab,
  AdminSubTab,
} from './types';
import {
  SUPPORTED_COUNTRIES,
  DEFAULT_PATIENT,
} from './data/mockData';
import { SYSTEM_ROLE_DEFINITIONS } from './data/roleDefinitions';
import { Sidebar, ActivePage } from './components/Sidebar';
import { ClinicalTerminalView } from './components/ClinicalTerminalView';
import { type PatientSubTab } from './components/PatientView';
import { type DoctorSubTab } from './components/DoctorView';
import { type PharmacyLabTab } from './components/PharmacyLabView';
import { OfflineSyncButton } from './components/OfflineSyncButton';
import { RoleAccessControlBar } from './components/RoleAccessControlBar';
import { RoleOnboardingModal } from './components/RoleOnboardingModal';
import { type AuthMode } from './components/auth/UserAuthSystemModal';
import {
  UserAccount,
  loadAllUserAccounts,
  saveAllUserAccounts,
  getCurrentUserId,
  setCurrentUserId,
} from './data/userProfileStore';
import {
  getOutboxQueue,
  flushSyncOutbox,
  subscribeToSyncUpdates,
} from './utils/syncEngine';

// Lazy-loaded workspaces & heavy modals for faster mobile / low-bandwidth initial load
const PatientView = lazy(() =>
  import('./components/PatientView').then((m) => ({ default: m.PatientView }))
);
const DoctorView = lazy(() =>
  import('./components/DoctorView').then((m) => ({ default: m.DoctorView }))
);
const ChwView = lazy(() =>
  import('./components/ChwView').then((m) => ({ default: m.ChwView }))
);
const PharmacyLabView = lazy(() =>
  import('./components/PharmacyLabView').then((m) => ({ default: m.PharmacyLabView }))
);
const NationalCommandView = lazy(() =>
  import('./components/NationalCommandView').then((m) => ({ default: m.NationalCommandView }))
);
const GovernanceView = lazy(() =>
  import('./components/GovernanceView').then((m) => ({ default: m.GovernanceView }))
);
const AiHealthNavigatorModal = lazy(() =>
  import('./components/AiHealthNavigatorModal').then((m) => ({ default: m.AiHealthNavigatorModal }))
);
const EmergencyModal = lazy(() =>
  import('./components/EmergencyModal').then((m) => ({ default: m.EmergencyModal }))
);
const OfflineSyncAuditModal = lazy(() =>
  import('./components/OfflineSyncAuditModal').then((m) => ({ default: m.OfflineSyncAuditModal }))
);
const UserProfileModal = lazy(() =>
  import('./components/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const CounterfeitDrugScannerModal = lazy(() =>
  import('./components/CounterfeitDrugScannerModal').then((m) => ({
    default: m.CounterfeitDrugScannerModal,
  }))
);
const RealTimeClinicalExchangeModal = lazy(() =>
  import('./components/RealTimeClinicalExchangeModal').then((m) => ({
    default: m.RealTimeClinicalExchangeModal,
  }))
);
const HelpTutorialSection = lazy(() =>
  import('./components/HelpTutorialSection').then((m) => ({ default: m.HelpTutorialSection }))
);
const UserAuthSystemModal = lazy(() =>
  import('./components/auth/UserAuthSystemModal').then((m) => ({ default: m.UserAuthSystemModal }))
);

const WorkspaceLoadingFallback = () => (
  <div className="min-h-[420px] flex flex-col items-center justify-center gap-3 text-slate-500">
    <RefreshCw className="w-6 h-6 text-[#00A88F] animate-spin" />
    <span className="text-xs font-medium tracking-wide">Loading clinical workspace...</span>
  </div>
);

export default function App() {
  // First-Screen Authentication Gate: Clinical Terminal must appear first before accessing the platform
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  // User Profile & Accounts State
  const [allUsers, setAllUsers] = useState<UserAccount[]>(() => loadAllUserAccounts());
  const [currentUserId, setCurrentUserIdState] = useState<string>(() => getCurrentUserId());
  const currentUser: UserAccount =
    allUsers.find((u) => u.id === currentUserId) || allUsers[0];

  // Navigation & Page State (Accessible ONLY after sign in)
  const [activePage, setActivePage] = useState<ActivePage>('workspace');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isRoleOnboardingOpen, setIsRoleOnboardingOpen] = useState<boolean>(false);
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    mode: AuthMode;
    prefilledEmail?: string;
  }>({
    isOpen: false,
    mode: 'login',
  });

  // Active Role is strictly bound to the authenticated user's account
  const currentRole: UserRole = currentUser.role;

  const [selectedCountry, setSelectedCountry] = useState<CountryConfig>(SUPPORTED_COUNTRIES[0]);
  const [selectedLanguage, setSelectedLanguage] = useState<AfricanLanguage>('en');
  const [connectivityMode, setConnectivityMode] = useState<ConnectivityMode>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() => getOutboxQueue().length);
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  // Sub-tab States for Active Perspectives
  const [patientSubTab, setPatientSubTab] = useState<PatientSubTab>('dashboard');
  const [doctorSubTab, setDoctorSubTab] = useState<DoctorSubTab>('queue');
  const [chwSubTab, setChwSubTab] = useState<ChwSubTab>('household');
  const [pharmacyLabTab, setPharmacyLabTab] = useState<PharmacyLabTab>(
    currentRole === 'lab' ? 'laboratory' : 'pharmacy'
  );
  const [governmentSubTab, setGovernmentSubTab] = useState<GovernmentSubTab>('outbreak');
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>('roles');
  const [researcherTab, setResearcherTab] = useState<'research' | 'cohorts' | 'export'>('research');

  const [activeToolTrigger, setActiveToolTrigger] = useState<string | null>(null);

  // Dedicated execution handler when a role-defined tool is clicked on the RoleAccessControlBar
  const handleRoleToolAction = (toolId: string) => {
    setActiveToolTrigger(toolId);

    if (toolId === 'tool-counterfeit-scanner') {
      setActivePage('counterfeit-scanner');
    } else if (toolId === 'tool-mesh-sync') {
      handleSyncOffline();
    } else if (toolId === 'tool-realtime-exchange') {
      setActivePage('realtime-exchange');
    } else if (toolId === 'tool-telehealth') {
      setDoctorSubTab('telehealth');
      setActivePage('workspace');
    } else if (toolId === 'tool-rx-pad') {
      setDoctorSubTab('rx');
      setActivePage('workspace');
    } else if (toolId === 'tool-soap-copilot') {
      setDoctorSubTab('copilot');
      setActivePage('workspace');
    } else if (toolId === 'tool-radiology-referral') {
      setDoctorSubTab('radiology-ov');
      setActivePage('workspace');
    } else if (toolId === 'tool-wallet' || toolId === 'tool-biometric-pay') {
      setPatientSubTab('dashboard');
      setActivePage('workspace');
    } else if (toolId === 'tool-vitals-logger') {
      setPatientSubTab('overview');
      setActivePage('workspace');
    } else if (toolId === 'tool-consent-gate' || toolId === 'tool-fhir-export') {
      setPatientSubTab('consent');
      setActivePage('workspace');
    } else if (toolId === 'tool-gps-screening') {
      setChwSubTab('screening');
      setActivePage('workspace');
    } else if (toolId === 'tool-muac-calc') {
      setChwSubTab('muac');
      setActivePage('workspace');
    } else if (toolId === 'tool-ewars-map') {
      setGovernmentSubTab('outbreak');
      setActivePage('workspace');
    } else if (toolId === 'tool-bed-capacity') {
      setGovernmentSubTab('icu');
      setActivePage('workspace');
    } else if (toolId === 'tool-stockpile-monitor') {
      setGovernmentSubTab('stockpile');
      setActivePage('workspace');
    } else if (toolId === 'tool-policy-broadcast') {
      setGovernmentSubTab('directives');
      setActivePage('workspace');
    } else if (toolId === 'tool-role-admin') {
      setAdminSubTab('roles');
      setActivePage('workspace');
    } else if (toolId === 'tool-role-monitor') {
      setAdminSubTab('all-data');
      setActivePage('workspace');
    } else if (toolId === 'tool-bias-audit') {
      setAdminSubTab('governance');
      setActivePage('workspace');
    } else if (toolId === 'tool-sovereignty-cert') {
      setAdminSubTab('malabo');
      setActivePage('workspace');
    } else if (toolId === 'tool-ethical-killswitch') {
      setAdminSubTab('killswitch');
      setActivePage('workspace');
    } else if (toolId === 'tool-data-query') {
      setResearcherTab('research');
      setActivePage('workspace');
    } else if (toolId === 'tool-irb-token') {
      setResearcherTab('cohorts');
      setActivePage('workspace');
    }

    setTimeout(() => {
      setActiveToolTrigger(null);
    }, 2500);
  };

  const handleUpdateUser = (updated: UserAccount) => {
    const nextUsers = allUsers.map((u) => (u.id === updated.id ? updated : u));
    setAllUsers(nextUsers);
    saveAllUserAccounts(nextUsers);
  };

  const handleAddUser = (newUser: UserAccount) => {
    const nextUsers = [newUser, ...allUsers];
    setAllUsers(nextUsers);
    saveAllUserAccounts(nextUsers);
  };

  const handleDeleteUser = (userId: string) => {
    const nextUsers = allUsers.filter((u) => u.id !== userId);
    setAllUsers(nextUsers);
    saveAllUserAccounts(nextUsers);
  };

  // Login handler from Clinical Terminal
  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUserId(user.id);
    setCurrentUserIdState(user.id);
    setIsAuthenticated(true);
    setActivePage('workspace');
    if (user.settings?.defaultLanguage) {
      setSelectedLanguage(user.settings.defaultLanguage);
    }
    const roleTitle = SYSTEM_ROLE_DEFINITIONS[user.role]?.title || user.role;
    setSyncToastMessage(`AUTHENTICATED: Welcome ${user.fullName}. Clearance verified for ${roleTitle}.`);
    setTimeout(() => setSyncToastMessage(null), 4000);
  };

  // Switch user profile and role dynamically
  const handleSwitchUser = (userId: string) => {
    const target = allUsers.find((u) => u.id === userId);
    if (target) {
      handleLoginSuccess(target);
    }
  };

  // Sign up handler: avoid duplicate insertions when SignUpPanel already saved via registerUser()
  const handleRegisterUser = (newUser: UserAccount) => {
    setAllUsers((prev) => {
      const exists = prev.some((u) => u.id === newUser.id || u.email.toLowerCase() === newUser.email.toLowerCase());
      const nextUsers = exists
        ? prev.map((u) => (u.email.toLowerCase() === newUser.email.toLowerCase() ? newUser : u))
        : [newUser, ...prev];
      saveAllUserAccounts(nextUsers);
      return nextUsers;
    });
    const roleTitle = SYSTEM_ROLE_DEFINITIONS[newUser.role]?.title || newUser.role;
    setSyncToastMessage(`Account enrolled for ${newUser.fullName} (${roleTitle}). Complete email verification to sign in.`);
    setTimeout(() => setSyncToastMessage(null), 4500);
  };

  // Logout returns to Clinical Terminal webpage immediately
  const handleLogout = () => {
    setIsAuthenticated(false);
    setActivePage('workspace');
    setSyncToastMessage('Signed out. Terminal locked.');
    setTimeout(() => setSyncToastMessage(null), 3000);
  };

  // Handle selecting sub-menus from the left sidebar
  const handleSelectRoleSubTab = (subTabId: string) => {
    if (subTabId === 'counterfeit') {
      setPharmacyLabTab('counterfeit');
      setActivePage('workspace');
      return;
    }
    if (currentRole === 'patient') {
      setPatientSubTab(subTabId as PatientSubTab);
    } else if (currentRole === 'doctor') {
      setDoctorSubTab(subTabId as DoctorSubTab);
    } else if (currentRole === 'chw') {
      setChwSubTab(subTabId as ChwSubTab);
    } else if (currentRole === 'pharmacist' || currentRole === 'lab') {
      setPharmacyLabTab(subTabId as PharmacyLabTab);
    } else if (currentRole === 'government') {
      setGovernmentSubTab(subTabId as GovernmentSubTab);
    } else if (currentRole === 'admin') {
      setAdminSubTab(subTabId as AdminSubTab);
    } else if (currentRole === 'researcher') {
      setResearcherTab(subTabId as 'research' | 'cohorts' | 'export');
    }
    setActivePage('workspace');
  };

  // Sync Progress State for real-time progress indicator inside sync button
  const [syncState, setSyncState] = useState<SyncProgressState>({
    isSyncing: false,
    progress: 0,
    stageText: 'Ready to sync',
    currentRecordIndex: 0,
    totalRecords: 0,
  });

  // Rural patient screenings captured with GPS coordinates
  const [ruralGpsVisits, setRuralGpsVisits] = useState<CHWVisit[]>([]);

  // Active Patient state (Strictly for patient role or care provision)
  const [patientRecord] = useState<PatientRecord>(DEFAULT_PATIENT);

  // Real Offline-First Sync handler powered by syncEngine + /api/sync/*
  const handleSyncOffline = useCallback(async () => {
    if (syncState.isSyncing) return;

    const currentQueued = getOutboxQueue().length;
    setSyncState({
      isSyncing: true,
      progress: 12,
      stageText: currentQueued > 0 ? 'Preparing offline outbox...' : 'Checking server revision...',
      currentRecordIndex: 0,
      totalRecords: currentQueued,
    });

    const result = await flushSyncOutbox({
      countryCode: selectedCountry.code,
      operatorLabel: `${currentUser.fullName} (${currentUser.role})`,
      isOfflineSimulated: connectivityMode === 'offline',
      onProgress: (progress, stageText) => {
        setSyncState({
          isSyncing: progress < 100,
          progress,
          stageText,
          currentRecordIndex: progress >= 85 ? currentQueued : 0,
          totalRecords: currentQueued,
          justCompleted: progress >= 100,
        });
      },
    });

    setOfflineQueueCount(result.remainingQueue);

    if (result.ok) {
      setSyncState({
        isSyncing: false,
        progress: 100,
        stageText: 'Synchronized',
        currentRecordIndex: result.syncedCount,
        totalRecords: result.syncedCount,
        justCompleted: true,
      });
      setSyncToastMessage(
        result.syncedCount > 0
          ? `Synced ${result.syncedCount} ${result.syncedCount === 1 ? 'record' : 'records'} (rev #${result.revision}).`
          : `All records are up to date (rev #${result.revision}).`
      );
      window.setTimeout(() => {
        setSyncState((prev) => ({ ...prev, justCompleted: false }));
      }, 2200);
    } else {
      setSyncState({
        isSyncing: false,
        progress: 0,
        stageText: 'Queued locally',
        currentRecordIndex: 0,
        totalRecords: result.remainingQueue,
        justCompleted: false,
      });
      setSyncToastMessage(result.error || 'Unable to reach sync server. Records stay queued locally.');
    }

    window.setTimeout(() => setSyncToastMessage(null), 4200);
  }, [connectivityMode, currentUser.fullName, currentUser.role, selectedCountry.code, syncState.isSyncing]);

  // Keep offline outbox counter synchronized across tabs & listen to browser online/offline events
  useEffect(() => {
    const unsub = subscribeToSyncUpdates(() => {
      setOfflineQueueCount(getOutboxQueue().length);
    });
    const handleOnline = () => {
      setConnectivityMode('online');
      setSyncToastMessage('Connection restored. Flushing queued offline changes...');
      if (getOutboxQueue().length > 0) {
        void handleSyncOffline();
      }
      window.setTimeout(() => setSyncToastMessage(null), 3500);
    };
    const handleOffline = () => {
      setConnectivityMode('offline');
      setSyncToastMessage('Offline mode active. New clinical changes will queue locally.');
      window.setTimeout(() => setSyncToastMessage(null), 3500);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleSyncOffline]);

  // Compute active subtab identifier for the left sidebar
  const getActiveRoleSubTab = () => {
    if (currentRole === 'patient') return patientSubTab;
    if (currentRole === 'doctor') return doctorSubTab;
    if (currentRole === 'chw') return chwSubTab;
    if (currentRole === 'pharmacist' || currentRole === 'lab') return pharmacyLabTab;
    if (currentRole === 'government') return governmentSubTab;
    if (currentRole === 'admin') return adminSubTab;
    if (currentRole === 'researcher') return researcherTab;
    return 'default';
  };

  // ==========================================
  // 1. GATEWAY: Sign In to Clinical Terminal MUST appear first as a webpage
  // ==========================================
  if (!isAuthenticated) {
    return (
      <ClinicalTerminalView
        allUsers={allUsers}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={handleRegisterUser}
        initialMode="login"
      />
    );
  }

  // ==========================================
  // 2. ACTUAL PLATFORM: Strictly segregated by role holder (Header Removed)
  // ==========================================
  const currentRoleDefinition = SYSTEM_ROLE_DEFINITIONS[currentRole];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#00A88F] selection:text-white">
      {/* Minimisable Left Sidebar Containing Roles & Role Sub-Menus */}
      <Sidebar
        activePage={activePage}
        onNavigatePage={(page) => setActivePage(page)}
        currentRole={currentRole}
        onRoleChange={() => {
          // Roles cannot be switched directly from sidebar; roles are accessed only via sign up/sign in
        }}
        activeRoleSubTab={getActiveRoleSubTab()}
        onSelectRoleSubTab={handleSelectRoleSubTab}
        selectedCountry={selectedCountry}
        onCountryChange={setSelectedCountry}
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        connectivityMode={connectivityMode}
        onConnectivityChange={setConnectivityMode}
        offlineQueueCount={offlineQueueCount}
        syncState={syncState}
        onSyncOffline={handleSyncOffline}
        currentUser={currentUser}
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenRealTimeExchange={() => setActivePage('realtime-exchange')}
      />

      {/* Main Content Area (Offset by the Minimisable Sidebar, HEADER REMOVED) */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        {/* Floating Mobile Sidebar Trigger (Header removed, edge-to-edge clinical workspace) */}
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(true)}
          className="fixed top-3 left-3 z-30 p-2.5 rounded-xl bg-[#071A2B] text-teal-400 border border-slate-800 shadow-xl lg:hidden hover:bg-slate-800 transition cursor-pointer"
          title="Open Clinical Menus"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Low-Bandwidth / Offline Banners */}
        {connectivityMode === 'low-bandwidth' && (
          <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center gap-2 border-b border-amber-600">
            <SignalLow className="w-4 h-4 shrink-0" />
            <span>
              <strong>Low Bandwidth:</strong> Compressed telemetry active.
            </span>
          </div>
        )}

        {connectivityMode === 'offline' && (
          <div className="bg-[#071A2B] text-teal-300 px-4 py-2 text-xs font-semibold flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                <strong>Offline Mode:</strong> {offlineQueueCount} records queued.
              </span>
            </div>
            <OfflineSyncButton
              syncState={syncState}
              onSync={handleSyncOffline}
              offlineQueueCount={offlineQueueCount}
              variant="compact"
              onOpenAuditLogs={() => setActivePage('sync-audit')}
            />
          </div>
        )}

        {/* Synchronization Notification Toast */}
        {syncToastMessage && (
          <div className="fixed top-18 right-4 z-50 bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top duration-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{syncToastMessage}</span>
          </div>
        )}

        {/* Main Workspaces & Tools */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">
          <Suspense fallback={<WorkspaceLoadingFallback />}>
          {activePage === 'ai-navigator' ? (
            <div className="animate-in fade-in duration-200">
              <AiHealthNavigatorModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
                selectedLanguage={selectedLanguage}
                onLanguageChange={setSelectedLanguage}
                selectedCountry={selectedCountry}
                onEscalateToEmergency={() => setActivePage('emergency')}
                onEscalateEmergency={() => setActivePage('emergency')}
                onBookConsultation={() => setActivePage('workspace')}
              />
            </div>
          ) : activePage === 'emergency' ? (
            <div className="animate-in fade-in duration-200">
              <EmergencyModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
                selectedCountry={selectedCountry}
                patient={patientRecord}
                currentPatient={patientRecord}
              />
            </div>
          ) : activePage === 'sync-audit' ? (
            <div className="animate-in fade-in duration-200">
              <OfflineSyncAuditModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
              />
            </div>
          ) : activePage === 'counterfeit-scanner' ? (
            <div className="animate-in fade-in duration-200">
              <CounterfeitDrugScannerModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
                selectedCountry={selectedCountry}
              />
            </div>
          ) : activePage === 'user-profile' ? (
            <div className="animate-in fade-in duration-200">
              <UserProfileModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
                currentUser={currentUser}
                allUsers={allUsers}
                onUpdateUser={handleUpdateUser}
                onSwitchUser={handleSwitchUser}
                onOpenCreateAccount={() => setAuthModalState({ isOpen: true, mode: 'register' })}
                onOpenLogin={() => setAuthModalState({ isOpen: true, mode: 'login' })}
                onLogout={handleLogout}
                onOpenAuthModal={(mode, email) =>
                  setAuthModalState({ isOpen: true, mode, prefilledEmail: email || currentUser.email })
                }
              />
            </div>
          ) : activePage === 'help' ? (
            <div className="animate-in fade-in duration-200">
              <HelpTutorialSection
                onClose={() => setActivePage('workspace')}
                currentUser={currentUser}
                onNavigateToRoleTab={(tabId) => {
                  handleSelectRoleSubTab(tabId);
                  setActivePage('workspace');
                }}
                onOpenAuthModal={(authMode) => {
                  const mappedMode: AuthMode = authMode === 'verify' ? 'verify-email' : authMode;
                  setAuthModalState({
                    isOpen: true,
                    mode: mappedMode,
                    prefilledEmail: currentUser.email,
                  });
                }}
              />
            </div>
          ) : activePage === 'realtime-exchange' ? (
            <div className="animate-in fade-in duration-200">
              <RealTimeClinicalExchangeModal
                isOpen={true}
                onClose={() => setActivePage('workspace')}
                currentUser={currentUser}
              />
            </div>
          ) : (
            /* Active Clinical Role Workspace: Strictly Isolated to Authorized Role Holder */
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Dedicated Role Access Control & Tools Scope Bar */}
              <RoleAccessControlBar
                currentRole={currentRole}
                onOpenOnboarding={() => setIsRoleOnboardingOpen(true)}
                onActionClick={handleRoleToolAction}
              />

              {/* 1. Patient Workspace: Patient & Family Only */}
              {currentRole === 'patient' && (
                <PatientView
                  patient={patientRecord}
                  selectedCountry={selectedCountry}
                  onOpenAiNavigator={() => setActivePage('ai-navigator')}
                  onOpenEmergency={() => setActivePage('emergency')}
                  activeToolTrigger={activeToolTrigger}
                  activeSubTab={patientSubTab}
                  onSubTabChange={setPatientSubTab}
                />
              )}

              {/* 2. Doctor Workspace: Full access to Whole Practice Management, Full Role Features & Overviews */}
              {currentRole === 'doctor' && (
                <DoctorView
                  currentPatient={patientRecord}
                  selectedCountry={selectedCountry}
                  onOpenImaging={() => setDoctorSubTab('radiology-ov')}
                  onEscalateToEmergency={() => setActivePage('emergency')}
                  activeToolTrigger={activeToolTrigger}
                  activeSubTab={doctorSubTab}
                  onSubTabChange={setDoctorSubTab}
                />
              )}

              {/* 3. Community Health Worker Workspace */}
              {currentRole === 'chw' && (
                <ChwView
                  selectedCountry={selectedCountry}
                  connectivityMode={connectivityMode}
                  onConnectivityChange={setConnectivityMode}
                  offlineQueueCount={offlineQueueCount}
                  onSyncOfflineQueue={handleSyncOffline}
                  syncState={syncState}
                  activeSubTab={chwSubTab}
                  onSubTabChange={setChwSubTab}
                  activeToolTrigger={activeToolTrigger}
                  onRecordCreatedWithGps={(newVisit) =>
                    setRuralGpsVisits((prev) => [newVisit, ...prev])
                  }
                  onOpenAiNavigator={() => setActivePage('ai-navigator')}
                  onOpenAuditLogs={() => setActivePage('sync-audit')}
                />
              )}

              {/* 4. Pharmacy Network Workspace */}
              {currentRole === 'pharmacist' && (
                <PharmacyLabView
                  selectedCountry={selectedCountry}
                  connectivityMode={connectivityMode}
                  currentRole="pharmacist"
                  activeTab={pharmacyLabTab}
                  onTabChange={setPharmacyLabTab}
                />
              )}

              {/* 5. Diagnostic Laboratory Workspace */}
              {currentRole === 'lab' && (
                <PharmacyLabView
                  selectedCountry={selectedCountry}
                  connectivityMode={connectivityMode}
                  currentRole="lab"
                  activeTab={pharmacyLabTab}
                  onTabChange={setPharmacyLabTab}
                />
              )}

              {/* 6. National Command & Epidemic Intelligence Workspace */}
              {currentRole === 'government' && (
                <NationalCommandView
                  selectedCountry={selectedCountry}
                  ruralGpsVisits={ruralGpsVisits}
                  activeSubTab={governmentSubTab}
                  onSubTabChange={setGovernmentSubTab}
                  activeToolTrigger={activeToolTrigger}
                />
              )}

              {/* 7. Super Admin & AI Ethics Workspace: Full Access and Role Control */}
              {currentRole === 'admin' && (
                <GovernanceView
                  currentRole="admin"
                  selectedCountry={selectedCountry}
                  activeTab={adminSubTab}
                  onTabChange={(tab) => setAdminSubTab(tab as AdminSubTab)}
                  activeToolTrigger={activeToolTrigger}
                  allUsers={allUsers}
                  onUpdateUser={handleUpdateUser}
                  onAddUser={handleAddUser}
                  onDeleteUser={handleDeleteUser}
                  ruralGpsVisits={ruralGpsVisits}
                />
              )}

              {/* 8. Health Data Lab & Population Research Workspace */}
              {currentRole === 'researcher' && (
                <GovernanceView
                  currentRole="researcher"
                  selectedCountry={selectedCountry}
                  activeTab={researcherTab}
                  onTabChange={(tab) => setResearcherTab(tab as 'research' | 'cohorts' | 'export')}
                  activeToolTrigger={activeToolTrigger}
                  allUsers={allUsers}
                  onUpdateUser={handleUpdateUser}
                />
              )}
            </div>
          )}
          </Suspense>
        </main>
      </div>

      {/* Role Clearance & Perspective Onboarding Modal */}
      <RoleOnboardingModal
        isOpen={isRoleOnboardingOpen}
        onClose={() => setIsRoleOnboardingOpen(false)}
        currentRole={currentRole}
        onSelectRoleAndRedirect={(newRole) => {
          const matchingUser = allUsers.find((u) => u.role === newRole);
          if (matchingUser) {
            handleLoginSuccess(matchingUser);
          } else {
            const updatedUser: UserAccount = {
              ...currentUser,
              role: newRole,
            };
            handleUpdateUser(updatedUser);
            handleLoginSuccess(updatedUser);
          }
          setIsRoleOnboardingOpen(false);
          setActivePage('workspace');
        }}
        selectedCountry={selectedCountry}
      />

      {/* Universal User Auth Modal */}
      {authModalState.isOpen && (
        <Suspense fallback={null}>
          <UserAuthSystemModal
            isOpen={authModalState.isOpen}
            initialMode={authModalState.mode}
            prefilledEmail={authModalState.prefilledEmail}
            onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false }))}
            onLoginSuccess={(user) => {
              handleLoginSuccess(user);
              setAuthModalState((prev) => ({ ...prev, isOpen: false }));
            }}
            onRegisterSuccess={(user) => {
              handleRegisterUser(user);
              setAuthModalState((prev) => ({ ...prev, isOpen: false }));
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
