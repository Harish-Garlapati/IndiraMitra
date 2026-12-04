import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CryptoService } from './crypto.service';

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
    handler: () => Promise<T>,
  ): Promise<{ replayed: boolean; data: T }> {
    const requestHash = this.crypto.sha256Hex(JSON.stringify(payload));
    const existing = await this.prisma.idempotencyRecord.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      if (existing.endpoint !== endpoint || existing.requestHash !== requestHash) {
        throw new ConflictException(
          'Idempotency key already used with a different endpoint or payload',
        );
      }
      return { replayed: true, data: existing.responseBody as T };
    }

    const result = await handler();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    try {
      await this.prisma.idempotencyRecord.create({
        data: {
          idempotencyKey,
          endpoint,
          requestHash,
          responseCode: 201,
          responseBody: result as Prisma.InputJsonValue,
          expiresAt,
        },
      });
    } catch (err: unknown) {
      // Concurrency protection: if two simultaneous requests raced with same key
      const again = await this.prisma.idempotencyRecord.findUnique({
        where: { idempotencyKey },
      });
      if (again) {
        if (again.requestHash !== requestHash) {
          throw new ConflictException('Concurrent idempotency payload mismatch');
        }
        return { replayed: true, data: again.responseBody as T };
      }
      throw err;
    }

    return { replayed: false, data: result };
  }
}
