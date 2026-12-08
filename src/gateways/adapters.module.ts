import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module';
import { AdaptersController } from './adapters.controller';
import { AdaptersService } from './adapters.service';

@Module({
  imports: [TransactionsModule],
  controllers: [AdaptersController],
  providers: [AdaptersService],
})
export class AdaptersModule {}
