import { Module } from '@nestjs/common';
import { AdaptersModule } from './gateways/adapters.module';
import { TransactionsModule } from './transactions/transactions.module';
import { WebhooksModule } from './webhooks/webhooks.module';

@Module({
  imports: [TransactionsModule, WebhooksModule, AdaptersModule],
})
export class AppModule {}
