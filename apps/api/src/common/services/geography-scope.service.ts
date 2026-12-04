import { Injectable } from '@nestjs/common';
import { GeographicScopeRef, RoleCode } from '@sakhisetu/shared-types';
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
  requestId?: string;
  ipAddress?: string;
}

@Injectable()
export class GeographyScopeService {
  hasStatewideAccess(user: AuthenticatedContext): boolean {
    if (
      user.roles.some((r) =>
        ['SUPER_ADMIN', 'STATE_ADMIN', 'FINANCE_ADMIN', 'LOAN_ADMIN', 'SCHEME_ADMIN', 'AUDIT_ADMIN', 'BUSINESS_ADMIN', 'HR_ADMIN'].includes(r),
      )
    ) {
      return true;
    }
    return user.scopes.some((s) => s.scopeLevel === 'STATE');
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
}
