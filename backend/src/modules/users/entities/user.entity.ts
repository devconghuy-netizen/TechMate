import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RefreshToken } from '../../../modules/auth/entities/refresh-token.entity';
import { Product } from '../../products/entities/product.entity';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 150 })
  email!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @Column({ name: 'full_name', length: 120 })
  fullName!: string;

  @Column({ name: 'avatar_url', nullable: true })
  avatarUrl?: string;

  @Column({ length: 20, nullable: true })
  phone?: string;

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth?: string;

  @Column({ nullable: true, length: 255 })
  hometown?: string;

  @Column({ nullable: true, length: 20 })
  cccd?: string;

  @Column({ name: 'bank_id', nullable: true, length: 20 })
  bankId?: string;

  @Column({ name: 'bank_account_number', nullable: true, length: 30 })
  bankAccountNumber?: string;

  @Column({ name: 'bank_account_name', nullable: true, length: 120 })
  bankAccountName?: string;

  @Column({ name: 'momo_phone', nullable: true, length: 20 })
  momoPhone?: string;

  @Column({ name: 'is_verified', default: false })
  isVerified!: boolean;

  @Column({ name: 'verified_at', nullable: true })
  verifiedAt?: Date;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  @OneToMany(() => RefreshToken, (refreshToken) => refreshToken.user)
  refreshTokens!: RefreshToken[];

  @OneToMany(() => Product, (product) => product.seller)
  products!: Product[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

}