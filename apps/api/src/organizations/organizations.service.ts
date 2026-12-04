import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';

export const createOrgSchema = z.object({
  stateId: z.number().int().positive().optional(),
  code: z.string().trim().min(2).max(50),
  name: z.string().trim().min(3).max(150),
  nameTe: z.string().trim().max(150).optional(),
  orgType: z.enum(['FEDERATION', 'VO', 'MS', 'SLF', 'NGO_PARTNER']).default('FEDERATION'),
  description: z.string().max(1000).optional(),
});

export type CreateOrganizationDto = z.infer<typeof createOrgSchema>;

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.organization.findMany({
      where: { deletedAt: null },
      include: {
        state: true,
        units: true,
        _count: { select: { shgs: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(body: CreateOrganizationDto) {
    return this.prisma.organization.create({
      data: { ...body, isOfficial: false },
    });
  }
}
