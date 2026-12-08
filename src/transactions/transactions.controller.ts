import {
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundTransactionDto } from './dto/refund-transaction.dto';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  create(@Body() body: CreateTransactionDto) {
    return this.transactions.create(body);
  }

  @Get()
  findAll() {
    return this.transactions.findAll();
  }

  @Get(':reference')
  findOne(@Param('reference') reference: string) {
    return this.transactions.findOne(reference);
  }

  @Post(':reference/refunds')
  refund(
    @Param('reference') reference: string,
    @Body() body: RefundTransactionDto,
  ) {
    return this.transactions.refund(reference, body);
  }

  @Post(':reference/reversal')
  reverse(@Param('reference') reference: string) {
    return this.transactions.reverse(reference);
  }
}
