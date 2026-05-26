import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  OneToOne,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { TechSpecs } from '../../tech-specs/entities/tech-specs.entity';
import { ProductImage } from '../../product-images/entities/product-image.entity';
import { OneToMany } from 'typeorm';

export enum ProductCondition {
  NEW = 'new',
  USED = 'used',
  LIKE_NEW = 'like_new',
}

export enum ProductStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  HIDDEN = 'hidden',
  REJECTED = 'rejected',
  SOLD = 'sold',
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price!: number;

  @Column({ length: 10, default: 'VND' })
  currency!: string;

  @Column({
    type: 'enum',
    enum: ProductCondition,
    default: ProductCondition.USED,
  })
  condition!: ProductCondition;

  @Column({
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.PENDING,
  })
  status!: ProductStatus;

  @Column({ length: 100, nullable: true })
  brand?: string;

  @Column({ name: 'model_name', length: 150, nullable: true })
  modelName?: string;

  @Column({ length: 200, nullable: true })
  location?: string;

  @Column({ name: 'discount_percent', type: 'decimal', precision: 5, scale: 2, nullable: true })
  discountPercent?: number;

  @Column({ name: 'discount_condition', type: 'text', nullable: true })
  discountCondition?: string;

  @Column({ name: 'seller_id' })
  sellerId!: string;

  @ManyToOne(() => User, (user) => user.products, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'seller_id' })
  seller!: User;

  @Column({ name: 'category_id' })
  categoryId!: string;

  @ManyToOne(() => Category, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @OneToOne(() => TechSpecs, (techSpecs) => techSpecs.product)
  techSpecs?: TechSpecs;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => ProductImage, (image) => image.product)
  images!: ProductImage[];
}