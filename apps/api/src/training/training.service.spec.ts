import { ForbiddenException } from '@nestjs/common';
import { TrainingService } from './training.service';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('TrainingService', () => {
  const hrAdmin: AuthenticatedContext = {
    userId: 8,
    publicId: 'u-hr',
    username: 'hr_admin',
    fullName: 'HR Admin',
    roles: ['HR_ADMIN'],
    permissions: ['training:read', 'training:manage'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('prevents members from enrolling peers or viewing foreign member enrollments', async () => {
    const memberUser: AuthenticatedContext = {
      userId: 12,
      publicId: 'u-mem',
      username: 'member_kavitha',
      fullName: 'Kavitha',
      memberId: 15,
      roles: ['SHG_MEMBER'],
      permissions: ['training:read'],
      scopes: [{ scopeLevel: 'SHG', shgId: 2 }],
    };
    const service = new TrainingService({} as PrismaService, new GeographyScopeService());

    await expect(service.enroll(memberUser, { courseId: 1, memberId: 1 })).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.listEnrollments(memberUser, 1)).rejects.toThrow(ForbiddenException);
  });

  it('issues certificate automatically when assessment score >= 60', async () => {
    const txMock = {
      trainingEnrollment: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 3, memberId: 1 }),
        update: jest.fn().mockResolvedValue({}),
      },
      trainingAssessment: { create: jest.fn().mockResolvedValue({ id: 8, score: 85, passed: true }) },
      certificate: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 2, certificateNumber: 'CERT-SS-123456-1' }),
      },
    };
    const prisma = {
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;

    const service = new TrainingService(prisma, new GeographyScopeService());
    const res = await service.submitAssessment(hrAdmin, { enrollmentId: 3, score: 85 });

    expect(res.assessment.passed).toBe(true);
    expect(res.certificate).toBeTruthy();
    expect(txMock.trainingEnrollment.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { progressPercent: 100, status: 'COMPLETED' },
    });
  });

  it('does not issue certificate when assessment score < 60', async () => {
    const txMock = {
      trainingEnrollment: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 3, memberId: 1 }),
        update: jest.fn().mockResolvedValue({}),
      },
      trainingAssessment: { create: jest.fn().mockResolvedValue({ id: 9, score: 45, passed: false }) },
      certificate: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;

    const service = new TrainingService(prisma, new GeographyScopeService());
    const res = await service.submitAssessment(hrAdmin, { enrollmentId: 3, score: 45 });

    expect(res.assessment.passed).toBe(false);
    expect(res.certificate).toBeNull();
    expect(txMock.certificate.create).not.toHaveBeenCalled();
  });
});
