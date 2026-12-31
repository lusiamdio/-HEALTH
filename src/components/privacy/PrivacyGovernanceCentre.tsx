import React, { useState, useMemo, useEffect } from 'react';
import {
  Shield,
  Search,
  Download,
  ExternalLink,
  ArrowLeft,
  BookOpen,
  Globe,
  SlidersHorizontal,
  ShieldAlert,
  CheckCircle2,
  Users,
  FileText,
  Info,
  Link2,
  Check,
} from 'lucide-react';
import {
  PRIVACY_POLICY_PAGES,
  PolicyCategory,
  PrivacyPolicyPage,
  ROLE_PRIVACY_CONTROLS,
  SECURITY_CONTROLS_SUMMARY,
  TRUST_CENTRE_HIGHLIGHTS,
  exportPolicyAsMarkdown,
} from '../../data/privacyFrameworkData';
import { ConsentManagementEngine } from './ConsentManagementEngine';
import { DataProtectionCommandView } from './DataProtectionCommandView';
import { PrivacyCentreSection } from './PrivacyFooter';
import { getSupabaseAccessToken, supabaseRecordPolicyAck } from '../../lib/supabaseApi';

interface PrivacyGovernanceCentreProps {
  initialSlug?: string;
  initialSection?: PrivacyCentreSection;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  variant: 'auth' | 'app';
  userId?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  onClose: () => void;
}

const CATEGORIES: Array<PolicyCategory | 'All'> = [
  'All',
  'General & Legal',
  'Health & Confidentiality',
  'Security & Technology',
  'AI & Research',
  'Governance & Rights',
];

export const PrivacyGovernanceCentre: React.FC<PrivacyGovernanceCentreProps> = ({
  initialSlug,
  initialSection = 'directory',
  isAuthenticated,
  isSuperAdmin,
  variant,
  userId = 'public-visitor',
  userName = 'Visitor (Not Signed In)',
  userEmail = '',
  userRole = 'patient',
  onClose,
}) => {
  const isDark = variant === 'auth';
  const [activeSection, setActiveSection] = useState<PrivacyCentreSection>(
    initialSection === 'command' && !isSuperAdmin ? 'directory' : initialSection
  );
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialSlug || PRIVACY_POLICY_PAGES[0].slug
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PolicyCategory | 'All'>('All');
  const [copiedLink, setCopiedLink] = useState(false);
  const [ackedSlugs, setAckedSlugs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialSlug) {
      setSelectedSlug(initialSlug);
    }
    if (initialSection) {
      setActiveSection(initialSection === 'command' && !isSuperAdmin ? 'directory' : initialSection);
    }
  }, [initialSlug, initialSection, isSuperAdmin]);

  // Keep URL hash in sync for shareable policy deep links and browser navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextHash =
      activeSection === 'directory'
        ? `#${selectedSlug}`
        : activeSection === 'trust'
        ? '#/trust-centre'
        : activeSection === 'consent'
        ? '#/consent-management'
        : '#/governance-command';
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeSection, selectedSlug]);

  useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash.replace(/^#/, '');
      if (h === '/trust-centre') setActiveSection('trust');
      else if (h === '/consent-management') setActiveSection('consent');
      else if (h === '/governance-command' && isSuperAdmin) setActiveSection('command');
      else if (PRIVACY_POLICY_PAGES.some((p) => p.slug === h)) {
        setSelectedSlug(h);
        setActiveSection('directory');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isSuperAdmin]);

  const filteredPolicies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRIVACY_POLICY_PAGES.filter((p) => {
      const catMatch = categoryFilter === 'All' || p.category === categoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.legalBasisSummary.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

  const activePolicy: PrivacyPolicyPage =
    PRIVACY_POLICY_PAGES.find((p) => p.slug === selectedSlug) || PRIVACY_POLICY_PAGES[0];

  const handleDownloadPolicy = (policy: PrivacyPolicyPage) => {
    const md = exportPolicyAsMarkdown(policy);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ihealth${policy.slug.replace(/\//g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = (policy: PrivacyPolicyPage) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#${policy.slug}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const cardSurface = isDark ? 'bg-[#071625] text-slate-100' : 'bg-white text-slate-900';
  const softSurface = isDark ? 'bg-[#0B2035]' : 'bg-slate-50';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const headingText = isDark ? 'text-white' : 'text-slate-900';

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className={`rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 ${cardSurface}`}>
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'text-teal-300 hover:text-teal-200' : 'text-[#008f7a] hover:text-[#007362]'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Back to workspace' : 'Back to sign in'}</span>
            </button>
            <span className={`text-[11px] font-['Manrope'] font-bold ${headingText}`}>
              <span className="text-[#00A88F]">!</span>health
            </span>
          </div>
          <h1 className={`font-['Manrope'] text-2xl sm:text-3xl font-bold tracking-tight ${headingText}`}>
            Privacy &amp; Data Governance Centre
          </h1>
          <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${mutedText}`}>
            Complete 20-page data protection framework covering POPIA, PAIA, the National Health Act 61 of 2003,
            and GDPR principles across all eight roles.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className={`inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl shrink-0 ${softSurface}`}>
          <button
            type="button"
            onClick={() => setActiveSection('directory')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'directory'
                ? 'bg-[#00A88F] text-white'
                : isDark
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Policies (20)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('trust')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'trust'
                ? 'bg-[#00A88F] text-white'
                : isDark
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Trust Centre</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('consent')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'consent'
                ? 'bg-[#00A88F] text-white'
                : isDark
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Privacy &amp; Consent</span>
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveSection('command')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'command'
                  ? 'bg-[#00A88F] text-white'
                  : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Governance Command</span>
            </button>
          )}
        </div>
      </div>

      {/* Legal template disclaimer */}
      <div
        className={`rounded-2xl px-4 py-3 flex items-start gap-2.5 text-[11px] leading-relaxed ${
          isDark ? 'bg-[#061A29] text-slate-300' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Info className="w-4 h-4 text-[#00A88F] shrink-0 mt-0.5" />
        <span>
          <strong>Template Notice:</strong> These policy documents and illustrative registers are structured
          drafts pending formal legal review by a qualified South African privacy lawyer and your appointed
          Information Officer. They do not constitute certified legal compliance.
        </span>
      </div>

      {/* SECTION 1: 20-Page Policy Directory & Reader */}
      {activeSection === 'directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Searchable Directory Rail */}
          <div className={`lg:col-span-4 rounded-3xl p-4 sm:p-5 space-y-4 ${cardSurface}`}>
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${softSurface}`}>
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 20 policies or slugs..."
                className={`w-full bg-transparent text-xs outline-none ${
                  isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#00A88F] text-white'
                      : isDark
                      ? 'bg-[#0B2035] text-slate-400 hover:text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
              {filteredPolicies.map((policy) => {
                const selected = policy.slug === activePolicy.slug;
                return (
                  <button
                    key={policy.slug}
                    type="button"
                    onClick={() => setSelectedSlug(policy.slug)}
                    className={`w-full text-left rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#00A88F]/15 text-[#00A88F]'
                        : isDark
                        ? 'hover:bg-[#0B2035] text-slate-300'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono text-[10px] font-bold text-[#00A88F] tabular-nums mt-0.5">
                        {policy.code}
                      </span>
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold leading-snug ${selected ? 'text-[#00A88F]' : headingText}`}>
                          {policy.title}
                        </div>
                        <div className={`font-mono text-[10px] mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          {policy.slug}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Policy Reader */}
          <article className={`lg:col-span-8 rounded-3xl p-6 sm:p-8 space-y-6 ${cardSurface}`}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#00A88F]">
                  <span>{activePolicy.code} / 20</span>
                  <span>&middot;</span>
                  <span>{activePolicy.slug}</span>
                  <span>&middot;</span>
                  <span>{activePolicy.category}</span>
                </div>
                <h2 className={`font-['Manrope'] text-xl sm:text-2xl font-bold tracking-tight ${headingText}`}>
                  {activePolicy.title}
                </h2>
                <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
                  {activePolicy.summary}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyLink(activePolicy)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#0B2035] hover:bg-[#102d49] text-slate-200'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00A88F]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Copy link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPolicy(activePolicy)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#0B2035] hover:bg-[#102d49] text-teal-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download copy</span>
                </button>
                {isAuthenticated && (
                  <button
                    type="button"
                    disabled={Boolean(ackedSlugs[activePolicy.slug])}
                    onClick={() => {
                      setAckedSlugs((prev) => ({ ...prev, [activePolicy.slug]: true }));
                      if (getSupabaseAccessToken()) {
                        void supabaseRecordPolicyAck(activePolicy.slug, activePolicy.version);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      ackedSlugs[activePolicy.slug]
                        ? 'bg-[#00A88F]/15 text-[#00A88F] cursor-default'
                        : 'bg-[#00A88F] hover:bg-[#008f7a] text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{ackedSlugs[activePolicy.slug] ? 'Acknowledged' : 'Acknowledge'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Metadata strip */}
            <div className={`rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] ${softSurface}`}>
              <div>
                <div className={mutedText}>Version</div>
                <div className={`font-mono font-semibold mt-0.5 ${headingText}`}>
                  {activePolicy.version}
                </div>
              </div>
              <div>
                <div className={mutedText}>Last Updated</div>
                <div className={`font-mono font-semibold mt-0.5 ${headingText}`}>
                  {activePolicy.lastUpdated}
                </div>
              </div>
              <div>
                <div className={mutedText}>Legal Basis</div>
                <div className={`font-semibold mt-0.5 ${headingText}`}>
                  {activePolicy.legalBasisSummary}
                </div>
              </div>
            </div>

            {/* Policy Sections */}
            <div className="space-y-5">
              {activePolicy.sections.map((section) => (
                <section key={section.heading} className="space-y-2.5">
                  <h3 className={`font-['Manrope'] text-sm sm:text-base font-bold ${headingText}`}>
                    {section.heading}
                  </h3>
                  {section.paragraphs.map((p, i) => (
                    <p key={i} className={`text-xs sm:text-[13px] leading-relaxed ${mutedText}`}>
                      {p}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="space-y-1.5 pt-1">
                      {section.bullets.map((b, i) => (
                        <li key={i} className={`flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed ${mutedText}`}>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-1" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Role Applicability Note */}
            <div className={`rounded-2xl p-4 space-y-1 ${softSurface}`}>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00A88F]">
                <Users className="w-3.5 h-3.5" />
                <span>Role Applicability</span>
              </div>
              <p className={`text-xs ${mutedText}`}>{activePolicy.roleNote}</p>
            </div>

            {/* Version History & Regulatory Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className={`rounded-2xl p-4 space-y-2 ${softSurface}`}>
                <h4 className={`text-xs font-bold flex items-center gap-1.5 ${headingText}`}>
                  <FileText className="w-3.5 h-3.5 text-[#00A88F]" />
                  <span>Version History</span>
                </h4>
                {activePolicy.versionHistory.map((v) => (
                  <div key={v.version} className="text-[11px] space-y-0.5">
                    <div className={`font-mono font-semibold ${headingText}`}>
                      {v.version} &middot; {v.date}
                    </div>
                    <p className={mutedText}>{v.summary}</p>
                  </div>
                ))}
              </div>
              <div className={`rounded-2xl p-4 space-y-2 ${softSurface}`}>
                <h4 className={`text-xs font-bold flex items-center gap-1.5 ${headingText}`}>
                  <Shield className="w-3.5 h-3.5 text-[#00A88F]" />
                  <span>Official Regulatory References</span>
                </h4>
                <ul className="space-y-1.5">
                  {activePolicy.references.map((ref) => (
                    <li key={ref.url}>
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#00A88F] hover:opacity-80"
                      >
                        <span className="underline underline-offset-2">{ref.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* SECTION 2: Public Trust & Transparency Centre */}
      {activeSection === 'trust' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`rounded-3xl p-5 space-y-3 ${cardSurface}`}>
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Data Categories
              </h3>
              <ul className="space-y-2">
                {TRUST_CENTRE_HIGHLIGHTS.categories.map((c) => (
                  <li key={c} className={`flex items-start gap-2 text-xs ${mutedText}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`rounded-3xl p-5 space-y-3 ${cardSurface}`}>
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Processing Purposes
              </h3>
              <ul className="space-y-2">
                {TRUST_CENTRE_HIGHLIGHTS.purposes.map((p) => (
                  <li key={p} className={`flex items-start gap-2 text-xs ${mutedText}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`rounded-3xl p-5 space-y-3 ${cardSurface}`}>
              <h3 className={`font-['Manrope'] text-sm font-bold ${headingText}`}>
                Authorized Recipients
              </h3>
              <ul className="space-y-2">
                {TRUST_CENTRE_HIGHLIGHTS.recipients.map((r) => (
                  <li key={r} className={`flex items-start gap-2 text-xs ${mutedText}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={`rounded-3xl p-6 space-y-4 ${cardSurface}`}>
            <h3 className={`font-['Manrope'] text-base font-bold ${headingText}`}>
              10 Core Security &amp; Governance Safeguards
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {SECURITY_CONTROLS_SUMMARY.map((item) => (
                <div key={item.title} className={`rounded-2xl p-4 space-y-1 ${softSurface}`}>
                  <div className={`text-xs font-bold ${headingText}`}>{item.title}</div>
                  <p className={`text-[11px] leading-relaxed ${mutedText}`}>{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 8 Role-Specific Privacy Controls Matrix */}
          <div className={`rounded-3xl p-6 space-y-4 ${cardSurface}`}>
            <div>
              <h3 className={`font-['Manrope'] text-base font-bold ${headingText}`}>
                Role-Specific Privacy Controls (8 Roles)
              </h3>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Each role accesses strictly its assigned clinical, operational, or governance scope.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ROLE_PRIVACY_CONTROLS.map((roleCtrl) => (
                <div key={roleCtrl.role} className={`rounded-2xl p-4 space-y-2 ${softSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${headingText}`}>{roleCtrl.label}</span>
                    <span className="font-mono text-[10px] text-[#00A88F] uppercase">
                      {roleCtrl.role}
                    </span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${mutedText}`}>{roleCtrl.accessScope}</p>
                  <div className={`text-[10px] ${mutedText}`}>
                    <strong className={headingText}>Safeguard:</strong> {roleCtrl.keySafeguard}
                  </div>
                  <div className={`text-[10px] ${mutedText}`}>
                    <strong className={headingText}>Restricted:</strong> {roleCtrl.restrictions.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: Consent Management & Patient Privacy Portal */}
      {activeSection === 'consent' && (
        <ConsentManagementEngine
          isAuthenticated={isAuthenticated}
          isDark={isDark}
          userId={userId}
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
        />
      )}

      {/* SECTION 4: Super Admin Governance Command */}
      {activeSection === 'command' && (
        <DataProtectionCommandView
          isSuperAdmin={isSuperAdmin}
          isDark={isDark}
          adminId={userId}
          adminName={userName}
        />
      )}
    </div>
  );
};
