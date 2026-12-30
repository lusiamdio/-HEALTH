import React, { useState } from 'react';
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
} from 'lucide-react';
import {
  DATA_INVENTORY_ROPA,
  OPERATOR_REGISTER,
  RETENTION_SCHEDULE,
  INTERNATIONAL_TRANSFERS,
  AI_MODEL_INVENTORY,
  COMPLIANCE_CHECKLIST,
  PrivacyRequestRecord,
  PrivacyRequestStatus,
  SecurityIncidentRecord,
  IncidentSeverity,
  loadPrivacyRequests,
  updatePrivacyRequestStatus,
  loadSecurityIncidents,
  reportSecurityIncident,
  loadAllConsentRecordsFlat,
  loadAuditLog,
} from '../../data/privacyFrameworkData';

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

const COMMAND_TABS: Array<{ id: CommandTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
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
  const [requests, setRequests] = useState<PrivacyRequestRecord[]>(() => loadPrivacyRequests());
  const [incidents, setIncidents] = useState<SecurityIncidentRecord[]>(() => loadSecurityIncidents());
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState<IncidentSeverity>('medium');
  const [incCategories, setIncCategories] = useState('');
  const [incSubjects, setIncSubjects] = useState('0');
  const [incSummary, setIncSummary] = useState('');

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
        <p className={`text-xs max-w-md mx-auto leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          The Data Protection Command Centre (DSR workflow, incident register, ROPA, operator register,
          and append-only audit trail) is strictly restricted to authenticated Super Admin accounts.
        </p>
      </div>
    );
  }

  const cardSurface = isDark ? 'bg-[#071625] text-slate-100' : 'bg-white text-slate-900';
  const softSurface = isDark ? 'bg-[#0B2035]' : 'bg-slate-50';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const headingText = isDark ? 'text-white' : 'text-slate-900';

  const auditEntries = loadAuditLog();
  const flatConsents = loadAllConsentRecordsFlat();

  const handleUpdateDsr = (id: string, status: PrivacyRequestStatus) => {
    const next = updatePrivacyRequestStatus(
      id,
      status,
      `Status updated to ${status} by ${adminName}`,
      adminId,
      adminName
    );
    setRequests(next);
  };

  const handleLogIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim()) return;
    const next = reportSecurityIncident(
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
    );
    setIncidents(next);
    setIncTitle('');
    setIncCategories('');
    setIncSubjects('0');
    setIncSummary('');
  };

  return (
    <div className="space-y-5">
      {/* POPIA s. 22 & Illustrative Warning */}
      <div
        className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isDark ? 'bg-[#0A1E30]' : 'bg-amber-50'
        }`}
      >
        <div className="flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>
            <strong>Governance Command (Super Admin only):</strong> Seeded register rows are illustrative
            templates pending formal review by your Information Officer and legal counsel. Audit logs
            below are strictly <strong>append-only</strong> and cannot be edited or deleted.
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
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Data Subject Request (DSR) Queue
            </h3>
            <div className="space-y-2.5">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${softSurface}`}
                >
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
                    className={`rounded-xl px-3 py-2 text-xs font-semibold outline-none shrink-0 ${
                      isDark ? 'bg-[#040E18] text-teal-300' : 'bg-white text-slate-800'
                    }`}
                  >
                    <option value="submitted">Submitted</option>
                    <option value="in_review">In Review</option>
                    <option value="awaiting_verification">Awaiting Verification</option>
                    <option value="completed">Completed</option>
                    <option value="declined_legal_hold">Declined (Legal Hold)</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'consents' && (
          <div className="space-y-3">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Consent Register ({flatConsents.length} entries stored locally)
            </h3>
            {flatConsents.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>
                No user consent updates have been persisted in this browser yet. Visit Privacy &amp; Consent to toggle a preference.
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
                    {flatConsents.slice(0, 30).map((c, idx) => (
                      <tr key={`${c.userId}-${c.categoryId}-${idx}`} className="text-[11px]">
                        <td className="py-2 pr-3 font-medium">{c.categoryId}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{c.userId.slice(0, 12)}</td>
                        <td className={`py-2 pr-3 font-semibold ${c.granted ? 'text-[#00A88F]' : 'text-rose-400'}`}>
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
                  className={`rounded-xl px-3 py-2 text-xs outline-none sm:col-span-2 ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
                />
                <select
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(e.target.value as IncidentSeverity)}
                  className={`rounded-xl px-3 py-2 text-xs outline-none ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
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
                  className={`rounded-xl px-3 py-2 text-xs outline-none sm:col-span-2 ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
                />
                <input
                  type="number"
                  min={0}
                  value={incSubjects}
                  onChange={(e) => setIncSubjects(e.target.value)}
                  placeholder="Est. subjects"
                  className={`rounded-xl px-3 py-2 text-xs outline-none font-mono tabular-nums ${
                    isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                  }`}
                />
              </div>
              <input
                value={incSummary}
                onChange={(e) => setIncSummary(e.target.value)}
                placeholder="Immediate containment & remediation notes"
                className={`w-full rounded-xl px-3 py-2 text-xs outline-none ${
                  isDark ? 'bg-[#040E18] text-slate-100' : 'bg-white text-slate-900'
                }`}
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
                <div key={inc.id} className={`rounded-2xl p-4 space-y-1.5 ${softSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#00A88F] tabular-nums">
                        {inc.id}
                      </span>
                      <span className={`text-xs font-bold ${headingText}`}>{inc.title}</span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase text-amber-500">
                      {inc.severity} &middot; {inc.status}
                    </span>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>{inc.regulatorNotificationStatus}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Categories: {inc.affectedDataCategories} &middot; Subjects:{' '}
                    <span className="font-mono tabular-nums">{inc.estimatedSubjects}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'ropa' && (
          <div className="space-y-3 overflow-x-auto">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Data Inventory &amp; Record of Processing Activities (ROPA)
            </h3>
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
                {DATA_INVENTORY_ROPA.map((row) => (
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
        )}

        {tab === 'operators' && (
          <div className="space-y-3 overflow-x-auto">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Operator &amp; Third-Party Register
            </h3>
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
                {OPERATOR_REGISTER.map((op) => (
                  <tr key={op.id} className="text-[11px]">
                    <td className="py-2.5 pr-3 font-semibold">{op.name}</td>
                    <td className={`py-2.5 pr-3 ${mutedText}`}>{op.service}</td>
                    <td className="py-2.5 pr-3">{op.region}</td>
                    <td className="py-2.5 pr-3 text-amber-500 font-semibold">{op.agreementStatus}</td>
                    <td className={`py-2.5 ${mutedText}`}>{op.safeguard}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'retention' && (
          <div className="space-y-3 overflow-x-auto">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              Retention &amp; Disposal Schedule
            </h3>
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
                {RETENTION_SCHEDULE.map((row) => (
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
        )}

        {tab === 'transfers' && (
          <div className="space-y-3">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              International Transfer Assessments (POPIA s. 72)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {INTERNATIONAL_TRANSFERS.map((t) => (
                <div key={t.id} className={`rounded-2xl p-4 space-y-1.5 ${softSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${headingText}`}>{t.recipient}</span>
                    <span className="text-[10px] font-semibold text-amber-500">
                      Risk: {t.riskRating}
                    </span>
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
          <div className="space-y-3">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              AI Ethics &amp; Model Inventory
            </h3>
            <div className="space-y-2.5">
              {AI_MODEL_INVENTORY.map((m) => (
                <div key={m.id} className={`rounded-2xl p-4 space-y-1 ${softSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${headingText}`}>{m.modelName}</span>
                    <span className="text-[10px] font-semibold text-[#00A88F]">{m.riskTier}</span>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>{m.purpose}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Oversight: {m.humanOversight} &middot; Bias review: {m.biasReviewDate}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'checklist' && (
          <div className="space-y-3">
            <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
              POPIA &amp; PAIA Readiness Checklist
            </h3>
            <div className="space-y-2">
              {COMPLIANCE_CHECKLIST.map((item) => (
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
                  <span
                    className={`text-[10px] font-semibold shrink-0 ${
                      item.status === 'Operational Control' ? 'text-[#00A88F]' : 'text-amber-500'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Append-Only Immutable Audit Trail
              </h3>
              <span className="text-[10px] font-semibold text-[#00A88F] inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Read-only &middot; No edit/delete permitted
              </span>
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
