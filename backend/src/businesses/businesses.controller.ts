import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BusinessesService,
  CreateExpenseDto,
  CreateOrderDto,
  CreateProductDto,
  createExpenseSchema,
  createOrderSchema,
  createProductSchema,
} from './businesses.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('SHG Business & Marketplace')
@ApiBearerAuth()
@Controller('businesses')
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @RequirePermissions('business:read')
  @Get()
  @ApiOperation({ summary: 'List SHG businesses with sales, expenses, and net P&L summary' })
  async list(@CurrentUser() user: AuthenticatedContext) {
    return this.businessesService.list(user);
  }

  @RequirePermissions('business:read')
  @Get('categories')
  async categories() {
    return this.businessesService.listCategories();
  }

  @RequirePermissions('business:manage')
  @Post('products')
  async addProduct(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createProductSchema)) body: CreateProductDto,
  ) {
    return this.businessesService.addProduct(user, body);
  }

  @RequirePermissions('business:manage')
  @Post('orders')
  async createOrder(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createOrderSchema)) body: CreateOrderDto,
  ) {
    return this.businessesService.createOrder(user, body);
  }

  @RequirePermissions('business:manage')
  @Post('expenses')
  async addExpense(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createExpenseSchema)) body: CreateExpenseDto,
  ) {
    return this.businessesService.addExpense(user, body);
  }

  @RequirePermissions('business:read')
  @Get(':id/pnl')
  async getPnl(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    return this.businessesService.getPnl(user, id);
  }
}
