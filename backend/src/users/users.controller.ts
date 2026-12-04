import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateUserDto, UsersService, createUserSchema } from './users.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Users & Roles')
@ApiBearerAuth()
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequirePermissions('user:read')
  @Get('users')
  @ApiOperation({ summary: 'List users within authorized scope (password hashes excluded)' })
  async listUsers(@CurrentUser() actor: AuthenticatedContext) {
    return this.usersService.listUsers(actor);
  }

  @RequirePermissions('user:read')
  @Get('roles')
  @ApiOperation({ summary: 'List RBAC roles with assigned permissions' })
  async listRoles() {
    return this.usersService.listRoles();
  }

  @RequirePermissions('user:manage')
  @Post('users')
  @ApiOperation({ summary: 'Create user with role and geographic scope' })
  async createUser(
    @CurrentUser() actor: AuthenticatedContext,
    @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserDto,
  ) {
    return this.usersService.createUser(actor, body);
  }
}
