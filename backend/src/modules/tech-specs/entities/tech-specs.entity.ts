import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Product } from '../../products/entities/product.entity';

export enum TechSpecsCategoryType {
  LAPTOP = 'laptop',
  MOBILE = 'mobile',
  COMPONENT = 'component',
}

@Entity('tech_specs')
export class TechSpecs {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'product_id', unique: true })
  productId!: string;

  @OneToOne(() => Product, (product) => product.techSpecs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product!: Product;

  @Column({
    name: 'category_type',
    type: 'enum',
    enum: TechSpecsCategoryType,
  })
  categoryType!: TechSpecsCategoryType;

  @Column({ nullable: true })
  cpu?: string;

  @Column({ nullable: true })
  ram?: string;

  @Column({ nullable: true })
  storage?: string;

  @Column({ nullable: true })
  gpu?: string;

  @Column({ nullable: true })
  screen?: string;

  @Column({ nullable: true })
  battery?: string;

  @Column({ name: 'operating_system', nullable: true })
  operatingSystem?: string;

  @Column({ nullable: true })
  chipset?: string;

  @Column({ nullable: true })
  camera?: string;

  @Column({ nullable: true })
  motherboard?: string;

  @Column({ name: 'power_supply', nullable: true })
  powerSupply?: string;

  @Column({ name: 'extra_specs', type: 'jsonb', nullable: true })
  extraSpecs?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}