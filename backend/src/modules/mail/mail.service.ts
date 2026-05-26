import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Resend } from 'resend';
import * as nodemailer from 'nodemailer';
import * as dns from 'dns';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private resend!: Resend;
  private smtpTransporter!: nodemailer.Transporter | null;

  onModuleInit() {
    const smtpHost = process.env.SMTP_HOST;

    if (smtpHost) {
      this.smtpTransporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        // Override DNS lookup để ép IPv4 — Render free tier chặn IPv6
        lookup: (hostname: string, options: any, cb: any) => {
          dns.lookup(hostname, { ...options, family: 4 }, cb);
        },
      } as any);
      this.logger.log(`✅ Mail: dùng SMTP (${smtpHost})`);
    } else {
      this.smtpTransporter = null;
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey || apiKey === 'your_resend_api_key_here') {
        this.logger.warn(
          '⚠️  RESEND_API_KEY chưa được cấu hình. ' +
          'Đăng ký tại https://resend.com và lấy API key miễn phí.',
        );
      }
      this.resend = new Resend(apiKey);
      this.logger.log('✅ Mail: dùng Resend');
    }
  }

  async sendOtpEmail(email: string, otp: string): Promise<void> {
    if (this.smtpTransporter) {
      await this.sendViaSMTP(email, otp);
    } else {
      await this.sendViaResend(email, otp);
    }
  }

  private async sendViaSMTP(email: string, otp: string): Promise<void> {
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    try {
      const info = await this.smtpTransporter!.sendMail({
        from,
        to: email,
        subject: '🔐 Xác thực email TechMate',
        html: this.buildOtpHtml(otp),
      });
      this.logger.log(`✅ OTP email gửi thành công tới ${email} [id: ${info.messageId}]`);
    } catch (err: any) {
      this.logger.error(`❌ SMTP lỗi khi gửi tới ${email}`, err?.message);
      throw err;
    }
  }

  private async sendViaResend(email: string, otp: string): Promise<void> {
    const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
    try {
      const { data, error } = await this.resend.emails.send({
        from,
        to: email,
        subject: '🔐 Xác thực email TechMate',
        html: this.buildOtpHtml(otp),
      });

      if (error) {
        this.logger.error(`❌ Resend trả lỗi khi gửi tới ${email}`, error);
        throw new Error(error.message);
      }

      this.logger.log(`✅ OTP email gửi thành công tới ${email} [id: ${data?.id}]`);
    } catch (err: any) {
      if (err?.message?.includes('API key')) {
        this.logger.error('❌ RESEND_API_KEY không hợp lệ.');
      } else if (err?.message?.includes('domain') || err?.message?.includes('sender')) {
        this.logger.error(
          `❌ Domain gửi "${from}" chưa được xác thực trên Resend. ` +
          'Dùng onboarding@resend.dev để test, hoặc verify domain của bạn.',
        );
      }
      throw err;
    }
  }

  private buildOtpHtml(otp: string): string {
    const expiresMinutes = Number(process.env.OTP_EXPIRES_MINUTES) || 10;

    return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Xác thực email TechMate</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#2563eb,#1d4ed8);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">
                ⚡ TechMate
              </div>
              <p style="color:#bfdbfe;margin:8px 0 0;font-size:14px;">Nền tảng mua sắm thiết bị công nghệ</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 12px;font-size:22px;color:#1e293b;font-weight:700;">
                Xác thực địa chỉ email của bạn
              </h2>
              <p style="margin:0 0 28px;color:#64748b;font-size:15px;line-height:1.6;">
                Chào mừng bạn đến với TechMate! Nhập mã OTP dưới đây để hoàn tất đăng ký tài khoản.
              </p>

              <!-- OTP Box -->
              <div style="text-align:center;margin:0 0 28px;">
                <div style="display:inline-block;background:#eff6ff;border:2px solid #2563eb;
                  border-radius:12px;padding:20px 48px;">
                  <div style="font-size:42px;font-weight:800;letter-spacing:12px;color:#2563eb;
                    font-family:'Courier New',monospace;">
                    ${otp}
                  </div>
                </div>
              </div>

              <!-- Timer notice -->
              <div style="background:#fef3c7;border-left:4px solid #f59e0b;border-radius:6px;
                padding:12px 16px;margin:0 0 24px;">
                <p style="margin:0;color:#92400e;font-size:14px;font-weight:600;">
                  ⏱️ Mã có hiệu lực trong <strong>${expiresMinutes} phút</strong>
                </p>
              </div>

              <!-- Security notice -->
              <div style="background:#f8fafc;border-radius:8px;padding:16px;border:1px solid #e2e8f0;">
                <p style="margin:0;color:#64748b;font-size:13px;line-height:1.5;">
                  🔒 <strong>Lưu ý bảo mật:</strong> Nếu bạn không thực hiện yêu cầu đăng ký này,
                  vui lòng bỏ qua email này. Đừng chia sẻ mã OTP với bất kỳ ai.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">
                © 2025 TechMate. Tất cả quyền được bảo lưu.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}
