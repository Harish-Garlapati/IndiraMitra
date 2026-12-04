import { TrainingService } from './training.service';
import { PrismaService } from '../database/prisma.service';

describe('TrainingService', () => {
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

    const service = new TrainingService(prisma);
    const res = await service.submitAssessment({ enrollmentId: 3, score: 85 });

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

    const service = new TrainingService(prisma);
    const res = await service.submitAssessment({ enrollmentId: 3, score: 45 });

    expect(res.assessment.passed).toBe(false);
    expect(res.certificate).toBeNull();
    expect(txMock.certificate.create).not.toHaveBeenCalled();
  });
});
