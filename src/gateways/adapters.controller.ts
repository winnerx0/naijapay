import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AdaptersService } from './adapters.service';

@ApiTags('adapters')
@Controller('adapters')
export class AdaptersController {
  constructor(private readonly adapters: AdaptersService) {}

  @Get()
  @ApiOperation({ summary: 'List supported gateway adapters' })
  @ApiOkResponse({ description: 'List of supported gateway names' })
  list() {
    return this.adapters.list();
  }

  @Get(':gateway/transactions/:reference')
  @ApiOperation({ summary: 'Format a transaction for a specific gateway' })
  @ApiParam({ name: 'gateway', enum: ['paystack', 'flutterwave'] })
  @ApiParam({ name: 'reference', example: 'nps_your-reference' })
  @ApiOkResponse({ description: 'Gateway-specific transaction request shape' })
  @ApiNotFoundResponse({ description: 'Gateway adapter or transaction not found' })
  format(
    @Param('gateway') gateway: string,
    @Param('reference') reference: string,
  ) {
    return this.adapters.format(gateway, reference);
  }
}
