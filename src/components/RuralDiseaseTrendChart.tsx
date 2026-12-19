import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Area,
  ComposedChart,
} from 'recharts';
import {
  TrendingUp,
  AlertTriangle,
  Activity,
  Calendar,
  Filter,
  Layers,
  MapPin,
  Info,
} from 'lucide-react';

export interface WeeklySurveillanceData {
  week: string;
  label: string;
  malaria: number;
  cholera: number;
  measles: number;
  respiratory: number;
  totalRural: number;
  isProjected?: boolean;
}

export const SURVEILLANCE_TREND_DATA: WeeklySurveillanceData[] = [
  { week: 'W28', label: 'Week 28 (Jul 14)', malaria: 420, cholera: 45, measles: 18, respiratory: 180, totalRural: 663 },
  { week: 'W29', label: 'Week 29 (Jul 21)', malaria: 460, cholera: 52, measles: 22, respiratory: 195, totalRural: 729 },
  { week: 'W30', label: 'Week 30 (Jul 28)', malaria: 510, cholera: 85, measles: 31, respiratory: 210, totalRural: 836 },
  { week: 'W31', label: 'Week 31 (Aug 04)', malaria: 580, cholera: 140, measles: 40, respiratory: 230, totalRural: 990 },
  { week: 'W32', label: 'Week 32 (Aug 11)', malaria: 690, cholera: 210, measles: 55, respiratory: 245, totalRural: 1200 },
  { week: 'W33', label: 'Week 33 (Aug 18)', malaria: 820, cholera: 175, measles: 48, respiratory: 260, totalRural: 1303 },
  { week: 'W34', label: 'Week 34 (Aug 25)', malaria: 910, cholera: 130, measles: 38, respiratory: 280, totalRural: 1358 },
  { week: 'W35', label: 'Week 35 (Sep 01)', malaria: 980, cholera: 95, measles: 29, respiratory: 295, totalRural: 1399 },
  { week: 'W36', label: 'Week 36 (Current)', malaria: 1040, cholera: 78, measles: 24, respiratory: 310, totalRural: 1452 },
  { week: 'W37', label: 'Week 37 (AI Forecast)', malaria: 1110, cholera: 65, measles: 20, respiratory: 325, totalRural: 1520, isProjected: true },
];

export const MOCK_WEEKLY_SURVEILLANCE_TREND = SURVEILLANCE_TREND_DATA;

export const RuralDiseaseTrendChart: React.FC = () => {
  const [selectedDisease, setSelectedDisease] = useState<'all' | 'malaria' | 'cholera' | 'measles' | 'respiratory'>('all');
  const [showThreshold, setShowThreshold] = useState<boolean>(true);
  const [activeDistrictFilter, setActiveDistrictFilter] = useState<string>('all');

  const ALERT_THRESHOLD = 850;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <TrendingUp className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900 font-['Manrope']">
              Rural Infectious Disease Outbreak Trajectory
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
              Weekly Surveillance Stream
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Weekly fluctuation of confirmed & suspect clinical encounters captured by rural CHWs and mobile health outposts
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Disease Toggle Buttons */}
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setSelectedDisease('all')}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedDisease === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Diseases
            </button>
            <button
              onClick={() => setSelectedDisease('malaria')}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedDisease === 'malaria'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Malaria
            </button>
            <button
              onClick={() => setSelectedDisease('cholera')}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedDisease === 'cholera'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cholera
            </button>
            <button
              onClick={() => setSelectedDisease('measles')}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedDisease === 'measles'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Measles
            </button>
            <button
              onClick={() => setSelectedDisease('respiratory')}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedDisease === 'respiratory'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Respiratory
            </button>
          </div>

          {/* Threshold Toggle */}
          <button
            onClick={() => setShowThreshold(!showThreshold)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              showThreshold
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            <span>Outbreak Threshold</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <span className="text-[11px] text-slate-500 font-medium">Current Rural Total</span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-xl font-black text-slate-900 font-mono">1,452</span>
            <span className="text-xs text-rose-600 font-bold font-mono">↑ 3.8%</span>
          </div>
          <span className="text-[10px] text-slate-500">Week 36 surveillance</span>
        </div>

        <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200">
          <span className="text-[11px] text-rose-800 font-medium">Malaria Vector Spike</span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-xl font-black text-rose-700 font-mono">1,040</span>
            <span className="text-xs text-rose-600 font-bold font-mono">↑ 6.1%</span>
          </div>
          <span className="text-[10px] text-rose-700">71.6% of total burden</span>
        </div>

        <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200">
          <span className="text-[11px] text-amber-800 font-medium">Cholera Containment</span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-xl font-black text-amber-700 font-mono">78</span>
            <span className="text-xs text-emerald-600 font-bold font-mono">↓ 17.9%</span>
          </div>
          <span className="text-[10px] text-amber-700">Down from W32 peak (210)</span>
        </div>

        <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-200">
          <span className="text-[11px] text-teal-800 font-medium">Transmission Rate (Rt)</span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-xl font-black text-teal-700 font-mono">1.18</span>
            <span className="text-xs text-amber-600 font-bold font-mono">Elevated</span>
          </div>
          <span className="text-[10px] text-teal-700">Target &lt; 1.0 for deceleration</span>
        </div>
      </div>

      {/* Main Recharts Line Chart Container */}
      <div className="w-full h-80 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={MOCK_WEEKLY_SURVEILLANCE_TREND}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="week"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              tickFormatter={(value) => `${value}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#071A2B',
                borderColor: '#1e293b',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '12px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
              }}
              labelStyle={{ color: '#2dd4bf', fontWeight: 'bold' }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
              iconType="circle"
            />

            {/* Threshold Reference Line */}
            {showThreshold && (
              <ReferenceLine
                y={ALERT_THRESHOLD}
                stroke="#e11d48"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'Emergency Cluster Threshold (850)',
                  fill: '#e11d48',
                  fontSize: 11,
                  position: 'insideTopRight',
                }}
              />
            )}

            {/* Total Area gradient if 'all' is selected */}
            {selectedDisease === 'all' && (
              <Area
                type="monotone"
                dataKey="totalRural"
                name="Total Rural Surveillance"
                fill="#00A88F"
                fillOpacity={0.08}
                stroke="#00A88F"
                strokeWidth={2}
              />
            )}

            {/* Malaria Line */}
            {(selectedDisease === 'all' || selectedDisease === 'malaria') && (
              <Line
                type="monotone"
                dataKey="malaria"
                name="Malaria (P. falciparum)"
                stroke="#e11d48"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#e11d48' }}
                activeDot={{ r: 6 }}
              />
            )}

            {/* Cholera Line */}
            {(selectedDisease === 'all' || selectedDisease === 'cholera') && (
              <Line
                type="monotone"
                dataKey="cholera"
                name="Cholera (V. cholerae)"
                stroke="#d97706"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#d97706' }}
                activeDot={{ r: 6 }}
              />
            )}

            {/* Measles Line */}
            {(selectedDisease === 'all' || selectedDisease === 'measles') && (
              <Line
                type="monotone"
                dataKey="measles"
                name="Measles (Morbillivirus)"
                stroke="#9333ea"
                strokeWidth={2}
                dot={{ r: 3, fill: '#9333ea' }}
                activeDot={{ r: 5 }}
              />
            )}

            {/* Respiratory Line */}
            {(selectedDisease === 'all' || selectedDisease === 'respiratory') && (
              <Line
                type="monotone"
                dataKey="respiratory"
                name="Acute Respiratory Infection"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3, fill: '#2563eb' }}
                activeDot={{ r: 5 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Insight Annotation Footer */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
          <p>
            <strong>Surveillance Insight:</strong> Heavy seasonal rains along Lake Victoria basin and Tana River have expanded vector breeding zones. W37 AI forecast projects malaria caseload to top 1,110 unless larvicide drone distribution is expedited.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-slate-500">Model: ARIMA-Epidemic-v4</span>
        </div>
      </div>
    </div>
  );
};
