import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('email_verifications')
export class EmailVerification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ length: 150 })
  email!: string;

  @Column({ name: 'otp_hash' })
  otpHash!: string;

  @Column({ name: 'expires_at' })
  expiresAt!: Date;

  // Số lần nhập OTP sai, tối đa 5 lần
  @Column({ default: 0 })
  attempts!: number;

  // Null = chưa dùng, có giá trị = đã dùng hoặc đã bị hủy
  @Column({ name: 'consumed_at', nullable: true })
  consumedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
