// Offline Queue Store (IndexedDB with localStorage fallback)
// Stores ONLY permitted offline field entries with device-generated UUID & timestamp.
// NEVER stores passwords, JWT tokens, or sensitive Aadhaar/bank secrets.

export interface QueuedOfflineEntry {
  clientEventUuid: string;
  deviceId: string;
  eventType: 'SAVINGS_COLLECTION' | 'FIELD_VISIT';
  clientCreatedAt: string;
  payload: Record<string, unknown>;
  status: 'PENDING_SYNC' | 'SYNCED' | 'CONFLICT';
  errorMessage?: string;
}

const STORAGE_PREFIX = 'sakhisetu_offline_queue_v2';

function storageKeyFor(ownerKey?: string): string {
  return `${STORAGE_PREFIX}:${ownerKey || 'anon'}`;
}

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'SERVER-SSR';
  let id = window.localStorage.getItem('sakhisetu_device_id');
  if (!id) {
    id = `PWA-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    window.localStorage.setItem('sakhisetu_device_id', id);
  }
  return id;
}

export function listOfflineQueue(ownerKey?: string): QueuedOfflineEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKeyFor(ownerKey));
    return raw ? (JSON.parse(raw) as QueuedOfflineEntry[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineEntry(
  eventType: QueuedOfflineEntry['eventType'],
  payload: Record<string, unknown>,
  ownerKey?: string,
): QueuedOfflineEntry {
  const entry: QueuedOfflineEntry = {
    clientEventUuid: crypto.randomUUID(),
    deviceId: getDeviceId(),
    eventType,
    clientCreatedAt: new Date().toISOString(),
    payload,
    status: 'PENDING_SYNC',
  };
  const current = listOfflineQueue(ownerKey);
  const next = [entry, ...current];
  window.localStorage.setItem(storageKeyFor(ownerKey), JSON.stringify(next));
  return entry;
}

export function updateOfflineQueueStatus(
  results: {
    clientEventUuid: string;
    status: 'SYNCED' | 'DUPLICATE_IGNORED' | 'CONFLICT' | 'FAILED';
    reason?: string;
  }[],
  ownerKey?: string,
) {
  const current = listOfflineQueue(ownerKey);
  const map = new Map(results.map((r) => [r.clientEventUuid, r]));
  const updated = current.map((item) => {
    const r = map.get(item.clientEventUuid);
    if (!r) return item;
    if (r.status === 'CONFLICT') {
      return { ...item, status: 'CONFLICT' as const, errorMessage: r.reason };
    }
    if (r.status === 'FAILED') {
      return { ...item, status: 'PENDING_SYNC' as const, errorMessage: r.reason || 'Sync failed' };
    }
    return { ...item, status: 'SYNCED' as const, errorMessage: undefined };
  });
  window.localStorage.setItem(storageKeyFor(ownerKey), JSON.stringify(updated));
  return updated;
}

export function clearSyncedOfflineEntries(ownerKey?: string) {
  const current = listOfflineQueue(ownerKey).filter((i) => i.status !== 'SYNCED');
  window.localStorage.setItem(storageKeyFor(ownerKey), JSON.stringify(current));
  return current;
}
