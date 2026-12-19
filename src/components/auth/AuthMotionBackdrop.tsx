import React from 'react';
import { motion } from 'motion/react';
import { Activity, Shield, Radio, Lock, Database, Globe } from 'lucide-react';

interface AuthMotionBackdropProps {
  heartRate: number;
  mode: 'login' | 'register' | 'verify-email' | 'forgot-password' | 'help';
}

const MESH_NODES = [
  { id: 'nbo', x: 58, y: 42, label: 'Nairobi' },
  { id: 'los', x: 26, y: 50, label: 'Lagos' },
  { id: 'jnb', x: 54, y: 78, label: 'Johannesburg' },
  { id: 'kgl', x: 50, y: 53, label: 'Kigali' },
  { id: 'acc', x: 20, y: 52, label: 'Accra' },
  { id: 'add', x: 64, y: 34, label: 'Addis' },
];

const MESH_LINKS: Array<[number, number]> = [
  [0, 3],
  [0, 5],
  [0, 2],
  [1, 4],
  [1, 3],
  [3, 2],
  [3, 5],
];

const MODE_COPY: Record<AuthMotionBackdropProps['mode'], { title: string; subtitle: string }> = {
  login: {
    title: 'Unified clinical access across every care team',
    subtitle:
      'Sign in with role-verified credentials or platform biometrics to resume encrypted workflows across clinics, labs, pharmacies, and field units.',
  },
  register: {
    title: 'Enroll a verified !Health workspace account',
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
};

export const AuthMotionBackdrop: React.FC<AuthMotionBackdropProps> = ({ heartRate, mode }) => {
  const copy = MODE_COPY[mode];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#061523] p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(45, 212, 191, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(45, 212, 191, 0.25) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)',
        }}
      />

      {/* Ambient drifting gradient fields (compositor-only transforms) */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#00A88F]/20 blur-3xl"
        animate={{ x: [0, 32, 0], y: [0, 22, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
        animate={{ x: [0, -28, 0], y: [0, -24, 0], scale: [1, 1.06, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Top lockup */}
      <div className="relative z-10 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00A88F] to-[#046A5B] flex items-center justify-center font-['Manrope'] font-extrabold text-xs text-white tracking-tight">
              !H
            </span>
            <span className="font-['Manrope'] font-bold text-lg text-white tracking-tight">
              <span className="text-[#00A88F]">!</span>Health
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

      {/* Center Animated Clinical Visualization */}
      <div className="relative z-10 my-8 flex flex-col gap-5">
        {/* Orbital Mesh & Monogram Stage */}
        <div className="relative h-56 sm:h-60 rounded-2xl bg-[#040F1A]/90 border border-slate-800/90 overflow-hidden flex items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full opacity-90"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            {/* Outer gently rotating orbital ring */}
            <motion.circle
              cx="50"
              cy="50"
              r="38"
              fill="none"
              stroke="rgba(0,168,143,0.22)"
              strokeWidth="0.4"
              strokeDasharray="4 6"
              style={{ originX: '50px', originY: '50px' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
            />
            <motion.circle
              cx="50"
              cy="50"
              r="28"
              fill="none"
              stroke="rgba(56,189,248,0.18)"
              strokeWidth="0.35"
              strokeDasharray="2 4"
              style={{ originX: '50px', originY: '50px' }}
              animate={{ rotate: -360 }}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            />

            {/* Animated network mesh arcs */}
            {MESH_LINKS.map(([aIdx, bIdx], i) => {
              const a = MESH_NODES[aIdx];
              const b = MESH_NODES[bIdx];
              return (
                <g key={i}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(45,212,191,0.24)"
                    strokeWidth="0.35"
                  />
                  <motion.line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(45,212,191,0.85)"
                    strokeWidth="0.55"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: [0, 1, 0], opacity: [0, 0.9, 0] }}
                    transition={{
                      duration: 3.4,
                      delay: i * 0.45,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                </g>
              );
            })}

            {/* Mesh nodes */}
            {MESH_NODES.map((node, idx) => (
              <g key={node.id}>
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r="2.4"
                  fill="none"
                  stroke="#00A88F"
                  strokeWidth="0.35"
                  initial={{ scale: 0.8, opacity: 0.65 }}
                  animate={{ scale: [0.9, 1.9, 0.9], opacity: [0.65, 0, 0.65] }}
                  style={{ originX: `${node.x}px`, originY: `${node.y}px` }}
                  transition={{
                    duration: 3.2,
                    delay: idx * 0.5,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                />
                <circle cx={node.x} cy={node.y} r="1.2" fill="#2DD4BF" />
                <text
                  x={node.x + 2.4}
                  y={node.y + 0.9}
                  fontSize="2.7"
                  fill="rgba(203,213,225,0.72)"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>

          {/* Center geometric !H emblem */}
          <motion.div
            className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00A88F] to-[#046A5B] shadow-2xl shadow-teal-500/30 flex items-center justify-center border border-teal-300/30"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="font-['Manrope'] font-extrabold text-xl text-white tracking-tight">
              !H
            </span>
          </motion.div>
        </div>

        {/* Continuous animated ECG waveform card */}
        <div className="rounded-xl bg-[#040F1A]/90 border border-slate-800/90 px-4 py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="flex items-center gap-2 font-medium text-teal-300">
              <Activity className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Clinical Rhythm Monitor</span>
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-200 font-semibold">
              {heartRate} BPM
            </span>
          </div>

          <div className="relative h-10 w-full overflow-hidden">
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
      <div className="relative z-10 pt-5 border-t border-slate-800/80 grid grid-cols-3 gap-4 text-[11px] text-slate-400">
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
          <span className="leading-snug">WebAuthn ready</span>
        </div>
      </div>
    </div>
  );
};
