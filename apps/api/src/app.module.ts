import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { CommonModule } from './common/common.module';
import { validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { GeographyModule } from './geography/geography.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { ShgsModule } from './shgs/shgs.module';
import { MembersModule } from './members/members.module';
import { SavingsModule } from './savings/savings.module';
import { LoansModule } from './loans/loans.module';
import { PaymentsModule } from './payments/payments.module';
import { ReconciliationModule } from './reconciliation/reconciliation.module';
import { MeetingsModule } from './meetings/meetings.module';
import { SchemesModule } from './schemes/schemes.module';
import { BusinessesModule } from './businesses/businesses.module';
import { TrainingModule } from './training/training.module';
import { FieldOperationsModule } from './field-operations/field-operations.module';
import { GrievancesModule } from './grievances/grievances.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ApprovalsModule } from './approvals/approvals.module';
import { ReportsModule } from './reports/reports.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { UsersModule } from './users/users.module';
import { AuditModule } from './audit/audit.module';
import { SettingsModule } from './settings/settings.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestLoggingInterceptor } from './common/interceptors/request-logging.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<number>('THROTTLE_TTL_SECONDS') || 60) * 1000,
          limit: Number(config.get<number>('THROTTLE_LIMIT') || 300),
        },
      ],
    }),
    DatabaseModule,
    CommonModule,
    HealthModule,
    AuthModule,
    GeographyModule,
    OrganizationsModule,
    ShgsModule,
    MembersModule,
    SavingsModule,
    LoansModule,
    PaymentsModule,
    ReconciliationModule,
    MeetingsModule,
    SchemesModule,
    BusinessesModule,
    TrainingModule,
    FieldOperationsModule,
    GrievancesModule,
    NotificationsModule,
    ApprovalsModule,
    ReportsModule,
    IntegrationsModule,
    UsersModule,
    AuditModule,
    SettingsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
  ],
})
export class AppModule {}
