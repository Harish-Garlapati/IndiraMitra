import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedContext } from '../common/services/geography-scope.service';
import { PrismaService } from '../database/prisma.service';
import { GeographyScopeLevel, RoleCode } from '@sakhisetu/shared-types';

export interface JwtPayload {
  sub: number;
  publicId: string;
  username: string;
  roles: RoleCode[];
  familyId?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET') || 'dev-fallback-secret-do-not-use-prod',
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedContext | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
        geographicScopes: true,
        fieldOfficer: true,
      },
    });

    if (!user || !user.isActive || user.deletedAt) {
      return null;
    }

    const roles = user.userRoles.map((ur) => ur.role.code as RoleCode);
    const permissions = Array.from(
      new Set(
        user.userRoles.flatMap((ur) =>
          ur.role.rolePermissions.map((rp) => rp.permission.code),
        ),
      ),
    );
    const scopes = user.geographicScopes.map((gs) => ({
      scopeLevel: gs.scopeLevel as GeographyScopeLevel,
      stateId: gs.stateId,
      districtId: gs.districtId,
      mandalId: gs.mandalId,
      panchayatId: gs.panchayatId,
      villageId: gs.villageId,
      ulbId: gs.ulbId,
      shgId: gs.shgId,
    }));

    return {
      userId: user.id,
      publicId: user.publicId,
      username: user.username,
      fullName: user.fullName,
      roles,
      permissions,
      scopes,
      memberId: user.memberId,
      fieldOfficerId: user.fieldOfficer?.id ?? null,
    };
  }
}
