import React, { useState, useEffect } from 'react';
import { UserRole } from '../types';
import { SYSTEM_ROLE_DEFINITIONS, RoleDefinition } from '../data/roleDefinitions';
import {
  isPlatformDataCleared,
  clearPlatformMockData,
  resetToStandardRegistry,
  subscribeToStore,
} from '../data/clinicalDataStore';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sliders,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Layers,
  Zap,
  RefreshCw,
  Trash2,
} from 'lucide-react';

interface RoleAccessControlBarProps {
  currentRole: UserRole;
  isSuperAdmin?: boolean;
  onOpenOnboarding: () => void;
  onActionClick?: (toolId: string) => void;
}

export const RoleAccessControlBar: React.FC<RoleAccessControlBarProps> = ({
  currentRole,
  isSuperAdmin = false,
  onOpenOnboarding,
  onActionClick,
}) => {
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [activeToast, setActiveToast] = useState<string | null>(null);
  const [isDataCleared, setIsDataCleared] = useState<boolean>(() => isPlatformDataCleared());

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setIsDataCleared(isPlatformDataCleared());
    });
    return unsub;
  }, []);

  const def: RoleDefinition = SYSTEM_ROLE_DEFINITIONS[currentRole] || SYSTEM_ROLE_DEFINITIONS.patient;

  const handleToolClick = (toolName: string, toolId: string) => {
    setActiveToast(`Activated role-specific tool: "${toolName}"`);
    onActionClick?.(toolId);
    setTimeout(() => {
      setActiveToast(null);
    }, 3000);
  };

  return (
    <div className="mb-6 bg-white rounded-2xl shadow-[0_6px_28px_-12px_rgba(7,26,43,0.10)] overflow-hidden transition-all duration-200">
      {/* Primary Status Row */}
      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#071625] text-teal-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#00A88F]" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 font-['Manrope'] tracking-tight">
              {def.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{def.badge}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] tabular-nums">
                Clearance {def.clearanceLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {isSuperAdmin && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F3F6F9] text-xs font-medium text-slate-700">
              <span className="text-[11px] text-slate-600">
                {isDataCleared ? 'Live slate' : 'Benchmark dataset'}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => {
                  if (isDataCleared) {
                    resetToStandardRegistry();
                    setActiveToast('Loaded certified clinical benchmark records.');
                  } else {
                    clearPlatformMockData();
                    setActiveToast('Purged mock data. Clean operational slate active.');
                  }
                  setTimeout(() => setActiveToast(null), 3000);
                }}
                className="text-[11px] text-[#00A88F] hover:text-teal-800 font-semibold cursor-pointer transition flex items-center gap-1"
                title={
                  isDataCleared
                    ? 'Populate benchmark records'
                    : 'Purge sample data across the platform'
                }
              >
                {isDataCleared ? (
                  <>
                    <RefreshCw className="w-3 h-3" />
                    <span>Load</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3 h-3 text-rose-500" />
                    <span>Purge</span>
                  </>
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 bg-[#F3F6F9] hover:bg-slate-200/70 transition cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-[#00A88F]" />
            <span>{showDetails ? 'Hide Scope' : 'Role Scope'}</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
              title="Inspect and manage all system roles"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-100" />
              <span>All Roles</span>
            </button>
          )}
        </div>
      </div>

      {/* Minimal Tool Strip */}
      <div className="px-5 py-3 bg-[#F8FAFC] flex flex-wrap items-center gap-2 text-xs">
        <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-none">
          <span className="text-[11px] font-medium text-slate-400 shrink-0 mr-1">
            Quick tools
          </span>
          {def.tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => handleToolClick(tool.name, tool.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-teal-50/70 hover:text-teal-800 text-slate-700 text-xs font-medium shadow-[0_1px_4px_rgba(7,26,43,0.04)] transition shrink-0 cursor-pointer active:scale-95"
            >
              <span>{tool.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Toast Notification when clicking a role tool */}
      {activeToast && (
        <div className="bg-teal-700 text-white px-4 py-1.5 text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150">
          <span>{activeToast}</span>
          <span className="text-[10px] bg-teal-800 px-2 py-0.5 rounded font-mono">VERIFIED</span>
        </div>
      )}

      {/* Expandable Role Permissions & Capabilities Matrix */}
      {showDetails && (
        <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-2 duration-200 text-xs">
          {/* Allowed Features */}
          <div className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-800 font-bold mb-3 pb-2 border-b border-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Unlocked Features ({def.allowedFeatures.length})</span>
            </div>
            <ul className="space-y-1.5 text-slate-600">
              {def.allowedFeatures.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Enforced Role Boundaries (Restricted) */}
          <div className="bg-white p-4 rounded-xl border border-rose-200/80 shadow-2xs">
            <div className="flex items-center gap-2 text-rose-800 font-bold mb-3 pb-2 border-b border-rose-100">
              <Lock className="w-4 h-4 text-rose-600" />
              <span>Restrictions ({def.restrictedFeatures.length})</span>
            </div>
            <ul className="space-y-1.5 text-slate-600">
              {def.restrictedFeatures.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
