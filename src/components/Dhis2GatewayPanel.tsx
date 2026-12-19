import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Globe,
  RefreshCw,
  Send,
  AlertCircle,
  FileSearch,
  Layers,
} from 'lucide-react';
import {
  fetchDhis2Status,
  fetchDhis2Metadata,
  pushDhis2DataValueSet,
  importDhis2Tracker,
  fetchDhis2JobReport,
  type Dhis2StatusResponse,
  type Dhis2MetadataResource,
  type Dhis2MetadataItem,
} from '../utils/syncEngine';

const RESOURCE_OPTIONS: Array<{ value: Dhis2MetadataResource; label: string }> = [
  { value: 'organisationUnits', label: 'Organisation Units' },
  { value: 'dataElements', label: 'Data Elements' },
  { value: 'dataSets', label: 'Data Sets' },
  { value: 'programs', label: 'Tracker Programs' },
];

export const Dhis2GatewayPanel: React.FC = () => {
  const [status, setStatus] = useState<Dhis2StatusResponse | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [resource, setResource] = useState<Dhis2MetadataResource>('organisationUnits');
  const [metadata, setMetadata] = useState<Dhis2MetadataItem[]>([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [lastJobId, setLastJobId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const checkStatus = async (probe = false) => {
    setIsChecking(true);
    try {
      const res = await fetchDhis2Status(probe);
      setStatus(res);
      if (probe) {
        if (res.ok) {
          setFeedback({
            type: 'ok',
            text:
              res.mode === 'live'
                ? `Connected to ${res.host} (DHIS2 ${res.systemInfo?.version || 'online'}).`
                : 'Preview gateway ready. Add DHIS2_API_URL and DHIS2_API_TOKEN to connect live.',
          });
        } else {
          setFeedback({ type: 'err', text: res.error || 'DHIS2 connection check failed.' });
        }
      }
    } catch {
      setFeedback({ type: 'err', text: 'Unable to reach /api/dhis2/status.' });
    } finally {
      setIsChecking(false);
    }
  };

  const loadMetadata = async (target: Dhis2MetadataResource) => {
    setIsLoadingMeta(true);
    try {
      const res = await fetchDhis2Metadata(target);
      if (res.ok) {
        setMetadata(res.items || []);
      } else {
        setFeedback({ type: 'err', text: res.error || 'Failed to load DHIS2 metadata.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error fetching DHIS2 metadata.' });
    } finally {
      setIsLoadingMeta(false);
    }
  };

  useEffect(() => {
    checkStatus(false);
    loadMetadata('organisationUnits');
  }, []);

  const handlePushAggregate = async () => {
    setIsPushing(true);
    setFeedback(null);
    try {
      const period = new Date().toISOString().slice(0, 7).replace('-', '');
      const res = await pushDhis2DataValueSet({
        dataSet: 'pBOMPrpg1QX',
        period,
        orgUnit: 'DiszpKrYNg8',
        dataValues: [
          { dataElement: 'fbfJHSPpQDg', value: '12' },
          { dataElement: 'cYeuwXTCPkU', value: '8' },
        ],
        operatorLabel: '!health Sync Audit Console',
      });
      if (res.ok) {
        setFeedback({
          type: 'ok',
          text:
            res.mode === 'live'
              ? `Aggregate dataValueSet delivered to DHIS2 for period ${period}.`
              : `Aggregate dataValueSet (${period}) validated in preview mode and logged below.`,
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Aggregate import rejected.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Failed to submit aggregate dataValueSet.' });
    } finally {
      setIsPushing(false);
    }
  };

  const handlePushTracker = async () => {
    setIsPushing(true);
    setFeedback(null);
    try {
      const res = await importDhis2Tracker({
        orgUnitIdScheme: 'CODE',
        dataElementIdScheme: 'UID',
        asyncMode: true,
        events: [
          {
            orgUnit: 'OU_KE_KBR_04',
            program: 'eBAyeGv0exc',
            status: 'COMPLETED',
            occurredAt: new Date().toISOString().slice(0, 19),
            dataValues: [{ dataElement: 'qrur9Dvnyt5', value: '34' }],
          },
        ],
        operatorLabel: '!health Sync Audit Console',
      });
      if (res.ok) {
        setLastJobId(res.jobId || null);
        setFeedback({
          type: 'ok',
          text: `Tracker import queued (${res.mode})${res.jobId ? ` · Job ${res.jobId}` : ''}.`,
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Tracker import failed.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Failed to submit DHIS2 Tracker event.' });
    } finally {
      setIsPushing(false);
    }
  };

  const handleCheckJob = async () => {
    if (!lastJobId) return;
    setIsChecking(true);
    try {
      const res = await fetchDhis2JobReport(lastJobId);
      if (res.ok && res.job) {
        const created = res.job.stats?.created ?? 0;
        const statusLabel = res.job.status || 'COMPLETED';
        setFeedback({
          type: 'ok',
          text: `Job ${lastJobId}: ${statusLabel} (${created} created, ${res.job.stats?.ignored ?? 0} ignored).`,
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Unable to fetch job report.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Error checking DHIS2 job status.' });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 bg-slate-950/60 border-b border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                DHIS2 Interoperability Gateway
              </h4>
              <span
                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                  status?.mode === 'live'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {status?.mode === 'live' ? `LIVE · ${status.host}` : 'PREVIEW MODE'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Server-side proxy using <span className="font-mono text-slate-300">ApiToken</span> auth for <span className="font-mono text-slate-300">/api/dataValueSets</span> and <span className="font-mono text-slate-300">/api/tracker</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => checkStatus(true)}
            disabled={isChecking}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>Test Connection</span>
          </button>
          <button
            type="button"
            onClick={handlePushAggregate}
            disabled={isPushing}
            className="px-3 py-1.5 rounded-lg bg-[#00A88F] hover:bg-[#00947d] text-white text-[11px] font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Push Aggregate</span>
          </button>
          <button
            type="button"
            onClick={handlePushTracker}
            disabled={isPushing}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Import Tracker</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3 py-2 rounded-xl text-[11px] flex items-center justify-between gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-200'
              : 'bg-rose-950/50 border-rose-500/35 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </div>
          {lastJobId && (
            <button
              type="button"
              onClick={handleCheckJob}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-teal-300 font-mono text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <FileSearch className="w-3 h-3" />
              <span>Check Job Report</span>
            </button>
          )}
        </div>
      )}

      {/* Metadata Mapping Quick Lookup */}
      <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
            <Database className="w-3.5 h-3.5 text-teal-400" />
            <span>Metadata Mapping Reference</span>
          </div>
          <select
            value={resource}
            onChange={(e) => {
              const next = e.target.value as Dhis2MetadataResource;
              setResource(next);
              loadMetadata(next);
            }}
            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-teal-400 cursor-pointer"
          >
            {RESOURCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {isLoadingMeta ? (
          <div className="text-[11px] text-slate-400 py-2">Loading metadata...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {metadata.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="px-2.5 py-2 rounded-lg bg-slate-950/80 border border-slate-800/90 text-[11px]"
              >
                <div className="font-medium text-slate-100 truncate">{item.displayName}</div>
                <div className="font-mono text-[10px] text-teal-400 truncate">
                  {item.id}
                  {item.code ? ` · ${item.code}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
