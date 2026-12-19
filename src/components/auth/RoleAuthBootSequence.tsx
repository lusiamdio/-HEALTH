import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface RoleAuthBootSequenceProps {
  onComplete: () => void;
}

const INIT_STAGES = [
  'Initializing Sovereign Health Vault',
  'Synchronizing 8 role environments',
  'Checking cryptographic session guard',
  'Ready for role verification',
];

export const RoleAuthBootSequence: React.FC<RoleAuthBootSequenceProps> = ({ onComplete }) => {
  const [stageIndex, setStageIndex] = useState(0);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setStageIndex(1);
      setProgress(42);
    }, 340);
    const t2 = window.setTimeout(() => {
      setStageIndex(2);
      setProgress(74);
    }, 740);
    const t3 = window.setTimeout(() => {
      setStageIndex(3);
      setProgress(100);
    }, 1120);
    const t4 = window.setTimeout(() => {
      onComplete();
    }, 1480);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <motion.div
      key="boot-sequence"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#030B14] flex flex-col items-center justify-center overflow-hidden p-6"
    >
      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(20,184,166,0.20),transparent_55%),radial-gradient(circle_at_20%_80%,rgba(14,165,233,0.12),transparent_45%),radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.12),transparent_45%)]"
      />

      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(94, 234, 212, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(94, 234, 212, 0.25) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(circle at 50% 50%, #000 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 20%, transparent 72%)',
        }}
      />

      {/* Floating ambient particles */}
      {[
        { x: '18%', y: '24%', d: 0 },
        { x: '78%', y: '28%', d: 0.4 },
        { x: '26%', y: '72%', d: 0.7 },
        { x: '74%', y: '68%', d: 0.2 },
        { x: '50%', y: '18%', d: 0.5 },
        { x: '84%', y: '48%', d: 0.9 },
      ].map((p, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full bg-teal-300/60 absolute"
          style={{ left: p.x, top: p.y }}
          animate={{ y: [-12, 12, -12], opacity: [0.25, 0.9, 0.25] }}
          transition={{ duration: 3.4, delay: p.d, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full space-y-7">
        {/* Animated Emblem + Molecular Orbital Rings */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          <motion.svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(45,212,191,0.32)"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            <circle cx="60" cy="6" r="3" fill="#2DD4BF" />
            <circle cx="114" cy="60" r="2.2" fill="#38BDF8" />
          </motion.svg>
          <motion.svg
            viewBox="0 0 120 120"
            className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
            animate={{ rotate: -360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          >
            <ellipse
              cx="60"
              cy="60"
              rx="48"
              ry="24"
              fill="none"
              stroke="rgba(167,139,250,0.28)"
              strokeWidth="1"
            />
            <circle cx="12" cy="60" r="2.4" fill="#A78BFA" />
          </motion.svg>

          <motion.div
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00A88F] via-[#0D9488] to-[#045E52] border border-teal-300/40 shadow-[0_0_40px_rgba(20,184,166,0.45)] flex items-center justify-center font-['Manrope'] font-extrabold text-xl text-white tracking-tight"
          >
            !H
          </motion.div>
        </div>

        {/* Brand reveal */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-1.5"
        >
          <h1 className="font-['Manrope'] font-bold text-2xl sm:text-3xl tracking-tight text-white">
            <span className="text-[#14B8A6]">!</span>Health
          </h1>
          <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-teal-200/75">
            Sovereign Health Vault
          </p>
        </motion.div>

        {/* Animated heartbeat waveform */}
        <svg viewBox="0 0 260 40" className="w-60 h-10 overflow-visible">
          <path
            d="M 0 20 L 65 20 L 78 20 L 88 8 L 98 32 L 108 14 L 118 20 L 145 20 L 158 20 L 168 12 L 176 28 L 186 20 L 260 20"
            fill="none"
            stroke="rgba(45,212,191,0.18)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <motion.path
            d="M 0 20 L 65 20 L 78 20 L 88 8 L 98 32 L 108 14 L 118 20 L 145 20 L 158 20 L 168 12 L 176 28 L 186 20 L 260 20"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.25, ease: 'easeInOut' }}
          />
        </svg>

        {/* Progressive bar + caption */}
        <div className="w-full space-y-2.5">
          <div className="w-full h-1 bg-slate-800/90 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#14B8A6] via-sky-400 to-violet-400"
              initial={{ width: '0%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="text-[11px] font-mono text-slate-400 h-4">{INIT_STAGES[stageIndex]}</p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="text-[11px] font-medium text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
        >
          Skip intro
        </button>
      </div>
    </motion.div>
  );
};
