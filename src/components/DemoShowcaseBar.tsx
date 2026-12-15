"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { UserRole } from "@/lib/types";

interface DemoPersona {
  phone: string;
  label: string;
  sublabel: string;
  role: UserRole;
  landingHref: string;
  pending?: boolean;
}

const DEMO_PERSONAS: DemoPersona[] = [
  {
    phone: "+994502222221",
    label: "Caspian Bistro & Grill",
    sublabel: "Verified Buyer",
    role: "Restaurant",
    landingHref: "/",
  },
  {
    phone: "+994502222222",
    label: "Icherisheher Courtyard",
    sublabel: "Buyer w/ Pending Approval",
    role: "Restaurant",
    landingHref: "/orders",
  },
  {
    phone: "+994501111113",
    label: "Zira Eco Greenhouses",
    sublabel: "Featured Farmer",
    role: "Farmer",
    landingHref: "/farmer",
  },
  {
    phone: "+994501111111",
    label: "Guba Highland Orchards",
    sublabel: "Orchard Farmer",
    role: "Farmer",
    landingHref: "/orders",
  },
  {
    phone: "+994501111112",
    label: "Lankaran Citrus",
    sublabel: "Farmer w/ Pending Order",
    role: "Farmer",
    landingHref: "/orders",
  },
  {
    phone: "+994503333331",
    label: "Elchin Mustafayev",
    sublabel: "Cold-Chain Driver",
    role: "Driver",
    landingHref: "/logistics",
  },
  {
    phone: "+994500000000",
    label: "AgroMarket Operations HQ",
    sublabel: "Platform Admin",
    role: "Admin",
    landingHref: "/admin",
  },
  {
    phone: "+994501111114",
    label: "Sheki Walnut & Orchard",
    sublabel: "Pending Verification",
    role: "Farmer",
    landingHref: "/farmer",
    pending: true,
  },
];

export function DemoShowcaseBar() {
  const router = useRouter();
  const { user, applyAuthResponse } = useAuth();
  const { t, translateRole, translateFarmName } = useLanguage();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"roles" | "tour">("roles");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function switchAccountAndNavigate(phone: string, href: string, key: string) {
    setBusyKey(key);
    setError(null);
    try {
      if (user?.phoneNumber !== phone) {
        const res = await authApi.demoLogin(phone);
        applyAuthResponse(res);
      }
      setOpen(false);
      router.push(href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.showcase.demoHubSwitchError);
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="no-print fixed bottom-4 right-4 z-40">
      {open && (
        <div className="mb-2.5 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#B7E4C7] bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#1B4332] px-4 py-2.5 text-white">
            <div>
              <p className="text-xs font-bold tracking-wide">⚡ {t.showcase.demoHubTitle}</p>
              <p className="text-[11px] text-[#D8F3DC]">
                {t.showcase.demoHubCurrentRole}{" "}
                <strong>
                  {user ? `${user.fullName} (${translateRole(user.role)})` : t.showcase.demoHubGuest}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-[#D8F3DC] hover:bg-white/10"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-2 border-b border-[#E2E8E4] bg-[#F7FAF8] p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab("roles")}
              className={`rounded-lg py-1.5 font-semibold transition-colors ${
                tab === "roles"
                  ? "bg-white text-[#1B4332] shadow-2xs"
                  : "text-stone-600 hover:text-[#1B4332]"
              }`}
            >
              {t.showcase.demoHubRolesTab}
            </button>
            <button
              type="button"
              onClick={() => setTab("tour")}
              className={`rounded-lg py-1.5 font-semibold transition-colors ${
                tab === "tour"
                  ? "bg-white text-[#1B4332] shadow-2xs"
                  : "text-stone-600 hover:text-[#1B4332]"
              }`}
            >
              {t.showcase.demoHubTourTab}
            </button>
          </div>

          {error && (
            <div className="mx-3 mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
              {error}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto p-3">
            {tab === "roles" ? (
              <div className="space-y-1.5">
                {DEMO_PERSONAS.map((persona) => {
                  const isActive = user?.phoneNumber === persona.phone;
                  const isBusy = busyKey === persona.phone;
                  return (
                    <button
                      key={persona.phone}
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void switchAccountAndNavigate(
                          persona.phone,
                          persona.landingHref,
                          persona.phone
                        )
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? "border-[#1B4332] bg-[#E9F5EE]"
                          : "border-[#E2E8E4] bg-[#FAF9F6] hover:border-[#1B4332] hover:bg-[#E9F5EE]/50"
                      } disabled:opacity-60`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#1F2933]">
                          {isBusy
                            ? t.showcase.signingInAs
                            : translateFarmName(persona.label) || persona.label}
                        </p>
                        <p className="truncate text-[11px] text-stone-500">
                          {persona.sublabel} • {persona.phone}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          persona.pending
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#1B4332] text-white"
                        }`}
                      >
                        {persona.pending ? t.showcase.pendingBadge : translateRole(persona.role)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {t.showcase.tourSteps.map((step, idx) => {
                  const key = `tour-${idx}`;
                  const isBusy = busyKey === key;
                  return (
                    <div
                      key={step.title}
                      className="rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[#1B4332]">{step.title}</p>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            void switchAccountAndNavigate(step.phone, step.href, key)
                          }
                          className="shrink-0 rounded-lg bg-[#1B4332] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                        >
                          {isBusy ? "..." : t.showcase.demoHubGoBtn}
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-stone-600">{step.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2 rounded-full border border-[#74C69D] bg-[#1B4332] px-4 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#2D6A4F]"
      >
        <span>⚡ {t.showcase.demoHubTitle}</span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-[#D8F3DC]">
          {user ? translateRole(user.role) : t.showcase.demoHubGuest}
        </span>
      </button>
    </div>
  );
}
