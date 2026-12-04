import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CryptoService } from './crypto.service';

const IDEMPOTENCY_PROCESSING_CODE = 102;
const POLL_MAX_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 80;
const STALE_PROCESSING_LOCK_MS = 60 * 1000;

export type PersistIdempotencyResponseFn = (
  tx: Prisma.TransactionClient,
  responseBody: unknown,
) => Promise<void>;

@Injectable()
export class IdempotencyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  async checkOrExecute<T>(
    idempotencyKey: string,
    endpoint: string,
    payload: unknown,
    handler: (persistInTx?: PersistIdempotencyResponseFn) => Promise<T>,
  ): Promise<{ replayed: boolean; data: T }> {
    const requestHash = this.crypto.sha256Hex(JSON.stringify(payload));
    const now = new Date();
    const staleLockCutoff = new Date(now.getTime() - STALE_PROCESSING_LOCK_MS);

    // Purge expired records or abandoned 102 processing locks from crashed workers
    await this.prisma.idempotencyRecord.deleteMany({
      where: {
        idempotencyKey,
        OR: [
          { expiresAt: { lt: now } },
          { responseCode: IDEMPOTENCY_PROCESSING_CODE, createdAt: { lt: staleLockCutoff } },
        ],
      },
    });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    let claimed = false;

    try {
      await this.prisma.idempotencyRecord.create({
        data: {
          idempotencyKey,
          endpoint,
          requestHash,
          responseCode: IDEMPOTENCY_PROCESSING_CODE,
          responseBody: { processing: true } as Prisma.InputJsonValue,
          expiresAt,
        },
      });
      claimed = true;
    } catch (err: unknown) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
        throw err;
      }
    }

    if (claimed) {
      try {
        const persistInTx: PersistIdempotencyResponseFn = async (tx, responseBody) => {
          const txIdem = (
            tx as unknown as {
              idempotencyRecord?: {
                updateMany?: (args: {
                  where: { idempotencyKey: string; responseCode: number };
                  data: { responseCode: number; responseBody: Prisma.InputJsonValue };
                }) => Promise<unknown>;
              };
            }
          ).idempotencyRecord;
          if (txIdem?.updateMany) {
            await txIdem.updateMany({
              where: { idempotencyKey, responseCode: IDEMPOTENCY_PROCESSING_CODE },
              data: {
                responseCode: 201,
                responseBody: responseBody as Prisma.InputJsonValue,
              },
            });
          }
        };

        const result = await handler(persistInTx);
        if (this.prisma.idempotencyRecord.updateMany) {
          await this.prisma.idempotencyRecord.updateMany({
            where: { idempotencyKey, responseCode: IDEMPOTENCY_PROCESSING_CODE },
            data: {
              responseCode: 201,
              responseBody: result as Prisma.InputJsonValue,
            },
          });
        } else {
          await this.prisma.idempotencyRecord.update({
            where: { idempotencyKey },
            data: {
              responseCode: 201,
              responseBody: result as Prisma.InputJsonValue,
            },
          });
        }
        return { replayed: false, data: result };
      } catch (err) {
        await this.prisma.idempotencyRecord
          .deleteMany({
            where: { idempotencyKey, responseCode: IDEMPOTENCY_PROCESSING_CODE },
          })
          .catch(() => undefined);
        throw err;
      }
    }

    // Another execution already owns or completed this idempotencyKey
    for (let attempt = 0; attempt < POLL_MAX_ATTEMPTS; attempt++) {
      const existing = await this.prisma.idempotencyRecord.findUnique({
        where: { idempotencyKey },
      });

      if (!existing) {
        throw new ConflictException(
          'Concurrent idempotent request aborted cleanly; please retry with a fresh attempt',
        );
      }
      if (existing.endpoint !== endpoint || existing.requestHash !== requestHash) {
        throw new ConflictException(
          'Idempotency key already used with a different endpoint or payload',
        );
      }
      if (existing.responseCode !== IDEMPOTENCY_PROCESSING_CODE) {
        return { replayed: true, data: existing.responseBody as T };
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }

    // Reclaim abandoned lock if the owning worker crashed during polling
    await this.prisma.idempotencyRecord.deleteMany({
      where: {
        idempotencyKey,
        responseCode: IDEMPOTENCY_PROCESSING_CODE,
        createdAt: { lt: new Date(Date.now() - STALE_PROCESSING_LOCK_MS) },
      },
    });

    throw new ConflictException('Concurrent request with this idempotencyKey is currently in progress');
  }
}
