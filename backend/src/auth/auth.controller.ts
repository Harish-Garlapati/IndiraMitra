import { Body, Controller, Get, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { z } from 'zod';
import { loginSchema } from '../../contracts/validation';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const refreshBodySchema = z.object({
  refreshToken: z.string().min(10),
  deviceInfo: z.string().optional(),
});

const logoutBodySchema = z
  .object({
    refreshToken: z.string().min(10).optional(),
    deviceInfo: z.string().optional(),
  })
  .optional()
  .default({});

const langBodySchema = z.object({
  language: z.enum(['en', 'te']),
});

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 25, ttl: 60000 } })
  @Post('login')
  @ApiOperation({ summary: 'Authenticate user and issue JWT + rotated refresh token' })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.authService.login({
      ...body,
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Public()
  @Throttle({ default: { limit: 25, ttl: 60000 } })
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and issue fresh JWT access token' })
  async refresh(
    @Body(new ZodValidationPipe(refreshBodySchema)) body: z.infer<typeof refreshBodySchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.authService.refresh({
      refreshToken: body.refreshToken,
      deviceInfo: body.deviceInfo,
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'Revoke active refresh token family and close session' })
  async logout(
    @Body(new ZodValidationPipe(logoutBodySchema)) body: z.infer<typeof logoutBodySchema>,
    @CurrentUser() user: AuthenticatedContext,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.authService.logout(
      body?.refreshToken || '',
      user.userId,
      user.username,
      req.requestId,
      user.familyId,
    );
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile, roles, permissions, and geographic scope' })
  async me(@CurrentUser() user: AuthenticatedContext) {
    return this.authService.getMe(user.userId);
  }

  @ApiBearerAuth()
  @Patch('language')
  @ApiOperation({ summary: 'Update preferred UI language (en | te)' })
  async updateLanguage(
    @Body(new ZodValidationPipe(langBodySchema)) body: z.infer<typeof langBodySchema>,
    @CurrentUser() user: AuthenticatedContext,
  ) {
    return this.authService.updateLanguage(user.userId, body.language);
  }
}
