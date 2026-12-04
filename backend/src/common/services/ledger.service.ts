import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { decimalStringToPaise, paiseToDecimalString } from '../../../contracts/shared-types';
import { PrismaService } from '../../database/prisma.service';

export interface ChartOfAccountSpec {
  code: string;
  name: string;
  accountType: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
}

export const STANDARD_COA: Record<string, ChartOfAccountSpec> = {
  '1001-CASH': {
    code: '1001-CASH',
    name: 'SHG Cash in Hand (Demo)',
    accountType: 'ASSET',
  },
  '1002-BANK': {
    code: '1002-BANK',
    name: 'SHG Linked Bank Accounts (Demo)',
    accountType: 'ASSET',
  },
  '1101-LOANS': {
    code: '1101-LOANS',
    name: 'Member Loan Receivable (Demo)',
    accountType: 'ASSET',
  },
  '2001-SAVINGS': {
    code: '2001-SAVINGS',
    name: 'Member Savings Liability (Demo)',
    accountType: 'LIABILITY',
  },
  '2101-EXT-LOANS': {
    code: '2101-EXT-LOANS',
    name: 'External Borrowings Payable (Demo)',
    accountType: 'LIABILITY',
  },
  '4001-INT': {
    code: '4001-INT',
    name: 'Loan Interest Income (Demo)',
    accountType: 'INCOME',
  },
  '4002-FEES': {
    code: '4002-FEES',
    name: 'Loan Fee & Penalty Income (Demo)',
    accountType: 'INCOME',
  },
};

export interface JournalLineInput {
  accountCode: string;
  debitPaise?: bigint;
  creditPaise?: bigint;
  memo?: string;
}

export interface BalancedJournalPostInput {
  entryNumber: string;
  referenceType: string;
  referenceId: number;
  entryDate: Date;
  narration: string;
  postedByUserId: number;
  lines: JournalLineInput[];
}

export function computeNormalBalanceDeltaPaise(
  accountType: string,
  debitPaise: bigint,
  creditPaise: bigint,
): bigint {
  return accountType === 'ASSET' || accountType === 'EXPENSE'
    ? debitPaise - creditPaise
    : creditPaise - debitPaise;
}

type TxLike = {
  financialAccount?: {
    findUnique?: PrismaService['financialAccount']['findUnique'];
    upsert?: PrismaService['financialAccount']['upsert'];
    update?: PrismaService['financialAccount']['update'];
  };
  journalEntry?: {
    create?: PrismaService['journalEntry']['create'];
  };
  journalEntryLine?: {
    createMany?: PrismaService['journalEntryLine']['createMany'];
  };
};

/**
 * Shared atomic double-entry journal posting helper.
 * Guarantees exact BigInt debit == credit balance, single-sided positive lines,
 * automatic COA resolution, and atomic update of cached financial_accounts.balance.
 */
export async function postBalancedJournalEntry(
  tx: Prisma.TransactionClient | TxLike,
  input: BalancedJournalPostInput,
) {
  const txLike = tx as unknown as TxLike;
  if (!txLike.financialAccount?.findUnique || !txLike.journalEntry?.create || !txLike.journalEntryLine?.createMany) {
    return null;
  }

  let totalDebit = 0n;
  let totalCredit = 0n;
  const activeLines: Array<{
    accountCode: string;
    debitPaise: bigint;
    creditPaise: bigint;
    memo?: string;
  }> = [];

  for (const line of input.lines) {
    const dr = line.debitPaise ?? 0n;
    const cr = line.creditPaise ?? 0n;
    if (dr < 0n || cr < 0n) {
      throw new BadRequestException('Journal entry line amounts cannot be negative');
    }
    if ((dr > 0n && cr > 0n) || (dr === 0n && cr === 0n)) {
      throw new BadRequestException('Each journal entry line must have either positive debit or positive credit');
    }
    totalDebit += dr;
    totalCredit += cr;
    activeLines.push({
      accountCode: line.accountCode,
      debitPaise: dr,
      creditPaise: cr,
      memo: line.memo,
    });
  }

  if (activeLines.length < 2 || totalDebit === 0n || totalDebit !== totalCredit) {
    throw new BadRequestException(
      `Unbalanced journal entry ${input.entryNumber}: debit=${totalDebit.toString()} credit=${totalCredit.toString()}`,
    );
  }

  const resolvedAccounts = new Map<
    string,
    { id: number; code: string; accountType: string; balance: Prisma.Decimal | string }
  >();

  for (const line of activeLines) {
    if (resolvedAccounts.has(line.accountCode)) continue;
    let acc = await txLike.financialAccount.findUnique({
      where: { code: line.accountCode },
    });
    if (!acc && STANDARD_COA[line.accountCode] && txLike.financialAccount.upsert) {
      const spec = STANDARD_COA[line.accountCode];
      acc = await txLike.financialAccount.upsert({
        where: { code: spec.code },
        update: {},
        create: {
          code: spec.code,
          name: spec.name,
          accountType: spec.accountType,
        },
      });
    }
    if (!acc) {
      return null;
    }
    resolvedAccounts.set(line.accountCode, acc);
  }

  const je = await txLike.journalEntry.create({
    data: {
      entryNumber: input.entryNumber,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      entryDate: input.entryDate,
      narration: input.narration.slice(0, 300),
      postedByUserId: input.postedByUserId,
    },
  });

  await txLike.journalEntryLine.createMany({
    data: activeLines.map((line) => {
      const acc = resolvedAccounts.get(line.accountCode)!;
      return {
        journalEntryId: je.id,
        financialAccountId: acc.id,
        debit: paiseToDecimalString(line.debitPaise),
        credit: paiseToDecimalString(line.creditPaise),
        ...(line.memo ? { memo: line.memo.slice(0, 200) } : {}),
      };
    }),
  });

  // Synchronize cached financial_accounts.balance in the exact same transaction
  if (txLike.financialAccount.update) {
    const netDeltaByCode = new Map<string, bigint>();
    for (const line of activeLines) {
      const acc = resolvedAccounts.get(line.accountCode)!;
      const delta = computeNormalBalanceDeltaPaise(acc.accountType, line.debitPaise, line.creditPaise);
      netDeltaByCode.set(line.accountCode, (netDeltaByCode.get(line.accountCode) ?? 0n) + delta);
    }
    for (const [code, deltaPaise] of netDeltaByCode.entries()) {
      if (deltaPaise === 0n) continue;
      const acc = resolvedAccounts.get(code)!;
      const nextBal = decimalStringToPaise(acc.balance.toString()) + deltaPaise;
      await txLike.financialAccount.update({
        where: { id: acc.id },
        data: { balance: paiseToDecimalString(nextBal) },
      });
    }
  }

  return je;
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async postBalancedEntry(
    tx: Prisma.TransactionClient,
    input: BalancedJournalPostInput,
  ) {
    return postBalancedJournalEntry(tx, input);
  }

  /**
   * Explicitly rebuilds financial_accounts.balance solely from immutable journal_entry_lines.
   * Never invoked automatically during read-only reconciliation.
   */
  async recalculateAccountBalancesFromJournal(tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;
    const accounts = await client.financialAccount.findMany();
    const lines = await client.journalEntryLine.findMany();

    const sumsByAcc = new Map<number, { dr: bigint; cr: bigint }>();
    for (const l of lines) {
      const cur = sumsByAcc.get(l.financialAccountId) ?? { dr: 0n, cr: 0n };
      cur.dr += decimalStringToPaise(l.debit.toString());
      cur.cr += decimalStringToPaise(l.credit.toString());
      sumsByAcc.set(l.financialAccountId, cur);
    }

    const updated: Array<{ code: string; previous: string; recalculated: string }> = [];
    for (const acc of accounts) {
      const sums = sumsByAcc.get(acc.id) ?? { dr: 0n, cr: 0n };
      const expected = computeNormalBalanceDeltaPaise(acc.accountType, sums.dr, sums.cr);
      const expectedStr = paiseToDecimalString(expected);
      if (decimalStringToPaise(acc.balance.toString()) !== expected) {
        await client.financialAccount.update({
          where: { id: acc.id },
          data: { balance: expectedStr },
        });
        updated.push({
          code: acc.code,
          previous: acc.balance.toString(),
          recalculated: expectedStr,
        });
      }
    }
    return updated;
  }
}
