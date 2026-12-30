import React from 'react';
import { motion } from 'motion/react';
import { Activity, Shield, Lock, Database, Globe } from 'lucide-react';
import { useIsMobileOrTablet } from '../../utils/device';

interface AuthMotionBackdropProps {
  heartRate: number;
  mode: 'login' | 'register' | 'verify-email' | 'forgot-password' | 'help' | 'privacy';
}

const MODE_COPY: Record<AuthMotionBackdropProps['mode'], { title: string; subtitle: string }> = {
  login: {
    title: 'Unified clinical access across every care team',
    subtitle:
      'Sign in with role-verified credentials to resume encrypted workflows across clinics, labs, pharmacies, and field units.',
  },
  register: {
    title: 'Enroll a verified !health workspace account',
    subtitle:
      'Every clinical role receives tailored tools, offline-first record queuing, and cryptographic email identity confirmation.',
  },
  'verify-email': {
    title: 'Confirm your identity before entering patient care',
    subtitle:
      'A one-time 6-digit verification code links your professional email to your role permissions and local vault.',
  },
  'forgot-password': {
    title: 'Secure self-service credential recovery',
    subtitle:
      'Verify ownership with a single-use recovery code and establish a stronger passphrase without losing local workspace state.',
  },
  help: {
    title: 'Platform guide, onboarding, and answers',
    subtitle:
      'Explore core clinical capabilities, role boundaries, offline synchronization, and security standards before signing in.',
  },
  privacy: {
    title: 'Privacy & Data Governance Centre',
    subtitle:
      'Review our POPIA, PAIA, National Health Act, and GDPR-aligned framework, consent controls, and patient data rights.',
  },
};

export const AuthMotionBackdrop: React.FC<AuthMotionBackdropProps> = ({ heartRate, mode }) => {
  const copy = MODE_COPY[mode];
  const isMobileOrTablet = useIsMobileOrTablet();

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#061523] p-8 sm:p-11 lg:p-12 flex flex-col justify-between">
      {/* Top lockup */}
      <div className="relative z-10 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center whitespace-nowrap shrink-0">
            <span className="font-['Manrope'] font-bold text-xl text-white tracking-tight">
              <span className="text-[#00A88F]">!</span>health
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-300/90">
            <Globe className="w-3.5 h-3.5 text-[#00A88F]" />
            <span>Regional Clinical Network</span>
          </div>
        </div>

        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-3"
        >
          <h1 className="font-['Manrope'] text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-tight text-white leading-[1.18] [text-wrap:balance]">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
            {copy.subtitle}
          </p>
        </motion.div>
      </div>

      {/* Clinical Rhythm Monitor */}
      <div className="relative z-10 my-10">
        <div className="rounded-2xl bg-[#040E18] px-5 py-4">
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="flex items-center gap-2 font-medium text-teal-300">
              <Activity className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Clinical Rhythm Monitor</span>
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-200 font-semibold">
              {heartRate} BPM
            </span>
          </div>

          <div className="relative h-12 w-full overflow-hidden">
            <svg viewBox="0 0 420 56" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
              {/* Subtle reference baseline */}
              <line x1="0" y1="30" x2="420" y2="30" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              {/* Dim base trace */}
              <path
                d="M 0,30 L 40,30 L 50,27 L 56,30 L 72,30 L 78,10 L 86,50 L 95,6 L 103,35 L 112,30 L 145,30 L 158,23 L 172,30 L 220,30 L 230,27 L 236,30 L 252,30 L 258,10 L 266,50 L 275,6 L 283,35 L 292,30 L 325,30 L 338,23 L 352,30 L 420,30"
                fill="none"
                stroke="rgba(0,168,143,0.22)"
                strokeWidth="1.5"
              />
              {/* Animated luminous drawing trace */}
              <motion.path
                d="M 0,30 L 40,30 L 50,27 L 56,30 L 72,30 L 78,10 L 86,50 L 95,6 L 103,35 L 112,30 L 145,30 L 158,23 L 172,30 L 220,30 L 230,27 L 236,30 L 252,30 L 258,10 L 266,50 L 275,6 L 283,35 L 292,30 L 325,30 L 338,23 L 352,30 L 420,30"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0.25, pathOffset: 0 }}
                animate={{ pathOffset: [0, 1] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Trust & Standards Row */}
      <div className="relative z-10 pt-5 grid grid-cols-3 gap-4 text-[11px] text-slate-400">
        <div className="flex items-start gap-2">
          <Shield className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
          <span className="leading-snug">Role-scoped access</span>
        </div>
        <div className="flex items-start gap-2">
          <Database className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
          <span className="leading-snug">SHA-256 sync receipts</span>
        </div>
        <div className="flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 text-[#00A88F] shrink-0 mt-0.5" />
          <span className="leading-snug">
            {isMobileOrTablet ? 'Mobile biometrics' : 'Encrypted sessions'}
          </span>
        </div>
      </div>
    </div>
  );
};
