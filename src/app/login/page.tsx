"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { BootstrapAccountInfo, UserRole } from "@/lib/types";

const FALLBACK_DEMO_ACCOUNTS: BootstrapAccountInfo[] = [
  {
    id: "10000000-0000-0000-0000-000000000021",
    phoneNumber: "+994502222221",
    fullName: "Leyla Mammadova",
    role: "Restaurant",
    isVerified: true,
    businessName: "Caspian Bistro & Grill",
    region: "Baku",
    address: "Nizami St 42, Sabail, Baku",
  },
  {
    id: "10000000-0000-0000-0000-000000000022",
    phoneNumber: "+994502222222",
    fullName: "Orkhan Guliyev",
    role: "Restaurant",
    isVerified: true,
    businessName: "Icherisheher Courtyard Kitchen",
    region: "Baku",
    address: "Boyuk Qala St 18, Icherisheher, Baku",
  },
  {
    id: "10000000-0000-0000-0000-000000000013",
    phoneNumber: "+994501111113",
    fullName: "Aysel Mammadova",
    role: "Farmer",
    isVerified: true,
    businessName: "Zira Eco Greenhouses",
    region: "Absheron",
    address: "Zira Agro Park Block C, Khazar, Baku",
  },
  {
    id: "10000000-0000-0000-0000-000000000011",
    phoneNumber: "+994501111111",
    fullName: "Rashad Aliyev",
    role: "Farmer",
    isVerified: true,
    businessName: "Guba Highland Orchards",
    region: "Guba-Khachmaz",
    address: "Nugadi Village Rd 14, Guba",
  },
  {
    id: "10000000-0000-0000-0000-000000000012",
    phoneNumber: "+994501111112",
    fullName: "Farid Hasanov",
    role: "Farmer",
    isVerified: true,
    businessName: "Lankaran Citrus & Subtropics",
    region: "Lankaran-Astara",
    address: "Hirkan Highway 8, Lankaran",
  },
  {
    id: "10000000-0000-0000-0000-000000000031",
    phoneNumber: "+994503333331",
    fullName: "Elchin Mustafayev",
    role: "Driver",
    isVerified: true,
    businessName: "Baku Cold-Chain Fleet",
    region: "Baku",
    address: "Heydar Aliyev Ave 108, Narimanov, Baku",
  },
  {
    id: "10000000-0000-0000-0000-000000000001",
    phoneNumber: "+994500000000",
    fullName: "Platform Admin",
    role: "Admin",
    isVerified: true,
    businessName: "AgroMarket Operations HQ",
    region: "Baku",
    address: "8 November Ave 25, Khatai, Baku",
  },
  {
    id: "10000000-0000-0000-0000-000000000014",
    phoneNumber: "+994501111114",
    fullName: "Kamran Babayev",
    role: "Farmer",
    isVerified: false,
    businessName: "Sheki Walnut & Orchard Co.",
    region: "Sheki-Zagatala",
    address: "Kish Valley 12, Sheki",
  },
  {
    id: "10000000-0000-0000-0000-000000000023",
    phoneNumber: "+994502222223",
    fullName: "Nigar Karimova",
    role: "Restaurant",
    isVerified: false,
    businessName: "Port Baku Artisan Cafe",
    region: "Baku",
    address: "Neftchilar Ave 151, Nasimi, Baku",
  },
];

function landingRouteForRole(role: UserRole): string {
  if (role === "Admin") return "/admin";
  if (role === "Farmer") return "/farmer";
  if (role === "Driver") return "/logistics";
  return "/";
}

export default function LoginPage() {
  const router = useRouter();
  const { applyAuthResponse } = useAuth();
  const { t, translateRole, translateFarmName, translateRegion } = useLanguage();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("+994");
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"Restaurant" | "Farmer">("Restaurant");
  const [devHint, setDevHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [demoAccounts, setDemoAccounts] = useState<BootstrapAccountInfo[]>(FALLBACK_DEMO_ACCOUNTS);
  const [demoOtpCode, setDemoOtpCode] = useState<string>("123456");
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [demoSigningPhone, setDemoSigningPhone] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    authApi
      .bootstrapAccounts()
      .then((res) => {
        if (!active) return;
        if (res.accounts.length > 0) setDemoAccounts(res.accounts);
        setDemoEnabled(res.demoOtpEnabled);
        if (res.demoOtpCode) setDemoOtpCode(res.demoOtpCode);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.sendOtp(phoneNumber);
      setPhoneNumber(res.phoneNumber);
      setDevHint(res.devOtpCode);
      if (res.devOtpCode) setCode(res.devOtpCode);
      setStep("otp");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.login.sendOtpError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.verifyOtp({
        phoneNumber,
        code,
        fullName: fullName || undefined,
        role,
      });
      applyAuthResponse(res);
      router.push(landingRouteForRole(res.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.login.verifyOtpError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickDemoLogin(accountPhone: string) {
    setError(null);
    setDemoSigningPhone(accountPhone);
    try {
      const res = await authApi.demoLogin(accountPhone);
      applyAuthResponse(res);
      router.push(landingRouteForRole(res.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.login.verifyOtpError);
    } finally {
      setDemoSigningPhone(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-6">
      <div className="mx-auto max-w-md rounded-2xl border border-[#DCE6DF] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
          {t.login.eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1B4332]">
          {step === "phone" ? t.login.titlePhone : t.login.titleOtp}
        </h1>
        <p className="mt-1 text-sm text-stone-600">{t.login.subtitle}</p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.login.accountTypeLabel}
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["Restaurant", "Farmer"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                      role === r
                        ? "border-[#1B4332] bg-[#E9F5EE] text-[#1B4332]"
                        : "border-[#D4DFD7] bg-white text-stone-600"
                    }`}
                  >
                    {r === "Restaurant" ? t.login.roleRestaurant : t.login.roleFarmer}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.login.fullNameLabel}
              </label>
              <input
                type="text"
                placeholder={t.login.fullNamePlaceholder}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.login.phoneLabel}
              </label>
              <input
                type="tel"
                required
                placeholder="+994501234567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {submitting ? t.login.sendingOtp : t.login.sendOtp}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            {devHint && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <strong>{t.login.devOtpLabel}</strong> <span className="font-mono">{devHint}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.login.codeSentPrefix} {phoneNumber}
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2.5 text-center font-mono text-lg tracking-widest focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep("phone")}
                className="rounded-xl border border-[#D4DFD7] px-4 py-2.5 text-sm font-medium text-stone-700"
              >
                {t.login.back}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
              >
                {submitting ? t.login.verifying : t.login.verifyContinue}
              </button>
            </div>
          </form>
        )}
      </div>

      {demoEnabled && (
        <section className="rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F3F1] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#1B4332]">{t.showcase.quickDemoTitle}</h2>
              <p className="text-xs text-stone-500">{t.showcase.quickDemoSubtitle}</p>
            </div>
            <span className="rounded-lg bg-[#E9F5EE] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
              {t.showcase.demoOtpCodeLabel} <span className="font-mono">{demoOtpCode}</span>
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {demoAccounts.map((acc) => {
              const isSigning = demoSigningPhone === acc.phoneNumber;
              return (
                <button
                  key={acc.phoneNumber}
                  type="button"
                  disabled={demoSigningPhone !== null}
                  onClick={() => void handleQuickDemoLogin(acc.phoneNumber)}
                  className="flex flex-col items-start rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-3 text-left transition-colors hover:border-[#1B4332] hover:bg-[#E9F5EE]/60 disabled:opacity-60"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="rounded-md bg-[#1B4332] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {translateRole(acc.role)}
                    </span>
                    {!acc.isVerified && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {t.showcase.pendingBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#1F2933]">
                    {isSigning
                      ? t.showcase.signingInAs
                      : translateFarmName(acc.businessName) || acc.fullName}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {acc.fullName} • {translateRegion(acc.region)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#2D6A4F]">{acc.phoneNumber}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
