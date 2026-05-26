import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, MoreThan } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import type { SignOptions } from 'jsonwebtoken';

import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { EmailVerification } from './entities/email-verification.entity';
import { OtpResendLog } from './entities/otp-resend-log.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,

    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,

    @InjectRepository(EmailVerification)
    private readonly emailVerificationRepository: Repository<EmailVerification>,

    @InjectRepository(OtpResendLog)
    private readonly otpResendLogRepository: Repository<OtpResendLog>,
  ) {}

  private removePassword(user: User) {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private generateAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: process.env.JWT_ACCESS_SECRET || 'techmate_access_secret',
        expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as SignOptions['expiresIn'],
      },
    );
  }

  private generateRefreshToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: process.env.JWT_REFRESH_SECRET || 'techmate_refresh_secret',
        expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
      },
    );
  }

  private async saveRefreshToken(user: User, refreshToken: string) {
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshTokenRepository.save(
      this.refreshTokenRepository.create({ userId: user.id, tokenHash, expiresAt }),
    );
  }

  // Sinh OTP an toàn bằng crypto, hash bằng bcrypt trước khi lưu
  private async generateAndSaveOtp(email: string): Promise<string> {
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    const expiresMinutes = Number(process.env.OTP_EXPIRES_MINUTES) || 10;
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    await this.emailVerificationRepository.save(
      this.emailVerificationRepository.create({ email, otpHash, expiresAt }),
    );

    return otp;
  }

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.toLowerCase().trim();
    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      if (existingUser.isVerified) {
        throw new BadRequestException('Email đã được đăng ký');
      }

      // Email tồn tại nhưng chưa verify → gửi lại OTP, không tạo user mới
      await this.sendOtpWithRateLimit(email);
      return { message: 'OTP đã được gửi lại', email };
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);
    await this.usersService.create({
      email,
      fullName: registerDto.fullName,
      passwordHash,
      isVerified: false,
    });

    await this.sendOtpWithRateLimit(email);
    return { message: 'OTP đã gửi', email };
  }

  // Gửi OTP qua email, log sau khi gửi thành công
  private async sendOtpWithRateLimit(email: string): Promise<void> {
    const otp = await this.generateAndSaveOtp(email);
    try {
      await this.mailService.sendOtpEmail(email, otp);
    } catch {
      throw new ServiceUnavailableException(
        'Không thể gửi email OTP. Vui lòng kiểm tra địa chỉ email và thử lại sau.',
      );
    }
    // Log chỉ khi gửi thành công để rate limit phản ánh đúng thực tế
    await this.logResend(email);
  }

  private async logResend(email: string): Promise<void> {
    await this.otpResendLogRepository.save(
      this.otpResendLogRepository.create({ email, sentAt: new Date() }),
    );
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    const email = verifyOtpDto.email.toLowerCase().trim();
    const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS) || 5;

    // Tìm bản ghi OTP mới nhất chưa dùng và chưa hết hạn
    const record = await this.emailVerificationRepository.findOne({
      where: {
        email,
        consumedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });

    if (!record) {
      throw new BadRequestException('Mã OTP không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại mã.');
    }

    // Nếu đã nhập sai quá số lần cho phép → buộc gửi lại
    if (record.attempts >= maxAttempts) {
      throw new BadRequestException(
        `Bạn đã nhập sai quá ${maxAttempts} lần. Vui lòng gửi lại mã mới.`,
      );
    }

    const isCorrect = await bcrypt.compare(verifyOtpDto.otp, record.otpHash);

    if (!isCorrect) {
      record.attempts += 1;
      await this.emailVerificationRepository.save(record);

      const remaining = maxAttempts - record.attempts;
      if (remaining <= 0) {
        throw new BadRequestException(
          `Mã OTP sai. Bạn đã nhập sai ${maxAttempts} lần. Vui lòng gửi lại mã mới.`,
        );
      }

      throw new BadRequestException(
        `Mã OTP không đúng. Còn ${remaining} lần thử.`,
      );
    }

    // OTP đúng → đánh dấu đã dùng
    record.consumedAt = new Date();
    await this.emailVerificationRepository.save(record);

    // Cập nhật trạng thái verified cho user
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new BadRequestException('Không tìm thấy tài khoản');
    }

    const verifiedUser = await this.usersService.markEmailVerified(user.id);

    // Tự động đăng nhập → trả về tokens
    const accessToken = this.generateAccessToken(verifiedUser);
    const refreshToken = this.generateRefreshToken(verifiedUser);
    await this.saveRefreshToken(verifiedUser, refreshToken);

    return {
      message: 'Xác thực email thành công',
      accessToken,
      refreshToken,
      user: this.removePassword(verifiedUser),
    };
  }

  async resendOtp(resendOtpDto: ResendOtpDto) {
    const email = resendOtpDto.email.toLowerCase().trim();
    const cooldownSeconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60;
    const maxPerDay = Number(process.env.OTP_MAX_RESEND_PER_DAY) || 5;

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      // Không tiết lộ email có tồn tại không (security)
      throw new BadRequestException('Không tìm thấy tài khoản với email này');
    }

    if (user.isVerified) {
      throw new BadRequestException('Email này đã được xác thực');
    }

    // Kiểm tra cooldown: lần gửi gần nhất có cách đây ít hơn cooldownSeconds không?
    const cooldownThreshold = new Date(Date.now() - cooldownSeconds * 1000);
    const lastResend = await this.otpResendLogRepository.findOne({
      where: { email },
      order: { sentAt: 'DESC' },
    });

    if (lastResend && lastResend.sentAt > cooldownThreshold) {
      const waitSeconds = Math.ceil(
        (lastResend.sentAt.getTime() + cooldownSeconds * 1000 - Date.now()) / 1000,
      );
      throw new BadRequestException(
        `Vui lòng đợi ${waitSeconds} giây trước khi gửi lại mã`,
      );
    }

    // Kiểm tra giới hạn gửi trong ngày
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const todayCount = await this.otpResendLogRepository.count({
      where: {
        email,
        sentAt: MoreThan(startOfDay),
      },
    });

    if (todayCount >= maxPerDay) {
      throw new BadRequestException(
        `Vượt quá giới hạn ${maxPerDay} lần gửi mã/ngày. Vui lòng thử lại sau 24 giờ.`,
      );
    }

    const otp = await this.generateAndSaveOtp(email);
    try {
      await this.mailService.sendOtpEmail(email, otp);
    } catch {
      throw new ServiceUnavailableException(
        'Không thể gửi email OTP. Vui lòng thử lại sau.',
      );
    }
    await this.logResend(email);

    return { message: 'OTP đã được gửi lại', email };
  }

  async login(loginDto: LoginDto) {
    const email = loginDto.email.toLowerCase().trim();
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    // Chưa xác thực email → trả về code đặc biệt để frontend redirect sang /verify-email
    if (!user.isVerified) {
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Email chưa được xác thực',
          code: 'EMAIL_NOT_VERIFIED',
          email: user.email,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);
    await this.saveRefreshToken(user, refreshToken);

    return {
      message: 'Đăng nhập thành công',
      accessToken,
      refreshToken,
      user: this.removePassword(user),
    };
  }

  async refresh(refreshToken: string) {
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'techmate_refresh_secret',
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const user = await this.usersService.findById(payload.sub);

    const storedTokens = await this.refreshTokenRepository.find({
      where: { userId: user.id, revokedAt: IsNull() },
    });

    let matchedToken: RefreshToken | null = null;
    for (const storedToken of storedTokens) {
      const isMatch = await bcrypt.compare(refreshToken, storedToken.tokenHash);
      if (isMatch) {
        matchedToken = storedToken;
        break;
      }
    }

    if (!matchedToken) throw new UnauthorizedException('Refresh token không tìm thấy');
    if (matchedToken.expiresAt < new Date()) throw new UnauthorizedException('Refresh token đã hết hạn');

    matchedToken.revokedAt = new Date();
    await this.refreshTokenRepository.save(matchedToken);

    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken(user);
    await this.saveRefreshToken(user, newRefreshToken);

    return {
      message: 'Refresh token thành công',
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshToken: string) {
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'techmate_refresh_secret',
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const storedTokens = await this.refreshTokenRepository.find({
      where: { userId: payload.sub, revokedAt: IsNull() },
    });

    for (const storedToken of storedTokens) {
      const isMatch = await bcrypt.compare(refreshToken, storedToken.tokenHash);
      if (isMatch) {
        storedToken.revokedAt = new Date();
        await this.refreshTokenRepository.save(storedToken);
        return { message: 'Đăng xuất thành công' };
      }
    }

    throw new UnauthorizedException('Refresh token không hợp lệ');
  }
}
