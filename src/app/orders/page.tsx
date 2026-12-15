"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, ApiError, ordersApi, ratingsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCurrency } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n";
import type { CheckoutGroup, Order, PaymentMethod, PaymentStatus } from "@/lib/types";

export default function OrdersPage() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const {
    t,
    dateLocale,
    translateOrderStatus,
    translatePaymentMethod,
    translatePaymentStatus,
    translateProductTitle,
    translateFarmName,
    translateReviewComment,
  } = useLanguage();
  const [groups, setGroups] = useState<CheckoutGroup[]>([]);
  const [farmerOrders, setFarmerOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [repeatingId, setRepeatingId] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [invoiceGroup, setInvoiceGroup] = useState<CheckoutGroup | null>(null);

  const [reconcilingOrderId, setReconcilingOrderId] = useState<string | null>(null);
  const [reconcileDrafts, setReconcileDrafts] = useState<
    Record<string, { actualKg: string; rejectedKg: string; proofUrl: string }[]>
  >({});
  const [savingReconcile, setSavingReconcile] = useState(false);

  // Farmer Rating modal state
  const [ratingOrder, setRatingOrder] = useState<Order | null>(null);
  const [qualityRating, setQualityRating] = useState(5);
  const [accuracyRating, setAccuracyRating] = useState(5);
  const [packagingRating, setPackagingRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [valueRating, setValueRating] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingPhotoUrls, setRatingPhotoUrls] = useState<string[]>([]);
  const [uploadingRatingPhoto, setUploadingRatingPhoto] = useState(false);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingNotice, setRatingNotice] = useState<string | null>(null);
  const [telegramNotice, setTelegramNotice] = useState<string | null>(null);

  // Farmer reply to review state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

  const isFlatOrderView = user?.role === "Farmer" || user?.role === "Driver";

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      if (isFlatOrderView) {
        const res = await ordersApi.listOrders();
        setFarmerOrders(res.items);
      } else {
        const res = await ordersApi.listCheckoutGroups();
        setGroups(res.items);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoading(false);
    }
  }, [user, isFlatOrderView]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const req = isFlatOrderView
      ? ordersApi.listOrders().then((res) => {
          if (active) setFarmerOrders(res.items);
        })
      : ordersApi.listCheckoutGroups().then((res) => {
          if (active) setGroups(res.items);
        });

    req
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isFlatOrderView]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#DCE6DF] bg-white p-6 text-center">
        <p className="font-semibold">{t.orders.signInPrompt}</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white"
        >
          {t.common.signInOtp}
        </Link>
      </div>
    );
  }

  async function handleRepeat(checkoutGroupId: string) {
    setRepeatingId(checkoutGroupId);
    setError(null);
    try {
      await ordersApi.repeatOrder(checkoutGroupId);
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.orders.repeatError);
    } finally {
      setRepeatingId(null);
    }
  }

  async function handleRespond(orderId: string, accept: boolean) {
    setRespondingId(orderId);
    setError(null);
    setTelegramNotice(null);
    try {
      await ordersApi.respond(orderId, accept);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : accept
            ? t.orders.confirmError
            : t.orders.rejectError
      );
    } finally {
      setRespondingId(null);
    }
  }

  async function handleTelegramSimulate(orderId: string, accept: boolean) {
    setRespondingId(orderId);
    setError(null);
    setTelegramNotice(null);
    try {
      if (user?.telegramChatId) {
        await ordersApi.simulateTelegramCallback({
          telegramChatId: user.telegramChatId,
          orderId,
          accept,
        });
        setTelegramNotice(t.showcase.telegramSimulatedOk);
      } else {
        await ordersApi.respond(orderId, accept);
        setTelegramNotice(t.showcase.telegramLinkNeededHint);
      }
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : accept
            ? t.orders.confirmError
            : t.orders.rejectError
      );
    } finally {
      setRespondingId(null);
    }
  }

  async function handleConfirmReceipt(orderId: string, approve: boolean) {
    setConfirmingId(orderId);
    setError(null);
    try {
      const note = disputeNotes[orderId]?.trim() || undefined;
      await ordersApi.confirmReceipt(orderId, approve, note);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : approve
            ? t.orders.approveWeightError
            : t.orders.disputeError
      );
    } finally {
      setConfirmingId(null);
    }
  }

  function openFarmerReconcile(order: Order) {
    if (reconcilingOrderId === order.id) {
      setReconcilingOrderId(null);
      return;
    }
    setReconcileDrafts((prev) => ({
      ...prev,
      [order.id]: order.items.map((item) => ({
        actualKg: String(item.actualDeliveredWeightKg ?? item.estimatedWeightKg),
        rejectedKg: String(item.rejectedWeightKg ?? 0),
        proofUrl: item.proofPhotoUrl ?? "",
      })),
    }));
    setReconcilingOrderId(order.id);
  }

  async function handleUploadFarmerProofPhoto(orderId: string, idx: number, file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const uploaded = await ordersApi.uploadProofPhoto(orderId, file);
      setReconcileDrafts((prev) => ({
        ...prev,
        [orderId]: (prev[orderId] ?? []).map((r, i) =>
          i === idx ? { ...r, proofUrl: uploaded.url } : r
        ),
      }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.orders.uploadProofError);
    }
  }

  async function handleSubmitFarmerReconcile(order: Order) {
    const drafts = reconcileDrafts[order.id];
    if (!drafts || drafts.length !== order.items.length) return;
    setSavingReconcile(true);
    setError(null);
    try {
      await ordersApi.reconcile(
        order.id,
        order.items.map((item, idx) => ({
          orderItemId: item.id,
          actualDeliveredWeightKg: Number(drafts[idx].actualKg || 0),
          rejectedWeightKg: Number(drafts[idx].rejectedKg || 0),
          proofPhotoUrl: drafts[idx].proofUrl.trim() || undefined,
        }))
      );
      setReconcilingOrderId(null);
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.orders.reconcileError);
    } finally {
      setSavingReconcile(false);
    }
  }

  async function handleSetPaymentStatus(
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod?: PaymentMethod
  ) {
    setPayingOrderId(orderId);
    setError(null);
    try {
      await adminApi.markOrderPaid(orderId, paymentStatus, paymentMethod);
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.orders.paymentUpdateError);
    } finally {
      setPayingOrderId(null);
    }
  }

  function openRatingModal(order: Order) {
    setRatingOrder(order);
    setQualityRating(5);
    setAccuracyRating(5);
    setPackagingRating(5);
    setDeliveryRating(5);
    setCommunicationRating(5);
    setValueRating(5);
    setRatingComment("");
    setRatingPhotoUrls([]);
    setError(null);
  }

  async function handleUploadRatingPhoto(file: File | null) {
    if (!file || ratingPhotoUrls.length >= 4) return;
    setUploadingRatingPhoto(true);
    setError(null);
    try {
      const uploaded = await ratingsApi.uploadPhoto(file);
      setRatingPhotoUrls((prev) => [...prev, uploaded.url]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.orders.uploadProofError);
    } finally {
      setUploadingRatingPhoto(false);
    }
  }

  async function handleSubmitRating() {
    if (!ratingOrder) return;
    setSubmittingRating(true);
    setError(null);
    try {
      const res = await ratingsApi.submitForOrder(ratingOrder.id, {
        qualityRating,
        accuracyRating,
        packagingRating,
        deliveryRating,
        communicationRating,
        valueRating,
        comment: ratingComment.trim() || undefined,
        photoUrls: ratingPhotoUrls.length > 0 ? ratingPhotoUrls : undefined,
      });
      setRatingOrder(null);
      setRatingNotice(
        res.moderationStatus === "Flagged"
          ? t.ratings.flaggedNotice
          : t.ratings.ratingSubmitted
      );
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.ratings.submitError);
    } finally {
      setSubmittingRating(false);
    }
  }

  async function handleSendFarmerReply(reviewId: string) {
    const reply = replyDrafts[reviewId]?.trim();
    if (!reply) return;
    setSendingReplyId(reviewId);
    setError(null);
    try {
      await ratingsApi.reply(reviewId, reply);
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: "" }));
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.ratings.replyError);
    } finally {
      setSendingReplyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className={`space-y-6 ${invoiceGroup ? "no-print" : ""}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1B4332]">
              {user.role === "Farmer"
                ? t.orders.farmerTitle
                : user.role === "Driver"
                  ? t.showcase.driverOrdersTitle
                  : t.orders.buyerTitle}
            </h1>
            <p className="text-sm text-stone-500">
              {user.role === "Farmer"
                ? t.orders.farmerSubtitle
                : user.role === "Driver"
                  ? t.showcase.driverOrdersSubtitle
                  : t.orders.buyerSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user.role === "Driver" && (
              <Link
                href="/logistics"
                className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                {t.showcase.openLogisticsBtn}
              </Link>
            )}
            <Link
              href="/"
              className="rounded-xl border border-[#D4DFD7] bg-white px-4 py-2 text-sm font-semibold text-[#1B4332]"
            >
              {t.orders.browseProduce}
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error === "__LOAD_ERROR__" ? t.orders.loadError : error}
          </div>
        )}

        {ratingNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {ratingNotice}
          </div>
        )}

        {telegramNotice && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
            {telegramNotice}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#E2E8E4] bg-white p-8 text-center text-sm text-stone-500">
            {t.orders.loadingOrders}
          </div>
        ) : isFlatOrderView ? (
        farmerOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
            {t.orders.noFarmerOrders}
          </div>
        ) : (
          <div className="space-y-4">
            {farmerOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#1F2933]">
                      {t.orders.buyerLabel} {order.restaurantName ?? t.orders.defaultRestaurant}
                    </p>
                    <p className="text-xs text-stone-500">
                      {t.orders.orderPrefix}
                      {order.id.slice(0, 8)} • {t.orders.expiresLabel}{" "}
                      {new Date(order.expiresAt).toLocaleString(dateLocale)}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E9F5EE] px-3 py-1 text-xs font-semibold text-[#1B4332]">
                    {translateOrderStatus(order.status)}
                  </span>
                </div>
                <div className="mt-3 divide-y divide-[#F0F3F1] text-sm">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between py-1.5">
                      <span>
                        {translateProductTitle(item.productTitleSnapshot)} ({item.estimatedWeightKg}{" "}
                        {t.common.kg} × {formatPrice(item.unitPriceApplied)})
                      </span>
                      <span className="font-semibold">
                        {formatPrice(item.estimatedWeightKg * item.unitPriceApplied)}
                      </span>
                    </div>
                  ))}
                </div>
                {order.disputeNote && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                    <strong>{t.orders.buyerDisputeNote}</strong> {order.disputeNote}
                  </div>
                )}
                {order.review && (
                  <div className="mt-3 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#1B4332]">
                        {t.ratings.ratedBadge}: ★ {order.review.overallRating.toFixed(1)}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {t.ratings.qualityLabel}: {order.review.qualityRating}/5 •{" "}
                        {t.ratings.deliveryLabel}: {order.review.deliveryRating}/5
                      </span>
                    </div>
                    {order.review.comment && (
                      <p className="mt-1 text-stone-700">
                        {translateReviewComment(order.review.comment)}
                      </p>
                    )}
                    {order.review.farmerReply ? (
                      <p className="mt-2 rounded-lg bg-white p-2 text-stone-600">
                        <strong className="text-[#1B4332]">{t.ratings.farmerReplyLabel}</strong>{" "}
                        {order.review.farmerReply}
                      </p>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          placeholder={t.ratings.replyPlaceholder}
                          value={replyDrafts[order.review.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [order.review!.id]: e.target.value,
                            }))
                          }
                          className="flex-1 rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={sendingReplyId === order.review.id}
                          onClick={() => void handleSendFarmerReply(order.review!.id)}
                          className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                        >
                          {t.ratings.sendReply}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {order.status === "Pending" && user.role === "Farmer" && (
                  <div className="mt-4 space-y-3 border-t border-[#F0F3F1] pt-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={respondingId === order.id}
                        onClick={() => void handleRespond(order.id, false)}
                        className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {respondingId === order.id
                          ? t.common.updating
                          : t.orders.rejectRestoreStock}
                      </button>
                      <button
                        type="button"
                        disabled={respondingId === order.id}
                        onClick={() => void handleRespond(order.id, true)}
                        className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                      >
                        {respondingId === order.id ? t.common.updating : t.orders.acceptOrder}
                      </button>
                    </div>

                    <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-sky-950">{t.showcase.telegramPreviewTitle}</p>
                          <p className="text-[11px] text-sky-800">{t.showcase.telegramPreviewDesc}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={respondingId === order.id}
                            onClick={() => void handleTelegramSimulate(order.id, true)}
                            className="rounded-lg bg-sky-700 px-3 py-1.5 font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                          >
                            {t.showcase.telegramAcceptBtn}
                          </button>
                          <button
                            type="button"
                            disabled={respondingId === order.id}
                            onClick={() => void handleTelegramSimulate(order.id, false)}
                            className="rounded-lg border border-sky-300 bg-white px-3 py-1.5 font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50"
                          >
                            {t.showcase.telegramRejectBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {order.fulfillmentType === "FarmerDelivery" && order.status === "Confirmed" && (
                  <div className="mt-4 border-t border-[#F0F3F1] pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-stone-600">
                        {t.orders.selfDeliveryNote}
                      </span>
                      <button
                        type="button"
                        onClick={() => openFarmerReconcile(order)}
                        className="rounded-lg border border-[#1B4332] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
                      >
                        {reconcilingOrderId === order.id
                          ? t.orders.closeForm
                          : t.orders.reconcileWeights}
                      </button>
                    </div>
                    {reconcilingOrderId === order.id && reconcileDrafts[order.id] && (
                      <div className="mt-3 space-y-2 rounded-xl border border-[#DCE6DF] bg-[#FAF9F6] p-3 text-xs">
                        {order.items.map((item, idx) => (
                          <div
                            key={item.id}
                            className="grid gap-2 rounded-lg border border-[#E2E8E4] bg-white p-2.5 sm:grid-cols-4"
                          >
                            <div>
                              <p className="font-semibold text-[#1F2933]">
                                {item.productTitleSnapshot}
                              </p>
                              <p className="text-stone-500">
                                {t.orders.estShort} {item.estimatedWeightKg} {t.common.kg}
                              </p>
                            </div>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder={t.orders.actualKgPlaceholder}
                              value={reconcileDrafts[order.id][idx]?.actualKg ?? ""}
                              onChange={(e) =>
                                setReconcileDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: prev[order.id].map((r, i) =>
                                    i === idx ? { ...r, actualKg: e.target.value } : r
                                  ),
                                }))
                              }
                              className="rounded-lg border border-[#D4DFD7] px-2 py-1"
                            />
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder={t.orders.rejectedKgPlaceholder}
                              value={reconcileDrafts[order.id][idx]?.rejectedKg ?? ""}
                              onChange={(e) =>
                                setReconcileDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: prev[order.id].map((r, i) =>
                                    i === idx ? { ...r, rejectedKg: e.target.value } : r
                                  ),
                                }))
                              }
                              className="rounded-lg border border-[#D4DFD7] px-2 py-1"
                            />
                            <div className="space-y-1">
                              <input
                                type="file"
                                accept="image/webp,image/jpeg,image/png,.png,.jpg,.jpeg,.webp"
                                onChange={(e) =>
                                  void handleUploadFarmerProofPhoto(
                                    order.id,
                                    idx,
                                    e.target.files?.[0] ?? null
                                  )
                                }
                                className="w-full rounded-lg border border-[#D4DFD7] px-2 py-1 text-[11px]"
                              />
                              <input
                                type="url"
                                placeholder={t.orders.proofUrlPlaceholder}
                                value={reconcileDrafts[order.id][idx]?.proofUrl ?? ""}
                                onChange={(e) =>
                                  setReconcileDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: prev[order.id].map((r, i) =>
                                      i === idx ? { ...r, proofUrl: e.target.value } : r
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-[#D4DFD7] px-2 py-1"
                              />
                            </div>
                          </div>
                        ))}
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={savingReconcile}
                            onClick={() => void handleSubmitFarmerReconcile(order)}
                            className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                          >
                            {savingReconcile
                              ? t.common.saving
                              : t.orders.submitReconciledWeights}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
          {t.orders.noBuyerOrders}
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => {
            const grandTotalUsd = group.orders
              .filter((o) => o.status !== "Cancelled")
              .reduce((acc, o) => acc + o.finalTotalAmount, 0);

            return (
              <section
                key={group.id}
                className="rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F3F1] pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
                      {t.orders.scheduledMorningDelivery} {group.scheduledDeliveryDate}
                    </p>
                    <h2 className="text-lg font-bold text-[#1B4332]">
                      {t.orders.checkoutPrefix}
                      {group.id.slice(0, 8)} — {formatPrice(grandTotalUsd)}
                    </h2>
                    <p className="text-xs text-stone-500">
                      {t.orders.deliverTo} {group.deliveryAddress} • {t.orders.deliveryFee}{" "}
                      {formatPrice(group.totalDeliveryFee)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInvoiceGroup(group)}
                      className="rounded-xl border border-[#1B4332] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
                    >
                      {t.orders.consolidatedInvoice}
                    </button>
                    <button
                      type="button"
                      disabled={repeatingId === group.id}
                      onClick={() => void handleRepeat(group.id)}
                      className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                    >
                      {repeatingId === group.id ? t.orders.repeating : t.orders.repeatOrder}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {group.orders.map((order) => {
                    const needsApproval =
                      order.status === "DeliveredPendingApproval" || order.status === "Disputed";
                    const canBuyerConfirm =
                      needsApproval && (user.role === "Restaurant" || user.role === "Admin");
                    const isAdmin = user.role === "Admin";

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1F2933]">
                            {translateFarmName(order.farmerName) || t.orders.defaultFarm}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${
                                order.paymentStatus === "Paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : order.paymentStatus === "Disputed"
                                    ? "bg-red-100 text-red-800"
                                    : "bg-stone-200 text-stone-700"
                              }`}
                            >
                              {translatePaymentMethod(order.paymentMethod)} •{" "}
                              {translatePaymentStatus(order.paymentStatus)}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                order.status === "DeliveredPendingApproval" ||
                                order.status === "Disputed"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-[#D8F3DC] text-[#1B4332]"
                              }`}
                            >
                              {translateOrderStatus(order.status)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 space-y-1">
                          {order.items.map((item) => {
                            const hasActual = item.actualDeliveredWeightKg !== null;
                            const chargeableKg = hasActual
                              ? Math.max(
                                  0,
                                  (item.actualDeliveredWeightKg ?? 0) -
                                    (item.rejectedWeightKg ?? 0)
                                )
                              : item.estimatedWeightKg;

                            return (
                              <div key={item.id} className="space-y-0.5 text-stone-700">
                                <div className="flex justify-between">
                                  <span>
                                    {translateProductTitle(item.productTitleSnapshot)} (
                                    {hasActual
                                      ? `${t.orders.actualLabel} ${item.actualDeliveredWeightKg} ${t.common.kg}`
                                      : `${t.orders.estLabel} ${item.estimatedWeightKg} ${t.common.kg}`}
                                    {(item.rejectedWeightKg ?? 0) > 0
                                      ? `, ${t.orders.rejLabel} ${item.rejectedWeightKg} ${t.common.kg}`
                                      : ""}{" "}
                                    @ {formatPrice(item.unitPriceApplied)}/{t.common.kg})
                                  </span>
                                  <span className="font-semibold">
                                    {formatPrice(chargeableKg * item.unitPriceApplied)}
                                  </span>
                                </div>
                                {item.proofPhotoUrl && (
                                  <div className="mt-1 flex items-center gap-2">
                                    <a
                                      href={item.proofPhotoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-block overflow-hidden rounded-md border border-[#D4DFD7]"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={item.proofPhotoUrl}
                                        alt={item.productTitleSnapshot}
                                        className="h-9 w-9 object-cover"
                                      />
                                    </a>
                                    <a
                                      href={item.proofPhotoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] font-medium text-[#2D6A4F] underline"
                                    >
                                      {t.orders.viewScaleProof}
                                    </a>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-2 flex justify-between border-t border-[#E2E8E4] pt-2 font-semibold text-[#1B4332]">
                          <span>
                            {t.orders.finalTotalPrefix} {formatPrice(order.platformFeeAmount)}{" "}
                            {t.orders.feeLabel} {formatPrice(order.deliveryFeeAmount)}{" "}
                            {t.orders.delivLabel}
                          </span>
                          <span>{formatPrice(order.finalTotalAmount)}</span>
                        </div>

                        {order.disputeNote && (
                          <div className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2 text-[11px] text-red-800">
                            <strong>{t.orders.disputeNoteLabel}</strong> {order.disputeNote}
                          </div>
                        )}

                        {order.review ? (
                          <div className="mt-2 rounded-lg border border-[#DCE6DF] bg-white p-2 text-[11px] text-stone-700">
                            <span className="font-semibold text-amber-600">
                              ★ {order.review.overallRating.toFixed(1)}
                            </span>{" "}
                            <span className="font-semibold text-[#1B4332]">
                              ({t.ratings.ratedBadge})
                            </span>
                            {order.review.comment
                              ? ` — ${translateReviewComment(order.review.comment)}`
                              : ""}
                            {order.review.farmerReply && (
                              <p className="mt-1 text-stone-500">
                                <strong>{t.ratings.farmerReplyLabel}</strong>{" "}
                                {order.review.farmerReply}
                              </p>
                            )}
                          </div>
                        ) : (
                          order.canRate &&
                          (user.role === "Restaurant" || user.role === "Admin") && (
                            <div className="mt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => openRatingModal(order)}
                                className="rounded-lg border border-[#1B4332] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
                              >
                                ★ {t.ratings.rateFarmerButton}
                              </button>
                            </div>
                          )
                        )}

                        {canBuyerConfirm && (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                            <p className="font-semibold text-amber-900">
                              {order.status === "Disputed"
                                ? t.orders.disputedPrompt
                                : t.orders.variancePrompt}
                            </p>
                            {order.status === "DeliveredPendingApproval" && (
                              <input
                                type="text"
                                placeholder={t.orders.disputePlaceholder}
                                value={disputeNotes[order.id] ?? ""}
                                onChange={(e) =>
                                  setDisputeNotes((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#1B4332] focus:outline-none"
                              />
                            )}
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={confirmingId === order.id}
                                onClick={() => void handleConfirmReceipt(order.id, true)}
                                className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                              >
                                {confirmingId === order.id
                                  ? t.common.saving
                                  : t.orders.approveFinalWeight}
                              </button>
                              {order.status === "DeliveredPendingApproval" && (
                                <button
                                  type="button"
                                  disabled={confirmingId === order.id}
                                  onClick={() => void handleConfirmReceipt(order.id, false)}
                                  className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                >
                                  {t.orders.disputeDelivery}
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {isAdmin && order.status === "Pending" && (
                          <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5 border-t border-[#E2E8E4] pt-2">
                            <button
                              type="button"
                              disabled={respondingId === order.id}
                              onClick={() => void handleRespond(order.id, false)}
                              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              {t.orders.rejectRestoreStock}
                            </button>
                            <button
                              type="button"
                              disabled={respondingId === order.id}
                              onClick={() => void handleRespond(order.id, true)}
                              className="rounded-lg bg-[#1B4332] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                            >
                              {t.orders.acceptOrder}
                            </button>
                          </div>
                        )}

                        {isAdmin && order.status !== "Cancelled" && (
                          <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5 border-t border-[#E2E8E4] pt-2">
                            {order.paymentStatus !== "Paid" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={payingOrderId === order.id}
                                  onClick={() =>
                                    void handleSetPaymentStatus(order.id, "Paid", "CashOnDelivery")
                                  }
                                  className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                                >
                                  {t.orders.markPaidCod}
                                </button>
                                <button
                                  type="button"
                                  disabled={payingOrderId === order.id}
                                  onClick={() =>
                                    void handleSetPaymentStatus(order.id, "Paid", "BankTransfer")
                                  }
                                  className="rounded-lg border border-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                                >
                                  {t.orders.bankTransferPaid}
                                </button>
                                <button
                                  type="button"
                                  disabled={payingOrderId === order.id}
                                  onClick={() =>
                                    void handleSetPaymentStatus(order.id, "Paid", "WeeklyInvoice")
                                  }
                                  className="rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                                >
                                  {t.orders.weeklyInvoicePaid}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={payingOrderId === order.id}
                                onClick={() => void handleSetPaymentStatus(order.id, "Unpaid")}
                                className="rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-50"
                              >
                                {t.orders.revertUnpaid}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
      </div>

      {/* Consolidated B2B Invoice Modal */}
      {invoiceGroup && (
        <div className="invoice-print-modal fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="invoice-print-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE6DF] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2E8E4] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
                  {t.orders.invoiceEyebrow}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#1B4332]">
                  {t.orders.invoiceTitlePrefix}
                  {invoiceGroup.id.slice(0, 8).toUpperCase()}
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  {t.orders.invoiceScheduled} {invoiceGroup.scheduledDeliveryDate} •{" "}
                  {t.orders.invoiceIssued}{" "}
                  {new Date(invoiceGroup.createdAt).toLocaleDateString(dateLocale)}
                </p>
              </div>
              <div className="no-print flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                >
                  {t.orders.printSavePdf}
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceGroup(null)}
                  className="rounded-lg border border-[#D4DFD7] px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  {t.common.close}
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-[#F7FAF8] p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#1B4332]">{t.orders.billTo}</p>
                <p className="mt-1 font-bold text-[#1F2933]">
                  {invoiceGroup.restaurantName ??
                    invoiceGroup.orders[0]?.restaurantName ??
                    t.orders.restaurantBuyer}
                </p>
                {(invoiceGroup.restaurantTaxId ?? invoiceGroup.orders[0]?.restaurantTaxId) && (
                  <p className="text-stone-600">
                    {t.orders.taxIdLabel}{" "}
                    {invoiceGroup.restaurantTaxId ?? invoiceGroup.orders[0]?.restaurantTaxId}
                  </p>
                )}
                <p className="text-stone-600">
                  {t.orders.addressLabel} {invoiceGroup.deliveryAddress}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="font-semibold text-[#1B4332]">{t.orders.settlementSummary}</p>
                <p className="mt-1 text-stone-600">
                  {t.orders.methodLabel}{" "}
                  <strong>
                    {invoiceGroup.orders[0]
                      ? translatePaymentMethod(invoiceGroup.orders[0].paymentMethod)
                      : "COD"}
                  </strong>
                </p>
                <p className="text-stone-600">
                  {t.orders.activeSubOrders}{" "}
                  <strong>
                    {invoiceGroup.orders.filter((o) => o.status !== "Cancelled").length}
                  </strong>
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {invoiceGroup.orders
                .filter((o) => o.status !== "Cancelled")
                .map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E2E8E4] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between border-b border-[#F0F3F1] pb-2">
                      <div>
                        <span className="font-bold text-[#1F2933]">
                          {t.orders.supplierLabel} {order.farmerName ?? t.orders.verifiedFarm}
                        </span>
                        {order.farmerTaxId && (
                          <span className="ml-2 text-stone-500">
                            ({t.orders.voenShort}: {order.farmerTaxId})
                          </span>
                        )}
                      </div>
                      <span className="text-stone-500">
                        {t.orders.orderPrefix}
                        {order.id.slice(0, 8)} • {translateOrderStatus(order.status)} (
                        {translatePaymentStatus(order.paymentStatus)})
                      </span>
                    </div>

                    <table className="mt-2 w-full text-left">
                      <thead className="text-[11px] uppercase text-stone-500">
                        <tr>
                          <th className="py-1">{t.orders.itemCol}</th>
                          <th className="py-1 text-right">{t.orders.estChargeableCol}</th>
                          <th className="py-1 text-right">{t.orders.unitPriceCol}</th>
                          <th className="py-1 text-right">{t.orders.lineTotalCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F3F1]">
                        {order.items.map((item) => {
                          const hasActual = item.actualDeliveredWeightKg !== null;
                          const chargeableKg = hasActual
                            ? Math.max(
                                0,
                                (item.actualDeliveredWeightKg ?? 0) -
                                  (item.rejectedWeightKg ?? 0)
                              )
                            : item.estimatedWeightKg;
                          return (
                            <tr key={item.id}>
                              <td className="py-1.5 font-medium text-[#1F2933]">
                                {translateProductTitle(item.productTitleSnapshot)}
                              </td>
                              <td className="py-1.5 text-right text-stone-600">
                                {item.estimatedWeightKg} {t.common.kg} →{" "}
                                <strong>
                                  {chargeableKg.toFixed(2)} {t.common.kg}
                                </strong>
                              </td>
                              <td className="py-1.5 text-right text-stone-600">
                                {formatPrice(item.unitPriceApplied)}/{t.common.kg}
                              </td>
                              <td className="py-1.5 text-right font-semibold">
                                {formatPrice(chargeableKg * item.unitPriceApplied)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    <div className="mt-2 flex flex-wrap justify-between border-t border-[#F0F3F1] pt-2 text-[11px] text-stone-600">
                      <span>
                        {t.orders.platformFeeLabel} {formatPrice(order.platformFeeAmount)} •{" "}
                        {t.orders.splitDeliveryFeeLabel} {formatPrice(order.deliveryFeeAmount)}
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {t.orders.subOrderTotalLabel} {formatPrice(order.finalTotalAmount)}
                      </span>
                    </div>
                  </div>
                ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#DCE6DF] pt-4 text-base font-bold text-[#1B4332]">
              <span>{t.orders.consolidatedGrandTotal}</span>
              <span>
                {formatPrice(
                  invoiceGroup.orders
                    .filter((o) => o.status !== "Cancelled")
                    .reduce((sum, o) => sum + o.finalTotalAmount, 0)
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Criteria Farmer Rating Modal */}
      {ratingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCE6DF] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2E8E4] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#1B4332]">{t.ratings.modalTitle}</h2>
                <p className="text-xs text-stone-500">
                  {translateFarmName(ratingOrder.farmerName) || t.orders.defaultFarm} •{" "}
                  {t.orders.orderPrefix}
                  {ratingOrder.id.slice(0, 8)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRatingOrder(null)}
                className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 text-xs font-semibold text-stone-600"
              >
                {t.common.close}
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {[
                { label: t.ratings.qualityLabel, value: qualityRating, set: setQualityRating },
                { label: t.ratings.accuracyLabel, value: accuracyRating, set: setAccuracyRating },
                { label: t.ratings.packagingLabel, value: packagingRating, set: setPackagingRating },
                { label: t.ratings.deliveryLabel, value: deliveryRating, set: setDeliveryRating },
                {
                  label: t.ratings.communicationLabel,
                  value: communicationRating,
                  set: setCommunicationRating,
                },
                { label: t.ratings.valueLabel, value: valueRating, set: setValueRating },
              ].map((criterion) => (
                <div
                  key={criterion.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] px-3 py-2"
                >
                  <span className="font-semibold text-[#1F2933]">{criterion.label}</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => criterion.set(star)}
                        className={`text-lg leading-none ${
                          star <= criterion.value ? "text-amber-500" : "text-stone-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <textarea
                rows={3}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder={t.ratings.commentPlaceholder}
                className="w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
              />

              <div>
                <label className="block font-semibold text-stone-700">
                  {t.showcase.reviewPhotosLabel}
                </label>
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png,.png,.jpg,.jpeg,.webp"
                  disabled={uploadingRatingPhoto || ratingPhotoUrls.length >= 4}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    e.target.value = "";
                    void handleUploadRatingPhoto(file);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-2.5 py-1.5 text-xs"
                />
                {uploadingRatingPhoto && (
                  <p className="mt-1 text-[11px] text-stone-500">{t.showcase.uploadingPhoto}</p>
                )}
                {ratingPhotoUrls.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ratingPhotoUrls.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Review upload ${idx + 1}`}
                          className="h-12 w-12 rounded-lg border border-[#D4DFD7] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRatingPhotoUrls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRatingOrder(null)}
                  className="rounded-xl border border-[#D4DFD7] px-4 py-2 text-xs font-semibold text-stone-600"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={submittingRating}
                  onClick={() => void handleSubmitRating()}
                  className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                >
                  {submittingRating ? t.ratings.submitting : t.ratings.submitRating}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
