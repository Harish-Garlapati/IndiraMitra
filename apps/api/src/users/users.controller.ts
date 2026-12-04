import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateUserDto, UsersService, createUserSchema } from './users.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@ApiTags('Users & Roles')
@ApiBearerAuth()
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequirePermissions('user:read')
  @Get('users')
  @ApiOperation({ summary: 'List users with roles and geographic scopes (password hashes excluded)' })
  async listUsers() {
    return this.usersService.listUsers();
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
  async createUser(@Body(new ZodValidationPipe(createUserSchema)) body: CreateUserDto) {
    return this.usersService.createUser(body);
  }
}
