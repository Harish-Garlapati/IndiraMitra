import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async getSummary(user: AuthenticatedContext, districtId?: number, mandalId?: number) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const shgFilter = {
      AND: [
        scopeWhere,
        districtId ? { districtId } : {},
        mandalId ? { mandalId } : {},
      ],
    };

    const [
      shgs,
      totalMembers,
      pendingMemberVerifications,
      corpusAccounts,
      savingsSchedules,
      loans,
      overdueEmis,
      schemeApplications,
      benefits,
      activeFieldOfficers,
      grievancesPending,
      syncConflictsOpen,
      recExceptionsOpen,
      recentMeetings,
    ] = await Promise.all([
      this.prisma.shg.findMany({
        where: shgFilter,
        include: {
          district: { select: { id: true, name: true, nameTe: true } },
          savingsAccounts: { where: { accountScope: 'SHG_CORPUS' } },
          _count: { select: { memberships: true, loanAccounts: true } },
        },
      }),
      this.prisma.member.count({
        where: { deletedAt: null, memberships: { some: { status: 'ACTIVE', shg: shgFilter } } },
      }),
      this.prisma.member.count({
        where: { deletedAt: null, verificationStatus: 'PENDING', memberships: { some: { shg: shgFilter } } },
      }),
      this.prisma.savingsAccount.findMany({
        where: { accountScope: 'SHG_CORPUS', shg: shgFilter },
      }),
      this.prisma.savingsSchedule.findMany({
        where: { shg: shgFilter },
        orderBy: { periodMonth: 'asc' },
      }),
      this.prisma.loanAccount.findMany({
        where: { shg: shgFilter },
        include: { shg: { select: { districtId: true } } },
      }),
      this.prisma.emiSchedule.findMany({
        where: { status: 'OVERDUE', loanSchedule: { loanAccount: { shg: shgFilter } } },
      }),
      this.prisma.schemeApplication.count({ where: { shg: shgFilter } }),
      this.prisma.benefitRecord.findMany({ where: { schemeApplication: { shg: shgFilter } } }),
      this.prisma.fieldOfficer.count({
        where: {
          isActive: true,
          ...(this.geoScope.hasStatewideAccess(user) && !districtId && !mandalId
            ? {}
            : {
                ...(districtId ? { districtId } : {}),
                ...(mandalId ? { mandalId } : {}),
                assignments: { some: { isActive: true, shg: shgFilter } },
              }),
        },
      }),
      this.prisma.grievance.count({
        where: {
          status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] },
          ...(this.geoScope.hasStatewideAccess(user) && !districtId && !mandalId
            ? { OR: [{ shgId: null }, { shg: shgFilter }] }
            : { shg: shgFilter }),
        },
      }),
      this.prisma.syncConflict.count({
        where: {
          resolutionStatus: 'OPEN',
          ...(this.geoScope.hasStatewideAccess(user) && !districtId && !mandalId
            ? {}
            : {
                offlineSyncEvent: {
                  fieldOfficer: { assignments: { some: { isActive: true, shg: shgFilter } } },
                },
              }),
        },
      }),
      this.geoScope.hasStatewideAccess(user) && !districtId && !mandalId
        ? this.prisma.reconciliationException.count({ where: { status: 'OPEN' } })
        : Promise.resolve(0),
      this.prisma.meeting.findMany({
        where: { shg: shgFilter },
        orderBy: { scheduledAt: 'desc' },
        take: 5,
        include: { shg: { select: { name: true, groupCode: true } } },
      }),
    ]);

    const totalSavingsPaise = this.sumDecimalPaise(corpusAccounts, (a) => a.currentBalance.toString());

    const latestMonth = savingsSchedules.length
      ? savingsSchedules[savingsSchedules.length - 1].periodMonth
      : '2026-12';
    const currentSchedules = savingsSchedules.filter((s) => s.periodMonth === latestMonth);
    const monthlyTargetPaise = this.sumDecimalPaise(currentSchedules, (s) => s.expectedTotal.toString());
    const collectionsReceivedPaise = this.sumDecimalPaise(currentSchedules, (s) => s.collectedTotal.toString());
    const pendingCollectionsPaise =
      monthlyTargetPaise > collectionsReceivedPaise ? monthlyTargetPaise - collectionsReceivedPaise : 0n;

    const totalLoanPortfolioPaise = this.sumDecimalPaise(loans, (l) => l.disbursedPrincipal.toString());
    const outstandingPrincipalPaise = this.sumDecimalPaise(loans, (l) => l.outstandingPrincipal.toString());
    const outstandingInterestPaise = this.sumDecimalPaise(loans, (l) => l.outstandingInterest.toString());
    const overdueAmountPaise = this.sumDecimalPaise(overdueEmis, (e) => e.totalDue.toString());
    const benefitsPaise = this.sumDecimalPaise(benefits, (b) => b.amount.toString());

    const monthlyTrends = this.buildMonthlyTrends(savingsSchedules);
    const districtPerformance = this.buildDistrictPerformance(shgs, loans);
    const loanPortfolioByCategory = this.buildLoanPortfolioByCategory(loans);

    // Non-mutating collections status classification (Pending vs Confirmed vs Failed vs Reversed vs Available)
    let collectionsBreakdown = {
      pendingCollections: '0.00',
      confirmedCollections: '0.00',
      failedCollections: '0.00',
      reversedCollections: '0.00',
      availableFunds: paiseToDecimalString(totalSavingsPaise),
    };
    if (this.prisma.savingsTransaction?.findMany && this.prisma.payment?.findMany) {
      const [savTxs, scopedPays] = await Promise.all([
        this.prisma.savingsTransaction.findMany({
          where: { shg: shgFilter },
          select: { transactionType: true, verificationStatus: true, transactionReference: true, amount: true },
        }),
        this.prisma.payment.findMany({
          where: { shg: shgFilter },
          select: { paymentReference: true, paymentStatus: true },
        }),
      ]);
      const payStatusMap = new Map(scopedPays.map((p) => [p.paymentReference, p.paymentStatus]));
      let pend = 0n;
      let conf = 0n;
      let fail = 0n;
      let rev = 0n;
      let corr = 0n;
      for (const st of savTxs) {
        const amt = decimalStringToPaise(st.amount.toString());
        if (st.transactionType === 'REVERSAL') {
          rev += amt < 0n ? -amt : amt;
        } else if (st.transactionType === 'CORRECTION_CREDIT' || st.transactionType === 'CORRECTION_DEBIT') {
          corr += amt;
        } else if (st.transactionType === 'DEPOSIT') {
          const pStatus = payStatusMap.get(st.transactionReference);
          if (pStatus && ['FAILED', 'AMOUNT_MISMATCH'].includes(pStatus)) {
            fail += amt;
          } else if (st.verificationStatus !== 'VERIFIED') {
            pend += amt;
          } else {
            conf += amt;
          }
        }
      }
      const avail = conf - rev + corr;
      collectionsBreakdown = {
        pendingCollections: paiseToDecimalString(pend),
        confirmedCollections: paiseToDecimalString(conf),
        failedCollections: paiseToDecimalString(fail),
        reversedCollections: paiseToDecimalString(rev),
        availableFunds: paiseToDecimalString(avail >= 0n ? avail : 0n),
      };
    }

    return {
      isDemoData: true,
      kpis: {
        totalShgs: shgs.length,
        activeShgs: shgs.filter((s) => s.operationalStatus === 'ACTIVE').length,
        pendingShgVerifications: shgs.filter((s) => s.verificationStatus === 'PENDING').length,
        totalMembers,
        pendingMemberVerifications,
        totalSavings: paiseToDecimalString(totalSavingsPaise),
        totalLoanPortfolio: paiseToDecimalString(totalLoanPortfolioPaise),
        outstandingLoans: paiseToDecimalString(outstandingPrincipalPaise + outstandingInterestPaise),
        outstandingPrincipal: paiseToDecimalString(outstandingPrincipalPaise),
        outstandingInterest: paiseToDecimalString(outstandingInterestPaise),
        monthlyCollectionTarget: paiseToDecimalString(monthlyTargetPaise),
        collectionsReceived: paiseToDecimalString(collectionsReceivedPaise),
        pendingCollections: paiseToDecimalString(pendingCollectionsPaise),
        overdueRepaymentsCount: overdueEmis.length,
        overdueAmount: paiseToDecimalString(overdueAmountPaise),
        schemeApplications,
        benefitsTracked: paiseToDecimalString(benefitsPaise),
        activeFieldOfficers,
        grievancesPending,
        dataSyncExceptions: syncConflictsOpen + recExceptionsOpen,
        collectionsBreakdown,
      },
      monthlyTrends,
      districtPerformance,
      loanPortfolioByCategory,
      recentMeetings,
    };
  }

  async getMemberDashboard(user: AuthenticatedContext, memberIdParam?: number) {
    if (this.geoScope.isMemberPortalUserOnly(user)) {
      if (memberIdParam && memberIdParam !== user.memberId) {
        throw new ForbiddenException('Members may only access their own dashboard');
      }
      if (!user.memberId) {
        throw new ForbiddenException('No member profile linked to account');
      }
      return this.buildMemberDashboard(user.memberId, user.userId);
    }

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const targetMemberId = memberIdParam ?? user.memberId;

    if (!targetMemberId) {
      const first = await this.prisma.member.findFirst({
        where: {
          deletedAt: null,
          memberships: { some: { status: 'ACTIVE', shg: scopeWhere } },
        },
        orderBy: { id: 'asc' },
      });
      if (!first) return { empty: true };
      return this.buildMemberDashboard(first.id, user.userId);
    }

    const scopedMember = await this.prisma.member.findFirst({
      where: {
        id: targetMemberId,
        deletedAt: null,
        memberships: { some: { status: 'ACTIVE', shg: scopeWhere } },
      },
      select: { id: true },
    });
    if (!scopedMember) {
      throw new NotFoundException('Member not found within your authorized geographic scope');
    }
    return this.buildMemberDashboard(scopedMember.id, user.userId);
  }

  async exportCsv(user: AuthenticatedContext, type = 'shg-performance'): Promise<{ csv: string; filename: string }> {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    let csv = '';

    if (type === 'loan-portfolio') {
      const loans = await this.prisma.loanAccount.findMany({
        where: { shg: scopeWhere },
        include: { shg: true, member: true },
      });
      csv = 'LoanNumber,SHGCode,SHGName,MemberCode,LenderCategory,SanctionedPrincipal,OutstandingPrincipal,OutstandingInterest,Status\n';
      for (const l of loans) {
        csv += `${this.csvCell(l.loanNumber)},${this.csvCell(l.shg.groupCode)},${this.csvCell(l.shg.name)},${this.csvCell(l.member.systemMemberCode)},${this.csvCell(l.lenderCategory)},${l.sanctionedPrincipal},${l.outstandingPrincipal},${l.outstandingInterest},${this.csvCell(l.status)}\n`;
      }
    } else if (type === 'savings-collection') {
      const schedules = await this.prisma.savingsSchedule.findMany({
        where: { shg: scopeWhere },
        include: { shg: true },
        orderBy: [{ periodMonth: 'desc' }, { shgId: 'asc' }],
      });
      csv = 'PeriodMonth,SHGCode,SHGName,TargetPerMember,ExpectedTotal,CollectedTotal,Status\n';
      for (const s of schedules) {
        csv += `${this.csvCell(s.periodMonth)},${this.csvCell(s.shg.groupCode)},${this.csvCell(s.shg.name)},${s.targetPerMember},${s.expectedTotal},${s.collectedTotal},${this.csvCell(s.status)}\n`;
      }
    } else {
      const shgs = await this.prisma.shg.findMany({
        where: scopeWhere,
        include: {
          district: true,
          mandal: true,
          savingsAccounts: { where: { accountScope: 'SHG_CORPUS' } },
          _count: { select: { memberships: true, loanAccounts: true } },
        },
      });
      csv = 'GroupCode,SHGName,District,Mandal,Classification,Members,CorpusSavings,ActiveLoans,VerificationStatus,Grade\n';
      for (const s of shgs) {
        const corpus = s.savingsAccounts[0]?.currentBalance || '0.00';
        csv += `${this.csvCell(s.groupCode)},${this.csvCell(s.name)},${this.csvCell(s.district.name)},${this.csvCell(s.mandal.name)},${this.csvCell(s.classification)},${s._count.memberships},${corpus},${s._count.loanAccounts},${this.csvCell(s.verificationStatus)},${this.csvCell(s.grade || '-')}\n`;
      }
    }

    return {
      csv,
      filename: `sakhisetu-${type}-demo.csv`,
    };
  }

  private async buildMemberDashboard(memberId: number, userId: number) {
    const member = await this.prisma.member.findUniqueOrThrow({
      where: { id: memberId },
      include: {
        memberships: {
          where: { status: 'ACTIVE' },
          include: {
            shg: {
              include: {
                district: true,
                mandal: true,
                village: true,
                panchayat: true,
                ulb: true,
                leadership: {
                  where: { isCurrent: true },
                  include: { member: { select: { fullName: true, systemMemberCode: true } } },
                },
              },
            },
          },
        },
        savingsAccounts: { where: { accountScope: 'MEMBER' } },
        loanAccounts: {
          include: {
            schedules: {
              orderBy: { version: 'desc' },
              take: 1,
              include: {
                installments: {
                  where: { status: { in: ['OVERDUE', 'PARTIAL', 'PENDING'] } },
                  orderBy: { dueDate: 'asc' },
                },
              },
            },
          },
        },
        schemeApplications: { include: { scheme: true } },
        trainingEnrollments: { include: { course: true, certificate: true } },
        grievances: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });

    const shg = member.memberships[0]?.shg || null;
    const savingsAccount = member.savingsAccounts[0] || null;
    const recentSavingsTx = savingsAccount
      ? await this.prisma.savingsTransaction.findMany({
          where: { savingsAccountId: savingsAccount.id },
          include: { receipt: true },
          orderBy: { transactionDate: 'desc' },
          take: 5,
        })
      : [];

    const recentPayments = await this.prisma.payment.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const upcomingMeetings = shg
      ? await this.prisma.meeting.findMany({
          where: { shgId: shg.id },
          orderBy: { scheduledAt: 'desc' },
          take: 4,
        })
      : [];

    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });

    const activeLoans = member.loanAccounts.filter((l) => ['ACTIVE', 'OVERDUE'].includes(l.status));
    const outstandingBalancePaise = activeLoans.reduce(
      (acc, l) =>
        acc +
        decimalStringToPaise(l.outstandingPrincipal.toString()) +
        decimalStringToPaise(l.outstandingInterest.toString()) +
        decimalStringToPaise(l.outstandingFees.toString()),
      0n,
    );

    const openEmis = activeLoans.flatMap((l) =>
      (l.schedules[0]?.installments || []).map((inst) => ({
        ...inst,
        loanNumber: l.loanNumber,
        lenderName: l.lenderName,
      })),
    );
    openEmis.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    return {
      isDemoData: true,
      member: {
        id: member.id,
        publicId: member.publicId,
        systemMemberCode: member.systemMemberCode,
        fullName: member.fullName,
        fullNameTe: member.fullNameTe,
        membershipStatus: member.membershipStatus,
        verificationStatus: member.verificationStatus,
        phoneMasked: member.phoneMasked,
      },
      shg,
      summary: {
        totalSavings: savingsAccount?.currentBalance?.toString() || '0.00',
        activeLoansCount: activeLoans.length,
        outstandingLoanBalance: paiseToDecimalString(outstandingBalancePaise),
        nextEmi: openEmis[0] || null,
      },
      recentSavingsTx,
      recentPayments,
      upcomingMeetings,
      schemeApplications: member.schemeApplications,
      trainingEnrollments: member.trainingEnrollments,
      grievances: member.grievances,
      notifications,
    };
  }

  private csvCell(raw: string): string {
    const str = String(raw ?? '').replace(/"/g, '""');
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe}"`;
  }

  private sumDecimalPaise<T>(items: T[], selector: (item: T) => string): bigint {
    return items.reduce((acc, item) => acc + decimalStringToPaise(selector(item)), 0n);
  }

  private buildMonthlyTrends(
    savingsSchedules: Array<{ periodMonth: string; expectedTotal: { toString(): string }; collectedTotal: { toString(): string } }>,
  ) {
    const monthMap = new Map<string, { target: bigint; collected: bigint }>();
    for (const s of savingsSchedules) {
      const entry = monthMap.get(s.periodMonth) || { target: 0n, collected: 0n };
      entry.target += decimalStringToPaise(s.expectedTotal.toString());
      entry.collected += decimalStringToPaise(s.collectedTotal.toString());
      monthMap.set(s.periodMonth, entry);
    }
    return Array.from(monthMap.entries()).map(([month, v]) => ({
      month,
      target: Number(v.target) / 100,
      collected: Number(v.collected) / 100,
      collectionRate: v.target > 0n ? Number((v.collected * 10000n) / v.target) / 100 : 0,
    }));
  }

  private buildDistrictPerformance(
    shgs: Array<{
      districtId: number;
      district: { name: string };
      _count: { memberships: number };
      savingsAccounts: Array<{ currentBalance: { toString(): string } }>;
    }>,
    loans: Array<{ shg: { districtId: number }; outstandingPrincipal: { toString(): string } }>,
  ) {
    const distMap = new Map<
      number,
      { districtId: number; districtName: string; shgCount: number; memberCount: number; savingsPaise: bigint; loanOutstandingPaise: bigint }
    >();
    for (const s of shgs) {
      const cur = distMap.get(s.districtId) || {
        districtId: s.districtId,
        districtName: s.district.name,
        shgCount: 0,
        memberCount: 0,
        savingsPaise: 0n,
        loanOutstandingPaise: 0n,
      };
      cur.shgCount += 1;
      cur.memberCount += s._count.memberships;
      if (s.savingsAccounts[0]) {
        cur.savingsPaise += decimalStringToPaise(s.savingsAccounts[0].currentBalance.toString());
      }
      distMap.set(s.districtId, cur);
    }
    for (const l of loans) {
      const d = distMap.get(l.shg.districtId);
      if (d) {
        d.loanOutstandingPaise += decimalStringToPaise(l.outstandingPrincipal.toString());
      }
    }
    return Array.from(distMap.values()).map((d) => ({
      districtId: d.districtId,
      districtName: d.districtName,
      shgCount: d.shgCount,
      memberCount: d.memberCount,
      totalSavings: Number(d.savingsPaise) / 100,
      loanOutstanding: Number(d.loanOutstandingPaise) / 100,
    }));
  }

  private buildLoanPortfolioByCategory(
    loans: Array<{ lenderCategory: string; outstandingPrincipal: { toString(): string } }>,
  ) {
    const catMap = new Map<string, { category: string; count: number; outstanding: bigint }>();
    for (const l of loans) {
      const c = catMap.get(l.lenderCategory) || { category: l.lenderCategory, count: 0, outstanding: 0n };
      c.count += 1;
      c.outstanding += decimalStringToPaise(l.outstandingPrincipal.toString());
      catMap.set(l.lenderCategory, c);
    }
    return Array.from(catMap.values()).map((c) => ({
      category: c.category,
      count: c.count,
      outstanding: Number(c.outstanding) / 100,
    }));
  }
}
