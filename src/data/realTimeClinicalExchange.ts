import { UserRole } from '../types';
import { enqueueSyncMutation, broadcastCrossTabEvent } from '../utils/syncEngine';
import {
  getSupabaseAccessToken,
  supabaseCreateRecord,
  supabaseUpdateRecord,
} from '../lib/supabaseApi';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapPriorityToDb(priority: ClinicalSharedEvent['priority']): 'routine' | 'urgent' | 'critical' {
  return priority === 'stat' ? 'critical' : priority;
}

export function mapDbPriorityToUi(priority: string): ClinicalSharedEvent['priority'] {
  if (priority === 'critical' || priority === 'stat') return 'stat';
  if (priority === 'urgent') return 'urgent';
  return 'routine';
}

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

const DEFAULT_SHARED_EVENTS: ClinicalSharedEvent[] = [];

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

  // Mirror to Supabase PostgreSQL when a live session token is present
  if (getSupabaseAccessToken()) {
    const tempId = newEvent.id;
    const payload: Record<string, unknown> = {
      target_role: newEvent.targetRole,
      category: newEvent.category,
      title: newEvent.title,
      content: newEvent.content,
      priority: mapPriorityToDb(newEvent.priority),
    };
    if (newEvent.patientId && UUID_RE.test(newEvent.patientId)) {
      payload.patient_id = newEvent.patientId;
    }
    void supabaseCreateRecord<{ id?: string; created_at?: string }>('clinical_exchange_events', payload).then(
      (created) => {
        if (!created?.id) return;
        const latest = getSharedEvents();
        const patched = latest.map((evt) =>
          evt.id === tempId
            ? {
                ...evt,
                id: created.id as string,
                timestamp: created.created_at
                  ? new Date(created.created_at).toLocaleString()
                  : evt.timestamp,
              }
            : evt
        );
        saveSharedEvents(patched);
      }
    );
  }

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

  if (getSupabaseAccessToken() && UUID_RE.test(eventId)) {
    void supabaseUpdateRecord('clinical_exchange_events', eventId, {});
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
