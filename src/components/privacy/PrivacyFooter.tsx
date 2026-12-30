import React, { useState } from 'react';
import { Shield, ChevronDown, ChevronUp } from 'lucide-react';
import { PRIVACY_POLICY_PAGES } from '../../data/privacyFrameworkData';

export type PrivacyCentreSection = 'directory' | 'trust' | 'consent' | 'command';

interface PrivacyFooterProps {
  variant: 'auth' | 'app';
  onOpenPrivacy: (slug?: string, section?: PrivacyCentreSection) => void;
}

const FOOTER_COLUMNS: Array<{
  heading: string;
  links: Array<{ label: string; slug?: string; section?: PrivacyCentreSection }>;
}> = [
  {
    heading: 'Privacy',
    links: [
      { label: 'Privacy Policy', slug: '/privacy-policy', section: 'directory' },
      { label: 'Data Protection Policy', slug: '/data-protection', section: 'directory' },
      { label: 'Patient & Data Rights', slug: '/data-subject-rights', section: 'directory' },
      { label: 'Informed Consent', slug: '/consent-management', section: 'consent' },
      { label: 'Cookies & Tracking', slug: '/cookies', section: 'directory' },
    ],
  },
  {
    heading: 'Security',
    links: [
      { label: 'Data Security & Encryption', slug: '/data-security', section: 'directory' },
      { label: 'Biometric Data Protection', slug: '/biometric-privacy', section: 'directory' },
      { label: 'Data Breach & Incidents', slug: '/security-incidents', section: 'directory' },
      { label: 'Health Records Confidentiality', slug: '/health-records-privacy', section: 'directory' },
      { label: 'Cross-Border Transfers', slug: '/international-data-transfers', section: 'directory' },
    ],
  },
  {
    heading: 'Governance',
    links: [
      { label: 'Trust & Transparency Centre', section: 'trust' },
      { label: 'AI Ethics & Governance', slug: '/ai-governance', section: 'directory' },
      { label: 'Research & Anonymization', slug: '/research-privacy', section: 'directory' },
      { label: 'Third-Party & Operators', slug: '/third-party-privacy', section: 'directory' },
      { label: 'Children & Family Data', slug: '/children-family-privacy', section: 'directory' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'PAIA Manual', slug: '/paia-manual', section: 'directory' },
      { label: 'Complaints & Requests', slug: '/privacy-requests', section: 'directory' },
      { label: 'Data Collection & Processing', slug: '/data-processing', section: 'directory' },
      { label: 'Data Sharing & Disclosure', slug: '/data-sharing', section: 'directory' },
      { label: 'Data Retention & Disposal', slug: '/data-retention', section: 'directory' },
      { label: 'Acceptable Use', slug: '/acceptable-use', section: 'directory' },
    ],
  },
];

export const PrivacyFooter: React.FC<PrivacyFooterProps> = ({ variant, onOpenPrivacy }) => {
  const [showAllDirectory, setShowAllDirectory] = useState(false);

  const isDark = variant === 'auth';

  return (
    <footer
      className={
        isDark
          ? 'w-full bg-[#030910]/90 text-slate-400 px-6 sm:px-10 lg:px-12 py-10 mt-auto'
          : 'w-full bg-[#EEF2F6] text-slate-600 px-6 sm:px-8 lg:px-10 py-10 mt-10'
      }
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand summary */}
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-2">
              <span
                className={`font-['Manrope'] font-bold text-lg tracking-tight ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                <span className="text-[#00A88F]">!</span>health
              </span>
            </div>
            <p className={`text-xs leading-relaxed max-w-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Privacy &amp; Data Governance Centre aligned with South Africa&apos;s POPIA, PAIA,
              National Health Act 61 of 2003, and applicable GDPR standards.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenPrivacy(undefined, 'directory')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? 'text-teal-300 hover:text-teal-200'
                    : 'text-[#008f7a] hover:text-[#007362]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Open Privacy Centre</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAllDirectory((prev) => !prev)}
                className={`inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>All 20 Policies</span>
                {showAllDirectory ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* 4 Structured Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="space-y-2.5">
                <h3
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {col.heading}
                </h3>
                <ul className="space-y-1.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => onOpenPrivacy(link.slug, link.section)}
                        className={`text-left text-[11px] leading-snug transition-colors cursor-pointer ${
                          isDark
                            ? 'text-slate-400 hover:text-teal-300'
                            : 'text-slate-600 hover:text-[#008f7a]'
                        }`}
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Optional expandable compact grid of all 20 pages */}
        {showAllDirectory && (
          <div
            className={`rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${
              isDark ? 'bg-[#071625]' : 'bg-white'
            }`}
          >
            {PRIVACY_POLICY_PAGES.map((page) => (
              <button
                key={page.slug}
                type="button"
                onClick={() => onOpenPrivacy(page.slug, 'directory')}
                className={`text-left rounded-xl px-3 py-2 transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#0D2236]' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#00A88F] tabular-nums">
                    {page.code}
                  </span>
                  <span
                    className={`text-xs font-medium truncate ${
                      isDark ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {page.title}
                  </span>
                </div>
                <div
                  className={`font-mono text-[10px] mt-0.5 ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {page.slug}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Legal bottom bar */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] pt-2 ${
            isDark ? 'text-slate-500' : 'text-slate-500'
          }`}
        >
          <span>&copy; 2026 !health &middot; Privacy-first design</span>
          <span>
            Draft governance templates pending review by a South African privacy lawyer and appointed Information Officer.
          </span>
        </div>
      </div>
    </footer>
  );
};
