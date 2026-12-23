import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SimulateWebhookDto } from './dto/simulate-webhook.dto';
import { WebhooksService } from './webhooks.service';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post('simulate')
  @ApiOperation({ summary: 'Apply an event and return its webhook payload' })
  @ApiCreatedResponse({ description: 'Simulated webhook payload returned' })
  @ApiBadRequestResponse({
    description: 'Invalid payload or transaction already has refunds',
  })
  @ApiNotFoundResponse({ description: 'Transaction not found' })
  simulate(@Body() body: SimulateWebhookDto) {
    return this.webhooks.simulate(body);
  }
}
