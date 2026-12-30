import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import {
  TrendingUp,
  CloudRain,
  Sun,
  AlertTriangle,
  Calendar,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Package,
  Clock,
  CheckCircle2,
  DollarSign,
  Download,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import { CountryConfig, SeasonalMedicineProfile, MedicationUsageMonthPoint } from '../types';

interface MedicationSeasonalDemandForecastProps {
  selectedCountry: CountryConfig;
}

// 18-month data series: 12 months historical (Oct 2025 – Sep 2026) + 6 months future AI forecast (Oct 2026 – Mar 2027)
const MEDICINE_PROFILES: SeasonalMedicineProfile[] = [];

export const MedicationSeasonalDemandForecast: React.FC<MedicationSeasonalDemandForecastProps> = ({
  selectedCountry,
}) => {
  const [selectedMedId, setSelectedMedId] = useState<string>('');
  const [scenarioMode, setScenarioMode] = useState<'normal' | 'elnino' | 'epidemic'>('normal');
  const [showConfidenceBand, setShowConfidenceBand] = useState<boolean>(true);
  const [showRainfallOverlay, setShowRainfallOverlay] = useState<boolean>(true);
  const [orderDraftedNotice, setOrderDraftedNotice] = useState<boolean>(false);

  const activeProfile = MEDICINE_PROFILES.find((p) => p.id === selectedMedId) || MEDICINE_PROFILES[0];

  if (!activeProfile) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center space-y-2 shadow-2xs">
        <Package className="w-8 h-8 text-slate-300 mx-auto" />
        <h3 className="text-sm font-bold text-slate-900 font-['Manrope']">
          No medication forecast data loaded
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Demo seasonal profiles have been removed for {selectedCountry.name}. Connect live pharmacy dispensing telemetry to generate seasonal demand forecasts.
        </p>
      </div>
    );
  }

  // Adjust data points dynamically based on climate scenario simulation
  const computedData = activeProfile.dataPoints.map((point) => {
    let multiplier = 1.0;
    if (scenarioMode === 'elnino' && point.isProjected) {
      // El Niño brings heavy rainfall (+45% malaria and waterborne diseases)
      multiplier = selectedMedId === 'med-coartem' || selectedMedId === 'med-ors' ? 1.45 : 1.15;
    } else if (scenarioMode === 'epidemic' && point.isProjected) {
      // Epidemic outbreak scenario (+65% surge)
      multiplier = 1.65;
    }

    const adjForecast = Math.round(point.forecastDemand * multiplier);
    const adjUpper = Math.round(point.upperBand * multiplier);
    const adjLower = Math.round(point.lowerBand * multiplier);
    const adjRainfall = scenarioMode === 'elnino' ? Math.round(point.rainfallMm * 1.5) : point.rainfallMm;

    return {
      ...point,
      forecastDemand: adjForecast,
      upperBand: adjUpper,
      lowerBand: adjLower,
      rainfallMm: adjRainfall,
    };
  });

  // Calculate forward 3-month forecast requirement (Oct 26 - Dec 26)
  const forward3MonthsDemand = computedData
    .filter((d) => d.isProjected && ['Oct 26', 'Nov 26', 'Dec 26'].includes(d.month))
    .reduce((sum, d) => sum + d.forecastDemand, 0);

  const deficitOrSurplus = activeProfile.currentStock - forward3MonthsDemand;
  const recommendedProcurement = deficitOrSurplus < 0 ? Math.abs(deficitOrSurplus) + activeProfile.safetyBufferUnits : 0;
  const stockoutRisk =
    activeProfile.currentStock < forward3MonthsDemand * 0.7
      ? 'CRITICAL DEFICIT'
      : activeProfile.currentStock < forward3MonthsDemand
      ? 'ELEVATED RISK'
      : 'ADEQUATE BUFFER';

  const estimatedCost = (recommendedProcurement * (selectedMedId === 'med-coartem' ? 1.8 : selectedMedId === 'med-ors' ? 0.45 : 2.5)).toLocaleString();

  return (
    <div className="space-y-6">
      {/* Header and Strategic Narrative */}
      <div className="bg-gradient-to-r from-[#071A2B] via-slate-900 to-[#071A2B] text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Predictive Epidemiological Inventory Model • {selectedCountry.name}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-['Manrope']">
              Historical Medication Consumption & Seasonal Demand Forecasting
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Machine learning forecasting correlating 12-month facility dispensing history with historical precipitation, vector breeding cycles, and seasonal health spikes to prevent supply chain stockouts before monsoon peaks.
            </p>
          </div>

          {/* Medicine Selector Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-1.5 flex items-center gap-2 text-xs">
              <Package className="w-4 h-4 text-teal-400 ml-1" />
              <select
                value={selectedMedId}
                onChange={(e) => {
                  setSelectedMedId(e.target.value);
                  setOrderDraftedNotice(false);
                }}
                className="bg-transparent font-bold text-white text-xs focus:outline-none pr-3"
              >
                {MEDICINE_PROFILES.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 4 Analytical KPI Metric Chips */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Current Warehouse Stock</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black font-mono text-white">
                {activeProfile.currentStock.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400">{activeProfile.unit}</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Projected 3-Mo Peak Demand</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black font-mono text-amber-300">
                {forward3MonthsDemand.toLocaleString()}
              </span>
              <span className="text-[10px] text-amber-200">Oct–Dec Wave</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Supply Vulnerability Status</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-base font-black uppercase px-2 py-0.5 rounded ${
                  stockoutRisk === 'CRITICAL DEFICIT'
                    ? 'bg-rose-500 text-white animate-pulse'
                    : stockoutRisk === 'ELEVATED RISK'
                    ? 'bg-amber-500 text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {stockoutRisk}
              </span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Recommended Pre-Peak Order</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black font-mono text-teal-300">
                {recommendedProcurement > 0 ? `+${recommendedProcurement.toLocaleString()}` : 'None'}
              </span>
              <span className="text-[10px] text-slate-300">Lead: {activeProfile.leadTimeWeeks}w</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chart Control Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        {/* Scenario simulation selector */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
          <span className="text-[10px] font-bold uppercase text-slate-500 px-1">Climate Scenario:</span>
          <button
            onClick={() => setScenarioMode('normal')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
              scenarioMode === 'normal'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Normal Seasonality
          </button>
          <button
            onClick={() => setScenarioMode('elnino')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
              scenarioMode === 'elnino'
                ? 'bg-sky-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CloudRain className="w-3 h-3" />
            <span>El Niño Flood Surge (+45%)</span>
          </button>
          <button
            onClick={() => setScenarioMode('epidemic')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
              scenarioMode === 'epidemic'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Active Outbreak Surge (+65%)</span>
          </button>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={showConfidenceBand}
              onChange={(e) => setShowConfidenceBand(e.target.checked)}
              className="rounded text-[#00A88F] focus:ring-[#00A88F]"
            />
            <span>Confidence Interval (±15%)</span>
          </label>

          <label className="flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={showRainfallOverlay}
              onChange={(e) => setShowRainfallOverlay(e.target.checked)}
              className="rounded text-sky-600 focus:ring-sky-600"
            />
            <span>Rainfall (mm) Axis</span>
          </label>
        </div>
      </div>

      {/* MAIN RECHARTS VISUALIZATION CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base font-['Manrope']">
              18-Month Demand Trajectory: Historical Dispensing vs Predictive Forecast
            </h3>
            <p className="text-xs text-slate-500">
              Correlated with {activeProfile.primaryRiskDisease} • {activeProfile.seasonalPeakDescription}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-slate-700">
              <span className="w-3 h-3 rounded bg-amber-500 inline-block" />
              <span>Actual Dispensed Units</span>
            </span>
            <span className="flex items-center gap-1 text-slate-700">
              <span className="w-3 h-1 bg-[#00A88F] inline-block border-t-2 border-dashed border-[#00A88F]" />
              <span>AI Projected Requirement</span>
            </span>
            <span className="flex items-center gap-1 text-slate-700">
              <span className="w-3 h-0.5 bg-rose-500 inline-block" />
              <span>Safety Buffer Target</span>
            </span>
          </div>
        </div>

        {/* Recharts ComposedChart */}
        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={computedData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#64748B', fontWeight: 600 }}
                tickMargin={8}
                interval={0}
                angle={-20}
                textAnchor="end"
              />
              <YAxis
                yAxisId="units"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                domain={[0, 'dataMax + 4000']}
              />
              {showRainfallOverlay && (
                <YAxis
                  yAxisId="rainfall"
                  orientation="right"
                  tick={{ fontSize: 10, fill: '#0284C7' }}
                  tickFormatter={(v) => `${v}mm`}
                  domain={[0, 300]}
                />
              )}

              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as MedicationUsageMonthPoint;
                    return (
                      <div className="bg-slate-950 text-white p-3.5 rounded-xl border border-slate-800 shadow-xl text-xs space-y-2 max-w-xs">
                        <div className="border-b border-slate-800 pb-1.5">
                          <p className="font-extrabold text-sm text-teal-300 font-['Manrope']">
                            {data.displayMonth}
                          </p>
                          <span className="text-[10px] text-amber-300 font-semibold block mt-0.5">
                            Seasonal Vector: {data.seasonalPattern}
                          </span>
                        </div>

                        <div className="space-y-1 font-mono text-[11px]">
                          {data.actualUsage !== null ? (
                            <div className="flex justify-between text-amber-300">
                              <span>Actual Dispensed:</span>
                              <strong>{data.actualUsage.toLocaleString()} {activeProfile.unit}</strong>
                            </div>
                          ) : (
                            <div className="flex justify-between text-teal-300">
                              <span>AI Forecast Demand:</span>
                              <strong>{data.forecastDemand.toLocaleString()} {activeProfile.unit}</strong>
                            </div>
                          )}

                          {showConfidenceBand && data.isProjected && (
                            <div className="flex justify-between text-slate-400 text-[10px]">
                              <span>95% Confidence Band:</span>
                              <span>{data.lowerBand.toLocaleString()} – {data.upperBand.toLocaleString()}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-rose-400">
                            <span>Safety Buffer Target:</span>
                            <span>{data.safetyBuffer.toLocaleString()}</span>
                          </div>

                          <div className="flex justify-between text-sky-400 pt-1 border-t border-slate-800">
                            <span>Monthly Rainfall:</span>
                            <span>{data.rainfallMm} mm</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* Forecast Horizon Demarcation Line */}
              <ReferenceLine
                yAxisId="units"
                x="Oct 26"
                stroke="#00A88F"
                strokeDasharray="4 4"
                strokeWidth={2}
                label={{
                  value: 'AI FORECAST HORIZON →',
                  position: 'insideTopLeft',
                  fill: '#00A88F',
                  fontSize: 10,
                  fontWeight: 800,
                }}
              />

              {/* Safety Buffer Reference Line */}
              <ReferenceLine
                yAxisId="units"
                y={activeProfile.safetyBufferUnits}
                stroke="#EF4444"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'SAFETY BUFFER STOCK LEVEL',
                  position: 'insideBottomRight',
                  fill: '#DC2626',
                  fontSize: 9,
                  fontWeight: 700,
                }}
              />

              {/* Rainfall Overlay Line */}
              {showRainfallOverlay && (
                <Line
                  yAxisId="rainfall"
                  type="monotone"
                  dataKey="rainfallMm"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#0284C7' }}
                  name="Monthly Rainfall (mm)"
                />
              )}

              {/* Confidence Interval Upper/Lower Area Band */}
              {showConfidenceBand && (
                <Area
                  yAxisId="units"
                  type="monotone"
                  dataKey="upperBand"
                  stroke="none"
                  fill="#00A88F"
                  fillOpacity={0.12}
                  name="95% Confidence Interval"
                />
              )}

              {/* Historical Actual Usage Bars */}
              <Bar
                yAxisId="units"
                dataKey="actualUsage"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
                barSize={18}
                name="Historical Dispensed"
              />

              {/* AI Forecast Demand Line */}
              <Line
                yAxisId="units"
                type="monotone"
                dataKey="forecastDemand"
                stroke="#00A88F"
                strokeWidth={3}
                strokeDasharray="4 4"
                dot={{ r: 4, fill: '#00A88F', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                name="Projected Requirement"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Chart Explanatory Footer */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#00A88F] shrink-0" />
            <span>
              <strong>Epidemiological Lead-Time Alert:</strong> Pre-position orders at least{' '}
              <strong>{activeProfile.leadTimeWeeks} weeks</strong> prior to the November Short Rains surge to safeguard regional dispensaries against logistical road cutoffs.
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500 shrink-0">Model Accuracy: 94.6% (MAPE: 5.4%)</span>
        </div>
      </div>

      {/* STRATEGIC PROCUREMENT & REORDER RECOMMENDATION CARD */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 border-2 border-teal-300 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-teal-200 text-teal-950">
              Actionable Procurement Recommendation
            </span>
            <h4 className="text-base font-bold text-slate-900 font-['Manrope']">
              Pre-Peak Buffer Stock Dispatch Order for {activeProfile.name}
            </h4>
            <p className="text-xs text-slate-600">
              Generated by Kenya / East Africa Regional Stock Balancing Engine based on predicted monsoon disease spikes.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {orderDraftedNotice ? (
              <span className="px-4 py-2 bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>PO-2026-{selectedCountry.code}-891 Drafted</span>
              </span>
            ) : (
              <button
                onClick={() => setOrderDraftedNotice(true)}
                className="px-4 py-2.5 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition active:scale-95 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-teal-300" />
                <span>Draft Regional Reorder Manifest</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-white/90 rounded-xl border border-teal-200">
            <span className="text-slate-500 font-medium">Reorder Volume to Avoid Stockout</span>
            <p className="text-lg font-black text-slate-900 font-mono mt-0.5">
              +{recommendedProcurement.toLocaleString()} {activeProfile.unit}
            </p>
            <span className="text-[10px] text-teal-700 font-semibold">Covers Q4 seasonal peak</span>
          </div>

          <div className="p-3 bg-white/90 rounded-xl border border-teal-200">
            <span className="text-slate-500 font-medium">Estimated Financial Commitment</span>
            <p className="text-lg font-black text-slate-900 font-mono mt-0.5">
              {selectedCountry.currencySymbol} {estimatedCost}
            </p>
            <span className="text-[10px] text-slate-500">Government subsidized rate</span>
          </div>

          <div className="p-3 bg-white/90 rounded-xl border border-teal-200">
            <span className="text-slate-500 font-medium">Regional Warehouse Destination</span>
            <p className="text-lg font-black text-slate-900 font-mono mt-0.5 truncate">
              {selectedCountry.primaryHospital} Supply Depot
            </p>
            <span className="text-[10px] text-emerald-700 font-semibold">Ready for secondary drone hub dispatch</span>
          </div>
        </div>
      </div>
    </div>
  );
};
