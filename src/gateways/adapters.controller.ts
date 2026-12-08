import { Controller, Get, Param } from '@nestjs/common';
import { AdaptersService } from './adapters.service';

@Controller('adapters')
export class AdaptersController {
  constructor(private readonly adapters: AdaptersService) {}

  @Get()
  list() {
    return this.adapters.list();
  }

  @Get(':gateway/transactions/:reference')
  format(
    @Param('gateway') gateway: string,
    @Param('reference') reference: string,
  ) {
    return this.adapters.format(gateway, reference);
  }
}
