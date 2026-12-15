"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, buyerRequestsApi, profileApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCurrency } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n";
import {
  translateRegionQueryToApi,
  translateSearchQueryToApi,
} from "@/lib/search";
import type {
  BuyerRequest,
  BuyerRequestOfferStatus,
  BuyerRequestStatus,
  BuyerType,
  FarmerSentOfferItem,
  FulfillmentType,
} from "@/lib/types";

const REQUEST_CATEGORIES = [
  "Tomatoes",
  "Cucumbers",
  "Potatoes",
  "Greens",
  "Fruits",
  "Onions",
  "Other",
] as const;

const BUYER_TYPES: BuyerType[] = [
  "Restaurant",
  "Market",
  "Wholesaler",
  "Individual",
  "Other",
];

const FULFILLMENT_OPTIONS: FulfillmentType[] = [
  "PlatformCourier",
  "FarmerDelivery",
  "BuyerPickup",
];

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDefaultNeededIso(daysAhead = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDotDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function computeDaysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parts = isoDate.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatQuantity(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(1).replace(/\.0$/, "");
}

function buyerTypeBadgeClass(type: BuyerType): string {
  switch (type) {
    case "Restaurant":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Market":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "Wholesaler":
      return "border-purple-200 bg-purple-50 text-purple-800";
    case "Individual":
      return "border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border-stone-200 bg-stone-100 text-stone-700";
  }
}

function statusBadgeClass(status: BuyerRequestStatus): string {
  switch (status) {
    case "Open":
      return "bg-[#D8F3DC] text-[#1B4332]";
    case "Fulfilled":
      return "bg-blue-100 text-blue-800";
    case "Cancelled":
      return "bg-stone-200 text-stone-700";
    case "Expired":
      return "bg-amber-100 text-amber-800";
  }
}

function offerStatusBadgeClass(status: BuyerRequestOfferStatus): string {
  switch (status) {
    case "Accepted":
      return "bg-emerald-100 text-emerald-800";
    case "Pending":
      return "bg-amber-100 text-amber-800";
    case "Rejected":
      return "bg-red-100 text-red-700";
    case "Withdrawn":
      return "bg-stone-200 text-stone-600";
  }
}

export default function BuyerRequestsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { config: currencyConfig, formatPrice, toDisplayAmount, fromDisplayAmount } =
    useCurrency();
  const {
    lang,
    t,
    translateCategory,
    translateFulfillmentType,
    translateProductTitle,
    translateFarmName,
    translateRegion,
    translateBuyerType,
    translateBuyerRequestStatus,
    translateBuyerRequestOfferStatus,
    translateBuyerRequestNote,
  } = useLanguage();

  const isFarmerOrAdmin = user?.role === "Farmer" || user?.role === "Admin";

  const [activeTab, setActiveTab] = useState<"board" | "mine" | "offers">("board");
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Board filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [buyerTypeFilter, setBuyerTypeFilter] = useState<"" | BuyerType>("");
  const [regionFilter, setRegionFilter] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState<"" | "2" | "7" | "14">("");
  const [statusFilter, setStatusFilter] = useState<"Open" | "All" | "Fulfilled">("Open");
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState("soonest");
  const [page, setPage] = useState(1);

  // Board data
  const [boardRequests, setBoardRequests] = useState<BuyerRequest[]>([]);
  const [boardTotalPages, setBoardTotalPages] = useState(1);
  const [boardTotalCount, setBoardTotalCount] = useState(0);
  const [boardLoading, setBoardLoading] = useState(true);

  // My requests & My offers data
  const [myRequests, setMyRequests] = useState<BuyerRequest[]>([]);
  const [myRequestsLoading, setMyRequestsLoading] = useState(false);
  const [myOffers, setMyOffers] = useState<FarmerSentOfferItem[]>([]);
  const [myOffersLoading, setMyOffersLoading] = useState(false);

  // Feedback banners
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create request form state
  const [buyerType, setBuyerType] = useState<BuyerType>("Restaurant");
  const [category, setCategory] = useState<string>("Tomatoes");
  const [productName, setProductName] = useState("");
  const [quantityKg, setQuantityKg] = useState("100");
  const [neededByDate, setNeededByDate] = useState(() => getDefaultNeededIso(2));
  const [region, setRegion] = useState("Baku");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [targetMaxPrice, setTargetMaxPrice] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("PlatformCourier");
  const [isOrganicPreferred, setIsOrganicPreferred] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  const [profilePrefilled, setProfilePrefilled] = useState(false);

  // Inline Farmer Offer form state
  const [activeOfferRequestId, setActiveOfferRequestId] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerQty, setOfferQty] = useState("");
  const [offerDate, setOfferDate] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [submittingOffer, setSubmittingOffer] = useState(false);

  // Expanded offers panel for request owners
  const [expandedOffersIds, setExpandedOffersIds] = useState<Record<string, boolean>>({});
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Prefill region, address, and phone from signed-in user's profile once
  useEffect(() => {
    if (!user || profilePrefilled) return;
    let active = true;
    profileApi
      .getMine()
      .then((profile) => {
        if (!active) return;
        if (profile.phoneNumber) setContactPhone(profile.phoneNumber);
        if (profile.businessProfile?.region) setRegion(profile.businessProfile.region);
        if (profile.businessProfile?.address) setDeliveryAddress(profile.businessProfile.address);
        setProfilePrefilled(true);
      })
      .catch(() => {
        if (active && user.phoneNumber) {
          setContactPhone(user.phoneNumber);
          setProfilePrefilled(true);
        }
      });
    return () => {
      active = false;
    };
  }, [user, profilePrefilled]);

  const loadBoard = useCallback(async () => {
    setBoardLoading(true);
    setError(null);
    try {
      const apiSearch = translateSearchQueryToApi(search);
      const apiRegion = translateRegionQueryToApi(regionFilter);
      const res = await buyerRequestsApi.list({
        search: apiSearch || undefined,
        category: categoryFilter || undefined,
        buyerType: buyerTypeFilter || undefined,
        region: apiRegion || undefined,
        status: statusFilter,
        neededWithinDays: deadlineFilter ? Number(deadlineFilter) : undefined,
        organicOnly: organicOnly || undefined,
        sortBy,
        page,
        pageSize: 12,
      });
      setBoardRequests(res.items);
      setBoardTotalPages(Math.max(1, res.totalPages));
      setBoardTotalCount(res.totalCount);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.loadError);
    } finally {
      setBoardLoading(false);
    }
  }, [
    search,
    categoryFilter,
    buyerTypeFilter,
    regionFilter,
    statusFilter,
    deadlineFilter,
    organicOnly,
    sortBy,
    page,
    t.requests.loadError,
  ]);

  const loadMine = useCallback(async () => {
    if (!user) return;
    setMyRequestsLoading(true);
    setError(null);
    try {
      const res = await buyerRequestsApi.listMine(1, 50);
      setMyRequests(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.loadError);
    } finally {
      setMyRequestsLoading(false);
    }
  }, [user, t.requests.loadError]);

  const loadMyOffers = useCallback(async () => {
    if (!user) return;
    setMyOffersLoading(true);
    setError(null);
    try {
      const res = await buyerRequestsApi.listMyOffers(1, 50);
      setMyOffers(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.loadError);
    } finally {
      setMyOffersLoading(false);
    }
  }, [user, t.requests.loadError]);

  useEffect(() => {
    if (activeTab !== "board") return;
    let active = true;
    const apiSearch = translateSearchQueryToApi(search);
    const apiRegion = translateRegionQueryToApi(regionFilter);

    buyerRequestsApi
      .list({
        search: apiSearch || undefined,
        category: categoryFilter || undefined,
        buyerType: buyerTypeFilter || undefined,
        region: apiRegion || undefined,
        status: statusFilter,
        neededWithinDays: deadlineFilter ? Number(deadlineFilter) : undefined,
        organicOnly: organicOnly || undefined,
        sortBy,
        page,
        pageSize: 12,
      })
      .then((res) => {
        if (!active) return;
        setBoardRequests(res.items);
        setBoardTotalPages(Math.max(1, res.totalPages));
        setBoardTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t.requests.loadError);
      })
      .finally(() => {
        if (active) setBoardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    activeTab,
    search,
    categoryFilter,
    buyerTypeFilter,
    regionFilter,
    statusFilter,
    deadlineFilter,
    organicOnly,
    sortBy,
    page,
    t.requests.loadError,
  ]);

  useEffect(() => {
    if (activeTab !== "mine" || !user) return;
    let active = true;
    buyerRequestsApi
      .listMine(1, 50)
      .then((res) => {
        if (!active) return;
        setMyRequests(res.items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t.requests.loadError);
      })
      .finally(() => {
        if (active) setMyRequestsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, user, t.requests.loadError]);

  useEffect(() => {
    if (activeTab !== "offers" || !user) return;
    let active = true;
    buyerRequestsApi
      .listMyOffers(1, 50)
      .then((res) => {
        if (!active) return;
        setMyOffers(res.items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : t.requests.loadError);
      })
      .finally(() => {
        if (active) setMyOffersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, user, t.requests.loadError]);

  function resetBoardFilters() {
    setSearch("");
    setCategoryFilter("");
    setBuyerTypeFilter("");
    setRegionFilter("");
    setDeadlineFilter("");
    setStatusFilter("Open");
    setOrganicOnly(false);
    setSortBy("soonest");
    setPage(1);
  }

  function renderDemandHeadline(qtyKg: number, rawProduct: string, isoDate: string) {
    const localizedProduct = translateProductTitle(rawProduct);
    const formattedQty = formatQuantity(qtyKg);
    const dotDate = formatDotDate(isoDate);

    if (lang === "az") {
      return (
        <>
          <span className="text-[#2D6A4F]">{dotDate}</span> tarixinə{" "}
          <span className="rounded-md bg-[#E9F5EE] px-1.5 py-0.5 text-[#1B4332]">
            {formattedQty} {t.common.kg}
          </span>{" "}
          <span>{localizedProduct}</span> lazımdır
        </>
      );
    }

    return (
      <>
        I need{" "}
        <span className="rounded-md bg-[#E9F5EE] px-1.5 py-0.5 text-[#1B4332]">
          {formattedQty} {t.common.kg}
        </span>{" "}
        of <span>{localizedProduct}</span> for{" "}
        <span className="text-[#2D6A4F]">{dotDate}</span>
      </>
    );
  }

  function renderUrgencyPill(req: BuyerRequest) {
    if (req.status !== "Open") return null;
    const days = computeDaysUntil(req.neededByDate);
    if (days <= 0) {
      return (
        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-800">
          {t.requests.urgentToday}
        </span>
      );
    }
    if (days === 1) {
      return (
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
          {t.requests.urgentTomorrow}
        </span>
      );
    }
    if (days <= 3) {
      return (
        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800">
          {days} {t.requests.inDaysSuffix}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-[#F1F5F2] px-2.5 py-0.5 text-[11px] font-medium text-[#2D6A4F]">
        {days} {t.requests.inDaysSuffix}
      </span>
    );
  }

  async function handleCreateRequest(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const parsedTarget =
        targetMaxPrice.trim() && Number(targetMaxPrice) > 0
          ? fromDisplayAmount(Number(targetMaxPrice))
          : undefined;

      await buyerRequestsApi.create({
        buyerType,
        category,
        productName: productName.trim(),
        quantityKg: Number(quantityKg),
        neededByDate,
        region: region.trim(),
        deliveryAddress: deliveryAddress.trim() || undefined,
        targetMaxPricePerKg: parsedTarget,
        fulfillmentType,
        isOrganicPreferred,
        contactPhone: contactPhone.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setProductName("");
      setQuantityKg("100");
      setTargetMaxPrice("");
      setNotes("");
      setIsOrganicPreferred(false);
      setShowCreateForm(false);
      setSuccessMsg(t.requests.requestPostedSuccess);

      if (activeTab === "board") {
        await loadBoard();
      } else {
        setActiveTab("mine");
        await loadMine();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setCreating(false);
    }
  }

  function openOfferForm(req: BuyerRequest) {
    setActiveOfferRequestId(req.id);
    if (req.myOffer) {
      setOfferPrice(toDisplayAmount(req.myOffer.offeredPricePerKg).toFixed(2));
      setOfferQty(String(req.myOffer.availableQuantityKg));
      setOfferDate(req.myOffer.proposedDeliveryDate.slice(0, 10));
      setOfferMessage(req.myOffer.message ?? "");
    } else {
      const suggestedUsd = req.targetMaxPricePerKg ?? 0.5;
      setOfferPrice(toDisplayAmount(suggestedUsd).toFixed(2));
      setOfferQty(String(req.quantityKg));
      setOfferDate(req.neededByDate.slice(0, 10));
      setOfferMessage("");
    }
  }

  async function handleSubmitOffer(e: FormEvent, requestId: string) {
    e.preventDefault();
    setSubmittingOffer(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await buyerRequestsApi.submitOffer(requestId, {
        offeredPricePerKg: fromDisplayAmount(Number(offerPrice)),
        availableQuantityKg: Number(offerQty),
        proposedDeliveryDate: offerDate,
        message: offerMessage.trim() || undefined,
      });
      setActiveOfferRequestId(null);
      setSuccessMsg(t.requests.offerSentSuccess);
      if (activeTab === "board") await loadBoard();
      if (activeTab === "offers") await loadMyOffers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setSubmittingOffer(false);
    }
  }

  async function handleRespondOffer(requestId: string, offerId: string, accept: boolean) {
    setBusyActionId(offerId);
    setError(null);
    setSuccessMsg(null);
    try {
      await buyerRequestsApi.respondOffer(requestId, offerId, accept);
      if (activeTab === "mine") await loadMine();
      if (activeTab === "board") await loadBoard();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleWithdrawOffer(requestId: string, offerId: string) {
    setBusyActionId(offerId);
    setError(null);
    try {
      await buyerRequestsApi.withdrawOffer(requestId, offerId);
      if (activeTab === "board") await loadBoard();
      if (activeTab === "offers") await loadMyOffers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleUpdateStatus(requestId: string, status: BuyerRequestStatus) {
    setBusyActionId(requestId);
    setError(null);
    try {
      await buyerRequestsApi.updateStatus(requestId, status);
      if (activeTab === "mine") await loadMine();
      if (activeTab === "board") await loadBoard();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleDeleteRequest(requestId: string) {
    setBusyActionId(requestId);
    setError(null);
    try {
      await buyerRequestsApi.remove(requestId);
      if (activeTab === "mine") await loadMine();
      if (activeTab === "board") await loadBoard();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleConvertToOrder(requestId: string) {
    setBusyActionId(requestId);
    setError(null);
    setSuccessMsg(null);
    try {
      await buyerRequestsApi.convertToOrder(requestId);
      setSuccessMsg(t.showcase.convertedToOrderSuccess);
      router.push("/orders");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.requests.actionError);
    } finally {
      setBusyActionId(null);
    }
  }

  function renderRequestCard(req: BuyerRequest, defaultExpandOffers = false) {
    const isOwner = user?.id === req.buyerId || user?.role === "Admin";
    const canFarmerBid =
      isFarmerOrAdmin &&
      user?.id !== req.buyerId &&
      req.status === "Open" &&
      (user?.role === "Admin" || user?.isVerified);
    const isUnverifiedFarmer =
      user?.role === "Farmer" && !user.isVerified && user.id !== req.buyerId;
    const offersExpanded = expandedOffersIds[req.id] ?? defaultExpandOffers;
    const localizedBuyerName =
      translateFarmName(req.buyer.businessName) || req.buyer.fullName;
    const localizedNote = translateBuyerRequestNote(req.notes);

    return (
      <article
        key={req.id}
        className="flex flex-col justify-between rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
      >
        <div>
          {/* Top badges row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${buyerTypeBadgeClass(req.buyerType)}`}
              >
                {translateBuyerType(req.buyerType)}
              </span>
              <span className="rounded-full bg-[#F1F5F2] px-2.5 py-0.5 text-[11px] font-medium text-[#1F2933]">
                {translateCategory(req.category)}
              </span>
              {req.isOrganicPreferred && (
                <span className="rounded-full bg-[#D8F3DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                  {t.catalog.organicBadge}
                </span>
              )}
              {renderUrgencyPill(req)}
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(req.status)}`}
            >
              {translateBuyerRequestStatus(req.status)}
            </span>
          </div>

          {/* Core demand sentence: "I need X kg of Y product for dd.mm.yyyy" */}
          <h2 className="mt-3 text-lg font-bold leading-snug text-[#1F2933]">
            {renderDemandHeadline(req.quantityKg, req.productName, req.neededByDate)}
          </h2>

          {/* Buyer & location metadata */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
            <span className="font-semibold text-[#1B4332]">{localizedBuyerName}</span>
            {req.buyer.isVerified && (
              <span className="rounded bg-[#E9F5EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#1B4332]">
                ✓ {t.requests.verifiedBuyerBadge}
              </span>
            )}
            <span>• {translateRegion(req.region)}</span>
            <span>• {translateFulfillmentType(req.fulfillmentType)}</span>
          </div>

          {localizedNote && (
            <p className="mt-2.5 rounded-xl bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-stone-700">
              {localizedNote}
            </p>
          )}

          {/* Key metrics strip */}
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#EDF2EE] bg-[#FAF9F6] p-3 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-[11px] text-stone-500">
                {t.requests.quantityShort}
              </span>
              <span className="font-bold text-[#1B4332]">
                {formatQuantity(req.quantityKg)} {t.common.kg}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-stone-500">
                {t.requests.budgetLabel}
              </span>
              <span className="font-bold text-[#1F2933]">
                {req.targetMaxPricePerKg
                  ? `${formatPrice(req.targetMaxPricePerKg)}/${t.common.kg}`
                  : t.requests.openBudget}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="block text-[11px] text-stone-500">
                {t.requests.neededByPrefix}
              </span>
              <span className="font-bold text-[#2D6A4F]">
                {formatDotDate(req.neededByDate)}
              </span>
            </div>
          </div>

          {/* Offer summary strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {req.offerCount > 0 ? (
                <>
                  <span className="rounded-lg bg-[#E9F5EE] px-2 py-1 font-semibold text-[#1B4332]">
                    {req.offerCount}{" "}
                    {req.offerCount === 1
                      ? t.requests.offersSingular
                      : t.requests.offersPlural}
                  </span>
                  {req.lowestOfferPricePerKg !== null && (
                    <span className="text-stone-600">
                      {t.requests.lowestOfferLabel}{" "}
                      <strong className="text-[#1B4332]">
                        {formatPrice(req.lowestOfferPricePerKg)}/{t.common.kg}
                      </strong>
                    </span>
                  )}
                </>
              ) : (
                <span className="text-stone-500">{t.requests.noOffersYet}</span>
              )}
            </div>

            {req.contactPhone && !isOwner && (
              <a
                href={`tel:${req.contactPhone}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#B7E4C7] bg-[#E9F5EE] px-2.5 py-1 text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
              >
                📞 {t.requests.callBuyerBtn} ({req.contactPhone})
              </a>
            )}
          </div>

          {/* Farmer's own existing offer status */}
          {req.myOffer && (
            <div className="mt-3 rounded-xl border border-[#B7E4C7] bg-[#F4FBF6] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#1B4332]">
                    {t.requests.myOfferBadge}
                  </span>
                  <span className="font-bold text-[#1B4332]">
                    {formatPrice(req.myOffer.offeredPricePerKg)}/{t.common.kg}
                  </span>
                  <span className="text-stone-600">
                    • {formatQuantity(req.myOffer.availableQuantityKg)} {t.common.kg} •{" "}
                    {formatDotDate(req.myOffer.proposedDeliveryDate)}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${offerStatusBadgeClass(req.myOffer.status)}`}
                >
                  {translateBuyerRequestOfferStatus(req.myOffer.status)}
                </span>
              </div>
              {req.myOffer.status === "Accepted" && (
                <p className="mt-1.5 font-semibold text-emerald-800">
                  ✓ {t.requests.acceptedDealBanner}
                </p>
              )}
              {req.myOffer.message && (
                <p className="mt-1 text-stone-600">
                  {translateBuyerRequestNote(req.myOffer.message)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="mt-4 border-t border-[#EDF2EE] pt-3">
          {/* Farmer quick offer action */}
          {canFarmerBid && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  activeOfferRequestId === req.id
                    ? setActiveOfferRequestId(null)
                    : openOfferForm(req)
                }
                className="flex-1 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
              >
                {activeOfferRequestId === req.id
                  ? t.common.close
                  : req.myOffer
                    ? t.requests.updateOfferBtn
                    : t.requests.sendOfferBtn}
              </button>
              {req.myOffer?.status === "Pending" && (
                <button
                  type="button"
                  disabled={busyActionId === req.myOffer.id}
                  onClick={() => void handleWithdrawOffer(req.id, req.myOffer!.id)}
                  className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  {t.requests.withdrawOfferBtn}
                </button>
              )}
            </div>
          )}

          {isUnverifiedFarmer && req.status === "Open" && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {t.requests.farmerVerifyRequired}
            </p>
          )}

          {!user && req.status === "Open" && (
            <Link
              href="/login"
              className="block rounded-xl border border-[#D4DFD7] bg-[#FAF9F6] px-3 py-2 text-center text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
            >
              {t.requests.signInForContact}
            </Link>
          )}

          {/* Inline Farmer Offer Form */}
          {activeOfferRequestId === req.id && canFarmerBid && (
            <form
              onSubmit={(e) => void handleSubmitOffer(e, req.id)}
              className="mt-3 space-y-3 rounded-xl border border-[#B7E4C7] bg-[#FAF9F6] p-3.5"
            >
              <p className="text-xs font-bold text-[#1B4332]">
                {t.requests.offerFormTitle}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">
                    {t.requests.offerPriceLabel} ({currencyConfig.symbol})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">
                    {t.requests.offerQtyLabel}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.5"
                    value={offerQty}
                    onChange={(e) => setOfferQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">
                    {t.requests.offerDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayIso()}
                    value={offerDate}
                    onChange={(e) => setOfferDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-700">
                  {t.requests.offerMessageLabel}
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  placeholder={t.requests.offerMessagePlaceholder}
                  value={offerMessage}
                  onChange={(e) => setOfferMessage(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveOfferRequestId(null)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingOffer}
                  className="rounded-lg bg-[#1B4332] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                >
                  {submittingOffer ? t.requests.sendingOffer : t.requests.submitOfferBtn}
                </button>
              </div>
            </form>
          )}

          {/* Owner controls & Incoming Offers */}
          {isOwner && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOffersIds((prev) => ({
                      ...prev,
                      [req.id]: !offersExpanded,
                    }))
                  }
                  className="rounded-xl bg-[#E9F5EE] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
                >
                  {offersExpanded ? t.requests.hideOffersBtn : t.requests.viewOffersBtn} (
                  {req.offers.length})
                </button>
                {req.status === "Open" && (
                  <button
                    type="button"
                    disabled={busyActionId === req.id}
                    onClick={() => void handleUpdateStatus(req.id, "Cancelled")}
                    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                  >
                    {t.requests.cancelRequestBtn}
                  </button>
                )}
                {req.status === "Cancelled" && !req.acceptedOfferId && (
                  <button
                    type="button"
                    disabled={busyActionId === req.id}
                    onClick={() => void handleUpdateStatus(req.id, "Open")}
                    className="rounded-xl border border-[#B7E4C7] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE] disabled:opacity-50"
                  >
                    {t.requests.reopenRequestBtn}
                  </button>
                )}
                {!req.acceptedOfferId && (
                  <button
                    type="button"
                    disabled={busyActionId === req.id}
                    onClick={() => void handleDeleteRequest(req.id)}
                    className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {t.requests.deleteRequestBtn}
                  </button>
                )}
                {req.status === "Fulfilled" && req.acceptedOfferId && (
                  <button
                    type="button"
                    disabled={busyActionId === req.id}
                    onClick={() => void handleConvertToOrder(req.id)}
                    className="rounded-xl bg-[#1B4332] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                  >
                    {busyActionId === req.id
                      ? t.showcase.convertingToOrder
                      : t.showcase.convertToOrderBtn}
                  </button>
                )}
              </div>

              {offersExpanded && (
                <div className="space-y-2 rounded-xl border border-[#DCE6DF] bg-[#FAF9F6] p-3">
                  <p className="text-xs font-bold text-[#1B4332]">
                    {t.requests.incomingOffersTitle}
                  </p>
                  {req.offers.length === 0 ? (
                    <p className="text-xs text-stone-500">{t.requests.noIncomingOffers}</p>
                  ) : (
                    req.offers.map((offer) => {
                      const estTotal = offer.offeredPricePerKg * offer.availableQuantityKg;
                      const farmDisplay =
                        translateFarmName(offer.farmerBusinessName) || offer.farmerName;
                      return (
                        <div
                          key={offer.id}
                          className={`rounded-xl border p-3 text-xs ${
                            offer.status === "Accepted"
                              ? "border-emerald-300 bg-emerald-50/70"
                              : "border-[#DCE6DF] bg-white"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#1B4332]">
                                  {farmDisplay}
                                </span>
                                {offer.farmerRegion && (
                                  <span className="text-stone-500">
                                    • {translateRegion(offer.farmerRegion)}
                                  </span>
                                )}
                                {offer.farmerReviewCount > 0 && (
                                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                    ★ {offer.farmerAverageRating.toFixed(1)} (
                                    {offer.farmerReviewCount})
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-stone-700">
                                <span className="font-bold text-[#1B4332]">
                                  {formatPrice(offer.offeredPricePerKg)}/{t.common.kg}
                                </span>
                                <span>
                                  {formatQuantity(offer.availableQuantityKg)} {t.common.kg}
                                </span>
                                <span>
                                  {t.requests.estTotalLabel}{" "}
                                  <strong>{formatPrice(estTotal)}</strong>
                                </span>
                                <span>
                                  {t.requests.deliveryDateShort}{" "}
                                  <strong>{formatDotDate(offer.proposedDeliveryDate)}</strong>
                                </span>
                              </div>
                              {offer.message && (
                                <p className="mt-1 text-stone-600">
                                  {translateBuyerRequestNote(offer.message)}
                                </p>
                              )}
                            </div>

                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${offerStatusBadgeClass(offer.status)}`}
                            >
                              {translateBuyerRequestOfferStatus(offer.status)}
                            </span>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {offer.status === "Pending" && req.status === "Open" && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyActionId === offer.id}
                                  onClick={() =>
                                    void handleRespondOffer(req.id, offer.id, true)
                                  }
                                  className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                                >
                                  {t.requests.acceptOfferBtn}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyActionId === offer.id}
                                  onClick={() =>
                                    void handleRespondOffer(req.id, offer.id, false)
                                  }
                                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                                >
                                  {t.requests.declineOfferBtn}
                                </button>
                              </>
                            )}
                            {offer.farmerPhoneNumber && (
                              <a
                                href={`tel:${offer.farmerPhoneNumber}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#B7E4C7] bg-[#E9F5EE] px-2.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
                              >
                                📞 {t.requests.callFarmerBtn} ({offer.farmerPhoneNumber})
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-[#DCE6DF] bg-[#1B4332] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#95D5B2]">
              {t.requests.heroEyebrow}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {t.requests.heroTitle}
            </h1>
            <p className="mt-1.5 text-sm text-[#D8F3DC]">{t.requests.heroSubtitle}</p>
          </div>
          <div>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm((v) => !v);
                  setSuccessMsg(null);
                }}
                className="rounded-xl bg-[#52B788] px-4 py-2.5 text-sm font-semibold text-[#081C15] shadow-xs transition-colors hover:bg-[#74C69D]"
              >
                {showCreateForm ? t.requests.closeFormBtn : t.requests.postRequestBtn}
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-block rounded-xl bg-[#52B788] px-4 py-2.5 text-sm font-semibold text-[#081C15] shadow-xs transition-colors hover:bg-[#74C69D]"
              >
                {t.requests.signInToPostBtn}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Alerts */}
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          ✓ {successMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Post a Buyer Request Form */}
      {showCreateForm && user && (
        <section className="rounded-2xl border border-[#B7E4C7] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#1B4332]">{t.requests.formTitle}</h2>
              <p className="mt-0.5 text-xs text-stone-600">{t.requests.formSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-[#D4DFD7] px-3 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50"
            >
              {t.common.close}
            </button>
          </div>

          {/* Live sentence preview */}
          <div className="mt-4 rounded-xl border border-[#B7E4C7] bg-[#F4FBF6] p-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2D6A4F]">
              {t.requests.livePreviewLabel}
            </span>
            <p className="mt-1 text-base font-bold text-[#1F2933]">
              {renderDemandHeadline(
                Number(quantityKg) > 0 ? Number(quantityKg) : 0,
                productName.trim() || (lang === "az" ? "Pomidor" : "Tomatoes"),
                neededByDate || getDefaultNeededIso(2)
              )}
            </p>
          </div>

          <form onSubmit={handleCreateRequest} className="mt-4 space-y-4">
            {/* Buyer Type pills */}
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.requests.buyerTypeLabel}
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {BUYER_TYPES.map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => setBuyerType(bt)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      buyerType === bt
                        ? "border-[#1B4332] bg-[#1B4332] text-white"
                        : "border-[#D4DFD7] bg-white text-stone-700 hover:bg-[#E9F5EE]"
                    }`}
                  >
                    {translateBuyerType(bt)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.categoryLabel}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                >
                  {REQUEST_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {translateCategory(c)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.productNameLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  placeholder={t.requests.productNamePlaceholder}
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.quantityKgLabel}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100000"
                  step="0.5"
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.neededByDateLabel}
                </label>
                <input
                  type="date"
                  required
                  min={getTodayIso()}
                  value={neededByDate}
                  onChange={(e) => setNeededByDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.targetMaxPriceLabel} ({currencyConfig.symbol})
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder={t.requests.targetMaxPricePlaceholder}
                  value={targetMaxPrice}
                  onChange={(e) => setTargetMaxPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.regionLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder={t.requests.regionPlaceholder}
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.deliveryAddressLabel}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  placeholder={t.requests.deliveryAddressPlaceholder}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.contactPhoneLabel}
                </label>
                <input
                  type="tel"
                  maxLength={32}
                  placeholder={t.requests.contactPhonePlaceholder}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.requests.fulfillmentLabel}
                </label>
                <select
                  value={fulfillmentType}
                  onChange={(e) => setFulfillmentType(e.target.value as FulfillmentType)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                >
                  {FULFILLMENT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {translateFulfillmentType(f)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isOrganicPreferred}
                    onChange={(e) => setIsOrganicPreferred(e.target.checked)}
                    className="h-4 w-4 accent-[#1B4332]"
                  />
                  <span>{t.requests.organicPreferredLabel}</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.requests.notesLabel}
              </label>
              <textarea
                rows={2}
                maxLength={1500}
                placeholder={t.requests.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-xl border border-[#D4DFD7] px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-[#1B4332] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
              >
                {creating ? t.requests.submittingRequest : t.requests.submitRequestBtn}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8E4] pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("board")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "board"
                ? "bg-[#1B4332] text-white"
                : "bg-white text-[#1F2933] hover:bg-[#E9F5EE]"
            }`}
          >
            {t.requests.tabBoard}
            {activeTab === "board" && !boardLoading && (
              <span className="ml-1.5 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                {boardTotalCount}
              </span>
            )}
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setActiveTab("mine")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === "mine"
                  ? "bg-[#1B4332] text-white"
                  : "bg-white text-[#1F2933] hover:bg-[#E9F5EE]"
              }`}
            >
              {t.requests.tabMine}
            </button>
          )}

          {isFarmerOrAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab("offers")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === "offers"
                  ? "bg-[#1B4332] text-white"
                  : "bg-white text-[#1F2933] hover:bg-[#E9F5EE]"
              }`}
            >
              {t.requests.tabMyOffers}
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: Open Demand Board */}
      {activeTab === "board" && (
        <div className="space-y-5">
          {/* Filters */}
          <div className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                placeholder={t.requests.searchPlaceholder}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none lg:col-span-2"
              />

              <select
                value={buyerTypeFilter}
                onChange={(e) => {
                  setBuyerTypeFilter(e.target.value as "" | BuyerType);
                  setPage(1);
                }}
                className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              >
                <option value="">{t.requests.allBuyerTypes}</option>
                {BUYER_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {translateBuyerType(bt)}
                  </option>
                ))}
              </select>

              <input
                type="text"
                placeholder={t.requests.regionFilterPlaceholder}
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              />

              <select
                value={deadlineFilter}
                onChange={(e) => {
                  setDeadlineFilter(e.target.value as "" | "2" | "7" | "14");
                  setPage(1);
                }}
                className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              >
                <option value="">{t.requests.deadlineAny}</option>
                <option value="2">{t.requests.deadline2Days}</option>
                <option value="7">{t.requests.deadline7Days}</option>
                <option value="14">{t.requests.deadline14Days}</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              >
                <option value="soonest">{t.requests.sortSoonest}</option>
                <option value="newest">{t.requests.sortNewest}</option>
                <option value="quantity_desc">{t.requests.sortQuantityDesc}</option>
                <option value="budget_desc">{t.requests.sortBudgetDesc}</option>
              </select>
            </div>

            {/* Category chips + secondary filters */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter("");
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    categoryFilter === ""
                      ? "bg-[#1B4332] text-white"
                      : "bg-[#F1F5F2] text-[#1F2933] hover:bg-[#D8F3DC]"
                  }`}
                >
                  {t.categories.all}
                </button>
                {REQUEST_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? "bg-[#1B4332] text-white"
                        : "bg-[#F1F5F2] text-[#1F2933] hover:bg-[#D8F3DC]"
                    }`}
                  >
                    {translateCategory(cat)}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={organicOnly}
                    onChange={(e) => {
                      setOrganicOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 accent-[#1B4332]"
                  />
                  <span>{t.requests.organicOnlyFilter}</span>
                </label>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as "Open" | "All" | "Fulfilled");
                    setPage(1);
                  }}
                  className="rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2933]"
                >
                  <option value="Open">{t.requests.statusOpenOnly}</option>
                  <option value="All">{t.requests.statusAll}</option>
                  <option value="Fulfilled">{t.requests.statusFulfilled}</option>
                </select>

                <button
                  type="button"
                  onClick={resetBoardFilters}
                  className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 font-medium text-stone-600 hover:bg-stone-50"
                >
                  {t.requests.resetFilters}
                </button>
              </div>
            </div>
          </div>

          {/* Requests Grid */}
          {boardLoading ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center text-sm text-stone-500">
              {t.requests.loading}
            </div>
          ) : boardRequests.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center">
              <p className="font-semibold text-[#1F2933]">{t.requests.emptyBoardTitle}</p>
              <p className="mt-1 text-sm text-stone-600">{t.requests.emptyBoardSubtitle}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {boardRequests.map((req) => renderRequestCard(req, false))}
            </div>
          )}

          {/* Pagination */}
          {boardTotalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E4] bg-white px-4 py-3 text-xs">
              <span className="text-stone-600">
                {t.catalog.pageLabel} {page} {t.catalog.ofLabel} {boardTotalPages} •{" "}
                {boardTotalCount} {t.requests.requestsCountSuffix}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#D4DFD7] px-3 py-1 font-medium disabled:opacity-40"
                >
                  {t.catalog.previous}
                </button>
                <button
                  type="button"
                  disabled={page >= boardTotalPages}
                  onClick={() => setPage((p) => Math.min(boardTotalPages, p + 1))}
                  className="rounded-lg border border-[#D4DFD7] px-3 py-1 font-medium disabled:opacity-40"
                >
                  {t.catalog.next}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: My Posted Requests */}
      {activeTab === "mine" && (
        <div className="space-y-4">
          {!user ? (
            <div className="rounded-2xl border border-[#DCE6DF] bg-white p-8 text-center">
              <p className="font-semibold">{t.requests.signInRequiredMine}</p>
              <Link
                href="/login"
                className="mt-3 inline-block rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white"
              >
                {t.common.signIn}
              </Link>
            </div>
          ) : myRequestsLoading ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center text-sm text-stone-500">
              {t.requests.loading}
            </div>
          ) : myRequests.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center">
              <p className="font-semibold text-[#1F2933]">{t.requests.emptyMineTitle}</p>
              <p className="mt-1 text-sm text-stone-600">{t.requests.emptyMineSubtitle}</p>
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="mt-4 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                {t.requests.postRequestBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {myRequests.map((req) => renderRequestCard(req, true))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: My Sent Farmer Offers */}
      {activeTab === "offers" && (
        <div className="space-y-4">
          {!isFarmerOrAdmin ? (
            <div className="rounded-2xl border border-[#DCE6DF] bg-white p-8 text-center">
              <p className="font-semibold">{t.requests.signInRequiredOffers}</p>
            </div>
          ) : myOffersLoading ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center text-sm text-stone-500">
              {t.requests.loading}
            </div>
          ) : myOffers.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-10 text-center">
              <p className="font-semibold text-[#1F2933]">{t.requests.emptyOffersTitle}</p>
              <p className="mt-1 text-sm text-stone-600">{t.requests.emptyOffersSubtitle}</p>
              <button
                type="button"
                onClick={() => setActiveTab("board")}
                className="mt-4 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                {t.requests.tabBoard}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {myOffers.map((item) => renderRequestCard(item.request, false))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
