import React, { useState } from 'react';
import {
  Activity,
  Heart,
  Stethoscope,
  Users,
  Eye,
  Pill,
  Microscope,
  Building2,
  Shield,
  FileSpreadsheet,
  Share2,
  Compass,
  AlertTriangle,
  RefreshCw,
  QrCode,
  Award,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Wifi,
  Radio,
  WifiOff,
  User,
  LogIn,
  UserPlus,
  Globe,
  Layers,
  Sparkles,
  Settings,
  X,
  FileText,
  Clock,
  TrendingUp,
  Cpu,
  Calendar,
  Lock,
  Send,
  Video,
  LogOut,
  MessageSquare,
  MapPin,
  HeartPulse,
  Truck,
  BookOpen,
  HelpCircle,
} from 'lucide-react';
import {
  UserRole,
  CountryConfig,
  AfricanLanguage,
  ConnectivityMode,
  SyncProgressState,
} from '../types';
import { COUNTRIES_CONFIG, AFRICAN_LANGUAGES } from '../data/mockData';
import { UserAccount } from '../data/userProfileStore';
import { SafeImage } from './common/SafeImage';
import { PWAInstallButton } from './common/PWAInstallButton';
import { isPageAllowedForRole, ALL_PLATFORM_ROLES } from '../utils/rbac';

export type ActivePage =
  | 'workspace'
  | 'landing'
  | 'auth-login'
  | 'auth-register'
  | 'emergency'
  | 'ai-navigator'
  | 'sync-audit'
  | 'user-profile'
  | 'role-onboarding'
  | 'counterfeit-scanner'
  | 'realtime-exchange'
  | 'help'
  | 'privacy-centre';

export interface RoleSubMenuConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarProps {
  activePage: ActivePage;
  onNavigatePage: (page: ActivePage) => void;
  currentRole: UserRole;
  isSuperAdmin?: boolean;
  onAdminPreviewRole?: (role: UserRole | null) => void;
  onRoleChange: (role: UserRole) => void;
  activeRoleSubTab?: string;
  onSelectRoleSubTab?: (subTabId: string) => void;
  selectedCountry: CountryConfig;
  onCountryChange: (country: CountryConfig) => void;
  selectedLanguage: AfricanLanguage;
  onLanguageChange: (lang: AfricanLanguage) => void;
  connectivityMode: ConnectivityMode;
  onConnectivityChange: (mode: ConnectivityMode) => void;
  offlineQueueCount: number;
  syncState: SyncProgressState;
  onSyncOffline: () => void;
  currentUser: UserAccount;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenRealTimeExchange?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigatePage,
  currentRole,
  isSuperAdmin = false,
  onAdminPreviewRole,
  onRoleChange,
  activeRoleSubTab,
  onSelectRoleSubTab,
  selectedCountry,
  onCountryChange,
  selectedLanguage,
  onLanguageChange,
  connectivityMode,
  onConnectivityChange,
  offlineQueueCount,
  syncState,
  onSyncOffline,
  currentUser,
  onLogout,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onOpenRealTimeExchange,
}) => {
  // Accordion sub-menu open/collapsed states
  const [isSubTabsOpen, setIsSubTabsOpen] = useState(true);
  const [isAdminRolesOpen, setIsAdminRolesOpen] = useState(false);
  const [isToolsSubmenuOpen, setIsToolsSubmenuOpen] = useState(true);
  const [isInfrastructureSubmenuOpen, setIsInfrastructureSubmenuOpen] = useState(false);

  const isDoctor = currentRole === 'doctor';
  const canUseRealtimeExchange = isPageAllowedForRole('realtime-exchange', currentRole, isSuperAdmin);
  const canUseAiNavigator = isPageAllowedForRole('ai-navigator', currentRole, isSuperAdmin);
  const canUseEmergency = isPageAllowedForRole('emergency', currentRole, isSuperAdmin);
  const canUseSyncAudit = isPageAllowedForRole('sync-audit', currentRole, isSuperAdmin);
  const canUseCounterfeitScanner = isPageAllowedForRole('counterfeit-scanner', currentRole, isSuperAdmin);

  const roleMetaCatalog: Record<
    UserRole,
    { title: string; icon: React.ComponentType<{ className?: string }>; color: string }
  > = {
    patient: { title: 'Patient & Family', icon: Heart, color: 'text-rose-400' },
    doctor: { title: 'Doctor / Clinician', icon: Stethoscope, color: 'text-teal-400' },
    chw: { title: 'Community Health Worker', icon: Users, color: 'text-emerald-400' },
    pharmacist: { title: 'Pharmacy & Supplies', icon: Pill, color: 'text-amber-400' },
    lab: { title: 'Diagnostic Laboratory', icon: Microscope, color: 'text-cyan-400' },
    government: { title: 'National Command Center', icon: Building2, color: 'text-blue-400' },
    admin: { title: 'AI Advance & Admin', icon: Shield, color: 'text-purple-400' },
    researcher: { title: 'Health Data Lab', icon: FileSpreadsheet, color: 'text-purple-400' },
  };

  const currentRoleMeta = roleMetaCatalog[currentRole] || roleMetaCatalog.patient;
  const CurrentRoleIcon = currentRoleMeta.icon;

  // Specific dynamic sub-menus tailored to each role definition
  const roleSubMenus: Record<UserRole, RoleSubMenuConfig[]> = {
    patient: [
      { id: 'dashboard', label: 'Dashboard & Wallet', icon: Calendar },
      { id: 'overview', label: 'Health Profile', icon: Activity },
      { id: 'timeline', label: 'Encounters Timeline', icon: Clock },
      { id: 'medicines', label: 'Pharmacy & Refills', icon: Pill },
      { id: 'wearable', label: 'Wearable Telemetry', icon: Radio },
      { id: 'consent', label: 'Data Consent', icon: Lock },
    ],
    doctor: [
      { id: 'queue', label: 'Priority Queue', icon: Users },
      { id: 'copilot', label: 'SOAP Copilot', icon: Cpu },
      { id: 'telehealth', label: 'Telehealth Suite', icon: Video },
      { id: 'rx', label: 'Pharmacy Dispatch', icon: Send },
      { id: 'practice', label: 'Practice Operations', icon: Building2 },
      { id: 'radiology-ov', label: 'PACS Radiology', icon: Eye },
    ],
    chw: [
      { id: 'household', label: 'Household Visits', icon: Users },
      { id: 'screening', label: 'GPS Screener', icon: MapPin },
      { id: 'muac', label: 'MUAC Calculator', icon: HeartPulse },
      { id: 'rdt', label: 'Rapid Diagnostics', icon: Activity },
      { id: 'referrals', label: 'Doctor Referrals', icon: Share2 },
      { id: 'offline', label: 'Offline Sync', icon: WifiOff },
    ],
    pharmacist: [
      { id: 'pharmacy', label: 'Medicine Inventory', icon: Pill },
      { id: 'forecasting', label: 'Demand Forecast', icon: TrendingUp },
      { id: 'expiration', label: 'Batch Expiry & FEFO', icon: Clock },
      { id: 'counterfeit', label: 'Counterfeit Scanner', icon: QrCode },
    ],
    lab: [
      { id: 'laboratory', label: 'Specimen Intake', icon: Microscope },
      { id: 'coldchain', label: 'Solar Cold Chain', icon: Radio },
      { id: 'benchmarks', label: 'PCR Benchmarks', icon: FileText },
    ],
    government: [
      { id: 'outbreak', label: 'Outbreak Map', icon: Globe },
      { id: 'surveillance', label: 'Early Alerts (EWARS)', icon: AlertTriangle },
      { id: 'icu', label: 'Bed & ICU Capacity', icon: Building2 },
      { id: 'stockpile', label: 'Strategic Reserves', icon: Layers },
      { id: 'directives', label: 'Emergency Directives', icon: Radio },
      { id: 'supply-chain', label: 'Supply Chain Map', icon: Truck },
      { id: 'equity', label: 'Health Equity', icon: HeartPulse },
    ],
    admin: [
      { id: 'roles', label: 'Role Management', icon: Users },
      { id: 'all-data', label: 'Real-Time Data', icon: Activity },
      { id: 'governance', label: 'Model Bias Audits', icon: Shield },
      { id: 'malabo', label: 'Data Sovereignty', icon: Award },
      { id: 'killswitch', label: 'Model Killswitch', icon: AlertTriangle },
      { id: 'audit', label: 'Audit Ledger', icon: RefreshCw },
    ],
    researcher: [
      { id: 'research', label: 'De-identified Datasets', icon: FileSpreadsheet },
      { id: 'cohorts', label: 'Privacy Lab', icon: Lock },
      { id: 'export', label: 'Query Benchmarks', icon: FileText },
    ],
  };

  const handleSelectSubMenu = (subTabId: string) => {
    onNavigatePage('workspace');
    if (onSelectRoleSubTab) {
      onSelectRoleSubTab(subTabId);
    }
    if (isMobileOpen) onCloseMobile();
  };

  const handleNavigate = (page: ActivePage) => {
    onNavigatePage(page);
    if (isMobileOpen) onCloseMobile();
  };

  const currentSubMenuList = roleSubMenus[currentRole] || [];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Minimisable Left Sidebar Container (borderless) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#061422] text-slate-200 flex flex-col transition-all duration-300 select-none shadow-[16px_0_48px_-24px_rgba(4,11,19,0.5)] ${
          isCollapsed ? 'w-20' : 'w-72'
        } ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Header: Brand & Minimise Toggle */}
        <div className="h-16 px-5 flex items-center justify-between shrink-0">
          <div
            onClick={() => handleNavigate('workspace')}
            className={`flex items-center cursor-pointer group ${isCollapsed ? 'justify-center w-full' : ''}`}
            title="!health Platform Home"
          >
            {isCollapsed ? (
              <span className="font-['Manrope'] font-black text-lg text-white tracking-tight group-hover:scale-105 transition">
                <span className="text-[#00A88F]">!</span>h
              </span>
            ) : (
              <div className="overflow-hidden">
                <div className="flex items-center">
                  <span className="font-['Manrope'] font-black text-xl text-white tracking-tight">
                    <span className="text-[#00A88F]">!</span>health
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  Clinical Intelligence Platform
                </p>
              </div>
            )}
          </div>

          {/* Minimise Toggle Button */}
          {!isCollapsed && (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer hidden lg:flex"
              title="Minimise Menus"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer lg:hidden"
            title="Close Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* When Collapsed: Expand Button at Top */}
        {isCollapsed && (
          <div className="px-3 py-2 flex justify-center border-b border-slate-800/80 hidden lg:flex">
            <button
              onClick={onToggleCollapse}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer w-full flex justify-center"
              title="Expand Menus"
            >
              <PanelLeftOpen className="w-4 h-4 text-teal-400" />
            </button>
          </div>
        )}

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-2 space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
          {/* Active Role Card (borderless tonal surface) */}
          {!isCollapsed ? (
            <div className="p-3.5 rounded-2xl bg-[#0B2034]">
              <div className="flex items-center justify-between text-[10px] font-medium text-slate-400 mb-2">
                <span>Active role</span>
                <span className="text-[10px] text-teal-300/90 font-mono">
                  {isSuperAdmin ? 'Full Access' : 'Scoped'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#071625] flex items-center justify-center shrink-0">
                  <CurrentRoleIcon className={`w-4 h-4 ${currentRoleMeta.color}`} />
                </div>
                <div className="overflow-hidden flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[11px] text-teal-300/90 font-medium truncate">
                    {currentRoleMeta.title}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center" title={`Active: ${currentRoleMeta.title} (${currentUser.fullName})`}>
              <div className="w-10 h-10 rounded-xl bg-[#0B2034] flex items-center justify-center">
                <CurrentRoleIcon className={`w-4 h-4 ${currentRoleMeta.color}`} />
              </div>
            </div>
          )}

          {/* Real-Time Clinical Exchange Quick Trigger (Assigned Roles & Super Admin only) */}
          {canUseRealtimeExchange && (
            <div>
              <button
                type="button"
                onClick={() => {
                  if (onOpenRealTimeExchange) {
                    onOpenRealTimeExchange();
                  } else {
                    handleNavigate('realtime-exchange');
                  }
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activePage === 'realtime-exchange'
                    ? 'bg-[#00A88F] text-white'
                    : 'bg-[#0B2034] text-teal-200 hover:bg-[#102B45] hover:text-white'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
                title="Real-Time Clinical Exchange"
              >
                <Radio className="w-4 h-4 text-teal-300 shrink-0" />
                {!isCollapsed && (
                  <div className="flex items-center justify-between w-full">
                    <span>Live Clinical Exchange</span>
                  </div>
                )}
              </button>
            </div>
          )}

          {/* Section 1: Role's Dedicated Toolset Sub-Menus */}
          <div>
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setIsSubTabsOpen(!isSubTabsOpen)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider hover:text-white transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-teal-400" />
                  <span>Workspace Tools</span>
                </div>
                {isSubTabsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <div className="text-center text-[9px] font-bold text-slate-500 uppercase tracking-tighter mb-1">
                Tools
              </div>
            )}

            {(isSubTabsOpen || isCollapsed) && (
              <div className="mt-1 space-y-1">
                {currentSubMenuList.map((subItem) => {
                  const isCurrentSub = activeRoleSubTab === subItem.id;
                  const SubIcon = subItem.icon;
                  return (
                    <button
                      key={subItem.id}
                      type="button"
                      onClick={() => handleSelectSubMenu(subItem.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        isCurrentSub && activePage === 'workspace'
                          ? 'bg-[#00A88F] text-white font-bold shadow-sm'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                      } ${isCollapsed ? 'justify-center px-0' : ''}`}
                      title={subItem.label}
                    >
                      <SubIcon className="w-3.5 h-3.5 shrink-0" />
                      {!isCollapsed && <span className="truncate">{subItem.label}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: SUPER ADMIN ONLY — Full Access Across All Platform Roles */}
          {isSuperAdmin && onAdminPreviewRole && (
            <>
              <div>
                {!isCollapsed ? (
                  <button
                    type="button"
                    onClick={() => setIsAdminRolesOpen(!isAdminRolesOpen)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-purple-300 uppercase tracking-wider hover:text-white transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-purple-400" />
                      <span>All Role Workspaces</span>
                    </div>
                    {isAdminRolesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                ) : (
                  <div className="text-center text-[9px] font-bold text-purple-400 uppercase tracking-tighter mb-1">
                    Roles
                  </div>
                )}

                {(isAdminRolesOpen || isCollapsed) && (
                  <div className="mt-1 space-y-1">
                    {ALL_PLATFORM_ROLES.map((roleKey) => {
                      const meta = roleMetaCatalog[roleKey];
                      const RoleIcon = meta.icon;
                      const isViewingRole = currentRole === roleKey;
                      return (
                        <button
                          key={roleKey}
                          type="button"
                          onClick={() => {
                            onAdminPreviewRole(roleKey === 'admin' ? null : roleKey);
                            onNavigatePage('workspace');
                            if (isMobileOpen) onCloseMobile();
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                            isViewingRole && activePage === 'workspace'
                              ? 'bg-purple-600/30 text-purple-200 font-semibold'
                              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                          } ${isCollapsed ? 'justify-center px-0' : ''}`}
                          title={`Open ${meta.title}`}
                        >
                          <RoleIcon className={`w-3.5 h-3.5 shrink-0 ${meta.color}`} />
                          {!isCollapsed && <span className="truncate">{meta.title}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          <div className="h-2" />

          {/* Section 3: Essential Platform Tools */}
          <div>
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setIsToolsSubmenuOpen(!isToolsSubmenuOpen)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider hover:text-white transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Compass className="w-3.5 h-3.5 text-[#00A88F]" />
                  <span>Portals</span>
                </div>
                {isToolsSubmenuOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <div className="text-center text-[9px] font-bold text-slate-500 uppercase tracking-tighter mb-1">
                Portals
              </div>
            )}

            {(isToolsSubmenuOpen || isCollapsed) && (
              <div className="mt-1 space-y-1">
                {/* Active Workspace */}
                <button
                  type="button"
                  onClick={() => handleNavigate('workspace')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activePage === 'workspace'
                      ? 'bg-slate-800 text-teal-300'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`}
                  title="Active Clinical Workspace"
                >
                  <Activity className="w-4 h-4 text-[#00A88F] shrink-0" />
                  {!isCollapsed && <span>Active Workspace</span>}
                </button>

                {/* Multilingual AI Clinical Navigator */}
                {canUseAiNavigator && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('ai-navigator')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      activePage === 'ai-navigator'
                        ? 'bg-slate-800 text-teal-300'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    title="Multilingual AI Clinical Navigator (12 Languages)"
                  >
                    <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                    {!isCollapsed && (
                      <div className="flex items-center justify-between w-full">
                        <span>Clinical AI Navigator</span>
                        <span className="text-[10px] text-teal-400 font-mono">
                          12
                        </span>
                      </div>
                    )}
                  </button>
                )}

                {/* Counterfeit Scanner (Pharmacist & Super Admin only) */}
                {canUseCounterfeitScanner && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('counterfeit-scanner')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      activePage === 'counterfeit-scanner'
                        ? 'bg-slate-800 text-amber-300'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    title="Counterfeit Drug Scanner"
                  >
                    <QrCode className="w-4 h-4 text-amber-400 shrink-0" />
                    {!isCollapsed && <span>Counterfeit Scanner</span>}
                  </button>
                )}

                {/* SOS Emergency Dispatch */}
                {canUseEmergency && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('emergency')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activePage === 'emergency'
                        ? 'bg-rose-900/60 text-rose-200'
                        : 'bg-rose-950/40 text-rose-300 hover:bg-rose-900/40'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    title="Emergency SOS Dispatch"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    {!isCollapsed && (
                      <div className="flex items-center justify-between w-full">
                        <span>SOS Emergency</span>
                        <span className="text-[9px] text-rose-300 font-semibold">
                          24/7
                        </span>
                      </div>
                    )}
                  </button>
                )}

                {/* Offline Mesh Sync & Audit Ledger */}
                {canUseSyncAudit && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('sync-audit')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      activePage === 'sync-audit'
                        ? 'bg-slate-800 text-teal-300'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    title="Offline Mesh Sync & Audit Ledger"
                  >
                    <RefreshCw className={`w-4 h-4 text-emerald-400 shrink-0 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
                    {!isCollapsed && (
                      <div className="flex items-center justify-between w-full">
                        <span>Sync & Audit Logs</span>
                        {offlineQueueCount > 0 && (
                          <span className="text-[10px] text-amber-300 font-mono tabular-nums">
                            {offlineQueueCount}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                )}

                {/* Help, Tutorials & Clinical FAQ */}
                <button
                  type="button"
                  onClick={() => handleNavigate('help')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activePage === 'help'
                      ? 'bg-slate-800 text-teal-300'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`}
                  title="Help, Tutorials & Clinical FAQ"
                >
                  <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                  {!isCollapsed && <span>Help & Tutorials</span>}
                </button>

                {/* Privacy & Data Governance Centre (accessible to all 8 roles) */}
                <button
                  type="button"
                  onClick={() => handleNavigate('privacy-centre')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activePage === 'privacy-centre'
                      ? 'bg-slate-800 text-teal-300'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`}
                  title="Privacy & Data Governance Centre"
                >
                  <Shield className="w-4 h-4 text-[#00A88F] shrink-0" />
                  {!isCollapsed && <span>Privacy & Governance</span>}
                </button>
              </div>
            )}
          </div>

          <div className="h-2" />

          {/* Section 4: Regional & Connectivity Controls */}
          <div>
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setIsInfrastructureSubmenuOpen(!isInfrastructureSubmenuOpen)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider hover:text-white transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-teal-400" />
                  <span>Node & Network</span>
                </div>
                {isInfrastructureSubmenuOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <div className="text-center text-[9px] font-bold text-slate-500 uppercase tracking-tighter mb-1">
                Net
              </div>
            )}

            {(isInfrastructureSubmenuOpen || !isCollapsed) && !isCollapsed && (
              <div className="mt-2 space-y-3 p-3.5 rounded-2xl bg-[#0B2034] text-xs">
                <div>
                  <label className="text-[10px] font-medium text-slate-400 block mb-1.5">
                    Country Node
                  </label>
                  <select
                    value={selectedCountry.code}
                    onChange={(e) => {
                      const found = COUNTRIES_CONFIG.find((c) => c.code === e.target.value);
                      if (found) onCountryChange(found);
                    }}
                    className="w-full bg-slate-800 text-slate-200 text-xs py-1.5 px-2.5 rounded-lg border border-slate-700 focus:outline-none focus:border-[#00A88F] cursor-pointer"
                  >
                    {COUNTRIES_CONFIG.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Connectivity Mode
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => onConnectivityChange('online')}
                      className={`py-1 text-[11px] font-semibold rounded flex items-center justify-center gap-1 transition cursor-pointer ${
                        connectivityMode === 'online' ? 'bg-[#00A88F] text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Wifi className="w-3 h-3" />
                      <span>Online</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onConnectivityChange('low-bandwidth')}
                      className={`py-1 text-[11px] font-semibold rounded flex items-center justify-center gap-1 transition cursor-pointer ${
                        connectivityMode === 'low-bandwidth' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Radio className="w-3 h-3" />
                      <span>Low</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onConnectivityChange('offline')}
                      className={`py-1 text-[11px] font-semibold rounded flex items-center justify-center gap-1 transition cursor-pointer ${
                        connectivityMode === 'offline' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <WifiOff className="w-3 h-3" />
                      <span>Off</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 5: User Account Footer & Sign Out */}
        <div className="p-3.5 bg-[#04101C] shrink-0">
          {!isCollapsed ? (
            <div className="space-y-2">
              <div
                onClick={() => handleNavigate('user-profile')}
                className="flex items-center gap-3 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 transition cursor-pointer group"
                title="Open Sovereign Profile"
              >
                <div className="w-9 h-9 rounded-xl bg-[#00A88F] overflow-hidden flex items-center justify-center shrink-0">
                  {currentUser?.avatarUrl ? (
                    <SafeImage
                      src={currentUser.avatarUrl}
                      alt={currentUser.fullName}
                      className="w-full h-full object-cover"
                      fallback={<User className="w-4 h-4 text-white" />}
                    />
                  ) : (
                    <User className="w-4 h-4 text-white" />
                  )}
                </div>
                <div className="overflow-hidden flex-1">
                  <div className="text-xs font-bold text-white group-hover:text-teal-300 truncate">
                    {currentUser?.fullName}
                  </div>
                  <div className="text-[10px] text-teal-400 font-mono">
                    Lvl {currentUser?.gamification?.level || 1} · {currentUser?.role?.toUpperCase()}
                  </div>
                </div>
                <Settings className="w-4 h-4 text-slate-500 group-hover:text-white transition shrink-0" />
              </div>

              <PWAInstallButton />

              {/* Sign Out to Terminal Button */}
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-2 px-3 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95"
                title="Sign out and lock clinical terminal"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-400" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={onLogout}
                className="w-10 h-10 rounded-xl bg-slate-900 border border-rose-500/30 flex items-center justify-center hover:bg-rose-900/50 transition cursor-pointer text-rose-400"
                title="Sign Out to Clinical Terminal"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
