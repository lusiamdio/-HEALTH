import React from 'react';
import {
  Activity,
  AlertTriangle,
  Compass,
  Heart,
  Stethoscope,
  Users,
  Eye,
  Pill,
  Microscope,
  Building2,
  Share2,
  FileSpreadsheet,
  Shield,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Wifi,
  Radio,
  WifiOff,
  User,
  Sparkles,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import {
  UserRole,
  ConnectivityMode,
  CountryConfig,
  SyncProgressState,
} from '../types';
import { UserAccount } from '../data/userProfileStore';
import { SafeImage } from './common/SafeImage';

interface HeaderProps {
  currentRole: UserRole;
  selectedCountry: CountryConfig;
  connectivityMode: ConnectivityMode;
  onConnectivityChange: (mode: ConnectivityMode) => void;
  offlineQueueCount: number;
  syncState?: SyncProgressState;
  onSyncOffline?: () => void;
  onOpenAuditLogs?: () => void;
  onOpenAiNavigator: () => void;
  onOpenEmergency: () => void;
  currentUser?: UserAccount;
  onOpenProfile?: () => void;
  onOpenLogin?: () => void;
  onOpenSignUp?: () => void;
  onOpenRoleOnboarding?: () => void;
  viewLandingPage?: boolean;
  onToggleLandingPage?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleCollapseSidebar?: () => void;
  onOpenMobileSidebar?: () => void;
  activeSubTabTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  selectedCountry,
  connectivityMode,
  offlineQueueCount,
  syncState = {
    isSyncing: false,
    progress: 0,
    stageText: 'Ready to sync',
    currentRecordIndex: 0,
    totalRecords: 0,
  },
  onSyncOffline,
  onOpenAiNavigator,
  onOpenEmergency,
  currentUser,
  onOpenProfile,
  onToggleLandingPage,
  isSidebarCollapsed = false,
  onToggleCollapseSidebar,
  onOpenMobileSidebar,
  activeSubTabTitle,
}) => {
  const roleLabels: Record<UserRole, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
    patient: { label: 'Patient & Family', icon: Heart },
    doctor: { label: 'Doctor / Clinician', icon: Stethoscope },
    chw: { label: 'Community Health Worker', icon: Users },
    pharmacist: { label: 'Pharmacy & Cold-Chain', icon: Pill },
    lab: { label: 'Diagnostic Laboratory', icon: Microscope },
    government: { label: 'National Command Center', icon: Building2 },
    researcher: { label: 'Health Data Lab', icon: FileSpreadsheet },
    admin: { label: 'Super Admin & AI Ethics', icon: Shield },
  };

  const roleMeta = roleLabels[currentRole] || roleLabels.patient;
  const RoleIcon = roleMeta.icon;

  return (
    <header className="sticky top-0 z-30 bg-[#071A2B] text-white border-b border-slate-800 shadow-md">
      {/* Top Universal Bar */}
      <div className="px-4 py-2 flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle, Desktop Minimise Toggle, Brand & Breadcrumb */}
        <div className="flex items-center gap-2.5 overflow-hidden">
          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition lg:hidden cursor-pointer"
            title="Open Menus"
          >
            <Menu className="w-5 h-5 text-teal-400" />
          </button>

          {/* Desktop Minimise / Expand Button */}
          {onToggleCollapseSidebar && (
            <button
              type="button"
              onClick={onToggleCollapseSidebar}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition hidden lg:flex cursor-pointer"
              title={isSidebarCollapsed ? 'Expand Menus' : 'Minimise Menus'}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-teal-400" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Platform Brand */}
          <div
            onClick={() => onToggleLandingPage?.()}
            className="flex items-center gap-2 cursor-pointer group shrink-0"
            title="!HEALTH Platform Home"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00A88F] to-teal-700 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition font-black font-['Manrope'] text-xs tracking-tighter">
              !H
            </div>
            <div className="flex items-center">
              <span className="font-['Manrope'] font-black text-base text-white tracking-tight">
                <span className="text-[#00A88F]">!</span>Health
              </span>
            </div>
          </div>

          {/* Breadcrumb Trail */}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 border-l border-slate-700 pl-3 ml-1 truncate">
            <span className="flex items-center gap-1 text-slate-300 font-semibold truncate">
              <RoleIcon className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="truncate">{roleMeta.label}</span>
            </span>
            {activeSubTabTitle && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-teal-300 font-medium truncate">{activeSubTabTitle}</span>
              </>
            )}
          </div>
        </div>

        {/* Right Action & Status Cluster */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Country Node Indicator */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800">
            <span className="text-[10px] font-mono text-teal-400 font-bold uppercase">{selectedCountry.code}</span>
            <span className="text-slate-300 font-medium truncate max-w-[100px]">{selectedCountry.name}</span>
          </div>

          {/* Connectivity Pill */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
              connectivityMode === 'online'
                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30'
                : connectivityMode === 'low-bandwidth'
                ? 'bg-amber-950/70 text-amber-300 border-amber-500/30'
                : 'bg-rose-950/70 text-rose-300 border-rose-500/30'
            }`}
            title={`Connectivity: ${connectivityMode.toUpperCase()}`}
          >
            {connectivityMode === 'online' && <Wifi className="w-3 h-3 text-emerald-400" />}
            {connectivityMode === 'low-bandwidth' && <Radio className="w-3 h-3 text-amber-400" />}
            {connectivityMode === 'offline' && <WifiOff className="w-3 h-3 text-rose-400" />}
            <span className="capitalize">{connectivityMode === 'low-bandwidth' ? 'Low-BW' : connectivityMode}</span>
          </div>

          {/* Offline Sync Quick Button if queued */}
          {offlineQueueCount > 0 && onSyncOffline && (
            <button
              type="button"
              onClick={onSyncOffline}
              disabled={syncState.isSyncing}
              className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold rounded-lg border border-amber-500/40 flex items-center gap-1 transition cursor-pointer"
              title="Sync Offline Queue"
            >
              <RefreshCw className={`w-3 h-3 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
              <span>{offlineQueueCount}</span>
            </button>
          )}

          {/* Quick AI Navigator Action */}
          <button
            type="button"
            onClick={onOpenAiNavigator}
            className="px-2.5 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
            title="Ask Multilingual AI Health Navigator"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            <span className="hidden sm:inline">AI Navigator</span>
          </button>

          {/* Quick SOS Action */}
          <button
            type="button"
            onClick={onOpenEmergency}
            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 border border-rose-400/40"
            title="SOS Emergency 24/7 Dispatch"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>SOS</span>
          </button>

          {/* User Profile Trigger */}
          {currentUser && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title={`${currentUser.fullName} · Lvl ${currentUser.gamification?.level || 1}`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#00A88F] overflow-hidden flex items-center justify-center shrink-0">
                {currentUser.avatarUrl ? (
                  <SafeImage
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-full h-full object-cover"
                    fallback={<User className="w-3.5 h-3.5 text-white" />}
                  />
                ) : (
                  <User className="w-3.5 h-3.5 text-white" />
                )}
              </div>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
