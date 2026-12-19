import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  Activity,
  Heart,
  Droplets,
  Wind,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Info,
  Smartphone,
} from 'lucide-react';

interface VitalDataPoint {
  day: string;
  date: string;
  systolic: number;
  diastolic: number;
  heartRate: number;
  bloodGlucose: number;
  spo2: number;
  status: 'normal' | 'elevated' | 'warning';
  notes?: string;
}

const SEVEN_DAY_VITALS: VitalDataPoint[] = [
  {
    day: 'Thu',
    date: 'Sep 04',
    systolic: 128,
    diastolic: 82,
    heartRate: 72,
    bloodGlucose: 5.6,
    spo2: 98,
    status: 'normal',
    notes: 'Morning resting reading. Stable on Amlodipine.',
  },
  {
    day: 'Fri',
    date: 'Sep 05',
    systolic: 130,
    diastolic: 84,
    heartRate: 74,
    bloodGlucose: 5.8,
    spo2: 98,
    status: 'normal',
    notes: 'Post-walk telemetry reading.',
  },
  {
    day: 'Sat',
    date: 'Sep 06',
    systolic: 132,
    diastolic: 85,
    heartRate: 76,
    bloodGlucose: 6.1,
    spo2: 97,
    status: 'normal',
    notes: 'Community market visit.',
  },
  {
    day: 'Sun',
    date: 'Sep 07',
    systolic: 135,
    diastolic: 88,
    heartRate: 78,
    bloodGlucose: 6.4,
    spo2: 98,
    status: 'normal',
    notes: 'Evening post-dinner check.',
  },
  {
    day: 'Mon',
    date: 'Sep 08',
    systolic: 144,
    diastolic: 92,
    heartRate: 84,
    bloodGlucose: 6.9,
    spo2: 97,
    status: 'elevated',
    notes: 'Detected spike: Calm health alert dispatched to Dr. Simao.',
  },
  {
    day: 'Tue',
    date: 'Sep 09',
    systolic: 138,
    diastolic: 89,
    heartRate: 80,
    bloodGlucose: 6.2,
    spo2: 98,
    status: 'elevated',
    notes: 'Teleconsultation follow-up scheduled.',
  },
  {
    day: 'Wed (Today)',
    date: 'Sep 10',
    systolic: 132,
    diastolic: 84,
    heartRate: 75,
    bloodGlucose: 5.9,
    spo2: 98,
    status: 'normal',
    notes: 'Omron Evolv cuff synced 2 minutes ago.',
  },
];

export const VitalsHistoryChart: React.FC = () => {
  const [activeMetric, setActiveMetric] = useState<'bp' | 'hr' | 'glucose' | 'spo2'>('bp');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
      {/* Header & Metric Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00A88F]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Longitudinal Telemetry Analysis
            </span>
          </div>
          <h3 className="text-base font-extrabold text-slate-900 font-['Manrope']">
            7-Day Continuous Vital Signs History
          </h3>
          <p className="text-xs text-slate-500">
            Auto-synchronized from patient's Omron Evolv cuff, pulse oximeter, and CGM patch sensor.
          </p>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveMetric('bp')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeMetric === 'bp'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-rose-500" />
            <span>Blood Pressure</span>
          </button>

          <button
            onClick={() => setActiveMetric('hr')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeMetric === 'hr'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-red-500" />
            <span>Heart Rate</span>
          </button>

          <button
            onClick={() => setActiveMetric('glucose')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeMetric === 'glucose'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 text-amber-500" />
            <span>Blood Glucose</span>
          </button>

          <button
            onClick={() => setActiveMetric('spo2')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeMetric === 'spo2'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wind className="w-3.5 h-3.5 text-sky-500" />
            <span>Oxygen (SpO₂)</span>
          </button>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className="space-y-3">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeMetric === 'bp' ? (
              <AreaChart data={SEVEN_DAY_VITALS} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="systolicGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="diastolicGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A88F" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00A88F" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  domain={[60, 160]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  unit=" mmHg"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as VitalDataPoint;
                      return (
                        <div className="bg-[#071A2B] text-white p-3 rounded-xl shadow-xl text-xs border border-slate-700 space-y-1.5">
                          <p className="font-bold text-teal-300">
                            {data.day} ({data.date})
                          </p>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-300">Systolic (Peak):</span>
                            <span className="font-mono font-bold text-rose-300">{data.systolic} mmHg</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-300">Diastolic:</span>
                            <span className="font-mono font-bold text-teal-300">{data.diastolic} mmHg</span>
                          </div>
                          {data.notes && (
                            <p className="text-[10px] text-slate-300 pt-1 border-t border-slate-700">
                              {data.notes}
                            </p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {/* Clinical Guideline Reference Thresholds */}
                <ReferenceLine y={140} stroke="#e11d48" strokeDasharray="4 4" label={{ value: 'Hypertension Threshold (140)', fill: '#e11d48', fontSize: 10, position: 'insideTopRight' }} />
                <ReferenceLine y={120} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Optimal Systolic (120)', fill: '#10b981', fontSize: 10, position: 'insideTopRight' }} />
                <Area
                  type="monotone"
                  dataKey="systolic"
                  name="Systolic BP"
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#systolicGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="diastolic"
                  name="Diastolic BP"
                  stroke="#00A88F"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#diastolicGradient)"
                />
              </AreaChart>
            ) : activeMetric === 'hr' ? (
              <LineChart data={SEVEN_DAY_VITALS} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[50, 110]} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} unit=" bpm" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as VitalDataPoint;
                      return (
                        <div className="bg-[#071A2B] text-white p-3 rounded-xl shadow-xl text-xs border border-slate-700">
                          <p className="font-bold text-teal-300">{data.day} ({data.date})</p>
                          <p className="font-mono text-base font-bold text-red-400 mt-1">{data.heartRate} BPM</p>
                          <p className="text-[10px] text-slate-300 mt-1">Normal sinus rhythm</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={100} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Tachycardia (100)', fill: '#f59e0b', fontSize: 10 }} />
                <ReferenceLine y={60} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: 'Bradycardia (60)', fill: '#3b82f6', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="heartRate"
                  stroke="#ef4444"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#ef4444', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            ) : activeMetric === 'glucose' ? (
              <LineChart data={SEVEN_DAY_VITALS} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[3, 10]} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} unit=" mmol" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as VitalDataPoint;
                      return (
                        <div className="bg-[#071A2B] text-white p-3 rounded-xl shadow-xl text-xs border border-slate-700">
                          <p className="font-bold text-amber-300">{data.day} ({data.date})</p>
                          <p className="font-mono text-base font-bold text-amber-400 mt-1">{data.bloodGlucose} mmol/L</p>
                          <p className="text-[10px] text-slate-300 mt-1">Fasting reference: 4.0 - 7.0 mmol/L</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={7.0} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Post-Meal Max (7.0)', fill: '#f59e0b', fontSize: 10 }} />
                <ReferenceLine y={4.0} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: 'Fasting Low (4.0)', fill: '#3b82f6', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="bloodGlucose"
                  stroke="#d97706"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#d97706', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            ) : (
              <LineChart data={SEVEN_DAY_VITALS} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[90, 100]} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as VitalDataPoint;
                      return (
                        <div className="bg-[#071A2B] text-white p-3 rounded-xl shadow-xl text-xs border border-slate-700">
                          <p className="font-bold text-sky-300">{data.day} ({data.date})</p>
                          <p className="font-mono text-base font-bold text-sky-400 mt-1">{data.spo2}% SpO₂</p>
                          <p className="text-[10px] text-slate-300 mt-1">Room air oxygen saturation</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={95} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Hypoxia Flag (95%)', fill: '#ef4444', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="spo2"
                  stroke="#0284c7"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Legend and Clinical Insights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-900 block">7-Day Systolic Range</span>
            <div className="flex items-center justify-between text-slate-600">
              <span>Min: 128 mmHg</span>
              <span className="font-bold text-rose-600">Peak: 144 mmHg</span>
            </div>
            <p className="text-[11px] text-slate-500">Mean 7-day average: 134 mmHg</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-900 block">Identified Transient Spike</span>
            <div className="flex items-center gap-1.5 text-amber-800 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Monday, Sep 08 (144/92)</span>
            </div>
            <p className="text-[11px] text-slate-500">Self-resolved following resting period & hydration</p>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1 text-emerald-950">
            <span className="font-bold block">Continuous Monitoring Status</span>
            <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>WHO Target Adherence: 86%</span>
            </div>
            <p className="text-[11px] text-emerald-700">Encrypted Bluetooth data streams active</p>
          </div>
        </div>
      </div>
    </div>
  );
};
