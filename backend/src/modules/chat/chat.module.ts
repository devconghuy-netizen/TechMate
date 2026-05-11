import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { ChatGateway } from './chat.gateway';
import { MessagesModule } from '../messages/messages.module';

@Module({
  imports: [
    MessagesModule,
    JwtModule.register({
      secret: process.env.JWT_ACCESS_SECRET || 'techmate_access_secret',
    }),
  ],
  providers: [ChatGateway],
})
export class ChatModule {}