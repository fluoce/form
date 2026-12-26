import { Module } from '@nestjs/common';
import { SubmitService } from './submit.service';
import { SubmitController } from './submit.controller';
import { SubmitcoreModule } from 'src/core/submitcore/submitcore.module';
import { FormcoreModule } from 'src/core/formcore/formcore.module';

@Module({
  imports: [SubmitcoreModule, FormcoreModule],
  providers: [SubmitService],
  controllers: [SubmitController],
})
export class SubmitModule {}
