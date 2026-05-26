"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { register } from "../../lib/auth";
import { useLanguage } from "../../contexts/LanguageContext";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register({ fullName, email, password });
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow"
      >
        <h1 className="text-2xl font-bold text-gray-900">{t.auth.register}</h1>
        <p className="mt-2 text-sm text-gray-500">{t.auth.createAccount}</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="mt-6">
          <label className="text-sm font-medium text-gray-700">{t.auth.fullName}</label>
          <input
            className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            name="name"
            autoComplete="name"
            placeholder={t.auth.enterName}
            required
          />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium text-gray-700">{t.auth.email}</label>
          <input
            className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            name="email"
            autoComplete="email"
            placeholder={t.auth.enterEmail}
            required
          />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium text-gray-700">{t.auth.password}</label>
          <div className="relative mt-2">
            <input
              className="w-full rounded-lg border px-4 py-3 pr-11 outline-none focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              placeholder={t.auth.minPassword}
              required
              minLength={6}
              maxLength={32}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <button
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? t.auth.registering : t.auth.register}
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          {t.auth.hasAccount}{" "}
          <a className="font-semibold text-blue-600" href="/login">
            {t.auth.login}
          </a>
        </p>
      </form>
    </main>
  );
}
