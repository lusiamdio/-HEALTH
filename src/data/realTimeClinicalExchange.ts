import { UserRole } from '../types';
import { enqueueSyncMutation, broadcastCrossTabEvent } from '../utils/syncEngine';

export interface ClinicalSharedEvent {
  id: string;
  timestamp: string;
  senderRole: UserRole;
  senderName: string;
  targetRole: UserRole | 'all';
  category: 'prescription' | 'referral' | 'lab_result' | 'radiology_report' | 'clinical_alert' | 'secure_message';
  title: string;
  patientId?: string;
  patientName?: string;
  content: string;
  priority: 'routine' | 'urgent' | 'stat';
  status: 'dispatched' | 'acknowledged' | 'completed';
}

const STORAGE_KEY_EXCHANGE = 'ihealth_realtime_exchange_v1';
const LEGACY_STORAGE_KEY = 'call_healthcare_realtime_exchange';
const CHANNEL_NAME = 'ihealth_clinical_exchange_v1';

const DEFAULT_SHARED_EVENTS: ClinicalSharedEvent[] = [
  {
    id: 'evt-rx-901',
    timestamp: '10 mins ago',
    senderRole: 'doctor',
    senderName: 'Dr. Simao Lusimadio',
    targetRole: 'pharmacist',
    category: 'prescription',
    title: 'E-Prescription Dispatched: Amlodipine 5mg + HCTZ 12.5mg',
    patientId: 'PAT-001',
    patientName: 'Sarah Mutua',
    content: '30-day oral hypertensive therapy refill authorized for Nairobi Central Pharmacy dispensing.',
    priority: 'routine',
    status: 'dispatched',
  },
  {
    id: 'evt-ref-902',
    timestamp: '24 mins ago',
    senderRole: 'chw',
    senderName: 'Mama Fatuma Odhiambo',
    targetRole: 'doctor',
    category: 'referral',
    title: 'Urgent Household Triage Referral: High Pediatric Fever',
    patientId: 'PAT-003',
    patientName: 'Baby Amani (8 mo)',
    content: 'Axillary temperature 39.4°C with rapid breathing. RDT Malaria negative. GPS coordinates tagged at Kibera Sector 3.',
    priority: 'stat',
    status: 'dispatched',
  },
  {
    id: 'evt-lab-903',
    timestamp: '45 mins ago',
    senderRole: 'lab',
    senderName: 'Tariro Moyo (Lab Tech)',
    targetRole: 'doctor',
    category: 'lab_result',
    title: 'STAT Laboratory Release: Comprehensive Metabolic Panel',
    patientId: 'PAT-001',
    patientName: 'Sarah Mutua',
    content: 'eGFR 84 mL/min/1.73m², Creatinine 0.9 mg/dL, Potassium 4.1 mmol/L. Normal findings verified by digital signature.',
    priority: 'routine',
    status: 'completed',
  },
  {
    id: 'evt-rad-904',
    timestamp: '1 hour ago',
    senderRole: 'doctor',
    senderName: 'Dr. Amina Bello (Imaging Consultant)',
    targetRole: 'doctor',
    category: 'radiology_report',
    title: 'Diagnostic Imaging Impression: Chest Radiograph CAD4TB',
    patientId: 'PAT-002',
    patientName: 'Joseph Kamau',
    content: 'CAD4TB risk index 18 (Low). No consolidation, infiltrates, or pleural effusion detected. Cardiac silhouette within normal limits.',
    priority: 'routine',
    status: 'acknowledged',
  },
  {
    id: 'evt-pharm-905',
    timestamp: '2 hours ago',
    senderRole: 'pharmacist',
    senderName: 'Pharm. David Mwangi',
    targetRole: 'all',
    category: 'clinical_alert',
    title: 'Regional Supply Rebalance: Artemether-Lumefantrine Restocked',
    content: 'Central cold-chain depot received 4,500 doses of pediatric antimalarial suspensions. Available for immediate cross-dispensary transfer.',
    priority: 'routine',
    status: 'acknowledged',
  },
];

let cachedEvents: ClinicalSharedEvent[] | null = null;
const subscribers: Set<(events: ClinicalSharedEvent[]) => void> = new Set();
let exchangeChannel: BroadcastChannel | null = null;
let listenersAttached = false;

function readFromStorage(): ClinicalSharedEvent[] {
  if (typeof window === 'undefined') return DEFAULT_SHARED_EVENTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EXCHANGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    // One-time migration from legacy storage key
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw);
      if (Array.isArray(parsedLegacy)) {
        localStorage.setItem(STORAGE_KEY_EXCHANGE, JSON.stringify(parsedLegacy));
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        return parsedLegacy;
      }
    }
  } catch {
    // ignore malformed cache
  }
  return DEFAULT_SHARED_EVENTS;
}

function emitSubscribers(events: ClinicalSharedEvent[]): void {
  subscribers.forEach((fn) => fn(events));
}

function ensureCrossTabListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  window.addEventListener('storage', (evt) => {
    if (evt.key === STORAGE_KEY_EXCHANGE && evt.newValue) {
      try {
        const parsed = JSON.parse(evt.newValue);
        if (Array.isArray(parsed)) {
          cachedEvents = parsed;
          emitSubscribers(parsed);
        }
      } catch {
        // ignore
      }
    }
  });

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      exchangeChannel = new BroadcastChannel(CHANNEL_NAME);
      exchangeChannel.addEventListener('message', () => {
        const fresh = readFromStorage();
        cachedEvents = fresh;
        emitSubscribers(fresh);
      });
    } catch {
      exchangeChannel = null;
    }
  }
}

export function getSharedEvents(): ClinicalSharedEvent[] {
  ensureCrossTabListeners();
  if (cachedEvents) return cachedEvents;
  cachedEvents = readFromStorage();
  return cachedEvents;
}

export function saveSharedEvents(events: ClinicalSharedEvent[]): void {
  ensureCrossTabListeners();
  cachedEvents = events;
  try {
    localStorage.setItem(STORAGE_KEY_EXCHANGE, JSON.stringify(events));
  } catch {
    // ignore quota error
  }
  emitSubscribers(events);
  try {
    exchangeChannel?.postMessage({ at: Date.now() });
  } catch {
    // ignore
  }
  broadcastCrossTabEvent('exchange_updated');
}

export function sendSharedEvent(
  eventData: Omit<ClinicalSharedEvent, 'id' | 'timestamp' | 'status'>
): ClinicalSharedEvent {
  const current = getSharedEvents();
  const newEvent: ClinicalSharedEvent = {
    ...eventData,
    id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: 'Just now',
    status: 'dispatched',
  };

  const updated = [newEvent, ...current];
  saveSharedEvents(updated);

  // Queue mutation in the offline-first sync outbox
  enqueueSyncMutation({
    entityType: 'exchange_event',
    entityId: newEvent.id,
    operation: 'upsert',
    payload: newEvent,
    actorRole: newEvent.senderRole,
    actorName: newEvent.senderName,
  });

  return newEvent;
}

export function acknowledgeSharedEvent(eventId: string): void {
  const current = getSharedEvents();
  let updatedEvent: ClinicalSharedEvent | null = null;
  const updated = current.map((e) => {
    if (e.id === eventId) {
      updatedEvent = { ...e, status: 'acknowledged' as const };
      return updatedEvent;
    }
    return e;
  });
  saveSharedEvents(updated);

  if (updatedEvent) {
    enqueueSyncMutation({
      entityType: 'exchange_event',
      entityId: eventId,
      operation: 'upsert',
      payload: updatedEvent,
    });
  }
}

export function subscribeSharedEvents(
  callback: (events: ClinicalSharedEvent[]) => void
): () => void {
  ensureCrossTabListeners();
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}
