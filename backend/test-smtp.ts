/**
 * Script test Resend Email API độc lập.
 *
 * Cách chạy:
 *   npm run test:smtp
 *
 * Lưu ý:
 *   - Domain "onboarding@resend.dev" chỉ gửi được cho email đã đăng ký tài khoản Resend.
 *   - Để gửi cho bất kỳ email nào → verify domain riêng tại resend.com/domains.
 */

import { Resend } from 'resend';
import * as dotenv from 'dotenv';

dotenv.config();

async function testResend() {
  console.log('\n🔍 Kiểm tra cấu hình Resend...\n');

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'onboarding@resend.dev';

  if (!apiKey || apiKey === 'your_resend_api_key_here') {
    console.error('❌ RESEND_API_KEY chưa được cấu hình!\n');
    console.log('📖 Cách lấy API key miễn phí:');
    console.log('   1. Đăng ký tại https://resend.com (dùng Google sign-in)');
    console.log('   2. Vào https://resend.com/api-keys → nhấn "Create API Key"');
    console.log('   3. Đặt tên: "TechMate Dev" → chọn permission "Sending access"');
    console.log('   4. Copy key (bắt đầu bằng "re_") → paste vào RESEND_API_KEY trong .env\n');
    console.log('⚠️  Lưu ý về domain gửi:');
    console.log('   - Khi test: dùng từ "onboarding@resend.dev" (mặc định)');
    console.log('     → Chỉ gửi được tới email BẠN đã dùng để đăng ký Resend');
    console.log('   - Khi production: verify domain tại https://resend.com/domains\n');
    process.exit(1);
  }

  console.log(`  ✅ RESEND_API_KEY = re_****${apiKey.slice(-4)}`);
  console.log(`  ✅ RESEND_FROM = ${from}\n`);

  const resend = new Resend(apiKey);

  // Lấy email đích từ arg hoặc hỏi user
  const targetEmail = process.argv[2];
  if (!targetEmail) {
    console.error('❌ Vui lòng truyền email đích làm tham số:\n');
    console.log('   npm run test:smtp -- your_email@gmail.com\n');
    process.exit(1);
  }

  console.log(`📧 Đang gửi email test tới ${targetEmail}...`);

  const { data, error } = await resend.emails.send({
    from,
    to: targetEmail,
    subject: '✅ Test Email TechMate (Resend)',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;">
        <h2 style="color:#2563eb;margin:0 0 16px;">✅ Resend hoạt động!</h2>
        <p style="color:#374151;">Email này xác nhận cấu hình email của TechMate đang hoạt động đúng.</p>
        <div style="background:#eff6ff;border:2px solid #2563eb;border-radius:8px;padding:16px 32px;text-align:center;margin:24px 0;">
          <span style="font-size:36px;font-weight:800;letter-spacing:10px;color:#2563eb;font-family:monospace;">123456</span>
        </div>
        <p style="color:#6b7280;font-size:13px;">Mã OTP mẫu bên trên — đây chỉ là email test.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
        <small style="color:#9ca3af;">Gửi lúc: ${new Date().toLocaleString('vi-VN')}</small>
      </div>
    `,
  });

  if (error) {
    console.error('\n❌ Gửi thất bại:', error.message);

    if (error.message.includes('API key') || error.message.includes('Unauthorized')) {
      console.error('   → RESEND_API_KEY không hợp lệ. Kiểm tra lại tại https://resend.com/api-keys');
    } else if (error.message.includes('domain') || error.message.includes('sender')) {
      console.error(`   → Domain "${from}" chưa được verify.`);
      console.error('   → Dùng onboarding@resend.dev để test, hoặc verify domain tại https://resend.com/domains');
    } else if (error.message.toLowerCase().includes('recipient')) {
      console.error(`   → Email "${targetEmail}" không được phép nhận từ domain test.`);
      console.error('   → Với onboarding@resend.dev, chỉ gửi được cho email đã đăng ký Resend của bạn.');
    }
    process.exit(1);
  }

  console.log(`\n✅ Gửi thành công! ID: ${data?.id}`);
  console.log(`📥 Kiểm tra hộp thư (và Spam) của ${targetEmail}\n`);
}

testResend().catch((err) => {
  console.error('Lỗi không xác định:', err);
  process.exit(1);
});
