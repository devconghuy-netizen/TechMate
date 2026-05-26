import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as Joi from 'joi';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { User } from './modules/users/entities/user.entity';
import { RefreshToken } from './modules/auth/entities/refresh-token.entity';
import { EmailVerification } from './modules/auth/entities/email-verification.entity';
import { OtpResendLog } from './modules/auth/entities/otp-resend-log.entity';
import { CategoriesModule } from './modules/categories/categories.module';
import { Category } from './modules/categories/entities/category.entity';
import { ProductsModule } from './modules/products/products.module';
import { Product } from './modules/products/entities/product.entity';
import { TechSpecsModule } from './modules/tech-specs/tech-specs.module';
import { TechSpecs } from './modules/tech-specs/entities/tech-specs.entity';
import { ProductImagesModule } from './modules/product-images/product-images.module';
import { ProductImage } from './modules/product-images/entities/product-image.entity';
import { ConfigModule } from '@nestjs/config';
import { WishlistModule } from './modules/wishlist/wishlist.module';
import { WishlistItem } from './modules/wishlist/entities/wishlist-item.entity';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ChatModule } from './modules/chat/chat.module';

import { Conversation } from './modules/conversations/entities/conversation.entity';
import { ConversationParticipant } from './modules/conversations/entities/conversation-participant.entity';
import { Message } from './modules/messages/entities/message.entity';
import { AdminModule } from './modules/admin/admin.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { Notification } from './modules/notifications/entities/notification.entity';
import { ReportsModule } from './modules/reports/reports.module';
import { Report } from './modules/reports/entities/report.entity';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { Review } from './modules/reviews/entities/review.entity';
import { OrdersModule } from './modules/orders/orders.module';
import { Order } from './modules/orders/entities/order.entity';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        PORT: Joi.number().default(3000),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_NAME: Joi.string().required(),
        JWT_ACCESS_SECRET: Joi.string().required(),
        JWT_REFRESH_SECRET: Joi.string().required(),
        JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
        JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
        CLOUDINARY_CLOUD_NAME: Joi.string().required(),
        CLOUDINARY_API_KEY: Joi.string().required(),
        CLOUDINARY_API_SECRET: Joi.string().required(),
        RESEND_API_KEY: Joi.string().required(),
        RESEND_FROM: Joi.string().required(),
        OTP_EXPIRES_MINUTES: Joi.number().default(10),
        OTP_MAX_ATTEMPTS: Joi.number().default(5),
        OTP_RESEND_COOLDOWN_SECONDS: Joi.number().default(60),
        OTP_MAX_RESEND_PER_DAY: Joi.number().default(5),
        FRONTEND_URL: Joi.string().uri().optional().allow(''),
      }),
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || '14082003',
      database: process.env.DB_NAME || 'techmate',
      entities: [User, RefreshToken, EmailVerification, OtpResendLog, Category, Product, TechSpecs, ProductImage, WishlistItem, Conversation, ConversationParticipant, Message, Notification, Report, Review, Order],
      synchronize: process.env.NODE_ENV !== 'production',
    }),
    UsersModule,
    AuthModule,
    CategoriesModule,
    ProductsModule,
    TechSpecsModule,
    ProductImagesModule,
    WishlistModule,
    ConversationsModule,
    MessagesModule,
    ChatModule,
    AdminModule,
    NotificationsModule,
    ReportsModule,
    ReviewsModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule { }