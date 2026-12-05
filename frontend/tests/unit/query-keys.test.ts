import { describe, expect, it } from 'vitest';
import { queryKeys } from '@/hooks/query-keys';

describe('React Query Key Hierarchy', () => {
  it('constructs deterministic keys under shared domain roots for targeted invalidation', () => {
    expect(queryKeys.shgs.all).toEqual(['shgs']);
    expect(queryKeys.shgs.list({ districtId: 2 })).toEqual(['shgs', 'list', { districtId: 2 }]);
    expect(queryKeys.shgs.detail(12)).toEqual(['shgs', 'detail', 12]);
    expect(queryKeys.shgs.detail(undefined)).toEqual(['shgs', 'detail', null]);
  });

  it('distinguishes financial sub-resources cleanly', () => {
    expect(queryKeys.savings.ledger(4)).toEqual(['savings', 'ledger', 4]);
    expect(queryKeys.savings.passbook(9)).toEqual(['savings', 'passbook', 9]);
    expect(queryKeys.loans.schedule(7)).toEqual(['loans', 'schedule', 7]);
    expect(queryKeys.reconciliation.runs()).toEqual(['reconciliation', 'runs']);
    expect(queryKeys.reconciliation.exceptions('OPEN')).toEqual([
      'reconciliation',
      'exceptions',
      'OPEN',
    ]);
  });

  it('scopes dashboard summary queries by geography and active user', () => {
    expect(queryKeys.reports.summary('1', '3', 'dist_warangal')).toEqual([
      'reports',
      'summary',
      '1',
      '3',
      'dist_warangal',
    ]);
    expect(queryKeys.fieldOperations.dashboard()).toEqual(['field-operations', 'dashboard']);
    expect(queryKeys.meetings.detail(5)).toEqual(['meetings', 'detail', 5]);
    expect(queryKeys.audit.list()).toEqual(['audit-logs', 100]);
  });
});
