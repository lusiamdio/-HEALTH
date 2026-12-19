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
  onOpenOnboarding: () => void;
  onActionClick?: (toolId: string) => void;
}

export const RoleAccessControlBar: React.FC<RoleAccessControlBarProps> = ({
  currentRole,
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
    <div className="mb-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-all duration-200">
      {/* Primary Status Banner */}
      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b border-slate-100">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center shadow-xs shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#00A88F]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 font-['Manrope']">
                {def.title}
              </h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${def.colorScheme.bgBadge}`}>
                {def.badge}
              </span>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Clearance: {def.clearanceLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Right CTA: Operational Data State, Access Details Toggle & Re-Onboard */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {/* Operational State Badge & 1-Click Purge / Restore */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs">
            <span
              className={`w-2 h-2 rounded-full ${
                isDataCleared ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-amber-500 ring-2 ring-amber-200'
              }`}
            />
            <span className="font-mono text-[11px] text-slate-800 font-bold">
              {isDataCleared ? 'Zero Mock (Live Slate)' : 'Benchmark Dataset'}
            </span>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => {
                if (isDataCleared) {
                  resetToStandardRegistry();
                  setActiveToast('Loaded certified clinical benchmark records.');
                } else {
                  clearPlatformMockData();
                  setActiveToast('Purged mock data. 100% clean operational slate active.');
                }
                setTimeout(() => setActiveToast(null), 3000);
              }}
              className="text-[11px] text-teal-700 hover:text-teal-900 font-extrabold cursor-pointer transition flex items-center gap-1"
              title={
                isDataCleared
                  ? 'Populate benchmark records for verification'
                  : 'Purge all mock and sample data across the platform'
              }
            >
              {isDataCleared ? (
                <>
                  <RefreshCw className="w-3 h-3 text-teal-600" />
                  <span>Load Benchmark</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3 h-3 text-rose-500" />
                  <span>Purge Mock Data</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-teal-600" />
            <span>{showDetails ? 'Hide Scope' : 'Role Scope'}</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
            title="Open role onboarding to switch perspectives"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-200" />
            <span>Onboarding</span>
          </button>
        </div>
      </div>

      {/* Quick Interactive Tool Strip based on Role Definition */}
      <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Role Tools:
          </span>
          {def.tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => handleToolClick(tool.name, tool.id)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-700 text-slate-700 text-xs font-medium shadow-2xs transition shrink-0 cursor-pointer active:scale-95"
            >
              <CheckCircle2 className="w-3 h-3 text-[#00A88F]" />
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
