import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async runReconciliation(
    user: AuthenticatedContext,
    periodStart: string,
    periodEnd: string,
    requestId?: string,
  ) {
    const start = new Date(periodStart);
    const end = new Date(periodEnd);
    end.setHours(23, 59, 59, 999);

    const isStatewide = this.geoScope.hasStatewideAccess(user);
    const scopeWhere = this.geoScope.buildShgWhere(user);

    const payments = await this.prisma.payment.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        ...(isStatewide ? {} : { shg: scopeWhere }),
      },
    });

    const events = isStatewide
      ? await this.prisma.paymentProviderEvent.findMany({
          where: { receivedAt: { gte: start, lte: end } },
        })
      : [];

    let expectedPaise = 0n;
    let recordedPaise = 0n;
    let confirmedPaise = 0n;
    let matchedCount = 0;
    let exceptionCount = 0;

    return this.prisma.$transaction(async (tx) => {
      const run = await tx.paymentReconciliationRun.create({
        data: {
          runNumber: `REC-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
          periodStart: start,
          periodEnd: end,
          expectedTotal: '0.00',
          recordedTotal: '0.00',
          confirmedTotal: '0.00',
          varianceAmount: '0.00',
          runByUserId: user.userId,
        },
      });

      for (const p of payments) {
        const pAmt = decimalStringToPaise(p.amount.toString());
        expectedPaise += pAmt;
        recordedPaise += pAmt;

        // Only bank/gateway CONFIRMED payments count as settled confirmed funds.
        // Unverified CASH_RECORDED stays unconfirmed until supervisor verification.
        let cAmt = 0n;
        if (p.paymentStatus === 'CONFIRMED') {
          cAmt = pAmt;
        } else if (p.paymentStatus === 'AMOUNT_MISMATCH') {
          cAmt = events
            .filter((ev) => ev.paymentId === p.id && (!ev.eventType || ev.eventType === 'PAYMENT_CAPTURED'))
            .reduce((acc, ev) => acc + decimalStringToPaise(ev.amount.toString()), 0n);
        }

        confirmedPaise += cAmt;
        const diff = pAmt - cAmt;

        if (diff === 0n && p.paymentStatus === 'CONFIRMED') matchedCount++;
        else exceptionCount++;

        await tx.reconciliationItem.create({
          data: {
            reconciliationRunId: run.id,
            paymentId: p.id,
            expectedAmount: paiseToDecimalString(pAmt),
            recordedAmount: paiseToDecimalString(pAmt),
            confirmedAmount: paiseToDecimalString(cAmt),
            difference: paiseToDecimalString(diff),
            status: diff === 0n && p.paymentStatus === 'CONFIRMED' ? 'MATCHED' : 'UNMATCHED',
          },
        });

        if (diff !== 0n || p.paymentStatus !== 'CONFIRMED') {
          const existingExc = await tx.reconciliationException.findFirst({
            where: { paymentRef: p.paymentReference, status: 'OPEN' },
          });
          if (!existingExc) {
            const exceptionType =
              p.paymentStatus === 'CASH_RECORDED'
                ? 'UNVERIFIED_CASH'
                : p.paymentStatus === 'AMOUNT_MISMATCH'
                  ? 'AMOUNT_DIFF'
                  : p.paymentStatus === 'FAILED'
                    ? 'PROVIDER_FAILED'
                    : 'UNCONFIRMED';
            await tx.reconciliationException.create({
              data: {
                reconciliationRunId: run.id,
                exceptionType,
                paymentRef: p.paymentReference,
                expectedAmount: paiseToDecimalString(pAmt),
                receivedAmount: paiseToDecimalString(cAmt),
                status: 'OPEN',
                resolutionNotes: `Reconciliation variance (${p.paymentStatus}) for ${p.paymentNumber}`,
              },
            });
          }
        }
      }

      // Flag orphan provider events not tied to any payment; only CAPTURED inflows count toward confirmedTotal
      for (const ev of events) {
        if (!ev.paymentId) {
          exceptionCount++;
          const evAmt = decimalStringToPaise(ev.amount.toString());
          const isCaptured = !ev.eventType || ev.eventType === 'PAYMENT_CAPTURED';
          if (isCaptured) {
            confirmedPaise += evAmt;
          }
          const existingExc = await tx.reconciliationException.findFirst({
            where: { paymentRef: ev.paymentRef || ev.providerEventId, status: 'OPEN' },
          });
          if (!existingExc) {
            await tx.reconciliationException.create({
              data: {
                reconciliationRunId: run.id,
                exceptionType: 'UNMATCHED_PAYMENT',
                paymentRef: ev.paymentRef || ev.providerEventId,
                expectedAmount: '0.00',
                receivedAmount: paiseToDecimalString(isCaptured ? evAmt : 0n),
                status: 'OPEN',
                resolutionNotes: `Orphan provider event (${ev.eventType || 'PAYMENT_CAPTURED'}) with no matching payment record`,
              },
            });
          }
        }
      }

      const variance = expectedPaise - confirmedPaise;
      const updatedRun = await tx.paymentReconciliationRun.update({
        where: { id: run.id },
        data: {
          expectedTotal: paiseToDecimalString(expectedPaise),
          recordedTotal: paiseToDecimalString(recordedPaise),
          confirmedTotal: paiseToDecimalString(confirmedPaise),
          varianceAmount: paiseToDecimalString(variance),
          matchedCount,
          exceptionCount,
        },
        include: { items: true, exceptions: true },
      });

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'RECONCILIATION_RUN_EXECUTED',
          entityType: 'RECONCILIATION_RUN',
          entityId: run.id,
          newValues: {
            runNumber: run.runNumber,
            matchedCount,
            exceptionCount,
            varianceAmount: paiseToDecimalString(variance),
          },
          requestId,
        },
        tx,
      );

      return updatedRun;
    });
  }

  async listReconciliationRuns(user: AuthenticatedContext) {
    return this.prisma.paymentReconciliationRun.findMany({
      where: this.geoScope.hasStatewideAccess(user) ? undefined : { runByUserId: user.userId },
      include: {
        _count: { select: { items: true, exceptions: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  async listExceptions(user: AuthenticatedContext, status?: string) {
    if (this.geoScope.hasStatewideAccess(user)) {
      return this.prisma.reconciliationException.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: 'desc' },
      });
    }
    return this.prisma.reconciliationException.findMany({
      where: {
        ...(status ? { status } : {}),
        run: { runByUserId: user.userId },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveException(
    user: AuthenticatedContext,
    id: number,
    status: 'RESOLVED' | 'ESCALATED',
    notes: string,
    requestId?: string,
    evidenceRef?: string,
  ) {
    const trimmedNotes = (notes || '').trim();
    if (trimmedNotes.length < 10) {
      throw new BadRequestException(
        'Resolution notes must include at least 10 characters of verification detail',
      );
    }

    const exc = await this.prisma.reconciliationException.findFirst({
      where: {
        id,
        ...(this.geoScope.hasStatewideAccess(user) ? {} : { run: { runByUserId: user.userId } }),
      },
    });
    if (!exc) throw new NotFoundException('Reconciliation exception not found');
    if (exc.status === 'RESOLVED') {
      throw new ConflictException('Reconciliation exception is already RESOLVED and cannot be modified');
    }

    const combinedNotes = evidenceRef
      ? `[Ref: ${evidenceRef.trim()}] ${trimmedNotes}`
      : trimmedNotes;

    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.reconciliationException.updateMany({
        where: { id, status: { in: ['OPEN', 'ESCALATED'] } },
        data: {
          status,
          resolutionNotes: combinedNotes,
          resolvedByUserId: user.userId,
          resolvedAt: new Date(),
        },
      });
      if (claim.count === 0) {
        throw new ConflictException('Reconciliation exception was finalized concurrently');
      }
      const updated = await tx.reconciliationException.findUniqueOrThrow({ where: { id } });

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `RECONCILIATION_EXCEPTION_${status}`,
          entityType: 'RECONCILIATION_EXCEPTION',
          entityId: id,
          previousValues: { status: exc.status, resolutionNotes: exc.resolutionNotes },
          newValues: { status, resolutionNotes: combinedNotes },
          reason: combinedNotes,
          requestId,
        },
        tx,
      );
      return updated;
    });
  }
}
