import * as crypto from 'node:crypto';
import {
  DemoUsersSeedContext,
  GeographySeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
} from './seed-types';

export async function seedOperations(
  prisma: SeedPrismaClient,
  geo: GeographySeedContext,
  createdShgs: SeededShgSummary[],
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
) {
  const member1 = allMembers[0];
  const member3 = allMembers[14];

  // Field Officer + Assignments + Visits + Inspections + Tasks + Sync Conflict
  const fo1 = await prisma.fieldOfficer.upsert({
    where: { employeeCode: 'FO-WGL-001' },
    update: {},
    create: {
      userId: users.foUser1Id,
      employeeCode: 'FO-WGL-001',
      cadre: 'FIELD_OFFICER',
      districtId: geo.wglDistId,
      mandalId: geo.mNarsampetId,
    },
  });

  const existingAssignments = await prisma.fieldAssignment.count({ where: { fieldOfficerId: fo1.id } });
  if (existingAssignments === 0) {
    await prisma.fieldAssignment.createMany({
      data: [
        { fieldOfficerId: fo1.id, villageId: geo.vMadikondaId, shgId: createdShgs[0].id },
        { fieldOfficerId: fo1.id, villageId: geo.vMadikondaId, shgId: createdShgs[1].id },
        { fieldOfficerId: fo1.id, villageId: geo.vKomatipallyId, shgId: createdShgs[2].id },
      ],
    });
  }

  const existingVisits = await prisma.fieldVisit.count({ where: { fieldOfficerId: fo1.id } });
  if (existingVisits === 0) {
    await prisma.fieldVisit.createMany({
      data: [
        {
          fieldOfficerId: fo1.id,
          shgId: createdShgs[0].id,
          visitDate: new Date(2026, 11, 2),
          purpose: 'Monthly passbook audit & member verification',
          status: 'COMPLETED',
          completedAt: new Date(2026, 11, 2),
          checklist: { cashBookVerified: true, passbooksUpdated: true, quorumMet: true },
        },
        {
          fieldOfficerId: fo1.id,
          shgId: createdShgs[1].id,
          visitDate: new Date(2026, 11, 6),
          purpose: 'Overdue EMI follow-up & meeting attendance',
          status: 'PLANNED',
          checklist: { cashBookVerified: false, passbooksUpdated: false, quorumMet: false },
        },
      ],
    });

    await prisma.inspectionRecord.create({
      data: {
        fieldOfficerId: fo1.id,
        shgId: createdShgs[0].id,
        score: 94,
        findings: 'All registers reconciled; 100% savings discipline.',
        riskLevel: 'LOW',
      },
    });

    await prisma.fieldTask.createMany({
      data: [
        {
          fieldOfficerId: fo1.id,
          title: 'Verify 2 pending December savings collections in Madikonda',
          dueDate: new Date(2026, 11, 8),
          priority: 'HIGH',
          status: 'PENDING',
        },
        {
          fieldOfficerId: fo1.id,
          title: 'Collect bank linkage resolution copy from Padmavathi SHG',
          dueDate: new Date(2026, 11, 12),
          priority: 'MEDIUM',
          status: 'PENDING',
        },
      ],
    });
  }

  const existingConflict = await prisma.offlineSyncEvent.count({ where: { fieldOfficerId: fo1.id } });
  if (existingConflict === 0) {
    const conflictEv = await prisma.offlineSyncEvent.create({
      data: {
        clientEventUuid: crypto.randomUUID(),
        fieldOfficerId: fo1.id,
        deviceId: 'ANDROID-PWA-FO01',
        eventType: 'SAVINGS_COLLECTION',
        clientCreatedAt: new Date(2026, 11, 2, 14, 20),
        payload: {
          shgId: createdShgs[0].id,
          memberId: member1.id,
          amount: '500.00',
          transactionReference: 'REF-202612-1-1',
        },
        syncStatus: 'CONFLICT',
      },
    });
    await prisma.syncConflict.create({
      data: {
        offlineSyncEventId: conflictEv.id,
        conflictReason: 'Duplicate transaction reference REF-202612-1-1 already posted online.',
        serverSnapshot: { existingTx: 'SAVTX-2026-000004', amount: '500.00' },
        resolutionStatus: 'OPEN',
      },
    });
  }

  // Grievances
  const existingGrv1 = await prisma.grievance.findUnique({ where: { ticketNumber: 'GRV-2026-0001' } });
  if (!existingGrv1) {
    const grv1 = await prisma.grievance.create({
      data: {
        ticketNumber: 'GRV-2026-0001',
        shgId: createdShgs[0].id,
        memberId: member1.id,
        category: 'SCHEME_ELIGIBILITY',
        priority: 'HIGH',
        subject: 'Pending interest subvention batch reflection',
        description: 'Requested clarification on October interest subvention credit timeline.',
        status: 'IN_PROGRESS',
        submittedByUserId: users.memberUser1Id,
      },
    });
    await prisma.grievanceAssignment.create({
      data: { grievanceId: grv1.id, assignedToUserId: users.distWarangalId, assignedByUserId: users.stateAdminId },
    });
    await prisma.grievanceStatusHistory.create({
      data: {
        grievanceId: grv1.id,
        fromStatus: 'OPEN',
        toStatus: 'IN_PROGRESS',
        changedByUserId: users.distWarangalId,
        remarks: 'Assigned to District Scheme Desk for verification.',
      },
    });
  }

  const existingGrv2 = await prisma.grievance.findUnique({ where: { ticketNumber: 'GRV-2026-0002' } });
  if (!existingGrv2) {
    await prisma.grievance.create({
      data: {
        ticketNumber: 'GRV-2026-0002',
        shgId: createdShgs[1].id,
        memberId: member3.id,
        category: 'EMI_DISPUTE',
        priority: 'MEDIUM',
        subject: 'UPI repayment reference confirmation delay',
        description: 'Submitted UPI RRN 990012 at field center; awaiting reconciliation confirmation.',
        status: 'OPEN',
        submittedByUserId: users.memberUser1Id,
      },
    });
  }

  // Notifications
  const existingNotifs = await prisma.notification.count({ where: { userId: users.memberUser1Id } });
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: users.memberUser1Id,
          category: 'EMI_REMINDER',
          title: 'Upcoming EMI Due on 15 Dec',
          titleTe: 'డిసెంబర్ 15న EMI చెల్లింపు గడువు',
          message: 'Your Stree Nidhi (Demo) installment #5 of ₹4,666.66 is due on 15 Dec 2026.',
          messageTe: 'మీ స్త్రీ నిధి (డెమో) 5వ వాయిదా ₹4,666.66 డిసెంబర్ 15న చెల్లించాలి.',
        },
        {
          userId: users.memberUser1Id,
          category: 'MEETING',
          title: 'Monthly SHG Meeting Scheduled',
          titleTe: 'నెలవారీ సంఘం సమావేశం',
          message: 'Sneha Mahila Sangham (Demo) regular meeting at Gram Panchayat Bhavan on 10 Dec 2026.',
          messageTe: 'స్నేహ మహిళా సంఘం సమావేశం డిసెంబర్ 10న గ్రామ పంచాయతీ భవనంలో జరుగుతుంది.',
        },
        {
          userId: users.superAdminId,
          category: 'GRIEVANCE',
          title: '2 Reconciliation Exceptions Open',
          titleTe: '2 రీకన్సిలియేషన్ సమస్యలు పెండింగ్‌లో ఉన్నాయి',
          message: 'December reconciliation run flagged 2 items requiring Finance Admin review.',
          messageTe: 'డిసెంబర్ రీకన్సిలియేషన్‌లో 2 అంశాలు సమీక్ష కోసం ఉన్నాయి.',
        },
      ],
    });
  }

  // Approvals
  const wfShg = await prisma.approvalWorkflow.upsert({
    where: { code: 'WF_SHG_VERIFY' },
    update: {},
    create: { code: 'WF_SHG_VERIFY', name: 'SHG Verification Maker-Checker', entityType: 'SHG', requireMakerChecker: true, minApprovals: 1 },
  });
  await prisma.approvalWorkflow.upsert({
    where: { code: 'WF_FIN_ADJ' },
    update: {},
    create: { code: 'WF_FIN_ADJ', name: 'Financial Reversal / Adjustment Maker-Checker', entityType: 'SAVINGS_ADJUSTMENT', requireMakerChecker: true, minApprovals: 1 },
  });
  await prisma.approvalWorkflow.upsert({
    where: { code: 'WF_LOAN_SANCTION' },
    update: {},
    create: { code: 'WF_LOAN_SANCTION', name: 'Loan Application Authorization', entityType: 'LOAN_APPLICATION', requireMakerChecker: true, minApprovals: 1 },
  });

  const existingApproval = await prisma.approvalRequest.count({
    where: { workflowId: wfShg.id, entityType: 'SHG', entityId: createdShgs[5].id },
  });
  if (existingApproval === 0) {
    await prisma.approvalRequest.create({
      data: {
        workflowId: wfShg.id,
        entityType: 'SHG',
        entityId: createdShgs[5].id,
        makerUserId: users.foUser1Id,
        payloadSnapshot: { groupCode: createdShgs[5].groupCode, name: createdShgs[5].name },
        status: 'PENDING',
      },
    });
  }

  // Mock Integration Configs
  const integrations = [
    { code: 'SERP', name: 'SERP Telangana Portal Adapter', notes: 'Mock adapter only. No official government API credentials configured.' },
    { code: 'MEPMA', name: 'MEPMA Urban SHG Adapter', notes: 'Mock adapter only. Requires authorized integration credentials.' },
    { code: 'LOKOS', name: 'LokOS National SHG Sync Adapter', notes: 'Mock adapter only. Designed for non-invasive data reconciliation.' },
    { code: 'STREE_NIDHI', name: 'Stree Nidhi Credit Federation Adapter', notes: 'Mock adapter for loan schedule/repayment reference sync.' },
    { code: 'BANK_NEFT', name: 'Partner Bank Statement / NEFT Adapter', notes: 'Mock adapter for bank linkage reconciliation.' },
    { code: 'UPI_GATEWAY', name: 'UPI Payment Webhook Adapter', notes: 'Sandbox webhook simulation only — no live payment settlement.' },
    { code: 'SMS_GW', name: 'SMS Notification Gateway Adapter', notes: 'Configurable mock adapter logging alerts locally.' },
    { code: 'WHATSAPP_GW', name: 'WhatsApp Business Alert Adapter', notes: 'Configurable mock adapter logging alerts locally.' },
  ];

  for (const integ of integrations) {
    const cfg = await prisma.integrationConfig.upsert({
      where: { providerCode: integ.code },
      update: {},
      create: {
        providerCode: integ.code,
        providerName: integ.name,
        adapterMode: 'MOCK_SANDBOX',
        isEnabled: false,
        connectionStatus: 'SANDBOX_READY',
        lastSyncAt: new Date(2026, 11, 3, 9, 0),
        notes: integ.notes,
      },
    });
    const jobCode = `JOB-${integ.code}-DEMO-01`;
    const existingJob = await prisma.integrationSyncJob.findUnique({ where: { jobCode } });
    if (!existingJob) {
      const job = await prisma.integrationSyncJob.create({
        data: {
          integrationConfigId: cfg.id,
          jobCode,
          direction: 'PULL',
          recordsProcessed: 15,
          recordsFailed: 0,
          status: 'COMPLETED',
          completedAt: new Date(2026, 11, 3, 9, 1),
        },
      });
      await prisma.integrationSyncLog.create({
        data: { jobId: job.id, level: 'INFO', message: `Executed sandbox dry-run sync for ${integ.name} (0 live API calls).` },
      });
    }
  }

  // System Settings
  const settings = [
    { settingKey: 'platform.disclaimer', settingValue: 'Independent Implementation Prototype — Not an official Telangana Government / LokOS / SERP / MEPMA system.', category: 'GOVERNANCE', isPublic: true },
    { settingKey: 'financial.currency', settingValue: 'INR', category: 'FINANCIAL', isPublic: true },
    { settingKey: 'security.maker_checker_enforced', settingValue: 'true', category: 'SECURITY', isPublic: false },
  ];
  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { settingKey: setting.settingKey },
      update: {},
      create: setting,
    });
  }

  // Seed Audit Log
  const existingInitLog = await prisma.auditLog.findFirst({ where: { action: 'DEMO_DATASET_INITIALIZED' } });
  if (!existingInitLog) {
    await prisma.auditLog.create({
      data: {
        actorUserId: users.superAdminId,
        actorUsername: 'system_seed',
        action: 'DEMO_DATASET_INITIALIZED',
        entityType: 'SYSTEM',
        entityId: 'sakhi_setu',
        newValues: { shgs: createdShgs.length, members: allMembers.length, isDemo: true },
        reason: 'Initial synthetic Telangana demo dataset seed',
        requestId: 'SEED-INIT-001',
      },
    });
  }
}
