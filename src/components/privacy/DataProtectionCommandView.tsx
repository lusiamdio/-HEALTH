import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  AlertTriangle,
  Database,
  Building2,
  Clock,
  Globe,
  Cpu,
  CheckSquare,
  History,
  FileText,
  Plus,
  Download,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  PrivacyRequestRecord,
  PrivacyRequestStatus,
  SecurityIncidentRecord,
  IncidentSeverity,
  IncidentStatus,
  DataInventoryRow,
  OperatorRow,
  RetentionRow,
  TransferAssessmentRow,
  AiModelInventoryRow,
  ComplianceChecklistItem,
  loadPrivacyRequests,
  updatePrivacyRequestStatus,
  loadSecurityIncidents,
  reportSecurityIncident,
  updateSecurityIncidentStatus,
  loadAllConsentRecordsFlat,
  loadAuditLog,
  loadRopaEntries,
  addRopaEntry,
  loadOperatorEntries,
  addOperatorEntry,
  updateOperatorStatus,
  loadRetentionEntries,
  addRetentionEntry,
  loadTransferAssessments,
  addTransferAssessment,
  updateTransferRisk,
  loadAiModelInventory,
  addAiModelEntry,
  markAiModelReviewed,
  loadComplianceChecklist,
  updateChecklistStatus,
  addChecklistItem,
} from '../../data/privacyFrameworkData';
import {
  getSupabaseAccessToken,
  supabaseListDsr,
  supabaseUpdateDsr,
  supabaseListIncidents,
  supabaseReportIncident,
  supabaseFetchAuditLogs,
  SupabaseAuditLogRow,
} from '../../lib/supabaseApi';

interface DataProtectionCommandViewProps {
  isSuperAdmin: boolean;
  isDark: boolean;
  adminId: string;
  adminName: string;
}

type CommandTab =
  | 'dsr'
  | 'consents'
  | 'incidents'
  | 'ropa'
  | 'operators'
  | 'retention'
  | 'transfers'
  | 'ai'
  | 'checklist'
  | 'audit';

const COMMAND_TABS: Array<{
  id: CommandTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dsr', label: 'DSR Queue', icon: FileText },
  { id: 'consents', label: 'Consent Register', icon: CheckSquare },
  { id: 'incidents', label: 'Security Incidents', icon: AlertTriangle },
  { id: 'ropa', label: 'Data Inventory', icon: Database },
  { id: 'operators', label: 'Operators', icon: Building2 },
  { id: 'retention', label: 'Retention', icon: Clock },
  { id: 'transfers', label: 'Cross-Border', icon: Globe },
  { id: 'ai', label: 'AI Models', icon: Cpu },
  { id: 'checklist', label: 'Checklist', icon: ShieldAlert },
  { id: 'audit', label: 'Audit Trail', icon: History },
];

export const DataProtectionCommandView: React.FC<DataProtectionCommandViewProps> = ({
  isSuperAdmin,
  isDark,
  adminId,
  adminName,
}) => {
  const [tab, setTab] = useState<CommandTab>('dsr');
  const [auditTick, setAuditTick] = useState(0);

  // Persisted dynamic states
  const [requests, setRequests] = useState<PrivacyRequestRecord[]>(() => loadPrivacyRequests());
  const [dsrNotes, setDsrNotes] = useState<Record<string, string>>({});
  const [dsrFilter, setDsrFilter] = useState<PrivacyRequestStatus | 'all'>('all');
  const [consentQuery, setConsentQuery] = useState('');
  const [incidents, setIncidents] = useState<SecurityIncidentRecord[]>(() => loadSecurityIncidents());
  const [ropa, setRopa] = useState<DataInventoryRow[]>(() => loadRopaEntries());
  const [operators, setOperators] = useState<OperatorRow[]>(() => loadOperatorEntries());
  const [retention, setRetention] = useState<RetentionRow[]>(() => loadRetentionEntries());
  const [transfers, setTransfers] = useState<TransferAssessmentRow[]>(() => loadTransferAssessments());
  const [aiModels, setAiModels] = useState<AiModelInventoryRow[]>(() => loadAiModelInventory());
  const [checklist, setChecklist] = useState<ComplianceChecklistItem[]>(() => loadComplianceChecklist());

  // Audit filter
  const [auditQuery, setAuditQuery] = useState('');
  const [sbAuditRows, setSbAuditRows] = useState<SupabaseAuditLogRow[]>([]);
  const isLiveSupabase = Boolean(getSupabaseAccessToken());

  useEffect(() => {
    if (!isSuperAdmin || !getSupabaseAccessToken()) return;
    let active = true;
    void Promise.all([
      supabaseListDsr(),
      supabaseListIncidents(),
      supabaseFetchAuditLogs(),
    ]).then(([sbDsrs, sbIncs, sbLogs]) => {
      if (!active) return;
      if (sbDsrs.length > 0) {
        const statusMap: Record<string, PrivacyRequestStatus> = {
          received: 'submitted',
          identity_verification: 'awaiting_verification',
          in_review: 'in_review',
          fulfilled: 'completed',
          rejected: 'declined_legal_hold',
        };
        setRequests(
          sbDsrs.map((d) => ({
            id: d.id,
            userId: d.requester_id,
            requesterName: d.subject,
            requesterEmail: '',
            type: (d.request_type === 'portability' || d.request_type === 'consent_withdrawal'
              ? 'access'
              : d.request_type) as PrivacyRequestRecord['type'],
            description: d.details,
            status: statusMap[d.status] || 'submitted',
            submittedAt: d.created_at,
            updatedAt: d.updated_at,
            assignedTo: 'Privacy Office',
            resolutionNote: d.resolution_notes || undefined,
          }))
        );
      }
      if (sbIncs.length > 0) {
        setIncidents(
          sbIncs.map((inc) => ({
            id: inc.id,
            title: inc.title,
            severity: inc.severity,
            status: (inc.status === 'detected'
              ? 'investigating'
              : inc.status === 'resolved'
              ? 'closed'
              : inc.status) as IncidentStatus,
            detectedAt: inc.created_at,
            reportedBy: inc.reported_by || 'System',
            affectedDataCategories: inc.data_categories.join(', ') || 'Under assessment',
            estimatedSubjects: inc.affected_records_estimate || 0,
            regulatorNotificationStatus: inc.regulator_notified_at
              ? `Notified ${new Date(inc.regulator_notified_at).toLocaleDateString()}`
              : 'Pending POPIA s. 22 assessment',
            remediationSummary: inc.containment_notes || inc.description || 'Initial containment underway.',
          }))
        );
      }
      if (Array.isArray(sbLogs) && sbLogs.length > 0) {
        setSbAuditRows(sbLogs as SupabaseAuditLogRow[]);
      }
    });
    return () => {
      active = false;
    };
  }, [isSuperAdmin, auditTick]);

  // Add Incident form
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState<IncidentSeverity>('medium');
  const [incCategories, setIncCategories] = useState('');
  const [incSubjects, setIncSubjects] = useState('0');
  const [incSummary, setIncSummary] = useState('');

  // Add ROPA form
  const [ropaProcess, setRopaProcess] = useState('');
  const [ropaCategories, setRopaCategories] = useState('');
  const [ropaBasis, setRopaBasis] = useState('');
  const [ropaRetention, setRopaRetention] = useState('');
  const [ropaOwner, setRopaOwner] = useState('');

  // Add Operator form
  const [opName, setOpName] = useState('');
  const [opService, setOpService] = useState('');
  const [opRegion, setOpRegion] = useState('');
  const [opSafeguard, setOpSafeguard] = useState('');

  // Add Retention form
  const [retType, setRetType] = useState('');
  const [retActive, setRetActive] = useState('');
  const [retArchive, setRetArchive] = useState('');
  const [retDisposal, setRetDisposal] = useState('');
  const [retBasis, setRetBasis] = useState('');

  // Add Transfer form
  const [tiaRecipient, setTiaRecipient] = useState('');
  const [tiaCountry, setTiaCountry] = useState('');
  const [tiaMechanism, setTiaMechanism] = useState('');
  const [tiaRisk, setTiaRisk] = useState<TransferAssessmentRow['riskRating']>('Medium');

  // Add AI Model form
  const [aiName, setAiName] = useState('');
  const [aiPurpose, setAiPurpose] = useState('');
  const [aiOversight, setAiOversight] = useState('');
  const [aiTier, setAiTier] = useState<AiModelInventoryRow['riskTier']>('Limited');

  // Add Checklist form
  const [chkDomain, setChkDomain] = useState('');
  const [chkRequirement, setChkRequirement] = useState('');
  const [chkStatute, setChkStatute] = useState('');
  const [chkOwner, setChkOwner] = useState('');

  const auditEntries = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return loadAuditLog().filter(
      (e) =>
        !q ||
        e.action.toLowerCase().includes(q) ||
        e.detail.toLowerCase().includes(q) ||
        e.actorName.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q)
    );
  }, [auditQuery, auditTick]);

  const flatConsents = useMemo(() => {
    const q = consentQuery.trim().toLowerCase();
    return loadAllConsentRecordsFlat().filter(
      (c) =>
        !q ||
        c.categoryId.toLowerCase().includes(q) ||
        c.userId.toLowerCase().includes(q) ||
        c.actingAs.toLowerCase().includes(q)
    );
  }, [consentQuery, auditTick]);

  if (!isSuperAdmin) {
    return (
      <div
        className={`rounded-3xl p-10 text-center space-y-3 ${
          isDark ? 'bg-[#071625] text-slate-200' : 'bg-white text-slate-900'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-['Manrope'] text-lg font-bold">Super Admin access required</h3>
        <p
          className={`text-xs max-w-md mx-auto leading-relaxed ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}
        >
          The Data Protection Command Centre (DSR workflow, incident register, ROPA, operator register,
          and append-only audit trail) is strictly restricted to authenticated Super Admin accounts.
        </p>
      </div>
    );
  }

  const cardSurface = isDark ? 'bg-[#071625] text-slate-100' : 'bg-white text-slate-900';
  const softSurface = isDark ? 'bg-[#0B2035]' : 'bg-slate-50';
  const inputSurface = isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const headingText = isDark ? 'text-white' : 'text-slate-900';

  const handleExportAuditJson = () => {
    const blob = new Blob([JSON.stringify(loadAuditLog(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ihealth-audit-trail-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateDsr = (id: string, status: PrivacyRequestStatus) => {
    const note = dsrNotes[id]?.trim() || `Status updated to ${status} by ${adminName}`;
    setRequests(updatePrivacyRequestStatus(id, status, note, adminId, adminName));
    if (getSupabaseAccessToken()) {
      const sbStatusMap: Record<PrivacyRequestStatus, string> = {
        submitted: 'received',
        in_review: 'in_review',
        awaiting_verification: 'identity_verification',
        completed: 'fulfilled',
        declined_legal_hold: 'rejected',
      };
      void supabaseUpdateDsr(id, sbStatusMap[status] || 'in_review', note);
    }
    setAuditTick((t) => t + 1);
  };

  const handleLogIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim()) return;
    setIncidents(
      reportSecurityIncident(
        {
          title: incTitle.trim(),
          severity: incSeverity,
          reportedBy: adminName,
          affectedDataCategories: incCategories.trim() || 'Under assessment',
          estimatedSubjects: Math.max(0, Number(incSubjects) || 0),
          regulatorNotificationStatus:
            'Pending POPIA s. 22 assessment — no low-risk exemption applies to confirmed compromises',
          remediationSummary: incSummary.trim() || 'Initial containment underway.',
        },
        adminId,
        adminName
      )
    );
    void supabaseReportIncident({
      title: incTitle.trim(),
      description: incSummary.trim() || 'Initial containment underway.',
      severity: incSeverity,
      dataCategories: incCategories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    });
    setIncTitle('');
    setIncCategories('');
    setIncSubjects('0');
    setIncSummary('');
    setAuditTick((t) => t + 1);
  };

  const filteredRequests = requests.filter(
    (r) => dsrFilter === 'all' || r.status === dsrFilter
  );

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div
        className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isDark ? 'bg-[#0A1E30]' : 'bg-amber-50'
        }`}
      >
        <div className="flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>
            <strong>Governance Command (Super Admin only):</strong>{' '}
            {isLiveSupabase
              ? `Synced directly with Supabase PostgreSQL${sbAuditRows.length > 0 ? ` (${sbAuditRows.length} hash-chained audit events loaded)` : ''}. `
              : 'Operating in local browser preview until Supabase server secrets are configured. '}
            Every change writes to the <strong>append-only audit trail</strong> (no edit or delete actions permitted).
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5">
        {COMMAND_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#00A88F] text-white'
                  : isDark
                  ? 'bg-[#071625] text-slate-300 hover:bg-[#0D2236]'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Register View */}
      <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${cardSurface}`}>
        {tab === 'dsr' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Data Subject Request (DSR) Queue ({filteredRequests.length})
              </h3>
              <select
                aria-label="Filter DSR queue"
                value={dsrFilter}
                onChange={(e) => setDsrFilter(e.target.value as PrivacyRequestStatus | 'all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold outline-none ${inputSurface}`}
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="in_review">In Review</option>
                <option value="awaiting_verification">Awaiting Verification</option>
                <option value="completed">Completed</option>
                <option value="declined_legal_hold">Declined (Legal Hold)</option>
              </select>
            </div>
            <div className="space-y-2.5">
              {filteredRequests.map((r) => (
                <div key={r.id} className={`rounded-2xl p-4 space-y-2.5 ${softSurface}`}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-semibold text-[#00A88F] tabular-nums">
                          {r.id}
                        </span>
                        <span className={`text-xs font-bold uppercase ${headingText}`}>{r.type}</span>
                        <span className={`text-[11px] ${mutedText}`}>{r.requesterName}</span>
                      </div>
                      <p className={`text-xs leading-relaxed ${mutedText}`}>{r.description}</p>
                      <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                        Submitted {new Date(r.submittedAt).toLocaleString()}
                      </div>
                    </div>
                    <select
                      aria-label={`Status for ${r.id}`}
                      value={r.status}
                      onChange={(e) => handleUpdateDsr(r.id, e.target.value as PrivacyRequestStatus)}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold outline-none shrink-0 ${inputSurface}`}
                    >
                      <option value="submitted">Submitted</option>
                      <option value="in_review">In Review</option>
                      <option value="awaiting_verification">Awaiting Verification</option>
                      <option value="completed">Completed</option>
                      <option value="declined_legal_hold">Declined (Legal Hold)</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={dsrNotes[r.id] ?? r.resolutionNote ?? ''}
                      onChange={(e) => setDsrNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="Add resolution note..."
                      className={`flex-1 rounded-xl px-3 py-1.5 text-[11px] outline-none ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateDsr(r.id, r.status)}
                      className="px-3 py-1.5 rounded-xl bg-[#00A88F] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'consents' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Consent Register ({flatConsents.length})
              </h3>
              <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 ${softSurface}`}>
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <input
                  value={consentQuery}
                  onChange={(e) => setConsentQuery(e.target.value)}
                  placeholder="Filter category or user..."
                  className="bg-transparent text-xs outline-none"
                />
              </div>
            </div>
            {flatConsents.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>
                No matching consent entries persisted in this browser yet. Visit Privacy &amp; Consent to toggle a preference.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">User ID</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Capacity</th>
                      <th className="py-2 pr-3">Policy</th>
                      <th className="py-2">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flatConsents.slice(0, 40).map((c, idx) => (
                      <tr key={`${c.userId}-${c.categoryId}-${idx}`} className="text-[11px]">
                        <td className="py-2 pr-3 font-medium">{c.categoryId}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{c.userId.slice(0, 12)}</td>
                        <td
                          className={`py-2 pr-3 font-semibold ${
                            c.granted ? 'text-[#00A88F]' : 'text-rose-400'
                          }`}
                        >
                          {c.granted ? 'Granted' : 'Withdrawn'}
                        </td>
                        <td className="py-2 pr-3 capitalize">{c.actingAs}</td>
                        <td className="py-2 pr-3 font-mono">{c.policyVersion}</td>
                        <td className="py-2 font-mono tabular-nums">
                          {new Date(c.updatedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'incidents' && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Security Incident &amp; POPIA Section 22 Register
              </h3>
              <p className={`text-xs ${mutedText}`}>
                Under POPIA s. 22, there is no low-risk exception exempting notification of confirmed security compromises.
              </p>
            </div>

            <form onSubmit={handleLogIncident} className={`rounded-2xl p-4 space-y-3 ${softSurface}`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={incTitle}
                  onChange={(e) => setIncTitle(e.target.value)}
                  placeholder="Incident title"
                  required
                  className={`rounded-xl px-3 py-2 text-xs outline-none sm:col-span-2 ${inputSurface}`}
                />
                <select
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(e.target.value as IncidentSeverity)}
                  className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={incCategories}
                  onChange={(e) => setIncCategories(e.target.value)}
                  placeholder="Affected data categories"
                  className={`rounded-xl px-3 py-2 text-xs outline-none sm:col-span-2 ${inputSurface}`}
                />
                <input
                  type="number"
                  min={0}
                  value={incSubjects}
                  onChange={(e) => setIncSubjects(e.target.value)}
                  placeholder="Est. subjects"
                  className={`rounded-xl px-3 py-2 text-xs outline-none font-mono tabular-nums ${inputSurface}`}
                />
              </div>
              <input
                value={incSummary}
                onChange={(e) => setIncSummary(e.target.value)}
                placeholder="Immediate containment & remediation notes"
                className={`w-full rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Incident</span>
              </button>
            </form>

            <div className="space-y-2.5">
              {incidents.map((inc) => (
                <div key={inc.id} className={`rounded-2xl p-4 space-y-2 ${softSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#00A88F] tabular-nums">
                        {inc.id}
                      </span>
                      <span className={`text-xs font-bold ${headingText}`}>{inc.title}</span>
                    </div>
                    <select
                      aria-label={`Status for ${inc.id}`}
                      value={inc.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as IncidentStatus;
                        setIncidents(
                          updateSecurityIncidentStatus(
                            inc.id,
                            nextStatus,
                            inc.regulatorNotificationStatus,
                            adminId,
                            adminName
                          )
                        );
                        setAuditTick((t) => t + 1);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold outline-none ${inputSurface}`}
                    >
                      <option value="investigating">Investigating</option>
                      <option value="contained">Contained</option>
                      <option value="regulator_notified">Regulator Notified</option>
                      <option value="subjects_notified">Subjects Notified</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>{inc.regulatorNotificationStatus}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Severity: <strong className="uppercase">{inc.severity}</strong> &middot; Categories:{' '}
                    {inc.affectedDataCategories} &middot; Subjects:{' '}
                    <span className="font-mono tabular-nums">{inc.estimatedSubjects}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'ropa' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Data Inventory &amp; Record of Processing Activities (ROPA)
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ropaProcess.trim()) return;
                setRopa(
                  addRopaEntry(
                    {
                      processName: ropaProcess.trim(),
                      dataCategories: ropaCategories.trim() || 'Specified in DPIA',
                      purpose: 'Authorized platform processing',
                      lawfulBasis: ropaBasis.trim() || 'POPIA s. 11',
                      retention: ropaRetention.trim() || 'Per retention schedule',
                      crossBorder: 'Local preferred',
                      owner: ropaOwner.trim() || adminName,
                    },
                    adminId,
                    adminName
                  )
                );
                setRopaProcess('');
                setRopaCategories('');
                setRopaBasis('');
                setRopaRetention('');
                setRopaOwner('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 ${softSurface}`}
            >
              <input value={ropaProcess} onChange={(e) => setRopaProcess(e.target.value)} placeholder="Process name" required className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={ropaCategories} onChange={(e) => setRopaCategories(e.target.value)} placeholder="Data categories" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={ropaBasis} onChange={(e) => setRopaBasis(e.target.value)} placeholder="Lawful basis" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={ropaRetention} onChange={(e) => setRopaRetention(e.target.value)} placeholder="Retention period" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={ropaOwner} onChange={(e) => setRopaOwner(e.target.value)} placeholder="Owner" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Activity
              </button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Process</th>
                    <th className="py-2 pr-3">Categories</th>
                    <th className="py-2 pr-3">Lawful Basis</th>
                    <th className="py-2 pr-3">Retention</th>
                    <th className="py-2">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {ropa.map((row) => (
                    <tr key={row.id} className="text-[11px]">
                      <td className="py-2.5 pr-3 font-mono text-[#00A88F]">{row.id}</td>
                      <td className="py-2.5 pr-3 font-semibold">{row.processName}</td>
                      <td className={`py-2.5 pr-3 ${mutedText}`}>{row.dataCategories}</td>
                      <td className="py-2.5 pr-3">{row.lawfulBasis}</td>
                      <td className={`py-2.5 pr-3 ${mutedText}`}>{row.retention}</td>
                      <td className="py-2.5">{row.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'operators' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Operator &amp; Third-Party Register
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!opName.trim()) return;
                setOperators(
                  addOperatorEntry(
                    {
                      name: opName.trim(),
                      service: opService.trim() || 'Service provider',
                      region: opRegion.trim() || 'South Africa',
                      dataProcessed: 'Per DPA schedule',
                      agreementStatus: 'Draft DPA',
                      safeguard: opSafeguard.trim() || 'TLS 1.3 & access scoping',
                    },
                    adminId,
                    adminName
                  )
                );
                setOpName('');
                setOpService('');
                setOpRegion('');
                setOpSafeguard('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 ${softSurface}`}
            >
              <input value={opName} onChange={(e) => setOpName(e.target.value)} placeholder="Operator name" required className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={opService} onChange={(e) => setOpService(e.target.value)} placeholder="Service" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={opRegion} onChange={(e) => setOpRegion(e.target.value)} placeholder="Region" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={opSafeguard} onChange={(e) => setOpSafeguard(e.target.value)} placeholder="Safeguard" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Operator
              </button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                    <th className="py-2 pr-3">Operator</th>
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 pr-3">Region</th>
                    <th className="py-2 pr-3">DPA Status</th>
                    <th className="py-2">Safeguard</th>
                  </tr>
                </thead>
                <tbody>
                  {operators.map((op) => (
                    <tr key={op.id} className="text-[11px]">
                      <td className="py-2.5 pr-3 font-semibold">{op.name}</td>
                      <td className={`py-2.5 pr-3 ${mutedText}`}>{op.service}</td>
                      <td className="py-2.5 pr-3">{op.region}</td>
                      <td className="py-2.5 pr-3">
                        <select
                          aria-label={`DPA status for ${op.name}`}
                          value={op.agreementStatus}
                          onChange={(e) => {
                            setOperators(
                              updateOperatorStatus(
                                op.id,
                                e.target.value as OperatorRow['agreementStatus'],
                                adminId,
                                adminName
                              )
                            );
                            setAuditTick((t) => t + 1);
                          }}
                          className={`rounded-lg px-2 py-1 text-[10px] font-semibold outline-none ${inputSurface}`}
                        >
                          <option value="Draft DPA">Draft DPA</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Signed DPA">Signed DPA</option>
                        </select>
                      </td>
                      <td className={`py-2.5 ${mutedText}`}>{op.safeguard}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'retention' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Retention &amp; Disposal Schedule
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!retType.trim()) return;
                setRetention(
                  addRetentionEntry(
                    {
                      recordType: retType.trim(),
                      activePeriod: retActive.trim() || 'Active period',
                      archivePeriod: retArchive.trim() || '5 years',
                      disposalMethod: retDisposal.trim() || 'Cryptographic erasure',
                      legalBasis: retBasis.trim() || 'POPIA s. 14',
                    },
                    adminId,
                    adminName
                  )
                );
                setRetType('');
                setRetActive('');
                setRetArchive('');
                setRetDisposal('');
                setRetBasis('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 ${softSurface}`}
            >
              <input value={retType} onChange={(e) => setRetType(e.target.value)} placeholder="Record type" required className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={retActive} onChange={(e) => setRetActive(e.target.value)} placeholder="Active period" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={retArchive} onChange={(e) => setRetArchive(e.target.value)} placeholder="Archive period" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={retDisposal} onChange={(e) => setRetDisposal(e.target.value)} placeholder="Disposal method" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={retBasis} onChange={(e) => setRetBasis(e.target.value)} placeholder="Legal basis" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                    <th className="py-2 pr-3">Record Type</th>
                    <th className="py-2 pr-3">Active</th>
                    <th className="py-2 pr-3">Archive</th>
                    <th className="py-2 pr-3">Disposal</th>
                    <th className="py-2">Basis</th>
                  </tr>
                </thead>
                <tbody>
                  {retention.map((row) => (
                    <tr key={row.id} className="text-[11px]">
                      <td className="py-2.5 pr-3 font-semibold">{row.recordType}</td>
                      <td className={`py-2.5 pr-3 ${mutedText}`}>{row.activePeriod}</td>
                      <td className="py-2.5 pr-3">{row.archivePeriod}</td>
                      <td className={`py-2.5 pr-3 ${mutedText}`}>{row.disposalMethod}</td>
                      <td className="py-2.5">{row.legalBasis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'transfers' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              International Transfer Assessments (POPIA s. 72)
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tiaRecipient.trim()) return;
                setTransfers(
                  addTransferAssessment(
                    {
                      recipient: tiaRecipient.trim(),
                      country: tiaCountry.trim() || 'Specified in TIA',
                      mechanism: tiaMechanism.trim() || 'Standard clauses + DPA',
                      riskRating: tiaRisk,
                      reviewStatus: 'Pending Information Officer review',
                    },
                    adminId,
                    adminName
                  )
                );
                setTiaRecipient('');
                setTiaCountry('');
                setTiaMechanism('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 ${softSurface}`}
            >
              <input value={tiaRecipient} onChange={(e) => setTiaRecipient(e.target.value)} placeholder="Recipient" required className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={tiaCountry} onChange={(e) => setTiaCountry(e.target.value)} placeholder="Country / region" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={tiaMechanism} onChange={(e) => setTiaMechanism(e.target.value)} placeholder="Transfer mechanism" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <select value={tiaRisk} onChange={(e) => setTiaRisk(e.target.value as TransferAssessmentRow['riskRating'])} className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`}>
                <option value="Low">Low Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="Elevated">Elevated Risk</option>
              </select>
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Transfer
              </button>
            </form>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {transfers.map((t) => (
                <div key={t.id} className={`rounded-2xl p-4 space-y-2 ${softSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${headingText}`}>{t.recipient}</span>
                    <select
                      aria-label={`Risk rating for ${t.recipient}`}
                      value={t.riskRating}
                      onChange={(e) => {
                        setTransfers(
                          updateTransferRisk(
                            t.id,
                            e.target.value as TransferAssessmentRow['riskRating'],
                            `Updated by ${adminName}`,
                            adminId,
                            adminName
                          )
                        );
                        setAuditTick((t2) => t2 + 1);
                      }}
                      className={`rounded-lg px-2 py-1 text-[10px] font-semibold outline-none ${inputSurface}`}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="Elevated">Elevated</option>
                    </select>
                  </div>
                  <div className={`text-[11px] ${mutedText}`}>Destination: {t.country}</div>
                  <div className={`text-[11px] ${mutedText}`}>Mechanism: {t.mechanism}</div>
                  <div className="text-[10px] font-mono text-[#00A88F]">{t.reviewStatus}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              AI Ethics &amp; Model Inventory
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!aiName.trim()) return;
                setAiModels(
                  addAiModelEntry(
                    {
                      modelName: aiName.trim(),
                      purpose: aiPurpose.trim() || 'Assistive workflow',
                      humanOversight: aiOversight.trim() || 'Human review required',
                      dataInputs: 'Consented inputs only',
                      riskTier: aiTier,
                      biasReviewDate: 'Pending initial review',
                    },
                    adminId,
                    adminName
                  )
                );
                setAiName('');
                setAiPurpose('');
                setAiOversight('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 ${softSurface}`}
            >
              <input value={aiName} onChange={(e) => setAiName(e.target.value)} placeholder="Model / feature name" required className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={aiPurpose} onChange={(e) => setAiPurpose(e.target.value)} placeholder="Purpose" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={aiOversight} onChange={(e) => setAiOversight(e.target.value)} placeholder="Human oversight" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <select value={aiTier} onChange={(e) => setAiTier(e.target.value as AiModelInventoryRow['riskTier'])} className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`}>
                <option value="Minimal">Minimal</option>
                <option value="Limited">Limited</option>
                <option value="High-Risk Clinical">High-Risk Clinical</option>
              </select>
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Register
              </button>
            </form>
            <div className="space-y-2.5">
              {aiModels.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${softSurface}`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-bold ${headingText}`}>{m.modelName}</span>
                      <span className="text-[10px] font-semibold text-[#00A88F]">{m.riskTier}</span>
                    </div>
                    <p className={`text-[11px] ${mutedText}`}>{m.purpose}</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      Oversight: {m.humanOversight} &middot; {m.biasReviewDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAiModels(markAiModelReviewed(m.id, adminId, adminName));
                      setAuditTick((t) => t + 1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer ${inputSurface} text-[#00A88F]`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Reviewed</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'checklist' && (
          <div className="space-y-4">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              POPIA &amp; PAIA Readiness Checklist
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chkRequirement.trim()) return;
                setChecklist(
                  addChecklistItem(
                    {
                      domain: chkDomain.trim() || 'Governance',
                      requirement: chkRequirement.trim(),
                      statute: chkStatute.trim() || 'POPIA',
                      status: 'Draft Template',
                      owner: chkOwner.trim() || adminName,
                    },
                    adminId,
                    adminName
                  )
                );
                setChkDomain('');
                setChkRequirement('');
                setChkStatute('');
                setChkOwner('');
                setAuditTick((t) => t + 1);
              }}
              className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 ${softSurface}`}
            >
              <input value={chkDomain} onChange={(e) => setChkDomain(e.target.value)} placeholder="Domain" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <input value={chkRequirement} onChange={(e) => setChkRequirement(e.target.value)} placeholder="Requirement" required className={`rounded-xl px-3 py-2 text-xs outline-none sm:col-span-2 ${inputSurface}`} />
              <input value={chkStatute} onChange={(e) => setChkStatute(e.target.value)} placeholder="Statute (e.g. POPIA s. 19)" className={`rounded-xl px-3 py-2 text-xs outline-none ${inputSurface}`} />
              <button type="submit" className="rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-xs font-semibold py-2 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </form>
            <div className="space-y-2">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${softSurface}`}
                >
                  <div>
                    <div className={`text-xs font-semibold ${headingText}`}>{item.requirement}</div>
                    <div className={`text-[10px] ${mutedText}`}>
                      {item.domain} &middot; {item.statute} &middot; Owner: {item.owner}
                    </div>
                  </div>
                  <select
                    aria-label={`Status for ${item.id}`}
                    value={item.status}
                    onChange={(e) => {
                      setChecklist(
                        updateChecklistStatus(
                          item.id,
                          e.target.value as ComplianceChecklistItem['status'],
                          adminId,
                          adminName
                        )
                      );
                      setAuditTick((t) => t + 1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold outline-none shrink-0 ${inputSurface}`}
                  >
                    <option value="Requires Counsel">Requires Counsel</option>
                    <option value="Draft Template">Draft Template</option>
                    <option value="In Review">In Review</option>
                    <option value="Operational Control">Operational Control</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                  Append-Only Immutable Audit Trail ({auditEntries.length})
                </h3>
                <span className="text-[10px] font-semibold text-[#00A88F] inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Read-only &middot; No edit/delete permitted
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 ${softSurface}`}>
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Search actions or actors..."
                    className="bg-transparent text-xs outline-none w-36 sm:w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportAuditJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00A88F] hover:bg-[#008f7a] text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {auditEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${softSurface}`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] font-semibold text-[#00A88F] tabular-nums">
                        {entry.id}
                      </span>
                      <span className={`text-xs font-bold ${headingText}`}>{entry.action}</span>
                      <span className={`text-[10px] ${mutedText}`}>
                        {entry.actorName} ({entry.actorRole})
                      </span>
                    </div>
                    <p className={`text-[11px] ${mutedText}`}>{entry.detail}</p>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[10px] text-slate-500 tabular-nums space-y-0.5">
                    <div>{new Date(entry.timestamp).toLocaleString()}</div>
                    <div className="opacity-75">{entry.integrityHash}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
