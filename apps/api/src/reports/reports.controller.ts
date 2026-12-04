import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { decimalStringToPaise, paiseToDecimalString } from '@sakhisetu/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@ApiTags('Reports, Analytics & MIS')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  @RequirePermissions('dashboard:view')
  @Get('summary')
  @ApiOperation({ summary: 'Live DB-computed administrative dashboard summary (geo-scoped)' })
  async getSummary(
    @CurrentUser() user: AuthenticatedContext,
    @Query('districtId') districtId?: string,
    @Query('mandalId') mandalId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const shgFilter = {
      AND: [
        scopeWhere,
        districtId ? { districtId: Number(districtId) } : {},
        mandalId ? { mandalId: Number(mandalId) } : {},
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
      this.prisma.fieldOfficer.count({ where: { isActive: true } }),
      this.prisma.grievance.count({
        where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] }, OR: [{ shgId: null }, { shg: shgFilter }] },
      }),
      this.prisma.syncConflict.count({ where: { resolutionStatus: 'OPEN' } }),
      this.prisma.reconciliationException.count({ where: { status: 'OPEN' } }),
      this.prisma.meeting.findMany({
        where: { shg: shgFilter },
        orderBy: { scheduledAt: 'desc' },
        take: 5,
        include: { shg: { select: { name: true, groupCode: true } } },
      }),
    ]);

    const totalSavingsPaise = corpusAccounts.reduce(
      (acc, a) => acc + decimalStringToPaise(a.currentBalance.toString()),
      0n,
    );

    const latestMonth = savingsSchedules.length
      ? savingsSchedules[savingsSchedules.length - 1].periodMonth
      : '2026-12';
    const currentSchedules = savingsSchedules.filter((s) => s.periodMonth === latestMonth);
    const monthlyTargetPaise = currentSchedules.reduce(
      (acc, s) => acc + decimalStringToPaise(s.expectedTotal.toString()),
      0n,
    );
    const collectionsReceivedPaise = currentSchedules.reduce(
      (acc, s) => acc + decimalStringToPaise(s.collectedTotal.toString()),
      0n,
    );
    const pendingCollectionsPaise =
      monthlyTargetPaise > collectionsReceivedPaise ? monthlyTargetPaise - collectionsReceivedPaise : 0n;

    const totalLoanPortfolioPaise = loans.reduce(
      (acc, l) => acc + decimalStringToPaise(l.disbursedPrincipal.toString()),
      0n,
    );
    const outstandingPrincipalPaise = loans.reduce(
      (acc, l) => acc + decimalStringToPaise(l.outstandingPrincipal.toString()),
      0n,
    );
    const outstandingInterestPaise = loans.reduce(
      (acc, l) => acc + decimalStringToPaise(l.outstandingInterest.toString()),
      0n,
    );
    const overdueAmountPaise = overdueEmis.reduce(
      (acc, e) => acc + decimalStringToPaise(e.totalDue.toString()),
      0n,
    );
    const benefitsPaise = benefits.reduce(
      (acc, b) => acc + decimalStringToPaise(b.amount.toString()),
      0n,
    );

    // Monthly Trend Chart data from SavingsSchedules
    const monthMap = new Map<string, { target: bigint; collected: bigint }>();
    for (const s of savingsSchedules) {
      const entry = monthMap.get(s.periodMonth) || { target: 0n, collected: 0n };
      entry.target += decimalStringToPaise(s.expectedTotal.toString());
      entry.collected += decimalStringToPaise(s.collectedTotal.toString());
      monthMap.set(s.periodMonth, entry);
    }
    const monthlyTrends = Array.from(monthMap.entries()).map(([month, v]) => ({
      month,
      target: Number(v.target) / 100,
      collected: Number(v.collected) / 100,
      collectionRate: v.target > 0n ? Number((v.collected * 10000n) / v.target) / 100 : 0,
    }));

    // District Performance aggregation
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
    const districtPerformance = Array.from(distMap.values()).map((d) => ({
      districtId: d.districtId,
      districtName: d.districtName,
      shgCount: d.shgCount,
      memberCount: d.memberCount,
      totalSavings: Number(d.savingsPaise) / 100,
      loanOutstanding: Number(d.loanOutstandingPaise) / 100,
    }));

    // Loan portfolio breakdown by lender category
    const catMap = new Map<string, { category: string; count: number; outstanding: bigint }>();
    for (const l of loans) {
      const c = catMap.get(l.lenderCategory) || { category: l.lenderCategory, count: 0, outstanding: 0n };
      c.count += 1;
      c.outstanding += decimalStringToPaise(l.outstandingPrincipal.toString());
      catMap.set(l.lenderCategory, c);
    }
    const loanPortfolioByCategory = Array.from(catMap.values()).map((c) => ({
      category: c.category,
      count: c.count,
      outstanding: Number(c.outstanding) / 100,
    }));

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
      },
      monthlyTrends,
      districtPerformance,
      loanPortfolioByCategory,
      recentMeetings,
    };
  }

  @RequirePermissions('dashboard:view')
  @Get('member-dashboard')
  @ApiOperation({ summary: 'Live DB-computed member portal dashboard' })
  async getMemberDashboard(
    @CurrentUser() user: AuthenticatedContext,
    @Query('memberId') memberIdParam?: string,
  ) {
    const memberId = memberIdParam ? Number(memberIdParam) : user.memberId;
    if (!memberId) {
      // Fallback to first member if an admin previews member portal
      const first = await this.prisma.member.findFirst({ orderBy: { id: 'asc' } });
      if (!first) return { empty: true };
      return this.buildMemberDashboard(first.id, user.userId);
    }
    return this.buildMemberDashboard(memberId, user.userId);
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

  @RequirePermissions('report:export')
  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export non-PII MIS reports in CSV format' })
  async exportCsv(
    @CurrentUser() user: AuthenticatedContext,
    @Query('type') type: string = 'shg-performance',
    @Res() res: Response,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    let csv = '';

    if (type === 'loan-portfolio') {
      const loans = await this.prisma.loanAccount.findMany({
        where: { shg: scopeWhere },
        include: { shg: true, member: true },
      });
      csv = 'LoanNumber,SHGCode,SHGName,MemberCode,LenderCategory,SanctionedPrincipal,OutstandingPrincipal,OutstandingInterest,Status\n';
      for (const l of loans) {
        csv += `"${l.loanNumber}","${l.shg.groupCode}","${l.shg.name}","${l.member.systemMemberCode}","${l.lenderCategory}",${l.sanctionedPrincipal},${l.outstandingPrincipal},${l.outstandingInterest},"${l.status}"\n`;
      }
    } else if (type === 'savings-collection') {
      const schedules = await this.prisma.savingsSchedule.findMany({
        where: { shg: scopeWhere },
        include: { shg: true },
        orderBy: [{ periodMonth: 'desc' }, { shgId: 'asc' }],
      });
      csv = 'PeriodMonth,SHGCode,SHGName,TargetPerMember,ExpectedTotal,CollectedTotal,Status\n';
      for (const s of schedules) {
        csv += `"${s.periodMonth}","${s.shg.groupCode}","${s.shg.name}",${s.targetPerMember},${s.expectedTotal},${s.collectedTotal},"${s.status}"\n`;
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
        csv += `"${s.groupCode}","${s.name}","${s.district.name}","${s.mandal.name}","${s.classification}",${s._count.memberships},${corpus},${s._count.loanAccounts},"${s.verificationStatus}","${s.grade || '-'}"\n`;
      }
    }

    res.setHeader('Content-Disposition', `attachment; filename="sakhisetu-${type}-demo.csv"`);
    res.send(csv);
  }
}
