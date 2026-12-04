import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { loanApplicationSchema, loanRepaymentSchema } from '@sakhisetu/validation';
import { decimalStringToPaise, paiseToDecimalString } from '@sakhisetu/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';
import { allocateRepaymentAcrossEmis, generateLoanEmiSchedule } from './loan-math';

@Injectable()
export class LoansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly idempotency: IdempotencyService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async listApplications(user: AuthenticatedContext, status?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const memberOnlyFilter =
      this.geoScope.isMemberPortalUserOnly(user) ? { memberId: user.memberId ?? -1 } : {};
    return this.prisma.loanApplication.findMany({
      where: {
        shg: scopeWhere,
        ...memberOnlyFilter,
        ...(status ? { status } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        approvals: true,
        loanAccount: { select: { id: true, loanNumber: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listLoans(user: AuthenticatedContext, status?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const memberRestrict =
      this.geoScope.isOrdinaryMemberOnly(user) ||
      (this.geoScope.isMemberPortalUserOnly(user) && !user.permissions.includes('loan:repay'))
        ? { memberId: user.memberId ?? -1 }
        : {};
    return this.prisma.loanAccount.findMany({
      where: {
        shg: scopeWhere,
        ...memberRestrict,
        ...(status ? { status } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true, district: { select: { name: true } } } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        loanApplication: { select: { applicationNumber: true, purpose: true, groupResolutionRef: true } },
        schedules: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            installments: {
              where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
              orderBy: { installmentNumber: 'asc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOneLoan(user: AuthenticatedContext, idOrNumber: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const memberRestrict =
      this.geoScope.isOrdinaryMemberOnly(user) ||
      (this.geoScope.isMemberPortalUserOnly(user) && !user.permissions.includes('loan:repay'))
        ? { memberId: user.memberId ?? -1 }
        : {};
    const isNumeric = /^\d+$/.test(idOrNumber);
    const loan = await this.prisma.loanAccount.findFirst({
      where: {
        shg: scopeWhere,
        ...memberRestrict,
        ...(isNumeric ? { id: Number(idOrNumber) } : { publicId: idOrNumber }),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true, phoneMasked: true } },
        loanApplication: { include: { approvals: true } },
        disbursements: true,
        schedules: {
          orderBy: { version: 'desc' },
          take: 1,
          include: { installments: { orderBy: { installmentNumber: 'asc' } } },
        },
        repayments: {
          orderBy: { repaymentDate: 'desc' },
          include: { allocations: true, receipt: true },
        },
        closure: true,
      },
    });
    if (!loan) {
      throw new NotFoundException('Loan account not found in your authorized scope');
    }
    return loan;
  }

  async getSchedule(user: AuthenticatedContext, loanId: number) {
    const loan = await this.findOneLoan(user, String(loanId));
    return {
      loanNumber: loan.loanNumber,
      lenderCategory: loan.lenderCategory,
      lenderName: loan.lenderName,
      sanctionedPrincipal: loan.sanctionedPrincipal,
      outstandingPrincipal: loan.outstandingPrincipal,
      outstandingInterest: loan.outstandingInterest,
      outstandingFees: loan.outstandingFees,
      status: loan.status,
      schedule: loan.schedules[0] || null,
    };
  }

  async createApplication(
    user: AuthenticatedContext,
    dto: z.infer<typeof loanApplicationSchema>,
    requestId?: string,
  ) {
    if (this.geoScope.isMemberPortalUserOnly(user) && dto.memberId !== user.memberId) {
      throw new ForbiddenException('Members can only submit loan applications for themselves');
    }
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const membership = await this.prisma.shgMembership.findFirst({
      where: { shgId: dto.shgId, memberId: dto.memberId, status: 'ACTIVE', shg: scopeWhere },
    });
    if (!membership) {
      throw new ForbiddenException('Member or SHG is not active within your geographic scope');
    }

    return this.prisma.$transaction(async (tx) => {
      const appNum = `LAPP-${crypto.randomUUID().slice(0, 10).toUpperCase()}-${dto.memberId}`;
      const app = await tx.loanApplication.create({
        data: {
          applicationNumber: appNum,
          shgId: dto.shgId,
          memberId: dto.memberId,
          lenderCategory: dto.lenderCategory,
          lenderName: dto.lenderName,
          purpose: dto.purpose,
          requestedPrincipal: dto.requestedPrincipal,
          annualInterestRate: dto.annualInterestRate,
          tenureMonths: dto.tenureMonths,
          groupResolutionRef: dto.groupResolutionRef,
          resolutionDate: new Date(dto.resolutionDate),
          status: 'SUBMITTED',
          submittedByUserId: user.userId,
        },
      });

      const wf = await tx.approvalWorkflow.findUnique({ where: { code: 'WF_LOAN_SANCTION' } });
      if (wf) {
        await tx.approvalRequest.create({
          data: {
            workflowId: wf.id,
            entityType: 'LOAN_APPLICATION',
            entityId: app.id,
            makerUserId: user.userId,
            payloadSnapshot: {
              applicationNumber: appNum,
              principal: dto.requestedPrincipal,
              lenderCategory: dto.lenderCategory,
            },
            status: 'PENDING',
          },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'LOAN_APPLICATION_SUBMITTED',
          entityType: 'LOAN_APPLICATION',
          entityId: app.id,
          newValues: {
            applicationNumber: appNum,
            requestedPrincipal: dto.requestedPrincipal,
            lenderCategory: dto.lenderCategory,
          },
          requestId,
        },
        tx,
      );

      return app;
    });
  }

  async approveApplication(
    user: AuthenticatedContext,
    applicationId: number,
    decision: 'APPROVED' | 'REJECTED',
    sanctionedAmount?: string,
    externalSanctionRef?: string,
    remarks?: string,
    requestId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const app = await this.prisma.loanApplication.findFirst({
      where: { id: applicationId, shg: scopeWhere },
    });
    if (!app) {
      throw new NotFoundException('Loan application not found in your scope');
    }
    if (app.status !== 'SUBMITTED') {
      throw new ConflictException(`Loan application is already ${app.status}`);
    }
    if (app.submittedByUserId === user.userId) {
      throw new ForbiddenException(
        'Maker-checker violation: applicant submitter cannot authorize their own loan application',
      );
    }

    const finalPrincipal = sanctionedAmount || app.requestedPrincipal.toString();
    if (decision === 'REJECTED' && sanctionedAmount && decimalStringToPaise(sanctionedAmount) > 0n) {
      throw new BadRequestException('Cannot provide a positive sanctioned amount when rejecting an application');
    }
    if (decision === 'APPROVED') {
      const finalPaise = decimalStringToPaise(finalPrincipal);
      const requestedPaise = decimalStringToPaise(app.requestedPrincipal.toString());
      if (finalPaise <= 0n) {
        throw new BadRequestException('Sanctioned principal must be greater than zero');
      }
      if (finalPaise > requestedPaise) {
        throw new BadRequestException(
          `Sanctioned principal (${finalPrincipal}) cannot exceed requested principal (${app.requestedPrincipal.toString()})`,
        );
      }
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const appLock = await tx.loanApplication.updateMany({
          where: { id: app.id, status: 'SUBMITTED' },
          data: { status: decision },
        });
        if (appLock.count === 0) {
          throw new ConflictException(`Loan application ${app.applicationNumber} has already been processed`);
        }

        await tx.loanApproval.create({
          data: {
            loanApplicationId: app.id,
            approverUserId: user.userId,
            decision,
            sanctionedAmount: decision === 'APPROVED' ? finalPrincipal : null,
            externalSanctionRef: externalSanctionRef || null,
            remarks: remarks || null,
          },
        });

        const updatedApp = await tx.loanApplication.findUniqueOrThrow({ where: { id: app.id } });

        const pendingReq = await tx.approvalRequest.findFirst({
          where: { entityType: 'LOAN_APPLICATION', entityId: app.id, status: 'PENDING' },
        });
        if (pendingReq) {
          const wfClaim = await tx.approvalRequest.updateMany({
            where: { id: pendingReq.id, status: 'PENDING' },
            data: { status: decision },
          });
          if (wfClaim.count > 0) {
            await tx.approvalAction.create({
              data: {
                approvalRequestId: pendingReq.id,
                checkerUserId: user.userId,
                action: decision === 'APPROVED' ? 'APPROVE' : 'REJECT',
                reason: remarks || null,
              },
            });
          }
        }

        let loanAccount = null;
        if (decision === 'APPROVED') {
          loanAccount = await tx.loanAccount.create({
            data: {
              loanNumber: `LN-${crypto.randomUUID().slice(0, 10).toUpperCase()}-${app.id}`,
              externalLenderRef: externalSanctionRef || null,
              loanApplicationId: app.id,
              shgId: app.shgId,
              memberId: app.memberId,
              lenderCategory: app.lenderCategory,
              lenderName: app.lenderName,
              sanctionedPrincipal: finalPrincipal,
              annualInterestRate: app.annualInterestRate,
              tenureMonths: app.tenureMonths,
              status: 'SANCTIONED',
            },
          });
        }

        await this.audit.log(
          {
            actorUserId: user.userId,
            actorUsername: user.username,
            action: `LOAN_APPLICATION_${decision}`,
            entityType: 'LOAN_APPLICATION',
            entityId: app.id,
            newValues: { decision, sanctionedAmount: finalPrincipal, loanNumber: loanAccount?.loanNumber },
            reason: remarks,
            requestId,
          },
          tx,
        );

        return { application: updatedApp, loanAccount };
      });
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(`Loan application ${app.applicationNumber} has already been processed`);
      }
      throw err;
    }
  }

  async disburseLoan(
    user: AuthenticatedContext,
    loanAccountId: number,
    mode: 'BANK_TRANSFER' | 'STREE_NIDHI_TRF' | 'INTERNAL_CASH',
    disbursementDate: string,
    requestId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const loan = await this.prisma.loanAccount.findFirst({
      where: { id: loanAccountId, shg: scopeWhere },
    });
    if (!loan) {
      throw new NotFoundException('Loan account not found in your scope');
    }
    if (loan.status !== 'SANCTIONED') {
      throw new ConflictException(`Cannot disburse loan in status ${loan.status}`);
    }

    const start = new Date(disbursementDate);
    const schedulePlan = generateLoanEmiSchedule({
      principal: loan.sanctionedPrincipal.toString(),
      annualInterestRate: loan.annualInterestRate.toString(),
      tenureMonths: loan.tenureMonths,
      startDate: start,
    });

    return this.prisma.$transaction(async (tx) => {
      const disbLock = await tx.loanAccount.updateMany({
        where: { id: loan.id, status: 'SANCTIONED', version: loan.version },
        data: {
          disbursedPrincipal: loan.sanctionedPrincipal,
          outstandingPrincipal: schedulePlan.totalPrincipal,
          outstandingInterest: schedulePlan.totalInterest,
          status: 'ACTIVE',
          disbursedAt: start,
          version: { increment: 1 },
        },
      });
      if (disbLock.count === 0) {
        throw new ConflictException(`Concurrent disbursement detected or invalid status for ${loan.loanNumber}`);
      }

      const disbursement = await tx.loanDisbursement.create({
        data: {
          disbursementRef: `DISB-${loan.id}-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
          loanAccountId: loan.id,
          amount: loan.sanctionedPrincipal,
          mode,
          disbursementDate: start,
          recordedByUserId: user.userId,
        },
      });

      const updatedLoan = await tx.loanAccount.findUniqueOrThrow({ where: { id: loan.id } });

      const loanSchedule = await tx.loanSchedule.create({
        data: {
          loanAccountId: loan.id,
          version: 1,
          totalPrincipal: schedulePlan.totalPrincipal,
          totalInterest: schedulePlan.totalInterest,
        },
      });

      await tx.emiSchedule.createMany({
        data: schedulePlan.installments.map((inst) => ({
          loanScheduleId: loanSchedule.id,
          installmentNumber: inst.installmentNumber,
          dueDate: inst.dueDate,
          principalDue: inst.principalDue,
          interestDue: inst.interestDue,
          feeDue: inst.feeDue,
          totalDue: inst.totalDue,
          status: 'PENDING',
        })),
      });

      // Double-entry Journal Posting for Loan Disbursement (DR Loan Receivable / CR Cash or Bank)
      const disbFundingCode = mode === 'INTERNAL_CASH' ? '1001-CASH' : '1002-BANK';
      const [loanAssetAcc, fundingAcc] = await Promise.all([
        tx.financialAccount?.findUnique ? tx.financialAccount.findUnique({ where: { code: '1101-LOANS' } }) : null,
        tx.financialAccount?.findUnique ? tx.financialAccount.findUnique({ where: { code: disbFundingCode } }) : null,
      ]);
      if (loanAssetAcc && fundingAcc) {
        const je = await tx.journalEntry.create({
          data: {
            entryNumber: `JE-DISB-${crypto.randomUUID().slice(0, 12).toUpperCase()}`,
            referenceType: 'LOAN_DISBURSEMENT',
            referenceId: disbursement.id,
            entryDate: start,
            narration: `Loan disbursement ${loan.loanNumber} (${mode})`,
            postedByUserId: user.userId,
          },
        });
        await tx.journalEntryLine.createMany({
          data: [
            {
              journalEntryId: je.id,
              financialAccountId: loanAssetAcc.id,
              debit: schedulePlan.totalPrincipal,
              credit: '0.00',
            },
            {
              journalEntryId: je.id,
              financialAccountId: fundingAcc.id,
              debit: '0.00',
              credit: schedulePlan.totalPrincipal,
            },
          ],
        });
      }

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'LOAN_DISBURSED',
          entityType: 'LOAN_ACCOUNT',
          entityId: loan.id,
          newValues: {
            disbursementRef: disbursement.disbursementRef,
            principal: schedulePlan.totalPrincipal,
            totalInterest: schedulePlan.totalInterest,
          },
          requestId,
        },
        tx,
      );

      return { loan: updatedLoan, disbursement, schedule: schedulePlan };
    });
  }

  async recordRepayment(
    user: AuthenticatedContext,
    loanAccountId: number,
    dto: z.infer<typeof loanRepaymentSchema>,
    requestId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const exists = await this.prisma.loanAccount.findFirst({
      where: {
        id: loanAccountId,
        shg: scopeWhere,
        ...(this.geoScope.isOrdinaryMemberOnly(user) ? { memberId: user.memberId ?? -1 } : {}),
      },
    });
    if (!exists) {
      throw new NotFoundException('Loan account not found in your scope');
    }

    const { data, replayed } = await this.idempotency.checkOrExecute(
      dto.idempotencyKey,
      `POST /api/v1/loans/${loanAccountId}/repayments`,
      dto,
      async (persistInTx) => {
        const amountPaise = decimalStringToPaise(dto.amount);
        if (amountPaise <= 0n) {
          throw new BadRequestException('Repayment amount must be positive');
        }

        try {
          return await this.prisma.$transaction(async (tx) => {
            const dupRef = await tx.loanRepayment.findUnique({
              where: { paymentReference: dto.paymentReference },
            });
            if (dupRef) {
              throw new ConflictException(`Duplicate payment reference "${dto.paymentReference}"`);
            }

            const loan = await tx.loanAccount.findUniqueOrThrow({ where: { id: loanAccountId } });
          if (!['ACTIVE', 'OVERDUE'].includes(loan.status)) {
            throw new ConflictException(`Cannot post repayment for loan in status ${loan.status}`);
          }

          const totalOutstandingPaise =
            decimalStringToPaise(loan.outstandingPrincipal.toString()) +
            decimalStringToPaise(loan.outstandingInterest.toString()) +
            decimalStringToPaise(loan.outstandingFees.toString());

          if (amountPaise > totalOutstandingPaise) {
            throw new BadRequestException(
              `Repayment amount (${dto.amount}) exceeds total outstanding balance (${paiseToDecimalString(totalOutstandingPaise)})`,
            );
          }

          const latestSchedule = await tx.loanSchedule.findFirst({
            where: { loanAccountId: loan.id },
            orderBy: { version: 'desc' },
          });
          if (!latestSchedule) {
            throw new NotFoundException('EMI schedule missing for active loan');
          }

          const openEmis = await tx.emiSchedule.findMany({
            where: {
              loanScheduleId: latestSchedule.id,
              status: { in: ['OVERDUE', 'PARTIAL', 'PENDING'] },
            },
            orderBy: { installmentNumber: 'asc' },
          });

          const allocResult = allocateRepaymentAcrossEmis(
            amountPaise,
            openEmis.map((e) => ({
              id: e.id,
              principalDue: e.principalDue.toString(),
              interestDue: e.interestDue.toString(),
              feeDue: e.feeDue.toString(),
              principalPaid: e.principalPaid.toString(),
              interestPaid: e.interestPaid.toString(),
              feePaid: e.feePaid.toString(),
            })),
          );

          if (allocResult.unappliedPaise > 0n) {
            throw new BadRequestException('Repayment exceeds remaining scheduled installments');
          }

          const repaymentNumber = `REP-${loan.id}-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
          const repayment = await tx.loanRepayment.create({
            data: {
              repaymentNumber,
              loanAccountId: loan.id,
              totalAmount: paiseToDecimalString(amountPaise),
              principalAllocated: paiseToDecimalString(allocResult.totalPrincipalPaise),
              interestAllocated: paiseToDecimalString(allocResult.totalInterestPaise),
              feeAllocated: paiseToDecimalString(allocResult.totalFeePaise),
              paymentMethod: dto.paymentMethod,
              paymentReference: dto.paymentReference,
              repaymentDate: new Date(dto.repaymentDate),
              recordedByUserId: user.userId,
              remarks: dto.remarks || 'EMI repayment',
            },
          });

          for (const alloc of allocResult.allocations) {
            const emi = openEmis.find((e) => e.id === alloc.emiId)!;
            await tx.repaymentAllocation.create({
              data: {
                loanRepaymentId: repayment.id,
                emiScheduleId: alloc.emiId,
                principalAmount: paiseToDecimalString(alloc.principalAllocatedPaise),
                interestAmount: paiseToDecimalString(alloc.interestAllocatedPaise),
                feeAmount: paiseToDecimalString(alloc.feeAllocatedPaise),
              },
            });

            await tx.emiSchedule.update({
              where: { id: alloc.emiId },
              data: {
                principalPaid: paiseToDecimalString(
                  decimalStringToPaise(emi.principalPaid.toString()) + alloc.principalAllocatedPaise,
                ),
                interestPaid: paiseToDecimalString(
                  decimalStringToPaise(emi.interestPaid.toString()) + alloc.interestAllocatedPaise,
                ),
                feePaid: paiseToDecimalString(
                  decimalStringToPaise(emi.feePaid.toString()) + alloc.feeAllocatedPaise,
                ),
                status: alloc.nextStatus,
                paidAt: alloc.nextStatus === 'PAID' ? new Date(dto.repaymentDate) : null,
              },
            });
          }

          const nextOutPrin =
            decimalStringToPaise(loan.outstandingPrincipal.toString()) - allocResult.totalPrincipalPaise;
          const nextOutInt =
            decimalStringToPaise(loan.outstandingInterest.toString()) - allocResult.totalInterestPaise;
          const nextOutFee =
            decimalStringToPaise(loan.outstandingFees.toString()) - allocResult.totalFeePaise;
          const nextRepPrin =
            decimalStringToPaise(loan.totalRepaidPrincipal.toString()) + allocResult.totalPrincipalPaise;
          const nextRepInt =
            decimalStringToPaise(loan.totalRepaidInterest.toString()) + allocResult.totalInterestPaise;

          const isFullyClosed = nextOutPrin === 0n && nextOutInt === 0n && nextOutFee === 0n;

          const lockUpdate = await tx.loanAccount.updateMany({
            where: { id: loan.id, version: loan.version },
            data: {
              outstandingPrincipal: paiseToDecimalString(nextOutPrin),
              outstandingInterest: paiseToDecimalString(nextOutInt),
              outstandingFees: paiseToDecimalString(nextOutFee),
              totalRepaidPrincipal: paiseToDecimalString(nextRepPrin),
              totalRepaidInterest: paiseToDecimalString(nextRepInt),
              status: isFullyClosed ? 'CLOSED' : 'ACTIVE',
              closedAt: isFullyClosed ? new Date() : null,
              version: { increment: 1 },
            },
          });
          if (lockUpdate.count === 0) {
            throw new ConflictException('Concurrent modification on loan account');
          }

          const receiptNumber = `RCPT-EMI-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
          const receipt = await tx.receipt.create({
            data: {
              receiptNumber,
              verificationCode: this.crypto.generateReceiptVerificationCode(`${repaymentNumber}:${receiptNumber}`),
              receiptType: 'LOAN_REPAYMENT',
              loanRepaymentId: repayment.id,
              amount: paiseToDecimalString(amountPaise),
              issuedByUserId: user.userId,
            },
          });

          if (isFullyClosed) {
            await tx.loanClosure.create({
              data: {
                loanAccountId: loan.id,
                closureNumber: `LCLS-${loan.id}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
                closedByUserId: user.userId,
                waiverAmount: '0.00',
                remarks: 'Loan closed automatically after full principal and interest repayment.',
              },
            });
          }

          // Double-entry Journal Posting for Loan Repayment (DR Cash/Bank / CR Loan Receivable + CR Interest Income)
          const cashOrBankCode = dto.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
          const [cashOrBankAcc, loanAssetAcc, intIncomeAcc] = await Promise.all([
            tx.financialAccount?.findUnique ? tx.financialAccount.findUnique({ where: { code: cashOrBankCode } }) : null,
            tx.financialAccount?.findUnique ? tx.financialAccount.findUnique({ where: { code: '1101-LOANS' } }) : null,
            tx.financialAccount?.findUnique ? tx.financialAccount.findUnique({ where: { code: '4001-INT' } }) : null,
          ]);
          if (cashOrBankAcc && loanAssetAcc && intIncomeAcc) {
            const je = await tx.journalEntry.create({
              data: {
                entryNumber: `JE-REP-${crypto.randomUUID().slice(0, 12).toUpperCase()}`,
                referenceType: 'LOAN_REPAYMENT',
                referenceId: repayment.id,
                entryDate: new Date(dto.repaymentDate),
                narration: `Loan repayment ${repaymentNumber} on ${loan.loanNumber} (${dto.paymentMethod})`,
                postedByUserId: user.userId,
              },
            });
            const jeLines: {
              journalEntryId: number;
              financialAccountId: number;
              debit: string;
              credit: string;
            }[] = [
              {
                journalEntryId: je.id,
                financialAccountId: cashOrBankAcc.id,
                debit: paiseToDecimalString(amountPaise),
                credit: '0.00',
              },
            ];
            if (allocResult.totalPrincipalPaise > 0n) {
              jeLines.push({
                journalEntryId: je.id,
                financialAccountId: loanAssetAcc.id,
                debit: '0.00',
                credit: paiseToDecimalString(allocResult.totalPrincipalPaise),
              });
            }
            const incomeAndFeePaise = allocResult.totalInterestPaise + allocResult.totalFeePaise;
            if (incomeAndFeePaise > 0n) {
              jeLines.push({
                journalEntryId: je.id,
                financialAccountId: intIncomeAcc.id,
                debit: '0.00',
                credit: paiseToDecimalString(incomeAndFeePaise),
              });
            }
            await tx.journalEntryLine.createMany({ data: jeLines });
          }

          await this.audit.log(
            {
              actorUserId: user.userId,
              actorUsername: user.username,
              action: isFullyClosed ? 'LOAN_REPAID_AND_CLOSED' : 'LOAN_REPAYMENT_POSTED',
              entityType: 'LOAN_ACCOUNT',
              entityId: loan.id,
              newValues: {
                repaymentNumber,
                principalAllocated: paiseToDecimalString(allocResult.totalPrincipalPaise),
                interestAllocated: paiseToDecimalString(allocResult.totalInterestPaise),
                outstandingPrincipal: paiseToDecimalString(nextOutPrin),
                outstandingInterest: paiseToDecimalString(nextOutInt),
                closed: isFullyClosed,
              },
              requestId,
            },
            tx,
          );

            const result = {
              repayment,
              receipt,
              outstandingPrincipal: paiseToDecimalString(nextOutPrin),
              outstandingInterest: paiseToDecimalString(nextOutInt),
              status: isFullyClosed ? 'CLOSED' : 'ACTIVE',
            };
            if (persistInTx) {
              await persistInTx(tx, result);
            }
            return result;
          });
        } catch (err: unknown) {
          if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
            throw new ConflictException(`Duplicate payment reference "${dto.paymentReference}"`);
          }
          throw err;
        }
      },
    );
    return { ...data, idempotentReplay: replayed };
  }
}
