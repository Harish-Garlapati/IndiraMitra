import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { HistoricalMigrationService } from '../apps/api/src/reconciliation/historical-migration.service';
import { LedgerService } from '../apps/api/src/common/services/ledger.service';
import { AuditService } from '../apps/api/src/common/services/audit.service';

async function main() {
  const args = new Set(process.argv.slice(2));
  const outIdx = process.argv.indexOf('--out');
  const outPath = outIdx >= 0 ? process.argv[outIdx + 1] : null;
  const csvMode = args.has('--csv');

  const prisma = new PrismaClient();
  try {
    const service = new HistoricalMigrationService(
      prisma as never,
      new LedgerService(prisma as never),
      new AuditService(prisma as never),
    );
    const manifest = await service.generateDryRunManifest();
    const payload = csvMode ? service.manifestToCsv(manifest) : JSON.stringify(manifest, null, 2);

    if (outPath) {
      fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
      fs.writeFileSync(path.resolve(outPath), payload, 'utf8');
      console.error(
        `DRY_RUN_MANIFEST_WRITTEN=${path.resolve(outPath)} HASH=${manifest.manifestHash} ELIGIBLE=${manifest.summary.eligibleCount}`,
      );
    } else {
      console.log(payload);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
