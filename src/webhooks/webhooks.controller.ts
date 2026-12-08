import { Body, Controller, Post } from '@nestjs/common';
import { SimulateWebhookDto } from './dto/simulate-webhook.dto';
import { WebhooksService } from './webhooks.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post('simulate')
  simulate(@Body() body: SimulateWebhookDto) {
    return this.webhooks.simulate(body);
  }
}
