import {
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundTransactionDto } from './dto/refund-transaction.dto';
import { TransactionsService } from './transactions.service';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a simulated transaction' })
  @ApiCreatedResponse({ description: 'Simulated transaction created' })
  @ApiBadRequestResponse({ description: 'Invalid transaction payload' })
  create(@Body() body: CreateTransactionDto) {
    return this.transactions.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'List all simulated transactions' })
  @ApiOkResponse({ description: 'List of simulated transactions' })
  findAll() {
    return this.transactions.findAll();
  }

  @Get(':reference')
  @ApiOperation({ summary: 'Fetch a transaction by reference' })
  @ApiParam({ name: 'reference', example: 'nps_your-reference' })
  @ApiOkResponse({ description: 'Matching simulated transaction' })
  @ApiNotFoundResponse({ description: 'Transaction not found' })
  findOne(@Param('reference') reference: string) {
    return this.transactions.findOne(reference);
  }

  @Post(':reference/refunds')
  @ApiOperation({ summary: 'Refund all or part of a successful transaction' })
  @ApiParam({ name: 'reference', example: 'nps_your-reference' })
  @ApiCreatedResponse({ description: 'Refund applied to the transaction' })
  @ApiBadRequestResponse({
    description: 'Transaction cannot be refunded or amount exceeds balance',
  })
  @ApiNotFoundResponse({ description: 'Transaction not found' })
  refund(
    @Param('reference') reference: string,
    @Body() body: RefundTransactionDto,
  ) {
    return this.transactions.refund(reference, body);
  }

  @Post(':reference/reversal')
  @ApiOperation({ summary: 'Reverse an unrefunded successful transaction' })
  @ApiParam({ name: 'reference', example: 'nps_your-reference' })
  @ApiCreatedResponse({ description: 'Transaction reversed' })
  @ApiBadRequestResponse({
    description: 'Only unrefunded successful transactions can be reversed',
  })
  @ApiNotFoundResponse({ description: 'Transaction not found' })
  reverse(@Param('reference') reference: string) {
    return this.transactions.reverse(reference);
  }
}
