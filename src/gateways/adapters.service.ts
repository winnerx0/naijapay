import { Injectable, NotFoundException } from '@nestjs/common';
import { TransactionsService } from '../transactions/transactions.service';
import { FlutterwaveAdapter } from './flutterwave.adapter';
import { GatewayAdapter } from './gateway-adapter.interface';
import { PaystackAdapter } from './paystack.adapter';

@Injectable()
export class AdaptersService {
  private readonly adapters = new Map<string, GatewayAdapter>([
    ['paystack', new PaystackAdapter()],
    ['flutterwave', new FlutterwaveAdapter()],
  ]);

  constructor(private readonly transactions: TransactionsService) {}

  list() {
    return [...this.adapters.keys()];
  }

  format(gateway: string, reference: string) {
    const adapter = this.adapters.get(gateway.toLowerCase());
    if (!adapter) {
      throw new NotFoundException(`Gateway adapter ${gateway} was not found`);
    }
    return {
      gateway: adapter.name,
      request: adapter.formatTransaction(
        this.transactions.findOne(reference),
      ),
    };
  }
}
