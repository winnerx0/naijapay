import { Module } from '@nestjs/common';
import { PaystackController } from '../paystack/paystack.controller';
import { TransactionsModule } from '../transactions/transactions.module';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

@Module({
  imports: [TransactionsModule],
  controllers: [WebhooksController, PaystackController],
  providers: [WebhooksService],
})
export class WebhooksModule {}
