import { ROLE_LABELS, ROLE_PERMISSION_MATRIX } from '../../contracts/config';
import { PERMISSION_CODES, ROLE_CODES } from '../../contracts/shared-types';
import { SeedPrismaClient } from './seed-types';

export async function seedRoles(prisma: SeedPrismaClient) {
  const permissionMap = new Map<string, number>();

  for (const code of PERMISSION_CODES) {
    const [mod] = code.split(':');
    const perm = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, module: mod, description: `Permission to ${code.replace(':', ' ')}` },
    });
    permissionMap.set(code, perm.id);
  }

  const roleMap = new Map<string, number>();
  for (const code of ROLE_CODES) {
    const label = ROLE_LABELS[code];
    const role = await prisma.role.upsert({
      where: { code },
      update: {},
      create: {
        code,
        name: label.en,
        nameTe: label.te,
        description: `${label.en} role within SakhiSetu governance hierarchy`,
      },
    });
    roleMap.set(code, role.id);

    const perms = ROLE_PERMISSION_MATRIX[code] || [];
    const rolePermData = perms
      .map((pCode) => permissionMap.get(pCode))
      .filter((pid): pid is number => typeof pid === 'number')
      .map((permissionId) => ({ roleId: role.id, permissionId }));

    if (rolePermData.length > 0) {
      await prisma.rolePermission.createMany({
        data: rolePermData,
        skipDuplicates: true,
      });
    }
  }

  return { permissionMap, roleMap };
}
