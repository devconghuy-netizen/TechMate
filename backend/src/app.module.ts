import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { User } from './modules/users/entities/user.entity';
import { RefreshToken } from './modules/auth/entities/refresh-token.entity';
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
      entities: [User, RefreshToken, Category, Product, TechSpecs, ProductImage, WishlistItem, Conversation, ConversationParticipant, Message, Notification, Report, Review, Order],
      synchronize: true,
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
  providers: [AppService],
})
export class AppModule { }