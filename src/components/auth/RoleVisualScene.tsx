import React from 'react';
import { motion } from 'motion/react';
import type { UserRole } from '../../types';

interface RoleVisualSceneProps {
  role: UserRole;
  compact?: boolean;
}

// Accurate stylized African continent SVG outline path (viewBox 0 0 220 220)
const AFRICA_OUTLINE =
  'M84,24 L118,22 L138,34 L148,54 L168,72 L182,88 L174,112 L162,130 L152,158 L138,184 L124,198 L108,194 L98,170 L94,142 L82,118 L58,108 L40,94 L38,68 L54,46 L68,32 Z';

const DNA_RUNGS = Array.from({ length: 12 }, (_, i) => i);

const PatientScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    {/* Concentric soft teal breathing glow */}
    <motion.div
      aria-hidden="true"
      className="absolute rounded-full bg-teal-400/20 blur-2xl"
      style={{ width: compact ? 84 : 210, height: compact ? 84 : 210 }}
      animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.4, 0.78, 0.4] }}
      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    />

    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[340px]">
      {/* Orbiting soft blue ring */}
      <motion.circle
        cx="130"
        cy="104"
        r="70"
        fill="none"
        stroke="rgba(125,211,252,0.22)"
        strokeWidth="1"
        strokeDasharray="6 8"
        animate={{ rotate: 360 }}
        style={{ transformOrigin: '130px 104px' }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      />
      <motion.circle
        cx="130"
        cy="104"
        r="52"
        fill="none"
        stroke="rgba(20,184,166,0.35)"
        strokeWidth="1.2"
        animate={{ scale: [1, 1.09, 1], opacity: [0.6, 0.25, 0.6] }}
        style={{ transformOrigin: '130px 104px' }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Sculpted translucent heart emblem */}
      <motion.g
        style={{ transformOrigin: '130px 104px' }}
        animate={{ scale: [1, 1.06, 1, 1.03, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M130 144 C130 144 82 114 82 82 C82 65 95 54 111 54 C121 54 127 60 130 66 C133 60 139 54 149 54 C165 54 178 65 178 82 C178 114 130 144 130 144 Z"
          fill="url(#heartGrad)"
          stroke="rgba(125,211,252,0.65)"
          strokeWidth="1.5"
        />
        <path
          d="M110 72 C102 72 96 78 96 86"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Live ECG heartbeat sweep across lower plane */}
      <path
        d="M 18 176 L 78 176 L 92 176 L 102 154 L 114 196 L 126 164 L 138 176 L 180 176 L 192 166 L 204 184 L 214 176 L 242 176"
        fill="none"
        stroke="rgba(20,184,166,0.22)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <motion.path
        d="M 18 176 L 78 176 L 92 176 L 102 154 L 114 196 L 126 164 L 138 176 L 180 176 L 192 166 L 204 184 L 214 176 L 242 176"
        fill="none"
        stroke="#5EEAD4"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0.15, pathOffset: 0 }}
        animate={{ pathOffset: [0, 1] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
      />

      <defs>
        <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(45,212,191,0.55)" />
          <stop offset="100%" stopColor="rgba(56,189,248,0.28)" />
        </linearGradient>
      </defs>
    </svg>

    {/* Floating translucent health cards (full stage only) */}
    {!compact && (
      <>
        <motion.div
          animate={{ y: [-6, 6, -6] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-6 left-4 px-3 py-2 rounded-xl bg-white/[0.06] backdrop-blur-md border border-teal-300/25 text-left"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-teal-200/80">
            Resting HR
          </div>
          <div className="text-sm font-bold text-white font-mono tabular-nums">72 BPM</div>
        </motion.div>
        <motion.div
          animate={{ y: [6, -6, 6] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-14 right-4 px-3 py-2 rounded-xl bg-white/[0.06] backdrop-blur-md border border-sky-300/25 text-left"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-sky-200/80">
            Care Wallet
          </div>
          <div className="text-sm font-bold text-white font-mono tabular-nums">Verified</div>
        </motion.div>
      </>
    )}
  </div>
);

const DoctorScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[340px]">
      {/* Diagnostic circular coordinate frame */}
      <circle cx="130" cy="110" r="82" fill="none" stroke="rgba(14,165,233,0.18)" strokeWidth="1" />
      <circle
        cx="130"
        cy="110"
        r="68"
        fill="none"
        stroke="rgba(34,211,238,0.22)"
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      <line x1="36" y1="110" x2="224" y2="110" stroke="rgba(56,189,248,0.15)" strokeWidth="1" />
      <line x1="130" y1="20" x2="130" y2="200" stroke="rgba(56,189,248,0.15)" strokeWidth="1" />

      {/* Holographic torso/anatomy wireframe */}
      <g stroke="#38BDF8" strokeOpacity="0.72" fill="rgba(14,165,233,0.08)" strokeWidth="1.4">
        <circle cx="130" cy="54" r="18" />
        <path d="M98 112 C98 86 112 78 130 78 C148 78 162 86 162 112 L156 178 L104 178 Z" />
        {/* Rib/spine wireframe */}
        <line x1="130" y1="78" x2="130" y2="174" strokeDasharray="4 3" stroke="#67E8F9" />
        <path d="M108 104 Q130 112 152 104" fill="none" strokeOpacity="0.55" />
        <path d="M106 122 Q130 130 154 122" fill="none" strokeOpacity="0.55" />
        <path d="M108 140 Q130 148 152 140" fill="none" strokeOpacity="0.45" />
        {/* Lung holographic ellipses */}
        <ellipse cx="117" cy="118" rx="9" ry="18" fill="rgba(34,211,238,0.14)" stroke="#67E8F9" />
        <ellipse cx="143" cy="118" rx="9" ry="18" fill="rgba(34,211,238,0.14)" stroke="#67E8F9" />
      </g>

      {/* Diagnostic targeting nodes */}
      {[
        { cx: 130, cy: 54 },
        { cx: 117, cy: 118 },
        { cx: 143, cy: 118 },
      ].map((pt, i) => (
        <motion.circle
          key={i}
          cx={pt.cx}
          cy={pt.cy}
          r="3.2"
          fill="#22D3EE"
          animate={{ scale: [1, 1.9, 1], opacity: [0.95, 0.35, 0.95] }}
          style={{ transformOrigin: `${pt.cx}px ${pt.cy}px` }}
          transition={{ duration: 2.2, delay: i * 0.45, repeat: Infinity }}
        />
      ))}

      {/* Sweeping vertical diagnostic scanner bar */}
      <motion.g
        animate={{ y: [-62, 68, -62] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <line
          x1="54"
          y1="108"
          x2="206"
          y2="108"
          stroke="#22D3EE"
          strokeWidth="2"
          strokeOpacity="0.9"
        />
        <rect x="54" y="108" width="152" height="16" fill="url(#scanBeamBlue)" />
      </motion.g>

      <defs>
        <linearGradient id="scanBeamBlue" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(34,211,238,0.34)" />
          <stop offset="100%" stopColor="rgba(34,211,238,0)" />
        </linearGradient>
      </defs>
    </svg>

    {!compact && (
      <motion.div
        animate={{ opacity: [0.65, 1, 0.65] }}
        transition={{ duration: 2.6, repeat: Infinity }}
        className="absolute top-6 right-4 px-3 py-1.5 rounded-xl bg-sky-950/60 backdrop-blur-md border border-sky-400/30 text-[10px] font-mono text-cyan-200"
      >
        IMAGING SCAN · L3
      </motion.div>
    )}
  </div>
);

const ChwScene: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const markers = [
    { x: 112, y: 84, label: 'Kibera' },
    { x: 132, y: 66, label: 'Turkana' },
    { x: 100, y: 126, label: 'Kigali' },
    { x: 70, y: 92, label: 'Lagos' },
  ];
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 220 220" className="relative z-10 w-full h-full max-w-[320px]">
        {/* Topographic radar arcs */}
        <circle cx="112" cy="108" r="88" fill="none" stroke="rgba(34,197,94,0.12)" strokeWidth="1" />
        <circle
          cx="112"
          cy="108"
          r="62"
          fill="none"
          stroke="rgba(245,158,11,0.16)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Stylized African terrain outline */}
        <path
          d={AFRICA_OUTLINE}
          fill="rgba(34,197,94,0.12)"
          stroke="rgba(74,222,128,0.55)"
          strokeWidth="1.5"
        />

        {/* Animated offline mesh links */}
        {[
          [0, 1],
          [0, 2],
          [0, 3],
          [2, 3],
        ].map(([a, b], i) => (
          <motion.line
            key={i}
            x1={markers[a].x}
            y1={markers[a].y}
            x2={markers[b].x}
            y2={markers[b].y}
            stroke="#FBBF24"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            strokeOpacity="0.65"
            animate={{ strokeDashoffset: [0, -16] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          />
        ))}

        {/* Pulsing GPS markers */}
        {markers.map((m, i) => (
          <g key={m.label}>
            <motion.circle
              cx={m.x}
              cy={m.y}
              r="6"
              fill="none"
              stroke={i === 1 ? '#F59E0B' : '#4ADE80'}
              strokeWidth="1.2"
              animate={{ scale: [1, 2.5], opacity: [0.85, 0] }}
              style={{ transformOrigin: `${m.x}px ${m.y}px` }}
              transition={{ duration: 2.4, delay: i * 0.5, repeat: Infinity, ease: 'easeOut' }}
            />
            <circle cx={m.x} cy={m.y} r="3.6" fill={i === 1 ? '#F59E0B' : '#4ADE80'} />
          </g>
        ))}
      </svg>

      {!compact && (
        <div className="absolute bottom-8 left-4 px-3 py-2 rounded-xl bg-emerald-950/70 backdrop-blur-md border border-amber-400/30 text-[10px] font-mono text-amber-200">
          GPS MESH · OFFLINE QUEUE
        </div>
      )}
    </div>
  );
};

const PharmacistScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[340px]">
      {/* Cold-chain chamber glass outline */}
      <rect
        x="68"
        y="30"
        width="124"
        height="156"
        rx="18"
        fill="rgba(16,185,129,0.06)"
        stroke="rgba(103,232,249,0.35)"
        strokeWidth="1.5"
      />
      <rect
        x="80"
        y="42"
        width="100"
        height="132"
        rx="12"
        fill="rgba(4,47,46,0.32)"
        stroke="rgba(52,211,153,0.22)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Rotating vaccine vial & capsule silhouette */}
      <motion.g
        style={{ transformOrigin: '130px 108px' }}
        animate={{ rotate: [-6, 6, -6], y: [-4, 4, -4] }}
        transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="116" y="64" width="28" height="10" rx="3" fill="#67E8F9" fillOpacity="0.7" />
        <rect
          x="108"
          y="74"
          width="44"
          height="72"
          rx="10"
          fill="rgba(16,185,129,0.22)"
          stroke="#6EE7B7"
          strokeWidth="1.6"
        />
        {/* Fluid meniscus */}
        <path
          d="M110 112 Q130 106 150 112 L150 138 Q130 144 110 138 Z"
          fill="rgba(16,185,129,0.5)"
        />
        {/* Label & barcode lines */}
        <rect x="114" y="88" width="32" height="16" rx="2" fill="rgba(255,255,255,0.85)" />
        <g stroke="#064E3B" strokeWidth="1.3">
          <line x1="119" y1="91" x2="119" y2="101" />
          <line x1="123" y1="91" x2="123" y2="101" />
          <line x1="126" y1="91" x2="126" y2="101" />
          <line x1="131" y1="91" x2="131" y2="101" />
          <line x1="135" y1="91" x2="135" y2="101" />
          <line x1="140" y1="91" x2="140" y2="101" />
        </g>
      </motion.g>

      {/* Laser barcode scanner sweep */}
      <motion.line
        x1="78"
        x2="182"
        y1="96"
        y2="96"
        stroke="#67E8F9"
        strokeWidth="2"
        animate={{ y: [-24, 34, -24] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>

    {!compact && (
      <div className="absolute top-6 right-4 px-3 py-2 rounded-xl bg-emerald-950/75 backdrop-blur-md border border-cyan-300/30 text-left">
        <div className="text-[10px] font-mono text-cyan-200/80 uppercase">Cold Chain</div>
        <div className="text-sm font-bold text-white font-mono tabular-nums">4.2°C OK</div>
      </div>
    )}
  </div>
);

const LabScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[340px]">
      {/* Rotating 3D double helix rungs */}
      {DNA_RUNGS.map((i) => {
        const y = 26 + i * 15;
        const phase = i * 0.55;
        return (
          <g key={i}>
            <motion.line
              x1="130"
              y1={y}
              x2="130"
              y2={y}
              stroke="rgba(167,139,250,0.45)"
              strokeWidth="1.5"
              animate={{
                x1: [
                  130 - Math.sin(phase) * 32,
                  130 - Math.sin(phase + Math.PI) * 32,
                  130 - Math.sin(phase) * 32,
                ],
                x2: [
                  130 + Math.sin(phase) * 32,
                  130 + Math.sin(phase + Math.PI) * 32,
                  130 + Math.sin(phase) * 32,
                ],
              }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.circle
              cy={y}
              r="4.2"
              fill="#8B5CF6"
              animate={{
                cx: [
                  130 - Math.sin(phase) * 32,
                  130 - Math.sin(phase + Math.PI) * 32,
                  130 - Math.sin(phase) * 32,
                ],
                opacity: [0.55, 1, 0.55],
              }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.circle
              cy={y}
              r="4.2"
              fill="#22D3EE"
              animate={{
                cx: [
                  130 + Math.sin(phase) * 32,
                  130 + Math.sin(phase + Math.PI) * 32,
                  130 + Math.sin(phase) * 32,
                ],
                opacity: [1, 0.55, 1],
              }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        );
      })}
    </svg>

    {!compact && (
      <div className="absolute bottom-8 right-4 px-3 py-2 rounded-xl bg-violet-950/70 backdrop-blur-md border border-violet-400/35 text-[10px] font-mono text-violet-200">
        PCR ASSAY · ACCESSION V2
      </div>
    )}
  </div>
);

const GovernmentScene: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const hotspots = [
    { x: 112, y: 88, color: '#F43F5E', r: 10 },
    { x: 72, y: 90, color: '#F43F5E', r: 8 },
    { x: 132, y: 62, color: '#06B6D4', r: 7 },
    { x: 114, y: 150, color: '#FB7185', r: 9 },
  ];
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 220 220" className="relative z-10 w-full h-full max-w-[330px]">
        {/* Command crosshair rings */}
        <circle cx="112" cy="108" r="90" fill="none" stroke="rgba(6,182,212,0.16)" strokeWidth="1" />
        <motion.circle
          cx="112"
          cy="108"
          r="76"
          fill="none"
          stroke="rgba(244,63,94,0.22)"
          strokeWidth="1"
          strokeDasharray="10 6"
          animate={{ rotate: 360 }}
          style={{ transformOrigin: '112px 108px' }}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        />

        {/* African continental intelligence map */}
        <path
          d={AFRICA_OUTLINE}
          fill="rgba(6,182,212,0.08)"
          stroke="rgba(34,211,238,0.65)"
          strokeWidth="1.5"
        />

        {/* Data convergence streams */}
        {hotspots.map((h, i) => (
          <motion.path
            key={i}
            d={`M ${h.x} ${h.y} Q 112 108 112 108`}
            fill="none"
            stroke={h.color}
            strokeWidth="1.1"
            strokeOpacity="0.45"
            strokeDasharray="3 4"
            animate={{ strokeDashoffset: [0, -14] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        ))}

        {/* Epidemiological heatmap rings */}
        {hotspots.map((h, i) => (
          <g key={i}>
            <circle cx={h.x} cy={h.y} r={h.r} fill={h.color} fillOpacity="0.22" />
            <motion.circle
              cx={h.x}
              cy={h.y}
              r={h.r}
              fill="none"
              stroke={h.color}
              strokeWidth="1.4"
              animate={{ scale: [1, 2.2], opacity: [0.85, 0] }}
              style={{ transformOrigin: `${h.x}px ${h.y}px` }}
              transition={{ duration: 2.3, delay: i * 0.45, repeat: Infinity, ease: 'easeOut' }}
            />
            <circle cx={h.x} cy={h.y} r="3.4" fill={h.color} />
          </g>
        ))}
      </svg>

      {!compact && (
        <div className="absolute top-6 left-4 px-3 py-1.5 rounded-xl bg-rose-950/60 backdrop-blur-md border border-rose-400/35 text-[10px] font-mono text-rose-200">
          DEMO TELEMETRY · SURVEILLANCE
        </div>
      )}
    </div>
  );
};

const AdminScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[330px]">
      {/* Nested counter-rotating security geometry */}
      <motion.g
        style={{ transformOrigin: '130px 110px' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      >
        <polygon
          points="130,30 200,70 200,150 130,190 60,150 60,70"
          fill="none"
          stroke="rgba(245,158,11,0.42)"
          strokeWidth="1.3"
        />
      </motion.g>
      <motion.g
        style={{ transformOrigin: '130px 110px' }}
        animate={{ rotate: -360 }}
        transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
      >
        <polygon
          points="130,48 184,110 130,172 76,110"
          fill="rgba(168,85,247,0.08)"
          stroke="rgba(192,132,252,0.52)"
          strokeWidth="1.3"
        />
      </motion.g>
      <circle
        cx="130"
        cy="110"
        r="46"
        fill="none"
        stroke="rgba(226,232,240,0.28)"
        strokeWidth="1"
        strokeDasharray="4 6"
      />
      {/* Central platinum/gold sovereign emblem */}
      <motion.circle
        cx="130"
        cy="110"
        r="20"
        fill="rgba(245,158,11,0.18)"
        stroke="#FBBF24"
        strokeWidth="2"
        animate={{ scale: [1, 1.08, 1] }}
        style={{ transformOrigin: '130px 110px' }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <circle cx="130" cy="110" r="6" fill="#FDE68A" />
    </svg>

    {!compact && (
      <div className="absolute bottom-8 left-4 px-3 py-1.5 rounded-xl bg-amber-950/60 backdrop-blur-md border border-amber-400/35 text-[10px] font-mono text-amber-200">
        L5 GOVERNANCE · AUDITED RBAC
      </div>
    )}
  </div>
);

const ResearcherScene: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full max-w-[340px]">
      {/* Isometric rotating 3D data cube */}
      <motion.g
        style={{ transformOrigin: '130px 96px' }}
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
      >
        <polygon
          points="130,44 176,70 176,122 130,148 84,122 84,70"
          fill="rgba(167,139,250,0.10)"
          stroke="#A78BFA"
          strokeWidth="1.5"
        />
        <line x1="130" y1="44" x2="130" y2="96" stroke="#2DD4BF" strokeWidth="1.2" />
        <line x1="84" y1="70" x2="130" y2="96" stroke="#2DD4BF" strokeWidth="1.2" />
        <line x1="176" y1="70" x2="130" y2="96" stroke="#2DD4BF" strokeWidth="1.2" />
        <line x1="130" y1="96" x2="130" y2="148" stroke="#A78BFA" strokeWidth="1.2" strokeDasharray="3 3" />
      </motion.g>

      {/* Differential privacy bell curve along base */}
      <motion.path
        d="M 28 186 C 68 186 86 144 130 144 C 174 144 192 186 232 186"
        fill="rgba(45,212,191,0.12)"
        stroke="#2DD4BF"
        strokeWidth="2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: [0, 1, 1] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Cohort scatter dots */}
      {[
        [52, 166],
        [76, 152],
        [104, 174],
        [156, 160],
        [188, 170],
        [208, 154],
      ].map(([cx, cy], i) => (
        <motion.circle
          key={i}
          cx={cx}
          cy={cy}
          r="2.8"
          fill="#C4B5FD"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2.2, delay: i * 0.25, repeat: Infinity }}
        />
      ))}
    </svg>

    {!compact && (
      <div className="absolute top-6 right-4 px-3 py-1.5 rounded-xl bg-indigo-950/70 backdrop-blur-md border border-indigo-300/30 text-[10px] font-mono text-teal-200">
        ε-PRIVACY · K-ANONYMOUS
      </div>
    )}
  </div>
);

export const RoleVisualScene: React.FC<RoleVisualSceneProps> = ({ role, compact = false }) => {
  switch (role) {
    case 'patient':
      return <PatientScene compact={compact} />;
    case 'doctor':
      return <DoctorScene compact={compact} />;
    case 'chw':
      return <ChwScene compact={compact} />;
    case 'pharmacist':
      return <PharmacistScene compact={compact} />;
    case 'lab':
      return <LabScene compact={compact} />;
    case 'government':
      return <GovernmentScene compact={compact} />;
    case 'admin':
      return <AdminScene compact={compact} />;
    case 'researcher':
      return <ResearcherScene compact={compact} />;
  }
};
