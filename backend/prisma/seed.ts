import { PrismaClient } from '@prisma/client';
import { seedRoles } from './seeders/roles.seed';
import { seedGeography } from './seeders/geography.seed';
import { seedOrganizations } from './seeders/organizations.seed';
import { seedShgsMembersAndUsers } from './seeders/shgs-members.seed';
import { seedSavings } from './seeders/savings.seed';
import { seedLoans } from './seeders/loans.seed';
import { seedPayments } from './seeders/payments.seed';
import { seedMeetings } from './seeders/meetings.seed';
import { seedSchemes } from './seeders/schemes.seed';
import { seedBusinesses } from './seeders/businesses.seed';
import { seedTraining } from './seeders/training.seed';
import { seedOperations } from './seeders/operations.seed';

const prisma = new PrismaClient();

export async function runSeed(client: PrismaClient = prisma) {
  console.log('Starting SakhiSetu synthetic demo database seed...');

  // Guard against accidental double-seeding on live databases
  const existingUsers = await client.user.count();
  if (existingUsers > 0) {
    console.log('Database already contains seeded records. Skipping re-seed to preserve financial ledger integrity.');
    return;
  }

  const { roleMap } = await seedRoles(client);
  const geo = await seedGeography(client);
  const org = await seedOrganizations(client, geo.stateId);
  const { createdShgs, allMembers, users } = await seedShgsMembersAndUsers(client, geo, org.orgId, roleMap);

  await seedSavings(client, createdShgs, allMembers, users, org);
  await seedLoans(client, allMembers, users);
  await seedPayments(client, createdShgs, allMembers, users);
  await seedMeetings(client, createdShgs, allMembers, users);
  await seedSchemes(client, createdShgs, allMembers, users);
  await seedBusinesses(client, createdShgs);
  await seedTraining(client, allMembers);
  await seedOperations(client, geo, createdShgs, allMembers, users);

  console.log(`Seed complete: ${createdShgs.length} SHGs, ${allMembers.length} members, 14 demo user accounts.`);
}

if (require.main === module) {
  runSeed()
    .catch((e) => {
      console.error('Seed failed:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
