import { Module } from '@nestjs/common';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';
import { SerpAdapter } from './adapters/serp.adapter';
import { MepmaAdapter } from './adapters/mepma.adapter';
import { LokosAdapter } from './adapters/lokos.adapter';
import { StreeNidhiAdapter } from './adapters/stree-nidhi.adapter';
import { BankAdapter } from './adapters/bank.adapter';
import { UpiAdapter } from './adapters/upi.adapter';
import { SmsAdapter } from './adapters/sms.adapter';
import { WhatsappAdapter } from './adapters/whatsapp.adapter';

@Module({
  controllers: [IntegrationsController],
  providers: [
    IntegrationsService,
    SerpAdapter,
    MepmaAdapter,
    LokosAdapter,
    StreeNidhiAdapter,
    BankAdapter,
    UpiAdapter,
    SmsAdapter,
    WhatsappAdapter,
  ],
  exports: [IntegrationsService],
})
export class IntegrationsModule {}
