import { Injectable, BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { financialAdjustmentSchema, savingsCollectionSchema } from '../../contracts/validation';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { GeographyScopeService, AuthenticatedContext } from '../common/services/geography-scope.service';
import { postBalancedJournalEntry } from '../common/services/ledger.service';

@Injectable()
export class SavingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly idempotency: IdempotencyService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async listAccounts(user: AuthenticatedContext, shgId?: number) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    if (this.geoScope.isMemberPortalUserOnly(user)) {
      return this.prisma.savingsAccount.findMany({
        where: {
          shg: scopeWhere,
          memberId: user.memberId ?? -1,
          accountScope: 'MEMBER',
          ...(shgId ? { shgId } : {}),
        },
        include: {
          shg: { select: { id: true, groupCode: true, name: true } },
          member: { select: { id: true, systemMemberCode: true, fullName: true } },
        },
        orderBy: [{ shgId: 'asc' }, { accountScope: 'desc' }, { id: 'asc' }],
      });
    }
    return this.prisma.savingsAccount.findMany({
      where: {
        shg: scopeWhere,
        ...(shgId ? { shgId } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
      },
      orderBy: [{ shgId: 'asc' }, { accountScope: 'desc' }, { id: 'asc' }],
    });
  }

  async getShgLedger(user: AuthenticatedContext, shgId: number) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const shg = await this.prisma.shg.findFirst({
      where: { AND: [scopeWhere, { id: shgId }] },
      include: {
        savingsAccounts: {
          include: { member: { select: { id: true, fullName: true, systemMemberCode: true } } },
        },
        savingsSchedules: { orderBy: { periodMonth: 'desc' } },
      },
    });
    if (!shg) {
      throw new NotFoundException('SHG savings ledger not accessible in your scope');
    }

    const restrictPeerMemberData = this.geoScope.isMemberPortalUserOnly(user);
    const transactions = await this.prisma.savingsTransaction.findMany({
      where: {
        shgId,
        ...(restrictPeerMemberData ? { memberId: user.memberId ?? -1 } : {}),
      },
      include: {
        member: { select: { id: true, fullName: true, systemMemberCode: true } },
        receipt: true,
        adjustments: true,
      },
      orderBy: [{ transactionDate: 'desc' }, { id: 'desc' }],
      take: 200,
    });

    return {
      shg: {
        id: shg.id,
        groupCode: shg.groupCode,
        name: shg.name,
        monthlySavingsTarget: shg.monthlySavingsTarget,
      },
      corpusAccount: shg.savingsAccounts.find((a) => a.accountScope === 'SHG_CORPUS') || null,
      memberAccounts: shg.savingsAccounts.filter(
        (a) => a.accountScope === 'MEMBER' && (!restrictPeerMemberData || a.memberId === user.memberId),
      ),
      schedules: shg.savingsSchedules,
      transactions,
    };
  }

  async getMemberPassbook(user: AuthenticatedContext, memberId: number) {
    if (this.geoScope.isMemberPortalUserOnly(user) && user.memberId !== memberId) {
      throw new ForbiddenException('Members can only access their own savings passbook');
    }
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const account = await this.prisma.savingsAccount.findFirst({
      where: {
        memberId,
        accountScope: 'MEMBER',
        shg: scopeWhere,
      },
      include: {
        member: { select: { id: true, publicId: true, fullName: true, fullNameTe: true, systemMemberCode: true } },
        shg: { select: { id: true, groupCode: true, name: true, monthlySavingsTarget: true } },
      },
    });
    if (!account) {
      throw new NotFoundException('Member savings passbook not found in your scope');
    }

    const transactions = await this.prisma.savingsTransaction.findMany({
      where: { savingsAccountId: account.id },
      include: { receipt: true, adjustments: true },
      orderBy: [{ transactionDate: 'desc' }, { id: 'desc' }],
    });

    return { account, transactions };
  }

  async recordCollection(
    user: AuthenticatedContext,
    dto: z.infer<typeof savingsCollectionSchema>,
    requestId?: string,
  ) {
    const amountPaise = decimalStringToPaise(dto.amount);
    if (amountPaise <= 0n) {
      throw new BadRequestException('Savings collection amount must be greater than zero');
    }

    if (this.geoScope.isOrdinaryMemberOnly(user) && dto.memberId !== user.memberId) {
      throw new ForbiddenException('Members can only record savings collections for themselves');
    }

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const membership = await this.prisma.shgMembership.findFirst({
      where: {
        shgId: dto.shgId,
        memberId: dto.memberId,
        status: 'ACTIVE',
        shg: scopeWhere,
      },
    });
    if (!membership) {
      throw new ForbiddenException('Member does not belong to an active SHG in your scope');
    }

    try {
      const { data, replayed } = await this.idempotency.checkOrExecute(
        dto.idempotencyKey,
        'POST /api/v1/savings/collections',
        dto,
        async (persistInTx) => {
          return this.prisma.$transaction(async (tx) => {
            const duplicateRef = await tx.savingsTransaction.findUnique({
              where: { transactionReference: dto.transactionReference },
            });
            if (duplicateRef) {
              throw new ConflictException(
                `Duplicate transaction reference "${dto.transactionReference}" already exists`,
              );
            }

            const memberAcc = await tx.savingsAccount.findFirst({
              where: { shgId: dto.shgId, memberId: dto.memberId, accountScope: 'MEMBER' },
            });
            const corpusAcc = await tx.savingsAccount.findFirst({
              where: { shgId: dto.shgId, accountScope: 'SHG_CORPUS' },
            });
            if (!memberAcc || !corpusAcc) {
              throw new NotFoundException('Member or SHG corpus savings account missing');
            }

            const newMemberBal = decimalStringToPaise(memberAcc.currentBalance.toString()) + amountPaise;
            const newMemberDeposited =
              decimalStringToPaise(memberAcc.totalDeposited.toString()) + amountPaise;
            const newCorpusBal = decimalStringToPaise(corpusAcc.currentBalance.toString()) + amountPaise;
            const newCorpusDeposited =
              decimalStringToPaise(corpusAcc.totalDeposited.toString()) + amountPaise;

            // Optimistic concurrency lock on Member & Corpus accounts
            const memUpdate = await tx.savingsAccount.updateMany({
              where: { id: memberAcc.id, version: memberAcc.version },
              data: {
                currentBalance: paiseToDecimalString(newMemberBal),
                totalDeposited: paiseToDecimalString(newMemberDeposited),
                version: { increment: 1 },
              },
            });
            if (memUpdate.count === 0) {
              throw new ConflictException('Concurrent modification detected on member savings account');
            }

            const corpUpdate = await tx.savingsAccount.updateMany({
              where: { id: corpusAcc.id, version: corpusAcc.version },
              data: {
                currentBalance: paiseToDecimalString(newCorpusBal),
                totalDeposited: paiseToDecimalString(newCorpusDeposited),
                version: { increment: 1 },
              },
            });
            if (corpUpdate.count === 0) {
              throw new ConflictException('Concurrent modification detected on SHG corpus account');
            }

            const txNum = `SAVTX-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
            const auditRef = `AUD-SAV-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;

            let verificationStatus: 'VERIFIED' | 'PENDING' =
              dto.paymentMethod === 'CASH' ? 'VERIFIED' : 'PENDING';
            if (dto.paymentMethod === 'UPI' || dto.paymentMethod === 'BANK_TRANSFER') {
              const linkedPayment = await tx.payment.findUnique({
                where: { paymentReference: dto.transactionReference },
                select: { paymentStatus: true, amount: true },
              });
              if (linkedPayment) {
                if (['FAILED', 'AMOUNT_MISMATCH'].includes(linkedPayment.paymentStatus)) {
                  throw new ConflictException(
                    `Cannot post ${dto.paymentMethod} collection for ${linkedPayment.paymentStatus} payment "${dto.transactionReference}"`,
                  );
                }
                if (linkedPayment.paymentStatus === 'CONFIRMED') {
                  if (decimalStringToPaise(linkedPayment.amount.toString()) !== amountPaise) {
                    throw new ConflictException(
                      `Collection amount (${dto.amount}) does not match confirmed payment (${linkedPayment.amount.toString()})`,
                    );
                  }
                  verificationStatus = 'VERIFIED';
                }
              }
            }

            const savTx = await tx.savingsTransaction.create({
              data: {
                transactionNumber: txNum,
                savingsAccountId: memberAcc.id,
                shgId: dto.shgId,
                memberId: dto.memberId,
                transactionType: 'DEPOSIT',
                amount: paiseToDecimalString(amountPaise),
                balanceAfter: paiseToDecimalString(newMemberBal),
                paymentMethod: dto.paymentMethod,
                transactionReference: dto.transactionReference,
                transactionDate: new Date(dto.collectionDate),
                recordedByUserId: user.userId,
                verificationStatus,
                verifiedByUserId: verificationStatus === 'VERIFIED' ? user.userId : null,
                verifiedAt: verificationStatus === 'VERIFIED' ? new Date() : null,
                auditReference: auditRef,
                remarks: dto.remarks || 'Savings collection',
              },
            });

            const receiptNumber = `RCPT-SAV-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
            const receipt = await tx.receipt.create({
              data: {
                receiptNumber,
                verificationCode: this.crypto.generateReceiptVerificationCode(`${txNum}:${receiptNumber}`),
                receiptType: 'SAVINGS',
                savingsTransactionId: savTx.id,
                amount: paiseToDecimalString(amountPaise),
                issuedByUserId: user.userId,
              },
            });

            // Update monthly savings schedule if matching YYYY-MM exists
            const periodMonth = dto.collectionDate.slice(0, 7);
            const schedule = await tx.savingsSchedule.findUnique({
              where: { shgId_periodMonth: { shgId: dto.shgId, periodMonth } },
            });
            if (schedule) {
              const newColl = decimalStringToPaise(schedule.collectedTotal.toString()) + amountPaise;
              const exp = decimalStringToPaise(schedule.expectedTotal.toString());
              await tx.savingsSchedule.update({
                where: { id: schedule.id },
                data: {
                  collectedTotal: paiseToDecimalString(newColl),
                  status: newColl >= exp ? 'COMPLETED' : 'PARTIAL',
                },
              });
            }

            // Double-entry Journal Posting via unified atomic ledger helper
            const cashOrBankCode = dto.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
            await postBalancedJournalEntry(tx, {
              entryNumber: `JE-SAV-${crypto.randomUUID().slice(0, 12).toUpperCase()}`,
              referenceType: 'SAVINGS_TRANSACTION',
              referenceId: savTx.id,
              entryDate: new Date(dto.collectionDate),
              narration: `Savings deposit ${txNum} (${dto.paymentMethod})`,
              postedByUserId: user.userId,
              lines: [
                {
                  accountCode: cashOrBankCode,
                  debitPaise: amountPaise,
                  memo: `${dto.paymentMethod} receipt`,
                },
                {
                  accountCode: '2001-SAVINGS',
                  creditPaise: amountPaise,
                  memo: 'Member savings liability',
                },
              ],
            });

            await this.audit.log(
              {
                actorUserId: user.userId,
                actorUsername: user.username,
                action: 'SAVINGS_COLLECTION_POSTED',
                entityType: 'SAVINGS_TRANSACTION',
                entityId: savTx.id,
                newValues: {
                  transactionNumber: txNum,
                  amount: paiseToDecimalString(amountPaise),
                  memberBalanceAfter: paiseToDecimalString(newMemberBal),
                  shgCorpusAfter: paiseToDecimalString(newCorpusBal),
                },
                requestId,
              },
              tx,
            );

            const result = {
              transaction: savTx,
              receipt,
              memberBalanceAfter: paiseToDecimalString(newMemberBal),
              shgCorpusBalanceAfter: paiseToDecimalString(newCorpusBal),
            };
            if (persistInTx) {
              await persistInTx(tx, result);
            }
            return result;
          });
        },
      );
      return { ...data, idempotentReplay: replayed };
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(
          `Duplicate transaction reference "${dto.transactionReference}" already exists`,
        );
      }
      throw err;
    }
  }

  async createAdjustment(
    user: AuthenticatedContext,
    dto: z.infer<typeof financialAdjustmentSchema>,
    requestId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const scopedOrig = await this.prisma.savingsTransaction.findFirst({
      where: { id: dto.originalTransactionId, shg: scopeWhere },
      select: { id: true },
    });
    if (!scopedOrig) {
      throw new NotFoundException('Original savings transaction not found within your scope');
    }

    const amountPaise = decimalStringToPaise(dto.amount);

    try {
      const { data, replayed } = await this.idempotency.checkOrExecute(
        dto.idempotencyKey,
        'POST /api/v1/savings/adjustments',
        dto,
        async (persistInTx) => {
          return this.prisma.$transaction(async (tx) => {
          const origTx = await tx.savingsTransaction.findUnique({
            where: { id: dto.originalTransactionId },
          });
          if (!origTx) {
            throw new NotFoundException('Original savings transaction not found');
          }
          if (dto.adjustmentType === 'REVERSAL' && origTx.transactionType !== 'DEPOSIT') {
            throw new BadRequestException('Only original DEPOSIT transactions can be reversed');
          }
          if (dto.adjustmentType === 'REVERSAL' && origTx.isReversed) {
            throw new ConflictException('Transaction has already been reversed');
          }
          if (
            dto.adjustmentType === 'REVERSAL' &&
            amountPaise !== decimalStringToPaise(origTx.amount.toString())
          ) {
            throw new BadRequestException('Full reversal amount must match original transaction amount');
          }

          const memberAcc = await tx.savingsAccount.findUniqueOrThrow({
            where: { id: origTx.savingsAccountId },
          });
          const corpusAcc = await tx.savingsAccount.findFirstOrThrow({
            where: { shgId: origTx.shgId, accountScope: 'SHG_CORPUS' },
          });

          const isDebit = dto.adjustmentType === 'REVERSAL' || dto.adjustmentType === 'CORRECTION_DEBIT';
          const memBal = decimalStringToPaise(memberAcc.currentBalance.toString());
          const corpBal = decimalStringToPaise(corpusAcc.currentBalance.toString());
          const memDeposited = decimalStringToPaise(
            (memberAcc.totalDeposited ?? memberAcc.currentBalance).toString(),
          );
          const corpDeposited = decimalStringToPaise(
            (corpusAcc.totalDeposited ?? corpusAcc.currentBalance).toString(),
          );

          const nextMemBal = isDebit ? memBal - amountPaise : memBal + amountPaise;
          const nextCorpBal = isDebit ? corpBal - amountPaise : corpBal + amountPaise;
          const nextMemDeposited = isDebit ? memDeposited - amountPaise : memDeposited + amountPaise;
          const nextCorpDeposited = isDebit ? corpDeposited - amountPaise : corpDeposited + amountPaise;

          if (
            nextMemBal < 0n ||
            nextCorpBal < 0n ||
            nextMemDeposited < 0n ||
            nextCorpDeposited < 0n
          ) {
            throw new BadRequestException('Insufficient balance to post reversal or debit adjustment');
          }

          const memUp = await tx.savingsAccount.updateMany({
            where: { id: memberAcc.id, version: memberAcc.version },
            data: {
              currentBalance: paiseToDecimalString(nextMemBal),
              totalDeposited: paiseToDecimalString(nextMemDeposited),
              version: { increment: 1 },
            },
          });
          if (memUp.count === 0) throw new ConflictException('Concurrent lock failure on member account');

          const corpUp = await tx.savingsAccount.updateMany({
            where: { id: corpusAcc.id, version: corpusAcc.version },
            data: {
              currentBalance: paiseToDecimalString(nextCorpBal),
              totalDeposited: paiseToDecimalString(nextCorpDeposited),
              version: { increment: 1 },
            },
          });
          if (corpUp.count === 0) throw new ConflictException('Concurrent lock failure on corpus account');

          if (dto.adjustmentType === 'REVERSAL') {
            const revLock = await tx.savingsTransaction.updateMany({
              where: { id: origTx.id, isReversed: false },
              data: { isReversed: true },
            });
            if (revLock.count === 0) {
              throw new ConflictException('Transaction has already been reversed concurrently');
            }
          }

          // Derive deterministic reference from idempotencyKey so stale lock recovery can never double-post
          const adjSuffix = this.crypto.sha256Hex(dto.idempotencyKey).slice(0, 12).toUpperCase();
          const adjTxNum = `ADJTX-${adjSuffix}`;
          const adjTx = await tx.savingsTransaction.create({
            data: {
              transactionNumber: adjTxNum,
              savingsAccountId: memberAcc.id,
              shgId: origTx.shgId,
              memberId: origTx.memberId,
              transactionType: dto.adjustmentType,
              amount: isDebit ? `-${paiseToDecimalString(amountPaise)}` : paiseToDecimalString(amountPaise),
              balanceAfter: paiseToDecimalString(nextMemBal),
              paymentMethod: 'ADJUSTMENT',
              transactionReference: `ADJ-REF-${origTx.id}-${adjSuffix}`,
              transactionDate: new Date(),
              recordedByUserId: user.userId,
              verificationStatus: 'VERIFIED',
              verifiedByUserId: user.userId,
              verifiedAt: new Date(),
              auditReference: `AUD-ADJ-${origTx.id}`,
              remarks: `${dto.adjustmentType}: ${dto.reason}`,
            },
          });

          const adjustment = await tx.financialAdjustment.create({
            data: {
              adjustmentNumber: `ADJ-${adjSuffix}`,
              originalTransactionId: origTx.id,
              adjustmentType: dto.adjustmentType,
              amount: paiseToDecimalString(amountPaise),
              reason: dto.reason,
              createdByUserId: user.userId,
              status: 'POSTED',
            },
          });

          // Synchronize monthly savings schedule collectedTotal with the adjustment
          const periodMonth = origTx.transactionDate.toISOString().slice(0, 7);
          const schedule = tx.savingsSchedule?.findUnique
            ? await tx.savingsSchedule.findUnique({
                where: { shgId_periodMonth: { shgId: origTx.shgId, periodMonth } },
              })
            : null;
          if (schedule) {
            const curColl = decimalStringToPaise(schedule.collectedTotal.toString());
            const exp = decimalStringToPaise(schedule.expectedTotal.toString());
            const nextColl = isDebit
              ? curColl > amountPaise
                ? curColl - amountPaise
                : 0n
              : curColl + amountPaise;
            await tx.savingsSchedule.update({
              where: { id: schedule.id },
              data: {
                collectedTotal: paiseToDecimalString(nextColl),
                status: nextColl >= exp ? 'COMPLETED' : nextColl > 0n ? 'PARTIAL' : 'PENDING',
              },
            });
          }

          // Trace original underlying payment method if adjusting a prior adjustment record
          let effectivePaymentMethod = origTx.paymentMethod;
          if (effectivePaymentMethod === 'ADJUSTMENT' && tx.financialAdjustment?.findFirst) {
            const parentAdj = await tx.financialAdjustment.findFirst({
              where: {
                originalTransaction: { savingsAccountId: origTx.savingsAccountId },
                adjustmentNumber: origTx.transactionNumber.replace(/^ADJTX-/, 'ADJ-'),
              },
              include: { originalTransaction: { select: { paymentMethod: true } } },
            });
            if (parentAdj?.originalTransaction?.paymentMethod) {
              effectivePaymentMethod = parentAdj.originalTransaction.paymentMethod;
            }
          }
          const cashOrBankCode = effectivePaymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
          await postBalancedJournalEntry(tx, {
            entryNumber: `JE-ADJ-${adjSuffix}`,
            referenceType: 'FINANCIAL_ADJUSTMENT',
            referenceId: adjustment.id,
            entryDate: new Date(),
            narration: `${dto.adjustmentType} for ${origTx.transactionNumber}: ${dto.reason}`,
            postedByUserId: user.userId,
            lines: [
              {
                accountCode: cashOrBankCode,
                debitPaise: isDebit ? 0n : amountPaise,
                creditPaise: isDebit ? amountPaise : 0n,
                memo: `${dto.adjustmentType} cash/bank offset`,
              },
              {
                accountCode: '2001-SAVINGS',
                debitPaise: isDebit ? amountPaise : 0n,
                creditPaise: isDebit ? 0n : amountPaise,
                memo: `${dto.adjustmentType} member savings adjustment`,
              },
            ],
          });

          await this.audit.log(
            {
              actorUserId: user.userId,
              actorUsername: user.username,
              action: `SAVINGS_${dto.adjustmentType}`,
              entityType: 'FINANCIAL_ADJUSTMENT',
              entityId: adjustment.id,
              previousValues: { originalTransactionId: origTx.id, memberBalance: memberAcc.currentBalance },
              newValues: { adjustmentTxId: adjTx.id, memberBalanceAfter: paiseToDecimalString(nextMemBal) },
              reason: dto.reason,
              requestId,
            },
            tx,
          );

          const result = {
            adjustment,
            ledgerEntry: adjTx,
            memberBalanceAfter: paiseToDecimalString(nextMemBal),
            shgCorpusBalanceAfter: paiseToDecimalString(nextCorpBal),
          };
          if (persistInTx) {
            await persistInTx(tx, result);
          }
          return result;
        });
      },
    );
      return { ...data, idempotentReplay: replayed };
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Adjustment for this idempotencyKey or reference already exists');
      }
      throw err;
    }
  }
}
