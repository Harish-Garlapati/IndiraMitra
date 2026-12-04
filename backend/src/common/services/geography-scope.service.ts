import { Injectable } from '@nestjs/common';
import { GeographicScopeRef, RoleCode } from '../../../contracts/shared-types';
import { Prisma } from '@prisma/client';

export interface AuthenticatedContext {
  userId: number;
  publicId: string;
  username: string;
  fullName: string;
  roles: RoleCode[];
  permissions: string[];
  scopes: GeographicScopeRef[];
  memberId?: number | null;
  fieldOfficerId?: number | null;
  familyId?: string;
  requestId?: string;
  ipAddress?: string;
}

const STATEWIDE_ADMIN_ROLES: RoleCode[] = [
  'SUPER_ADMIN',
  'STATE_ADMIN',
  'FINANCE_ADMIN',
  'LOAN_ADMIN',
  'SCHEME_ADMIN',
  'AUDIT_ADMIN',
  'BUSINESS_ADMIN',
  'HR_ADMIN',
];

const MEMBER_PORTAL_ROLES: RoleCode[] = [
  'SHG_MEMBER',
  'SHG_PRESIDENT',
  'SHG_SECRETARY',
  'SHG_TREASURER',
];

@Injectable()
export class GeographyScopeService {
  hasStatewideAccess(user: AuthenticatedContext): boolean {
    if (user.roles.some((r) => STATEWIDE_ADMIN_ROLES.includes(r))) {
      return true;
    }
    return user.scopes.some((s) => s.scopeLevel === 'STATE');
  }

  isOrdinaryMemberOnly(user: AuthenticatedContext): boolean {
    return user.roles.length > 0 && user.roles.every((r) => r === 'SHG_MEMBER');
  }

  isMemberPortalUserOnly(user: AuthenticatedContext): boolean {
    return user.roles.length > 0 && user.roles.every((r) => MEMBER_PORTAL_ROLES.includes(r));
  }

  buildShgWhere(user: AuthenticatedContext): Prisma.ShgWhereInput {
    if (this.hasStatewideAccess(user)) {
      return { deletedAt: null };
    }
    if (!user.scopes || user.scopes.length === 0) {
      return { id: -1 };
    }
    const orClauses: Prisma.ShgWhereInput[] = [];
    for (const s of user.scopes) {
      if (s.scopeLevel === 'SHG' && s.shgId) {
        orClauses.push({ id: s.shgId });
      } else if (s.scopeLevel === 'VILLAGE' && s.villageId) {
        orClauses.push({ villageId: s.villageId });
      } else if (s.scopeLevel === 'PANCHAYAT' && s.panchayatId) {
        orClauses.push({ panchayatId: s.panchayatId });
      } else if (s.scopeLevel === 'ULB' && s.ulbId) {
        orClauses.push({ ulbId: s.ulbId });
      } else if (s.scopeLevel === 'MANDAL' && s.mandalId) {
        orClauses.push({ mandalId: s.mandalId });
      } else if (s.scopeLevel === 'DISTRICT' && s.districtId) {
        orClauses.push({ districtId: s.districtId });
      } else if (s.scopeLevel === 'STATE' && s.stateId) {
        orClauses.push({ stateId: s.stateId });
      }
    }
    if (orClauses.length === 0) return { id: -1 };
    return { deletedAt: null, OR: orClauses };
  }

  buildFieldOfficerWhere(user: AuthenticatedContext): Prisma.FieldOfficerWhereInput {
    if (this.hasStatewideAccess(user)) {
      return {};
    }
    if (user.fieldOfficerId) {
      return { id: user.fieldOfficerId };
    }
    if (!user.scopes || user.scopes.length === 0) {
      return { id: -1 };
    }
    const orClauses: Prisma.FieldOfficerWhereInput[] = [];
    for (const s of user.scopes) {
      if (s.scopeLevel === 'MANDAL' && s.mandalId) {
        orClauses.push({ mandalId: s.mandalId });
      } else if (s.scopeLevel === 'DISTRICT' && s.districtId) {
        orClauses.push({ districtId: s.districtId });
      } else if (s.scopeLevel === 'VILLAGE' && s.villageId) {
        orClauses.push({ assignments: { some: { villageId: s.villageId, isActive: true } } });
      } else if (s.scopeLevel === 'SHG' && s.shgId) {
        orClauses.push({ assignments: { some: { shgId: s.shgId, isActive: true } } });
      }
    }
    if (orClauses.length === 0) return { id: -1 };
    return { OR: orClauses };
  }
}
