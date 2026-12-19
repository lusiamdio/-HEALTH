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
const COARTEM_SEASONAL_PROFILE: SeasonalMedicineProfile = {
  id: 'med-coartem',
  name: 'Artemether + Lumefantrine 20/120mg (Coartem)',
  category: 'Antimalarial (ACT 1st-Line)',
  unit: 'treatment courses',
  currentStock: 14200,
  monthlyBurnAvg: 9850,
  leadTimeWeeks: 6,
  safetyBufferUnits: 11000,
  seasonalPeakDescription: 'Bimodal transmission peaks following Long Rains (Apr–Jun) and Short Rains (Nov–Dec)',
  primaryRiskDisease: 'Plasmodium falciparum Malaria',
  dataPoints: [
    { month: 'Oct 25', displayMonth: 'Oct 2025', actualUsage: 8100, forecastDemand: 8000, safetyBuffer: 11000, upperBand: 9200, lowerBand: 7000, rainfallMm: 85, diseaseIndex: 45, isProjected: false, seasonalPattern: 'Short Rains Onset' },
    { month: 'Nov 25', displayMonth: 'Nov 2025', actualUsage: 12400, forecastDemand: 12100, safetyBuffer: 11000, upperBand: 13900, lowerBand: 10500, rainfallMm: 165, diseaseIndex: 78, isProjected: false, seasonalPattern: 'Short Rains Malaria Peak' },
    { month: 'Dec 25', displayMonth: 'Dec 2025', actualUsage: 13900, forecastDemand: 13500, safetyBuffer: 11000, upperBand: 15400, lowerBand: 11800, rainfallMm: 140, diseaseIndex: 84, isProjected: false, seasonalPattern: 'Post-Rain Vector Breeding' },
    { month: 'Jan 26', displayMonth: 'Jan 2026', actualUsage: 8900, forecastDemand: 8700, safetyBuffer: 11000, upperBand: 10100, lowerBand: 7500, rainfallMm: 45, diseaseIndex: 52, isProjected: false, seasonalPattern: 'Dry Season Trough' },
    { month: 'Feb 26', displayMonth: 'Feb 2026', actualUsage: 6400, forecastDemand: 6300, safetyBuffer: 11000, upperBand: 7400, lowerBand: 5300, rainfallMm: 30, diseaseIndex: 38, isProjected: false, seasonalPattern: 'Low Vector Activity' },
    { month: 'Mar 26', displayMonth: 'Mar 2026', actualUsage: 7800, forecastDemand: 7600, safetyBuffer: 11000, upperBand: 8800, lowerBand: 6500, rainfallMm: 75, diseaseIndex: 44, isProjected: false, seasonalPattern: 'Early Showers' },
    { month: 'Apr 26', displayMonth: 'Apr 2026', actualUsage: 14800, forecastDemand: 14200, safetyBuffer: 11000, upperBand: 16500, lowerBand: 12400, rainfallMm: 210, diseaseIndex: 88, isProjected: false, seasonalPattern: 'Long Rains High Transmission' },
    { month: 'May 26', displayMonth: 'May 2026', actualUsage: 17200, forecastDemand: 16800, safetyBuffer: 11000, upperBand: 19100, lowerBand: 14700, rainfallMm: 245, diseaseIndex: 96, isProjected: false, seasonalPattern: 'Peak Annual Surge' },
    { month: 'Jun 26', displayMonth: 'Jun 2026', actualUsage: 15400, forecastDemand: 15000, safetyBuffer: 11000, upperBand: 17200, lowerBand: 13100, rainfallMm: 130, diseaseIndex: 91, isProjected: false, seasonalPattern: 'Lagging Transmission' },
    { month: 'Jul 26', displayMonth: 'Jul 2026', actualUsage: 9900, forecastDemand: 9800, safetyBuffer: 11000, upperBand: 11200, lowerBand: 8400, rainfallMm: 50, diseaseIndex: 60, isProjected: false, seasonalPattern: 'Cool Dry Phase' },
    { month: 'Aug 26', displayMonth: 'Aug 2026', actualUsage: 7200, forecastDemand: 7100, safetyBuffer: 11000, upperBand: 8200, lowerBand: 6100, rainfallMm: 40, diseaseIndex: 42, isProjected: false, seasonalPattern: 'Inter-Seasonal Low' },
    { month: 'Sep 26', displayMonth: 'Sep 2026 (Current)', actualUsage: 7900, forecastDemand: 7800, safetyBuffer: 11000, upperBand: 9000, lowerBand: 6700, rainfallMm: 55, diseaseIndex: 46, isProjected: false, seasonalPattern: 'Pre-Rain Baseline' },
    // Predictive AI Forecast Months
    { month: 'Oct 26', displayMonth: 'Oct 2026 (Forecast)', actualUsage: null, forecastDemand: 10400, safetyBuffer: 11000, upperBand: 12100, lowerBand: 8900, rainfallMm: 110, diseaseIndex: 65, isProjected: true, seasonalPattern: 'Short Rains Onset' },
    { month: 'Nov 26', displayMonth: 'Nov 2026 (Forecast)', actualUsage: null, forecastDemand: 14800, safetyBuffer: 11000, upperBand: 17200, lowerBand: 12600, rainfallMm: 190, diseaseIndex: 89, isProjected: true, seasonalPattern: 'Major Short Rains Wave' },
    { month: 'Dec 26', displayMonth: 'Dec 2026 (Forecast)', actualUsage: null, forecastDemand: 16100, safetyBuffer: 11000, upperBand: 18800, lowerBand: 13600, rainfallMm: 175, diseaseIndex: 94, isProjected: true, seasonalPattern: 'Peak Short Rains Wave' },
    { month: 'Jan 27', displayMonth: 'Jan 2027 (Forecast)', actualUsage: null, forecastDemand: 9500, safetyBuffer: 11000, upperBand: 11100, lowerBand: 8100, rainfallMm: 50, diseaseIndex: 56, isProjected: true, seasonalPattern: 'Subsiding Larval Habitats' },
    { month: 'Feb 27', displayMonth: 'Feb 2027 (Forecast)', actualUsage: null, forecastDemand: 7000, safetyBuffer: 11000, upperBand: 8200, lowerBand: 5900, rainfallMm: 35, diseaseIndex: 40, isProjected: true, seasonalPattern: 'Dry Season Dip' },
    { month: 'Mar 27', displayMonth: 'Mar 2027 (Forecast)', actualUsage: null, forecastDemand: 9100, safetyBuffer: 11000, upperBand: 10700, lowerBand: 7700, rainfallMm: 85, diseaseIndex: 54, isProjected: true, seasonalPattern: 'Pre-Monsoon Build' },
  ],
};

const AMOXICILLIN_SEASONAL_PROFILE: SeasonalMedicineProfile = {
  id: 'med-amox',
  name: 'Amoxicillin Trihydrate 500mg (Pediatric/Adult)',
  category: 'Antibiotic (Respiratory & Sepsis)',
  unit: '100-tablet packs',
  currentStock: 9400,
  monthlyBurnAvg: 7200,
  leadTimeWeeks: 5,
  safetyBufferUnits: 8000,
  seasonalPeakDescription: 'Winter chill & dry dust storm surges (Jun–Aug and Jan–Feb) with acute respiratory infections',
  primaryRiskDisease: 'Pediatric Pneumonia & Severe ARI',
  dataPoints: [
    { month: 'Oct 25', displayMonth: 'Oct 2025', actualUsage: 6200, forecastDemand: 6100, safetyBuffer: 8000, upperBand: 7000, lowerBand: 5300, rainfallMm: 85, diseaseIndex: 40, isProjected: false, seasonalPattern: 'Moderate Transmission' },
    { month: 'Nov 25', displayMonth: 'Nov 2025', actualUsage: 6800, forecastDemand: 6700, safetyBuffer: 8000, upperBand: 7700, lowerBand: 5800, rainfallMm: 165, diseaseIndex: 48, isProjected: false, seasonalPattern: 'Humidity Wave' },
    { month: 'Dec 25', displayMonth: 'Dec 2025', actualUsage: 7100, forecastDemand: 7000, safetyBuffer: 8000, upperBand: 8100, lowerBand: 6100, rainfallMm: 140, diseaseIndex: 51, isProjected: false, seasonalPattern: 'End-of-Year Baseline' },
    { month: 'Jan 26', displayMonth: 'Jan 2026', actualUsage: 9400, forecastDemand: 9200, safetyBuffer: 8000, upperBand: 10600, lowerBand: 8000, rainfallMm: 45, diseaseIndex: 72, isProjected: false, seasonalPattern: 'Harmattan Dust & Cold Morning Surge' },
    { month: 'Feb 26', displayMonth: 'Feb 2026', actualUsage: 9900, forecastDemand: 9600, safetyBuffer: 8000, upperBand: 11100, lowerBand: 8300, rainfallMm: 30, diseaseIndex: 79, isProjected: false, seasonalPattern: 'Dry Dust ARI Peak' },
    { month: 'Mar 26', displayMonth: 'Mar 2026', actualUsage: 7300, forecastDemand: 7200, safetyBuffer: 8000, upperBand: 8200, lowerBand: 6300, rainfallMm: 75, diseaseIndex: 53, isProjected: false, seasonalPattern: 'Warm Transition' },
    { month: 'Apr 26', displayMonth: 'Apr 2026', actualUsage: 6400, forecastDemand: 6300, safetyBuffer: 8000, upperBand: 7200, lowerBand: 5500, rainfallMm: 210, diseaseIndex: 46, isProjected: false, seasonalPattern: 'Rain Baseline' },
    { month: 'May 26', displayMonth: 'May 2026', actualUsage: 6900, forecastDemand: 6800, safetyBuffer: 8000, upperBand: 7800, lowerBand: 5900, rainfallMm: 245, diseaseIndex: 50, isProjected: false, seasonalPattern: 'Rain Transition' },
    { month: 'Jun 26', displayMonth: 'Jun 2026', actualUsage: 9800, forecastDemand: 9500, safetyBuffer: 8000, upperBand: 11000, lowerBand: 8200, rainfallMm: 130, diseaseIndex: 77, isProjected: false, seasonalPattern: 'Cold Highland Months Onset' },
    { month: 'Jul 26', displayMonth: 'Jul 2026', actualUsage: 11800, forecastDemand: 11400, safetyBuffer: 8000, upperBand: 13200, lowerBand: 9800, rainfallMm: 50, diseaseIndex: 92, isProjected: false, seasonalPattern: 'Winter Paediatric Pneumonia Peak' },
    { month: 'Aug 26', displayMonth: 'Aug 2026', actualUsage: 11200, forecastDemand: 10900, safetyBuffer: 8000, upperBand: 12500, lowerBand: 9400, rainfallMm: 40, diseaseIndex: 86, isProjected: false, seasonalPattern: 'Winter Paediatric Wave' },
    { month: 'Sep 26', displayMonth: 'Sep 2026 (Current)', actualUsage: 7400, forecastDemand: 7300, safetyBuffer: 8000, upperBand: 8300, lowerBand: 6300, rainfallMm: 55, diseaseIndex: 54, isProjected: false, seasonalPattern: 'Spring Thaw Baseline' },
    // Forecast
    { month: 'Oct 26', displayMonth: 'Oct 2026 (Forecast)', actualUsage: null, forecastDemand: 6500, safetyBuffer: 8000, upperBand: 7500, lowerBand: 5600, rainfallMm: 110, diseaseIndex: 44, isProjected: true, seasonalPattern: 'Moderate Demand' },
    { month: 'Nov 26', displayMonth: 'Nov 2026 (Forecast)', actualUsage: null, forecastDemand: 7100, safetyBuffer: 8000, upperBand: 8200, lowerBand: 6100, rainfallMm: 190, diseaseIndex: 51, isProjected: true, seasonalPattern: 'Rain Influx' },
    { month: 'Dec 26', displayMonth: 'Dec 2026 (Forecast)', actualUsage: null, forecastDemand: 7600, safetyBuffer: 8000, upperBand: 8800, lowerBand: 6500, rainfallMm: 175, diseaseIndex: 56, isProjected: true, seasonalPattern: 'Holiday Baseline' },
    { month: 'Jan 27', displayMonth: 'Jan 2027 (Forecast)', actualUsage: null, forecastDemand: 9800, safetyBuffer: 8000, upperBand: 11300, lowerBand: 8400, rainfallMm: 50, diseaseIndex: 76, isProjected: true, seasonalPattern: 'Harmattan Dust Season Begins' },
    { month: 'Feb 27', displayMonth: 'Feb 2027 (Forecast)', actualUsage: null, forecastDemand: 10400, safetyBuffer: 8000, upperBand: 12000, lowerBand: 8900, rainfallMm: 35, diseaseIndex: 82, isProjected: true, seasonalPattern: 'Dry Dust ARI Surge' },
    { month: 'Mar 27', displayMonth: 'Mar 2027 (Forecast)', actualUsage: null, forecastDemand: 7600, safetyBuffer: 8000, upperBand: 8800, lowerBand: 6500, rainfallMm: 85, diseaseIndex: 55, isProjected: true, seasonalPattern: 'Pre-Rain Trough' },
  ],
};

const ORS_SEASONAL_PROFILE: SeasonalMedicineProfile = {
  id: 'med-ors',
  name: 'Oral Rehydration Salts (ORS + Zinc Sulfate co-pack)',
  category: 'Diarrheal & Cholera Management',
  unit: 'co-pack sachets',
  currentStock: 22000,
  monthlyBurnAvg: 14500,
  leadTimeWeeks: 4,
  safetyBufferUnits: 16000,
  seasonalPeakDescription: 'Massive spikes triggered by seasonal flooding, water catchment overflow & cholera cluster outbreaks',
  primaryRiskDisease: 'Cholera & Acute Waterborne Gastroenteritis',
  dataPoints: [
    { month: 'Oct 25', displayMonth: 'Oct 2025', actualUsage: 11000, forecastDemand: 10800, safetyBuffer: 16000, upperBand: 12500, lowerBand: 9300, rainfallMm: 85, diseaseIndex: 42, isProjected: false, seasonalPattern: 'Dry Baseline' },
    { month: 'Nov 25', displayMonth: 'Nov 2025', actualUsage: 18500, forecastDemand: 18000, safetyBuffer: 16000, upperBand: 21000, lowerBand: 15500, rainfallMm: 165, diseaseIndex: 81, isProjected: false, seasonalPattern: 'Flash Flood Contamination' },
    { month: 'Dec 25', displayMonth: 'Dec 2025', actualUsage: 19800, forecastDemand: 19200, safetyBuffer: 16000, upperBand: 22500, lowerBand: 16400, rainfallMm: 140, diseaseIndex: 88, isProjected: false, seasonalPattern: 'Short Rains Diarrhea Wave' },
    { month: 'Jan 26', displayMonth: 'Jan 2026', actualUsage: 12400, forecastDemand: 12000, safetyBuffer: 16000, upperBand: 14100, lowerBand: 10400, rainfallMm: 45, diseaseIndex: 54, isProjected: false, seasonalPattern: 'Post-Flood Stabilization' },
    { month: 'Feb 26', displayMonth: 'Feb 2026', actualUsage: 9600, forecastDemand: 9400, safetyBuffer: 16000, upperBand: 10900, lowerBand: 8100, rainfallMm: 30, diseaseIndex: 38, isProjected: false, seasonalPattern: 'Low Incidence' },
    { month: 'Mar 26', displayMonth: 'Mar 2026', actualUsage: 11200, forecastDemand: 11000, safetyBuffer: 16000, upperBand: 12700, lowerBand: 9500, rainfallMm: 75, diseaseIndex: 46, isProjected: false, seasonalPattern: 'Pre-Rain Baseline' },
    { month: 'Apr 26', displayMonth: 'Apr 2026', actualUsage: 21400, forecastDemand: 20800, safetyBuffer: 16000, upperBand: 24500, lowerBand: 17900, rainfallMm: 210, diseaseIndex: 94, isProjected: false, seasonalPattern: 'Long Rains Sewer Overflow' },
    { month: 'May 26', displayMonth: 'May 2026', actualUsage: 24600, forecastDemand: 24000, safetyBuffer: 16000, upperBand: 28000, lowerBand: 20600, rainfallMm: 245, diseaseIndex: 98, isProjected: false, seasonalPattern: 'Peak Annual Waterborne Outbreak' },
    { month: 'Jun 26', displayMonth: 'Jun 2026', actualUsage: 17800, forecastDemand: 17400, safetyBuffer: 16000, upperBand: 20200, lowerBand: 15000, rainfallMm: 130, diseaseIndex: 78, isProjected: false, seasonalPattern: 'Water Table Subsidence' },
    { month: 'Jul 26', displayMonth: 'Jul 2026', actualUsage: 10800, forecastDemand: 10500, safetyBuffer: 16000, upperBand: 12300, lowerBand: 9100, rainfallMm: 50, diseaseIndex: 44, isProjected: false, seasonalPattern: 'Dry Season Trough' },
    { month: 'Aug 26', displayMonth: 'Aug 2026', actualUsage: 9400, forecastDemand: 9200, safetyBuffer: 16000, upperBand: 10700, lowerBand: 7900, rainfallMm: 40, diseaseIndex: 36, isProjected: false, seasonalPattern: 'Minimal Outbreaks' },
    { month: 'Sep 26', displayMonth: 'Sep 2026 (Current)', actualUsage: 10200, forecastDemand: 10000, safetyBuffer: 16000, upperBand: 11800, lowerBand: 8600, rainfallMm: 55, diseaseIndex: 40, isProjected: false, seasonalPattern: 'Normal Inter-Season' },
    // Forecast
    { month: 'Oct 26', displayMonth: 'Oct 2026 (Forecast)', actualUsage: null, forecastDemand: 14200, safetyBuffer: 16000, upperBand: 16500, lowerBand: 12200, rainfallMm: 110, diseaseIndex: 61, isProjected: true, seasonalPattern: 'Short Rains Onset' },
    { month: 'Nov 26', displayMonth: 'Nov 2026 (Forecast)', actualUsage: null, forecastDemand: 20500, safetyBuffer: 16000, upperBand: 23800, lowerBand: 17500, rainfallMm: 190, diseaseIndex: 88, isProjected: true, seasonalPattern: 'Flooding & Contamination Wave' },
    { month: 'Dec 26', displayMonth: 'Dec 2026 (Forecast)', actualUsage: null, forecastDemand: 21800, safetyBuffer: 16000, upperBand: 25400, lowerBand: 18600, rainfallMm: 175, diseaseIndex: 92, isProjected: true, seasonalPattern: 'Peak Waterborne Surge' },
    { month: 'Jan 27', displayMonth: 'Jan 2027 (Forecast)', actualUsage: null, forecastDemand: 13800, safetyBuffer: 16000, upperBand: 16100, lowerBand: 11800, rainfallMm: 50, diseaseIndex: 58, isProjected: true, seasonalPattern: 'Post-Flood Recovery' },
    { month: 'Feb 27', displayMonth: 'Feb 2027 (Forecast)', actualUsage: null, forecastDemand: 10100, safetyBuffer: 16000, upperBand: 11800, lowerBand: 8600, rainfallMm: 35, diseaseIndex: 41, isProjected: true, seasonalPattern: 'Dry Weather Dip' },
    { month: 'Mar 27', displayMonth: 'Mar 2027 (Forecast)', actualUsage: null, forecastDemand: 12600, safetyBuffer: 16000, upperBand: 14700, lowerBand: 10800, rainfallMm: 85, diseaseIndex: 52, isProjected: true, seasonalPattern: 'Pre-Monsoon Storage' },
  ],
};

const OXYTOCIN_SEASONAL_PROFILE: SeasonalMedicineProfile = {
  id: 'med-oxytocin',
  name: 'Oxytocin 10 IU/mL Injection (Cold-Chain)',
  category: 'Maternal Emergency (PPH Prevention)',
  unit: 'ampoules',
  currentStock: 4800,
  monthlyBurnAvg: 3800,
  leadTimeWeeks: 4,
  safetyBufferUnits: 4500,
  seasonalPeakDescription: 'Moderate delivery peaks in Aug–Oct; constant maternal health baseline across health posts',
  primaryRiskDisease: 'Post-Partum Hemorrhage (PPH)',
  dataPoints: [
    { month: 'Oct 25', displayMonth: 'Oct 2025', actualUsage: 4100, forecastDemand: 4000, safetyBuffer: 4500, upperBand: 4600, lowerBand: 3500, rainfallMm: 85, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Maternal Delivery Wave' },
    { month: 'Nov 25', displayMonth: 'Nov 2025', actualUsage: 3700, forecastDemand: 3600, safetyBuffer: 4500, upperBand: 4200, lowerBand: 3100, rainfallMm: 165, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Dec 25', displayMonth: 'Dec 2025', actualUsage: 3600, forecastDemand: 3500, safetyBuffer: 4500, upperBand: 4100, lowerBand: 3000, rainfallMm: 140, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Jan 26', displayMonth: 'Jan 2026', actualUsage: 3700, forecastDemand: 3600, safetyBuffer: 4500, upperBand: 4200, lowerBand: 3100, rainfallMm: 45, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Feb 26', displayMonth: 'Feb 2026', actualUsage: 3500, forecastDemand: 3400, safetyBuffer: 4500, upperBand: 4000, lowerBand: 2900, rainfallMm: 30, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Mar 26', displayMonth: 'Mar 2026', actualUsage: 3800, forecastDemand: 3700, safetyBuffer: 4500, upperBand: 4300, lowerBand: 3200, rainfallMm: 75, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Apr 26', displayMonth: 'Apr 2026', actualUsage: 3700, forecastDemand: 3600, safetyBuffer: 4500, upperBand: 4200, lowerBand: 3100, rainfallMm: 210, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'May 26', displayMonth: 'May 2026', actualUsage: 3900, forecastDemand: 3800, safetyBuffer: 4500, upperBand: 4400, lowerBand: 3300, rainfallMm: 245, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Jun 26', displayMonth: 'Jun 2026', actualUsage: 3800, forecastDemand: 3700, safetyBuffer: 4500, upperBand: 4300, lowerBand: 3200, rainfallMm: 130, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Steady Delivery Baseline' },
    { month: 'Jul 26', displayMonth: 'Jul 2026', actualUsage: 4100, forecastDemand: 4000, safetyBuffer: 4500, upperBand: 4600, lowerBand: 3500, rainfallMm: 50, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Birth Rate Uptick' },
    { month: 'Aug 26', displayMonth: 'Aug 2026', actualUsage: 4400, forecastDemand: 4300, safetyBuffer: 4500, upperBand: 4900, lowerBand: 3800, rainfallMm: 40, diseaseIndex: 30, isProjected: false, seasonalPattern: 'Annual Peak Institutional Deliveries' },
    { month: 'Sep 26', displayMonth: 'Sep 2026 (Current)', actualUsage: 4200, forecastDemand: 4100, safetyBuffer: 4500, upperBand: 4700, lowerBand: 3600, rainfallMm: 55, diseaseIndex: 30, isProjected: false, seasonalPattern: 'High Antenatal Clinic Footfall' },
    // Forecast
    { month: 'Oct 26', displayMonth: 'Oct 2026 (Forecast)', actualUsage: null, forecastDemand: 4200, safetyBuffer: 4500, upperBand: 4800, lowerBand: 3700, rainfallMm: 110, diseaseIndex: 30, isProjected: true, seasonalPattern: 'Post-Harvest Delivery Season' },
    { month: 'Nov 26', displayMonth: 'Nov 2026 (Forecast)', actualUsage: null, forecastDemand: 3900, safetyBuffer: 4500, upperBand: 4500, lowerBand: 3400, rainfallMm: 190, diseaseIndex: 30, isProjected: true, seasonalPattern: 'Steady Demand' },
    { month: 'Dec 26', displayMonth: 'Dec 2026 (Forecast)', actualUsage: null, forecastDemand: 3800, safetyBuffer: 4500, upperBand: 4400, lowerBand: 3300, rainfallMm: 175, diseaseIndex: 30, isProjected: true, seasonalPattern: 'Standard Clinic Volume' },
    { month: 'Jan 27', displayMonth: 'Jan 2027 (Forecast)', actualUsage: null, forecastDemand: 3700, safetyBuffer: 4500, upperBand: 4300, lowerBand: 3200, rainfallMm: 50, diseaseIndex: 30, isProjected: true, seasonalPattern: 'New Year Standard Care' },
    { month: 'Feb 27', displayMonth: 'Feb 2027 (Forecast)', actualUsage: null, forecastDemand: 3600, safetyBuffer: 4500, upperBand: 4200, lowerBand: 3100, rainfallMm: 35, diseaseIndex: 30, isProjected: true, seasonalPattern: 'Normal Influx' },
    { month: 'Mar 27', displayMonth: 'Mar 2027 (Forecast)', actualUsage: null, forecastDemand: 3800, safetyBuffer: 4500, upperBand: 4400, lowerBand: 3300, rainfallMm: 85, diseaseIndex: 30, isProjected: true, seasonalPattern: 'Spring Deliveries' },
  ],
};

const MEDICINE_PROFILES = [
  COARTEM_SEASONAL_PROFILE,
  AMOXICILLIN_SEASONAL_PROFILE,
  ORS_SEASONAL_PROFILE,
  OXYTOCIN_SEASONAL_PROFILE,
];

export const MedicationSeasonalDemandForecast: React.FC<MedicationSeasonalDemandForecastProps> = ({
  selectedCountry,
}) => {
  const [selectedMedId, setSelectedMedId] = useState<string>('med-coartem');
  const [scenarioMode, setScenarioMode] = useState<'normal' | 'elnino' | 'epidemic'>('normal');
  const [showConfidenceBand, setShowConfidenceBand] = useState<boolean>(true);
  const [showRainfallOverlay, setShowRainfallOverlay] = useState<boolean>(true);
  const [orderDraftedNotice, setOrderDraftedNotice] = useState<boolean>(false);

  const activeProfile = MEDICINE_PROFILES.find((p) => p.id === selectedMedId) || MEDICINE_PROFILES[0];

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
