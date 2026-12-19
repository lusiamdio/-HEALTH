import React, { useState } from 'react';
import {
  UserRole,
  CountryConfig,
  AfricanLanguage,
} from '../types';
import {
  SYSTEM_ROLE_DEFINITIONS,
  RoleDefinition,
} from '../data/roleDefinitions';
import {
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
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Sparkles,
  Layers,
  ChevronRight,
  X,
  Compass,
  Zap,
  Info,
} from 'lucide-react';

interface RoleOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  isSuperAdmin?: boolean;
  onSelectRoleAndRedirect: (role: UserRole) => void;
  selectedCountry: CountryConfig;
}

export const RoleOnboardingModal: React.FC<RoleOnboardingModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  isSuperAdmin = false,
  onSelectRoleAndRedirect,
  selectedCountry,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'clinical' | 'community' | 'leadership'>('all');
  const [activePreviewRole, setActivePreviewRole] = useState<UserRole>(currentRole);
  const [isRedirecting, setIsRedirecting] = useState<boolean>(false);
  const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

  if (!isOpen) return null;

  const roleIcons: Record<UserRole, React.ReactNode> = {
    patient: <Heart className="w-5 h-5 text-rose-500" />,
    doctor: <Stethoscope className="w-5 h-5 text-teal-600" />,
    chw: <Users className="w-5 h-5 text-emerald-600" />,
    pharmacist: <Pill className="w-5 h-5 text-amber-600" />,
    lab: <Microscope className="w-5 h-5 text-cyan-600" />,
    government: <Building2 className="w-5 h-5 text-blue-600" />,
    admin: <Shield className="w-5 h-5 text-purple-600" />,
    researcher: <FileSpreadsheet className="w-5 h-5 text-purple-600" />,
  };

  const allRoleKeys: UserRole[] = [
    'patient',
    'doctor',
    'chw',
    'pharmacist',
    'lab',
    'government',
    'admin',
    'researcher',
  ];

  const filteredRoles = isSuperAdmin
    ? allRoleKeys.filter((roleKey) => {
        if (selectedFilter === 'all') return true;
        if (selectedFilter === 'clinical') {
          return ['doctor', 'pharmacist', 'lab'].includes(roleKey);
        }
        if (selectedFilter === 'community') {
          return ['patient', 'chw'].includes(roleKey);
        }
        if (selectedFilter === 'leadership') {
          return ['government', 'admin', 'researcher'].includes(roleKey);
        }
        return true;
      })
    : [currentRole];

  const handleRoleSelection = (role: UserRole) => {
    if (!isSuperAdmin && role !== currentRole) {
      return;
    }
    setActivePreviewRole(role);
    setIsRedirecting(true);
    setRedirectTarget(SYSTEM_ROLE_DEFINITIONS[role].title);

    // Provide pleasant snappy redirection animation
    setTimeout(() => {
      onSelectRoleAndRedirect(role);
      setIsRedirecting(false);
      onClose();
    }, 350);
  };

  const previewDef: RoleDefinition = SYSTEM_ROLE_DEFINITIONS[isSuperAdmin ? activePreviewRole : currentRole] || SYSTEM_ROLE_DEFINITIONS.patient;

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            title="Return to clinical workspace"
          >
            <ArrowLeft className="w-4 h-4 text-teal-400" />
            <span>Back to Workspace</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white">!health Role Management</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">8 Roles</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
          {/* Onboarding Header */}
          <div className="bg-[#071A2B] text-white p-6 sm:p-8 relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-900/60 border border-teal-500/30 text-teal-300 text-xs font-semibold mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  <span>!health Sovereign Role Onboarding</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black font-['Manrope'] text-white">
                  Select Your Role to Access Specialized Clinical Tools
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                  Every role definition grants a dedicated dashboard with distinct features, access permissions, and specialized workflows tailored for {selectedCountry.name}.
                </p>
              </div>
            </div>

            {/* Role Category Filters */}
            <div className="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-slate-800">
              <span className="text-xs text-slate-400 font-medium mr-2">Filter Roles:</span>
              {[
                { id: 'all', label: 'All 8 Roles' },
                { id: 'clinical', label: 'Clinicians & Diagnostics' },
                { id: 'community', label: 'Patient & Community' },
                { id: 'leadership', label: 'Command & Governance' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedFilter(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    selectedFilter === tab.id
                      ? 'bg-[#00A88F] text-white shadow-sm'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

        {/* Redirecting Notice Toast Banner */}
        {isRedirecting && (
          <div className="bg-emerald-600 text-white px-6 py-2.5 text-xs font-bold flex items-center justify-between animate-in slide-in-from-top duration-200">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-200 animate-spin" />
              <span>Redirecting to {redirectTarget} dashboard with authorized toolset...</span>
            </div>
            <span className="text-[10px] font-mono bg-emerald-700 px-2 py-0.5 rounded">AUTHENTICATING AAL3</span>
          </div>
        )}

        {/* Main Body: Grid of Roles & Live Definition Inspector */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/70">
          {/* Left: Role Selection Cards (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Click any role to redirect immediately
              </span>
              <span className="text-xs text-slate-400">
                {filteredRoles.length} roles available
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredRoles.map((roleKey) => {
                const def = SYSTEM_ROLE_DEFINITIONS[roleKey];
                const isSelected = activePreviewRole === roleKey;
                const isCurrent = currentRole === roleKey;

                return (
                  <div
                    key={roleKey}
                    onClick={() => setActivePreviewRole(roleKey)}
                    className={`relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-white border-[#00A88F] shadow-md ring-2 ring-[#00A88F]/20'
                        : 'bg-white/90 border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                          {roleIcons[roleKey]}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isCurrent && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
                              Active
                            </span>
                          )}
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${def.colorScheme.bgBadge}`}>
                            {def.badge}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#00A88F] transition leading-snug">
                        {def.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {def.subtitle}
                      </p>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {def.tools.length} Exclusive Tools
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRoleSelection(roleKey);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#00A88F] hover:bg-[#008f7a] text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition active:scale-95"
                      >
                        <span>Redirect</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Role Definition & Unlocked Tools Inspector (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              {/* Header preview */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                    {roleIcons[previewDef.role]}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
                      {previewDef.title}
                    </h3>
                    <span className="text-[11px] font-mono text-teal-700 font-semibold">
                      Clearance: {previewDef.clearanceLevel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Role Definition description */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                  Official Role Definition & Mandate
                </span>
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {previewDef.definition}
                </p>
              </div>

              {/* Tools & Features based on role definition */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-2 flex items-center justify-between">
                  <span>Distinct Tools Unlocked ({previewDef.tools.length})</span>
                  <span className="text-[#00A88F] font-mono">Role Defined</span>
                </span>
                <div className="space-y-2">
                  {previewDef.tools.map((tool) => (
                    <div
                      key={tool.id}
                      className="p-2.5 rounded-xl bg-teal-50/40 border border-teal-100/80 flex items-start gap-2.5"
                    >
                      <div className="w-6 h-6 rounded-lg bg-teal-600/10 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{tool.name}</div>
                        <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{tool.shortDesc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Target Dashboard Destination */}
              <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-teal-400 font-mono uppercase">Redirect Destination</div>
                  <div className="text-xs font-bold">{previewDef.targetDashboard}</div>
                </div>
                <Compass className="w-5 h-5 text-teal-300" />
              </div>

              {/* Allowed vs Restricted Access Scope */}
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100">
                  <div className="font-bold flex items-center gap-1 mb-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>{previewDef.allowedFeatures.length} Permitted Tasks</span>
                  </div>
                  <p className="text-slate-500 line-clamp-2">Includes {previewDef.allowedFeatures[0]}</p>
                </div>
                <div className="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-100">
                  <div className="font-bold flex items-center gap-1 mb-1">
                    <Lock className="w-3 h-3 text-rose-600" />
                    <span>Enforced Bounds</span>
                  </div>
                  <p className="text-slate-500 line-clamp-2">{previewDef.restrictedFeatures[0]}</p>
                </div>
              </div>
            </div>

            {/* Launch / Redirection Action Button */}
            <div className="pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleRoleSelection(previewDef.role)}
                disabled={isRedirecting}
                className="w-full py-3 px-4 bg-gradient-to-r from-[#00A88F] to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-teal-500/20 transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Confirm Role & Redirect to {previewDef.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};
