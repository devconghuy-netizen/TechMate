"use client";

import {
  ClipboardEvent,
  KeyboardEvent,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { verifyOtp, resendOtp, saveAuth } from "../../lib/auth";
import { useLanguage } from "../../contexts/LanguageContext";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  if (local.length <= 2) return `${local}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

const OTP_LENGTH = 6;
const COOLDOWN_SECONDS = 60;

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const { t } = useLanguage();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [countdown, setCountdown] = useState(COOLDOWN_SECONDS);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!email) router.replace("/register");
  }, [email, router]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  async function submitVerify(otpCode: string) {
    if (otpCode.length < OTP_LENGTH) return;
    setError("");
    setLoading(true);
    try {
      const data = await verifyOtp({ email, otp: otpCode });
      setSuccess(true);
      saveAuth(data);
      setTimeout(() => router.push("/products"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.failed);
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    setError("");

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    if (digit && index === OTP_LENGTH - 1 && newDigits.every((d) => d !== "")) {
      submitVerify(newDigits.join(""));
    }
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (pasted.length === OTP_LENGTH) {
      setDigits(pasted.split(""));
      setError("");
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      submitVerify(pasted);
    }
  }

  async function handleResend() {
    if (countdown > 0 || resendLoading) return;
    setResendMsg("");
    setError("");
    setResendLoading(true);
    try {
      await resendOtp({ email });
      setResendMsg(t.verify.resend);
      setCountdown(COOLDOWN_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err) {
      setResendMsg(err instanceof Error ? err.message : t.common.failed);
    } finally {
      setResendLoading(false);
    }
  }

  const otpComplete = digits.every((d) => d !== "");

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{t.verify.title}</h1>
          <p className="mt-2 text-sm text-gray-500">{t.verify.subtitle}</p>
          <p className="mt-1 font-semibold text-blue-600 text-sm">{maskEmail(email)}</p>
        </div>

        {success && (
          <div className="mt-6 rounded-lg bg-green-50 border border-green-200 p-4 text-center">
            <p className="font-semibold text-green-700">{t.verify.success}</p>
            <p className="mt-1 text-sm text-green-600">{t.common.loading}</p>
          </div>
        )}

        {error && !success && (
          <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        {resendMsg && !error && (
          <div className={`mt-4 rounded-lg p-3 text-sm text-center border ${
            resendMsg === t.verify.resend
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}>
            {resendMsg}
          </div>
        )}

        {!success && (
          <>
            <div className="mt-8 flex justify-center gap-3">
              {digits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                  disabled={loading}
                  className={`h-14 w-12 rounded-xl border-2 text-center text-xl font-bold outline-none transition-all
                    disabled:bg-gray-50 disabled:cursor-not-allowed
                    ${digit ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-900"}
                    focus:border-blue-500 focus:ring-2 focus:ring-blue-100`}
                />
              ))}
            </div>

            <p className="mt-3 text-center text-xs text-gray-400">{t.verify.validity}</p>

            <button
              onClick={() => submitVerify(digits.join(""))}
              disabled={!otpComplete || loading}
              className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white
                hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  {t.verify.verifying}
                </span>
              ) : (
                t.verify.enterOtp
              )}
            </button>

            <div className="mt-4 text-center">
              {countdown > 0 ? (
                <span className="text-sm text-gray-400">
                  {t.verify.resend}{" "}
                  <span className="font-semibold tabular-nums">{countdown}s</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendLoading}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  {resendLoading ? t.verify.sending : t.verify.resend}
                </button>
              )}
            </div>

            <div className="mt-6 border-t pt-4 text-center">
              <a href="/register" className="text-sm text-gray-500 hover:text-gray-700">
                ← {t.verify.back}
              </a>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="text-gray-500 text-sm">...</div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
