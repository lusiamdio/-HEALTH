import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Download,
  Lock,
  Smartphone,
  Clock,
  Send,
  History,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CONSENT_CATEGORIES,
  ConsentRecord,
  PrivacyRequestRecord,
  PrivacyRequestType,
  PrivacyRequestStatus,
  AuthorizedProviderRecord,
  loadUserConsents,
  saveUserConsentToggle,
  loadPrivacyRequests,
  submitPrivacyRequest,
  loadAuditLog,
  loadAuthorizedProviders,
  toggleAuthorizedProvider,
  addAuthorizedProvider,
  removeAuthorizedProvider,
} from '../../data/privacyFrameworkData';
import { useIsMobileOrTablet } from '../../utils/device';
import {
  getSupabaseAccessToken,
  supabaseListConsents,
  supabaseListProviders,
  supabaseListDsr,
  supabaseSaveConsent,
  supabaseAddAuthorizedProvider,
  supabaseRemoveAuthorizedProvider,
  supabaseSubmitDsr,
} from '../../lib/supabaseApi';

interface ConsentManagementEngineProps {
  isAuthenticated: boolean;
  isDark: boolean;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
}

const REQUEST_TYPE_LABELS: Record<PrivacyRequestType, string> = {
  access: 'Access to My Data',
  correction: 'Correction / Rectification',
  deletion: 'Deletion / Destruction',
  objection: 'Objection to Processing',
  restriction: 'Restriction of Processing',
  paia: 'PAIA Record Request',
  complaint: 'Privacy Complaint',
};

export const ConsentManagementEngine: React.FC<ConsentManagementEngineProps> = ({
  isAuthenticated,
  isDark,
  userId,
  userName,
  userEmail,
  userRole,
}) => {
  const isMobileOrTablet = useIsMobileOrTablet();
  const [consents, setConsents] = useState<ConsentRecord[]>(() => loadUserConsents(userId));
  const [actingAs, setActingAs] = useState<'self' | 'guardian'>('self');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [requests, setRequests] = useState<PrivacyRequestRecord[]>(() => loadPrivacyRequests());
  const [requestStatusFilter, setRequestStatusFilter] = useState<PrivacyRequestStatus | 'all'>('all');
  const [providers, setProviders] = useState<AuthorizedProviderRecord[]>(() =>
    loadAuthorizedProviders(userId)
  );
  const [newProviderName, setNewProviderName] = useState('');
  const [newProviderScope, setNewProviderScope] = useState('');
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [auditTick, setAuditTick] = useState(0);

  // Request submission form
  const [reqType, setReqType] = useState<PrivacyRequestType>('access');
  const [reqDescription, setReqDescription] = useState('');
  const [reqFeedback, setReqFeedback] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setConsents(loadUserConsents(userId));
    setRequests(loadPrivacyRequests());
    setProviders(loadAuthorizedProviders(userId));

    if (!getSupabaseAccessToken()) return;
    let active = true;

    const sbToLocalCategory: Record<string, string> = {
      clinical_care: 'core_clinical_care',
      provider_data_sharing: 'provider_sharing',
      ai_assisted_triage: 'ai_navigation',
      anonymized_research: 'research_pseudonymized',
      biometric_authentication: 'mobile_biometrics',
      public_health_surveillance: 'chw_location',
      analytics_cookies: 'optional_diagnostics',
    };

    void Promise.all([
      supabaseListConsents(),
      supabaseListProviders(),
      supabaseListDsr(),
    ]).then(([sbConsents, sbProviders, sbDsrs]) => {
      if (!active) return;
      if (sbConsents.length > 0) {
        setConsents((prev) =>
          prev.map((item) => {
            const matched = sbConsents.find((r) => sbToLocalCategory[r.category] === item.categoryId);
            return matched
              ? {
                  ...item,
                  granted: matched.granted,
                  updatedAt: matched.updated_at,
                  policyVersion: matched.policy_version,
                }
              : item;
          })
        );
      }
      if (sbProviders.length > 0) {
        setProviders(
          sbProviders.map((p) => ({
            id: p.id,
            name: p.provider_name,
            scope: p.scope_summary,
            active: p.access_granted,
            updatedAt: p.created_at,
          }))
        );
      }
      if (sbDsrs.length > 0) {
        const statusMap: Record<string, PrivacyRequestStatus> = {
          received: 'submitted',
          identity_verification: 'awaiting_verification',
          in_review: 'in_review',
          fulfilled: 'completed',
          rejected: 'declined_legal_hold',
        };
        const typeMap: Record<string, PrivacyRequestType> = {
          access: 'access',
          correction: 'correction',
          deletion: 'deletion',
          objection: 'objection',
          portability: 'access',
          consent_withdrawal: 'objection',
          complaint: 'complaint',
        };
        setRequests(
          sbDsrs.map((d) => ({
            id: d.id,
            userId: d.requester_id,
            requesterName: userName,
            requesterEmail: userEmail,
            type: typeMap[d.request_type] || 'access',
            description: d.details,
            status: statusMap[d.status] || 'submitted',
            submittedAt: d.created_at,
            updatedAt: d.updated_at,
            assignedTo: 'Privacy Office',
            resolutionNote: d.resolution_notes || undefined,
          }))
        );
      }
    });

    return () => {
      active = false;
    };
  }, [userId, userName, userEmail]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleToggleConsent = (categoryId: string, nextVal: boolean) => {
    if (!isAuthenticated) {
      showToast('Sign in to save personal consent preferences.');
      return;
    }
    const updated = saveUserConsentToggle(
      userId,
      userName,
      userRole,
      categoryId,
      nextVal,
      actingAs
    );
    setConsents(updated);
    setAuditTick((t) => t + 1);
    const categoryMap: Record<string, string> = {
      core_clinical_care: 'clinical_care',
      emergency_access: 'essential_service',
      provider_sharing: 'provider_data_sharing',
      ai_navigation: 'ai_assisted_triage',
      research_pseudonymized: 'anonymized_research',
      mobile_biometrics: 'biometric_authentication',
      chw_location: 'public_health_surveillance',
      optional_diagnostics: 'analytics_cookies',
      health_communications: 'essential_service',
    };
    const sbCategory = categoryMap[categoryId];
    if (sbCategory) {
      void supabaseSaveConsent(sbCategory, nextVal, actingAs === 'guardian' ? 'guardian_signature' : 'explicit_checkbox');
    }
    showToast(`Consent preference recorded (${nextVal ? 'granted' : 'withdrawn'}).`);
  };

  const handleToggleProvider = (providerId: string) => {
    if (!isAuthenticated) {
      showToast('Sign in to manage authorized care recipients.');
      return;
    }
    setProviders(toggleAuthorizedProvider(userId, userName, userRole, providerId));
    setAuditTick((t) => t + 1);
    showToast('Provider sharing authorization updated.');
  };

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Sign in to authorize new care recipients.');
      return;
    }
    if (!newProviderName.trim() || !newProviderScope.trim()) return;
    setProviders(
      addAuthorizedProvider(
        userId,
        userName,
        userRole,
        newProviderName.trim(),
        newProviderScope.trim()
      )
    );
    void supabaseAddAuthorizedProvider({
      providerName: newProviderName.trim(),
      scopeSummary: newProviderScope.trim(),
    });
    setNewProviderName('');
    setNewProviderScope('');
    setShowAddProvider(false);
    setAuditTick((t) => t + 1);
    showToast('Added authorized care recipient.');
  };

  const handleRemoveProvider = (providerId: string) => {
    if (!isAuthenticated) return;
    setProviders(removeAuthorizedProvider(userId, userName, userRole, providerId));
    if (getSupabaseAccessToken()) {
      void supabaseRemoveAuthorizedProvider(providerId);
    }
    setAuditTick((t) => t + 1);
    showToast('Removed authorized care recipient.');
  };

  const handleExportMyData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer:
        'Local export generated from !health browser storage. Production deployments connect to verified backend EHR stores.',
      account: { userId, userName, userEmail, userRole },
      consents,
      authorizedProviders: providers,
      privacyRequests: requests.filter((r) => r.userId === userId || r.requesterEmail === userEmail),
      recentAuditEntries: loadAuditLog()
        .filter((e) => e.actorId === userId)
        .slice(0, 25),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ihealth-privacy-export-${userId.slice(0, 12)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded your privacy data package (JSON).');
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqDescription.trim()) return;
    const updated = submitPrivacyRequest(
      {
        userId,
        requesterName: userName,
        requesterEmail: userEmail,
        type: reqType,
        description: reqDescription.trim(),
      },
      userRole
    );
    const dsrTypeMap: Record<PrivacyRequestType, string> = {
      access: 'access',
      correction: 'correction',
      deletion: 'deletion',
      objection: 'objection',
      restriction: 'objection',
      paia: 'access',
      complaint: 'complaint',
    };
    void supabaseSubmitDsr({
      requestType: dsrTypeMap[reqType] || 'access',
      subject: REQUEST_TYPE_LABELS[reqType],
      details: reqDescription.trim(),
    });
    setRequests(updated);
    setAuditTick((t) => t + 1);
    setReqDescription('');
    setReqFeedback('Your request has been logged with a unique tracking ID in the Governance queue.');
    window.setTimeout(() => setReqFeedback(null), 4500);
  };

  const myRequests = requests.filter((r) => {
    const belongs = r.userId === userId || r.requesterEmail === userEmail || !isAuthenticated;
    if (!belongs) return false;
    return requestStatusFilter === 'all' || r.status === requestStatusFilter;
  });

  // Refresh live when auditTick changes
  const accessHistory = React.useMemo(
    () =>
      loadAuditLog()
        .filter(
          (entry) =>
            entry.actorId === userId ||
            entry.resource.startsWith('consent:') ||
            entry.resource.startsWith('provider:')
        )
        .slice(0, 6),
    [userId, auditTick]
  );

  const cardSurface = isDark ? 'bg-[#071625] text-slate-100' : 'bg-white text-slate-900';
  const softSurface = isDark ? 'bg-[#0B2035]' : 'bg-slate-50';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const subtleText = isDark ? 'text-slate-500' : 'text-slate-500';
  const headingText = isDark ? 'text-white' : 'text-slate-900';

  return (
    <div className="space-y-6">
      {/* Non-conditionality banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark ? 'bg-[#082230]' : 'bg-teal-50'
        }`}
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#00A88F] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className={`text-sm font-semibold font-['Manrope'] ${headingText}`}>
              Essential healthcare is never conditional on optional consent
            </h3>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              You may withdraw optional consent for AI navigation, pseudonymized research, or diagnostics
              at any time. Pseudonymized datasets are not treated as fully anonymous.
            </p>
          </div>
        </div>

        {/* Self vs Guardian capacity selector */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-medium ${mutedText}`}>Acting as:</span>
          <div className={`inline-flex rounded-xl p-1 ${isDark ? 'bg-[#040E18]' : 'bg-white'}`}>
            <button
              type="button"
              onClick={() => setActingAs('self')}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                actingAs === 'self'
                  ? 'bg-[#00A88F] text-white'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Self
            </button>
            <button
              type="button"
              onClick={() => setActingAs('guardian')}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                actingAs === 'guardian'
                  ? 'bg-[#00A88F] text-white'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Guardian
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#00A88F] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 9 Granular Consent Categories */}
      <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className={`font-['Manrope'] text-base font-bold ${headingText}`}>
              Granular Consent Management (9 Categories)
            </h3>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Each change records user ID, purpose, legal basis, policy version, ISO timestamp, and capacity.
            </p>
          </div>
          {!isAuthenticated && (
            <span className="text-[11px] font-medium text-amber-500 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Preview mode — sign in to persist changes
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {CONSENT_CATEGORIES.map((def) => {
            const rec = consents.find((c) => c.categoryId === def.id);
            const granted = rec?.granted ?? def.defaultGranted;
            const isExpanded = expandedHistoryId === def.id;
            const bioDisabledOnDesktop = def.mobileBiometricOnly && !isMobileOrTablet;

            return (
              <div key={def.id} className={`rounded-2xl p-4 space-y-2.5 ${softSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`text-xs font-bold ${headingText}`}>{def.title}</h4>
                      {def.requiredForCoreCare && (
                        <span className="text-[10px] font-semibold text-[#00A88F]">
                          Required for care
                        </span>
                      )}
                      {def.mobileBiometricOnly && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-400">
                          <Smartphone className="w-3 h-3" />
                          Mobile / tablet only
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{def.summary}</p>
                  </div>

                  {/* Accessible toggle switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={granted}
                    aria-label={def.title}
                    disabled={def.requiredForCoreCare || bioDisabledOnDesktop}
                    onClick={() => handleToggleConsent(def.id, !granted)}
                    className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${
                      def.requiredForCoreCare || bioDisabledOnDesktop
                        ? 'opacity-60 cursor-not-allowed'
                        : 'cursor-pointer'
                    } ${granted ? 'bg-[#00A88F]' : isDark ? 'bg-slate-700' : 'bg-slate-300'}`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                        granted ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className={`text-[10px] space-y-1 ${subtleText}`}>
                  <div>
                    <strong className={isDark ? 'text-slate-300' : 'text-slate-700'}>Legal basis:</strong>{' '}
                    {def.legalBasis}
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap font-mono tabular-nums">
                    <span>v{rec?.policyVersion || def.policyVersion}</span>
                    {rec?.updatedAt && (
                      <span>{new Date(rec.updatedAt).toLocaleString()}</span>
                    )}
                  </div>
                  {bioDisabledOnDesktop && (
                    <div className="text-amber-500 font-medium pt-0.5">
                      Biometric authentication is disabled on desktop browsers and available only on mobile or tablet devices.
                    </div>
                  )}
                </div>

                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className={`text-[10px] ${subtleText}`}>
                    Capacity: <span className="capitalize">{rec?.actingAs || 'self'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedHistoryId(isExpanded ? null : def.id)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00A88F] hover:opacity-80 cursor-pointer"
                  >
                    <History className="w-3 h-3" />
                    <span>History ({rec?.withdrawalHistory.length || 0})</span>
                  </button>
                </div>

                {isExpanded && rec && (
                  <div
                    className={`rounded-xl p-3 space-y-1.5 text-[10px] font-mono tabular-nums ${
                      isDark ? 'bg-[#040E18] text-slate-300' : 'bg-white text-slate-700'
                    }`}
                  >
                    {rec.withdrawalHistory.slice(0, 6).map((h, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="capitalize">
                          {h.action} &middot; {h.actingAs}
                        </span>
                        <span className="opacity-70">
                          {new Date(h.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Patient Privacy Portal: Summary, Export, Authorized Providers, Access Log & Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-5 rounded-3xl p-5 sm:p-6 space-y-5 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                My Data Summary &amp; Export
              </h3>
              <p className={`text-[11px] ${mutedText}`}>
                Download a portable copy of your privacy preferences and requests.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportMyData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>

          {/* Authorized providers — persisted + add/remove */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className={`text-[11px] font-bold uppercase tracking-wider ${subtleText}`}>
                Authorized Care Recipients ({providers.length})
              </h4>
              <button
                type="button"
                onClick={() => setShowAddProvider((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00A88F] hover:opacity-80 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddProvider ? 'Cancel' : 'Add'}</span>
              </button>
            </div>

            {showAddProvider && (
              <form onSubmit={handleAddProvider} className={`rounded-xl p-3 space-y-2 ${softSurface}`}>
                <input
                  value={newProviderName}
                  onChange={(e) => setNewProviderName(e.target.value)}
                  placeholder="Clinic, lab, or pharmacy name"
                  required
                  className={`w-full rounded-lg px-3 py-2 text-xs outline-none ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
                />
                <input
                  value={newProviderScope}
                  onChange={(e) => setNewProviderScope(e.target.value)}
                  placeholder="Data scope (e.g., Referrals & lab reports)"
                  required
                  className={`w-full rounded-lg px-3 py-2 text-xs outline-none ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#008f7a] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Save Recipient
                </button>
              </form>
            )}

            <div className="space-y-2">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 ${softSurface}`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${headingText}`}>
                      {p.name}
                    </div>
                    <div className={`text-[10px] truncate ${mutedText}`}>{p.scope}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleProvider(p.id)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        p.active
                          ? 'bg-[#00A88F]/15 text-[#00A88F]'
                          : isDark
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.active ? 'Authorized' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => handleRemoveProvider(p.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-500 hover:text-rose-400 hover:bg-slate-800'
                          : 'text-slate-400 hover:text-rose-600 hover:bg-slate-200'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent access history */}
          <div className="space-y-2.5">
            <h4 className={`text-[11px] font-bold uppercase tracking-wider ${subtleText}`}>
              Recent Access &amp; Consent Log
            </h4>
            <div className="space-y-1.5">
              {accessHistory.length === 0 ? (
                <p className={`text-xs ${subtleText}`}>No personal privacy events logged yet.</p>
              ) : (
                accessHistory.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl px-3 py-2 flex items-start justify-between gap-2 text-[11px] ${softSurface}`}
                  >
                    <div className="min-w-0">
                      <div className={`font-semibold truncate ${headingText}`}>
                        {item.action.replace(/_/g, ' ')}
                      </div>
                      <div className={`truncate text-[10px] ${mutedText}`}>{item.detail}</div>
                    </div>
                    <span className={`font-mono text-[10px] tabular-nums shrink-0 ${subtleText}`}>
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Submit & Track Data Subject Requests */}
        <div className={`lg:col-span-7 rounded-3xl p-5 sm:p-6 space-y-5 ${cardSurface}`}>
          <div>
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Submit Privacy Request or Complaint
            </h3>
            <p className={`text-[11px] mt-0.5 ${mutedText}`}>
              Exercise POPIA/PAIA access, correction, deletion, objection, or complaint rights.
            </p>
          </div>

          <form onSubmit={handleSubmitRequest} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1.5 ${mutedText}`}>
                  Request type
                </label>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as PrivacyRequestType)}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs outline-none ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-slate-50 text-slate-900'
                  }`}
                >
                  {(Object.keys(REQUEST_TYPE_LABELS) as PrivacyRequestType[]).map((key) => (
                    <option key={key} value={key}>
                      {REQUEST_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1.5 ${mutedText}`}>
                  Requester
                </label>
                <div
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                    isDark ? 'bg-[#040E18] text-slate-300' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#00A88F] shrink-0" />
                  <span className="truncate">{userName}</span>
                </div>
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1.5 ${mutedText}`}>
                Details (do not paste raw passwords or sensitive ID documents)
              </label>
              <textarea
                value={reqDescription}
                onChange={(e) => setReqDescription(e.target.value)}
                rows={3}
                required
                placeholder="Describe the record, correction, objection, or concern..."
                className={`w-full rounded-xl px-3.5 py-2.5 text-xs outline-none resize-none ${
                  isDark
                    ? 'bg-[#040E18] text-slate-100 placeholder:text-slate-600'
                    : 'bg-slate-50 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            {reqFeedback && (
              <div className="rounded-xl bg-[#00A88F]/15 text-[#00A88F] px-3.5 py-2 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reqFeedback}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit privacy request</span>
            </button>
          </form>

          {/* Tracking list with live filter */}
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className={`text-[11px] font-bold uppercase tracking-wider ${subtleText}`}>
                Request Status Tracker ({myRequests.length})
              </h4>
              <select
                aria-label="Filter privacy requests by status"
                value={requestStatusFilter}
                onChange={(e) =>
                  setRequestStatusFilter(e.target.value as PrivacyRequestStatus | 'all')
                }
                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold outline-none ${
                  isDark ? 'bg-[#040E18] text-slate-200' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="in_review">In Review</option>
                <option value="awaiting_verification">Awaiting Verification</option>
                <option value="completed">Completed</option>
                <option value="declined_legal_hold">Declined (Legal Hold)</option>
              </select>
            </div>
            <div className="space-y-2">
              {myRequests.length === 0 ? (
                <p className={`text-xs ${subtleText}`}>No requests matching this filter.</p>
              ) : (
                myRequests.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${softSurface}`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#00A88F] tabular-nums">
                          {r.id}
                        </span>
                        <span className={`text-xs font-semibold ${headingText}`}>
                          {REQUEST_TYPE_LABELS[r.type]}
                        </span>
                      </div>
                      <p className={`text-[11px] truncate ${mutedText}`}>{r.description}</p>
                      {r.resolutionNote && (
                        <p className={`text-[10px] ${subtleText}`}>Note: {r.resolutionNote}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[10px] font-semibold uppercase tracking-wide">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span className={isDark ? 'text-teal-300' : 'text-[#008f7a]'}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`text-[10px] flex items-center gap-1.5 ${subtleText}`}>
            <Lock className="w-3 h-3 shrink-0" />
            <span>Requests are written to the append-only governance audit trail.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
