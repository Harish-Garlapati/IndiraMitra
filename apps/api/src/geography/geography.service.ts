import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';

export const createDistrictSchema = z.object({
  stateId: z.number().int().positive(),
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
});

export const createMandalSchema = z.object({
  districtId: z.number().int().positive(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
  classification: z.enum(['RURAL', 'URBAN']).default('RURAL'),
});

export const createVillageSchema = z.object({
  mandalId: z.number().int().positive(),
  panchayatId: z.number().int().positive().optional(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
  pincode: z.string().trim().max(12).optional(),
});

export type CreateDistrictDto = z.infer<typeof createDistrictSchema>;
export type CreateMandalDto = z.infer<typeof createMandalSchema>;
export type CreateVillageDto = z.infer<typeof createVillageSchema>;

@Injectable()
export class GeographyService {
  constructor(private readonly prisma: PrismaService) {}

  async getTree() {
    const states = await this.prisma.state.findMany({
      include: {
        districts: {
          include: {
            mandals: {
              include: {
                panchayats: true,
                villages: true,
              },
              orderBy: { name: 'asc' },
            },
            urbanLocalBodies: { orderBy: { name: 'asc' } },
          },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
    return { states };
  }

  async getDistricts(stateId?: number) {
    return this.prisma.district.findMany({
      where: stateId ? { stateId } : undefined,
      include: { _count: { select: { mandals: true, shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async getMandals(districtId?: number) {
    return this.prisma.mandal.findMany({
      where: districtId ? { districtId } : undefined,
      include: { _count: { select: { villages: true, shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async getVillages(mandalId?: number) {
    return this.prisma.village.findMany({
      where: mandalId ? { mandalId } : undefined,
      include: { panchayat: true, _count: { select: { shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async getUlbs(districtId?: number) {
    return this.prisma.urbanLocalBody.findMany({
      where: districtId ? { districtId } : undefined,
      include: { _count: { select: { shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createDistrict(body: CreateDistrictDto) {
    return this.prisma.district.create({ data: { ...body, isDemo: true } });
  }

  async createMandal(body: CreateMandalDto) {
    return this.prisma.mandal.create({ data: { ...body, isDemo: true } });
  }

  async createVillage(body: CreateVillageDto) {
    return this.prisma.village.create({ data: { ...body, isDemo: true } });
  }
}
