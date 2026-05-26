"use client";

import {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { login, saveAuth, resendOtp, verifyOtp } from "../../lib/auth";
import { ApiError } from "../../lib/api";

const OTP_LENGTH = 6;
const COOLDOWN_SECONDS = 60;

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // OTP step
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus ô đầu tiên khi bước OTP xuất hiện
  useEffect(() => {
    if (otpEmail) {
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
      setCountdown(COOLDOWN_SECONDS);
    }
  }, [otpEmail]);

  // Đếm ngược cooldown
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login({ email, password });
      saveAuth(data);

      // Kích hoạt trình duyệt lưu mật khẩu
      if (typeof window !== "undefined" && "PasswordCredential" in window) {
        try {
          const cred = new (window as any).PasswordCredential({ id: email, password });
          await navigator.credentials.store(cred);
        } catch {
          // Không bắt buộc — trình duyệt cũ hoặc user từ chối thì bỏ qua
        }
      }

      router.push("/products");
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        const targetEmail = err.email ?? email;
        // Tự động gửi OTP rồi hiện step nhập OTP
        try {
          await resendOtp({ email: targetEmail });
        } catch {
          // Bỏ qua lỗi nếu OTP còn hạn (cooldown), vẫn cho nhập
        }
        setOtpEmail(targetEmail);
        setDigits(Array(OTP_LENGTH).fill(""));
        setOtpError("");
        setResendMsg("");
      } else {
        setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
      }
    } finally {
      setLoading(false);
    }
  }

  async function submitOtp(otpCode: string) {
    if (!otpEmail || otpCode.length < OTP_LENGTH) return;
    setOtpError("");
    setOtpLoading(true);
    try {
      const data = await verifyOtp({ email: otpEmail, otp: otpCode });
      saveAuth(data);
      router.push("/products");
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Xác thực thất bại");
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setOtpLoading(false);
    }
  }

  function handleDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    setOtpError("");

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
    if (digit && index === OTP_LENGTH - 1 && newDigits.every((d) => d !== "")) {
      submitOtp(newDigits.join(""));
    }
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (pasted.length === OTP_LENGTH) {
      setDigits(pasted.split(""));
      setOtpError("");
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      submitOtp(pasted);
    }
  }

  async function handleResend() {
    if (!otpEmail || countdown > 0 || resendLoading) return;
    setResendMsg("");
    setOtpError("");
    setResendLoading(true);
    try {
      await resendOtp({ email: otpEmail });
      setResendMsg("Mã OTP mới đã được gửi đến email của bạn");
      setCountdown(COOLDOWN_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err) {
      setResendMsg(err instanceof Error ? err.message : "Gửi lại thất bại");
    } finally {
      setResendLoading(false);
    }
  }

  function maskEmail(em: string) {
    const [local, domain] = em.split("@");
    if (!domain) return em;
    if (local.length <= 2) return `${local}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }

  const otpComplete = digits.every((d) => d !== "");

  // ---- Bước nhập OTP ----
  if (otpEmail) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <svg
                className="h-8 w-8 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Xác thực email</h1>
            <p className="mt-2 text-sm text-gray-500">Mã OTP đã được gửi đến</p>
            <p className="mt-1 font-semibold text-blue-600 text-sm">
              {maskEmail(otpEmail)}
            </p>
          </div>

          {otpError && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 text-center">
              {otpError}
            </div>
          )}

          {resendMsg && !otpError && (
            <div
              className={`mt-4 rounded-lg p-3 text-sm text-center border ${
                resendMsg.includes("đã được gửi")
                  ? "bg-green-50 border-green-200 text-green-700"
                  : "bg-red-50 border-red-200 text-red-600"
              }`}
            >
              {resendMsg}
            </div>
          )}

          {/* 6 ô OTP */}
          <div className="mt-8 flex justify-center gap-3">
            {digits.map((digit, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                disabled={otpLoading}
                className={`h-14 w-12 rounded-xl border-2 text-center text-xl font-bold outline-none transition-all
                  disabled:bg-gray-50 disabled:cursor-not-allowed
                  ${digit
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-300 text-gray-900"
                  }
                  focus:border-blue-500 focus:ring-2 focus:ring-blue-100`}
              />
            ))}
          </div>

          <p className="mt-3 text-center text-xs text-gray-400">
            Mã có hiệu lực trong 10 phút • Nhập xong tự động xác thực
          </p>

          <button
            onClick={() => submitOtp(digits.join(""))}
            disabled={!otpComplete || otpLoading}
            className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white
              hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {otpLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z"
                  />
                </svg>
                Đang xác thực...
              </span>
            ) : (
              "Xác thực"
            )}
          </button>

          <div className="mt-4 text-center">
            {countdown > 0 ? (
              <span className="text-sm text-gray-400">
                Gửi lại mã sau{" "}
                <span className="font-semibold tabular-nums">{countdown}s</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendLoading}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {resendLoading ? "Đang gửi..." : "Gửi lại mã"}
              </button>
            )}
          </div>

          <div className="mt-6 border-t pt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setOtpEmail(null);
                setDigits(Array(OTP_LENGTH).fill(""));
                setOtpError("");
              }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              ← Quay lại đăng nhập
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---- Bước đăng nhập thường ----
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow"
      >
        <h1 className="text-2xl font-bold text-gray-900">Đăng nhập</h1>
        <p className="mt-2 text-sm text-gray-500">Chào mừng trở lại TechMate</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="mt-6">
          <label className="text-sm font-medium text-gray-700">Email</label>
          <input
            className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="example@gmail.com"
            required
          />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium text-gray-700">Mật khẩu</label>
          <div className="relative mt-2">
            <input
              className="w-full rounded-lg border px-4 py-3 pr-11 outline-none focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              required
              minLength={6}
              maxLength={32}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <button
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          Chưa có tài khoản?{" "}
          <a className="font-semibold text-blue-600" href="/register">
            Đăng ký
          </a>
        </p>
      </form>
    </main>
  );
}
