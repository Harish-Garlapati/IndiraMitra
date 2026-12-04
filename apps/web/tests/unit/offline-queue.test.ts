import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearSyncedOfflineEntries,
  enqueueOfflineEntry,
  getDeviceId,
  listOfflineQueue,
  updateOfflineQueueStatus,
} from '@/lib/offline-queue';

function createLocalStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('Offline Field Collection Queue', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    (globalThis as { window?: unknown }).window = {
      localStorage: createLocalStorageMock(),
    };
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('generates and persists a stable device identifier', () => {
    const first = getDeviceId();
    const second = getDeviceId();
    expect(first).toMatch(/^PWA-[0-9A-F]{8}$/);
    expect(second).toBe(first);
  });

  it('enqueues entries strictly in PENDING_SYNC state with UUID and timestamp', () => {
    const entry = enqueueOfflineEntry('SAVINGS_COLLECTION', {
      shgId: 1,
      memberId: 10,
      amount: '500.00',
    });

    expect(entry.status).toBe('PENDING_SYNC');
    expect(entry.clientEventUuid).toMatch(/^[0-9a-f-]{36}$/i);
    expect(new Date(entry.clientCreatedAt).toString()).not.toBe('Invalid Date');
    expect(listOfflineQueue()).toHaveLength(1);
  });

  it('updates sync statuses including server-flagged conflicts and preserves pending/conflict items on clear', () => {
    const synced = enqueueOfflineEntry('SAVINGS_COLLECTION', { shgId: 1, amount: '500.00' });
    const dup = enqueueOfflineEntry('FIELD_VISIT', { shgId: 2, purpose: 'Checkup' });
    const conflict = enqueueOfflineEntry('SAVINGS_COLLECTION', { shgId: 3, amount: '750.00' });
    const failed = enqueueOfflineEntry('SAVINGS_COLLECTION', { shgId: 5, amount: '300.00' });
    const stillPending = enqueueOfflineEntry('FIELD_VISIT', { shgId: 4, purpose: 'Audit' });

    const updated = updateOfflineQueueStatus([
      { clientEventUuid: synced.clientEventUuid, status: 'SYNCED' },
      { clientEventUuid: dup.clientEventUuid, status: 'DUPLICATE_IGNORED' },
      {
        clientEventUuid: conflict.clientEventUuid,
        status: 'CONFLICT',
        reason: 'Member savings period already closed',
      },
      {
        clientEventUuid: failed.clientEventUuid,
        status: 'FAILED',
        reason: 'Target SHG outside geographic scope',
      },
    ]);

    expect(updated.find((e) => e.clientEventUuid === synced.clientEventUuid)?.status).toBe('SYNCED');
    expect(updated.find((e) => e.clientEventUuid === dup.clientEventUuid)?.status).toBe('SYNCED');
    expect(updated.find((e) => e.clientEventUuid === conflict.clientEventUuid)).toMatchObject({
      status: 'CONFLICT',
      errorMessage: 'Member savings period already closed',
    });
    expect(updated.find((e) => e.clientEventUuid === failed.clientEventUuid)).toMatchObject({
      status: 'PENDING_SYNC',
      errorMessage: 'Target SHG outside geographic scope',
    });

    const remaining = clearSyncedOfflineEntries();
    expect(remaining.map((e) => e.clientEventUuid)).toEqual([
      stillPending.clientEventUuid,
      failed.clientEventUuid,
      conflict.clientEventUuid,
    ]);
  });

  it('isolates offline queue storage per authenticated user on shared tablets', () => {
    const entryA = enqueueOfflineEntry('SAVINGS_COLLECTION', { shgId: 1, amount: '100.00' }, 'officer-a');
    const entryB = enqueueOfflineEntry('FIELD_VISIT', { shgId: 2, purpose: 'Inspect' }, 'officer-b');

    expect(listOfflineQueue('officer-a').map((e) => e.clientEventUuid)).toEqual([entryA.clientEventUuid]);
    expect(listOfflineQueue('officer-b').map((e) => e.clientEventUuid)).toEqual([entryB.clientEventUuid]);
  });
});
