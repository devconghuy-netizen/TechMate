import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('otp_resend_logs')
export class OtpResendLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ length: 150 })
  email!: string;

  @Column({ name: 'sent_at' })
  sentAt!: Date;
}
