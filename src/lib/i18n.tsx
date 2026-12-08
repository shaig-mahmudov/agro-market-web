"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import type {
  DeliveryRunStatus,
  FraudAlertCategory,
  FraudAlertSeverity,
  FraudAlertStatus,
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReviewModerationStatus,
  StockMovementType,
  UserRole,
} from "./types";
import {
  localizeAlertCategory,
  localizeAlertSeverity,
  localizeAlertStatus,
  localizeFarmName,
  localizeGrade,
  localizeHighlightBadge,
  localizeModerationNote,
  localizeModerationStatus,
  localizePackaging,
  localizeProductDescription,
  localizeProductTitle,
  localizeRegion,
  localizeReviewComment,
  localizeStockMovementType,
} from "./localize";

export type LanguageCode = "en" | "az";

export interface LanguageConfig {
  code: LanguageCode;
  label: string;
  name: string;
}

export const LANGUAGES: Record<LanguageCode, LanguageConfig> = {
  en: {
    code: "en",
    label: "EN",
    name: "English",
  },
  az: {
    code: "az",
    label: "AZ",
    name: "Azərbaycan",
  },
};

const STORAGE_KEY = "agromarket_language";
const LANGUAGE_EVENT = "agromarket_language_changed";

function readLanguageSnapshot(): LanguageCode {
  if (typeof window === "undefined") return "en";
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "az" || saved === "en" ? saved : "en";
}

function writeLanguageSnapshot(next: LanguageCode) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, next);
  window.dispatchEvent(new Event(LANGUAGE_EVENT));
}

function subscribeLanguage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANGUAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANGUAGE_EVENT, callback);
  };
}

const en = {
  common: {
    kg: "kg",
    signIn: "Sign in",
    signInOtp: "Sign in with OTP",
    signInNavbar: "Sign in (OTP)",
    signOut: "Sign out",
    pending: "Pending",
    verified: "Verified",
    saving: "Saving...",
    updating: "Updating...",
    cancel: "Cancel",
    close: "Close",
    refresh: "Refresh",
    languageSr: "Language",
    languageAria: "Select language",
    currencySr: "Currency",
    currencyAria: "Select currency",
  },
  nav: {
    badge: "B2B Milk-Run",
    produceCatalog: "Produce Catalog",
    orders: "Orders",
    farmerHub: "Farmer Hub",
    milkRunDispatch: "Milk-Run Dispatch",
    adminVerify: "Admin Verify",
    businessProfile: "Business Profile",
    mobileCatalog: "Catalog",
    mobileLogistics: "Logistics",
    mobileAdmin: "Admin",
    mobileProfile: "Profile",
  },
  categories: {
    all: "All Categories",
    Tomatoes: "Tomatoes",
    Cucumbers: "Cucumbers",
    Potatoes: "Potatoes",
    Greens: "Greens",
    Fruits: "Fruits",
    Onions: "Onions",
  },
  roles: {
    Farmer: "Farmer",
    Restaurant: "Restaurant",
    Driver: "Driver",
    Admin: "Admin",
  },
  orderStatuses: {
    Pending: "Pending",
    Confirmed: "Confirmed",
    PickedUp: "PickedUp",
    InTransit: "InTransit",
    DeliveredPendingApproval: "DeliveredPendingApproval",
    Delivered: "Delivered",
    Disputed: "Disputed",
    Cancelled: "Cancelled",
  },
  runStatuses: {
    Planned: "Planned",
    PickingUp: "PickingUp",
    InTransit: "InTransit",
    Completed: "Completed",
  },
  fulfillmentTypes: {
    PlatformCourier: "Morning Milk-Run",
    FarmerDelivery: "Farmer Delivery",
    BuyerPickup: "Buyer Pickup (Free)",
  },
  paymentMethods: {
    CashOnDelivery: "Cash on Delivery (COD)",
    BankTransfer: "Bank Transfer on Handover",
    WeeklyInvoice: "Weekly Consolidated Invoice",
  },
  paymentStatuses: {
    Unpaid: "Unpaid",
    Paid: "Paid",
    Disputed: "Disputed",
  },
  catalog: {
    heroEyebrow: "First-Hand Farm-Gate Prices • Direct From Regional Producers",
    heroTitle: "Buy Direct at First-Hand Farmer Prices",
    heroSubtitle:
      "Zero middleman markup — pay the exact farm-gate wholesale price farmers sell at the field/orchard gate, delivered in one consolidated morning Milk-Run (06:00–10:00).",
    heroSignIn: "Sign in with Phone OTP",
    searchPlaceholder: "Search tomatoes, farm...",
    regionPlaceholder: "Region (e.g. Quba, Zira)",
    organicOnly: "Organic only",
    loadError: "Failed to load produce catalog.",
    checkoutError: "Checkout failed.",
    emptyTitle: "No active produce listings match your filters.",
    emptySubtitlePrefix: "Verified farmers can publish daily harvest listings from the ",
    emptySubtitleLink: "Farmer Hub",
    emptySubtitleSuffix: ".",
    organicBadge: "Organic",
    localFarm: "Local Farm",
    tierAppliedPrefix: "Tier applied (base ",
    tierAppliedSuffix: ")",
    farmGateRate: "Farm-gate rate",
    stockLabel: "Stock:",
    minOrderLabel: "Min order:",
    gradeLabel: "Grade:",
    bulkTiersTitle: "Bulk Farm-Gate Volume Tiers",
    outOfStock: "Out of stock",
    addToCart: "Add to Cart",
    pageLabel: "Page",
    ofLabel: "of",
    listingsSuffix: "listings",
    previous: "Previous",
    next: "Next",
    cartTitle: "Morning Cart",
    itemSingular: "item",
    itemPlural: "items",
    cartEmptyHint: "Multi-farmer orders group into 1 morning delivery",
    cartFarmSingle: "farm → 1 consolidated milk-run",
    cartFarmPlural: "farms → 1 consolidated milk-run",
    clearAll: "Clear all",
    cartEmptyBody:
      "Add produce from verified farms to preview your consolidated morning order.",
    removeItemTitle: "Remove item",
    totalWeight: "Total Weight",
    estimatedSubtotal: "Estimated Produce Subtotal",
    deliveryAddressLabel: "Delivery Address (optional if saved in profile)",
    deliveryAddressPlaceholder: "Use saved Business Profile address",
    fulfillmentLabel: "Fulfillment",
    deliveryDateLabel: "Delivery Date",
    paymentMethodLabel: "Payment Method",
    placingOrder: "Placing Consolidated Order...",
    placeOrder: "Place Consolidated Order",
    signInToCheckout: "Sign in to Checkout",
  },
  login: {
    eyebrow: "Passwordless Access",
    titlePhone: "Sign in or Register",
    titleOtp: "Enter 6-Digit OTP",
    subtitle:
      "Use your phone number to access restaurant procurement, farmer inventory, or admin dispatch.",
    accountTypeLabel: "Account Type (for new users)",
    roleRestaurant: "Restaurant / Cafe",
    roleFarmer: "Local Farmer",
    fullNameLabel: "Full Name (optional for returning users)",
    fullNamePlaceholder: "e.g. Leyla Mammadova",
    phoneLabel: "Phone Number (E.164)",
    sendingOtp: "Sending OTP...",
    sendOtp: "Send Verification Code",
    devOtpLabel: "Development OTP:",
    codeSentPrefix: "Verification Code sent to",
    back: "Back",
    verifying: "Verifying...",
    verifyContinue: "Verify & Continue",
    sendOtpError: "Failed to send OTP.",
    verifyOtpError: "OTP verification failed.",
  },
  profile: {
    signInPrompt: "Please sign in to manage your business profile.",
    savedMessage: "Business profile saved.",
    saveError: "Failed to save profile.",
    telegramError: "Could not create Telegram deep-link.",
    title: "Business Profile",
    roleLabel: "Role:",
    verifiedAccount: "Verified Account",
    pendingVerification: "Pending Admin Verification",
    contactName: "Contact Name",
    businessName: "Farm / Restaurant Name *",
    businessNamePlaceholder: "e.g. Baku Bistro or Quba Orchards",
    region: "Region *",
    regionPlaceholder: "e.g. Baku, Quba, Lankaran",
    preferredDeliveryWindow: "Preferred Delivery Window",
    fullAddress: "Full Address *",
    taxId: "Tax ID (VOEN)",
    saveProfile: "Save Profile",
    telegramTitle: "Telegram Order Alerts",
    telegramLinkedPrefix: "Linked to Telegram chat ID",
    telegramLinkedSuffix: ".",
    telegramUnlinked:
      "Link your Telegram account to receive instant morning order alerts and inline [Accept] / [Reject] buttons.",
    generateTelegramLink: "Generate Telegram Deep-Link",
    deepLinkLabel: "Deep-Link URL (valid 15 min):",
  },
  orders: {
    signInPrompt: "Sign in to view your orders.",
    farmerTitle: "Incoming Farm Orders",
    buyerTitle: "Consolidated Orders",
    farmerSubtitle: "Orders split from morning restaurant checkouts.",
    buyerSubtitle:
      "Multi-farmer checkouts grouped into one next-morning delivery with 1-click repeat ordering.",
    browseProduce: "Browse Produce",
    loadingOrders: "Loading orders...",
    noFarmerOrders: "No incoming orders yet.",
    noBuyerOrders: "You have not placed any consolidated orders yet.",
    loadError: "Failed to load orders.",
    repeatError: "Could not repeat order.",
    confirmError: "Could not confirm order.",
    rejectError: "Could not reject order.",
    approveWeightError: "Could not approve delivery weight.",
    disputeError: "Could not dispute delivery.",
    uploadProofError: "Failed to upload scale proof photo.",
    reconcileError: "Failed to reconcile delivery weights.",
    paymentUpdateError: "Could not update payment status.",
    buyerLabel: "Buyer:",
    defaultRestaurant: "Restaurant",
    orderPrefix: "Order #",
    expiresLabel: "Expires",
    buyerDisputeNote: "Buyer Dispute Note:",
    rejectRestoreStock: "Reject & Restore Stock",
    acceptOrder: "Accept Order",
    selfDeliveryNote: "Self-Delivery (FarmerDelivery) — record scale weights on handover:",
    closeForm: "Close Form",
    reconcileWeights: "Reconcile Weights",
    estShort: "Est:",
    actualKgPlaceholder: "Actual kg",
    rejectedKgPlaceholder: "Rejected kg",
    proofUrlPlaceholder: "Proof photo URL (optional)",
    submitReconciledWeights: "Submit Reconciled Weights",
    scheduledMorningDelivery: "Scheduled Morning Delivery:",
    checkoutPrefix: "Checkout #",
    deliverTo: "Deliver to:",
    deliveryFee: "Delivery Fee:",
    consolidatedInvoice: "Consolidated Invoice",
    repeating: "Repeating...",
    repeatOrder: "1-Click Repeat Order",
    defaultFarm: "Farm",
    actualLabel: "Actual",
    estLabel: "Est",
    rejLabel: "Rej",
    viewScaleProof: "View delivery/scale proof",
    finalTotalPrefix: "Final Total (incl.",
    feeLabel: "fee +",
    delivLabel: "deliv.)",
    disputeNoteLabel: "Dispute Note:",
    disputedPrompt: "Order disputed — approve updated weight once resolved.",
    variancePrompt: "Weight variance (> ±10%) or rejected produce requires buyer sign-off.",
    disputePlaceholder: "Reason for dispute (optional if approving, e.g. 3kg bruised)",
    approveFinalWeight: "Approve Final Weight",
    disputeDelivery: "Dispute Delivery",
    markPaidCod: "Mark Paid (COD)",
    bankTransferPaid: "Bank Transfer Paid",
    weeklyInvoicePaid: "Weekly Invoice Paid",
    revertUnpaid: "Revert to Unpaid",
    invoiceEyebrow: "AgroMarket B2B Consolidated Statement",
    invoiceTitlePrefix: "Invoice #",
    invoiceScheduled: "Scheduled Delivery:",
    invoiceIssued: "Issued",
    printSavePdf: "Print / Save PDF",
    billTo: "Bill To (Restaurant Buyer)",
    restaurantBuyer: "Restaurant Buyer",
    taxIdLabel: "Tax ID (VOEN):",
    addressLabel: "Address:",
    settlementSummary: "Settlement Summary",
    methodLabel: "Method:",
    activeSubOrders: "Active Farm Sub-Orders:",
    supplierLabel: "Supplier:",
    verifiedFarm: "Verified Farm",
    voenShort: "VOEN",
    itemCol: "Item",
    estChargeableCol: "Est / Chargeable kg",
    unitPriceCol: "Unit Price",
    lineTotalCol: "Line Total",
    platformFeeLabel: "Platform Fee:",
    splitDeliveryFeeLabel: "Split Delivery Fee:",
    subOrderTotalLabel: "Sub-Order Total:",
    consolidatedGrandTotal: "Consolidated Grand Total",
  },
  farmer: {
    authRequired: "Farmer Hub requires a Farmer or Admin account.",
    pendingBanner:
      "Your farmer account is pending admin approval. Once verified, you can publish produce listings to restaurants.",
    loadError: "Failed to load your listings.",
    publishError: "Failed to publish listing.",
    saveEditError: "Failed to save listing updates.",
    updateError: "Failed to update listing.",
    stockError: "Failed to update stock.",
    deleteError: "Failed to delete listing.",
    uploadPhotoError: "Failed to upload produce photo.",
    publishTitle: "Publish Harvest Listing",
    categoryLabel: "Category",
    varietyLabel: "Variety",
    varietyPlaceholder: "Pink Zira",
    titleLabel: "Listing Title *",
    titlePlaceholder: "e.g. Zira Pink Greenhouse Tomatoes",
    descriptionLabel: "Description",
    stockLabel: "Stock (kg)",
    minLabel: "Min (kg)",
    baseLabel: "Base",
    volumeTiersLabel: "Volume Price Tiers (optional)",
    addTier: "+ Add Tier",
    minKgTierPlaceholder: "Min kg (e.g. 50)",
    removeTierTitle: "Remove tier",
    gradePlaceholder: "Grade (A)",
    packagingPlaceholder: "10kg crate",
    harvestDateTitle: "Harvest Date",
    organicLabel: "Certified / Organic produce",
    photosLabel: "Produce Photos (PNG / JPG / JPEG / WebP → auto-converted to WebP)",
    convertingUploading: "Converting image to WebP and uploading...",
    previewAlt: "Produce preview",
    removePhotoTitle: "Remove photo",
    publishing: "Publishing...",
    publishButton: "Publish Listing",
    inventoryTitle: "Your Farm Inventory",
    loadingListings: "Loading your listings...",
    noListings: "You have no active produce listings yet.",
    activeBadge: "Active",
    pausedBadge: "Paused",
    stockPrefix: "Stock:",
    minPrefix: "Min:",
    basePrefix: "Base:",
    tiersPrefix: "Tiers:",
    addStock25: "+25 kg",
    closeEdit: "Close Edit",
    edit: "Edit",
    pause: "Pause",
    activate: "Activate",
    delete: "Delete",
    editTitleLabel: "Title",
    editPhotosLabel: "Photos (PNG/JPG/JPEG → WebP)",
    convertingShort: "Converting to WebP & uploading...",
    editTiersLabel: "Volume Price Tiers",
    minKgPlaceholder: "Min kg",
    saveChanges: "Save Changes",
  },
  logistics: {
    signInPrompt: "Sign in to access Milk-Run Dispatch.",
    accessDenied: "Milk-Run Logistics is restricted to Admin dispatchers and Drivers.",
    loadError: "Failed to load logistics data.",
    selectOrderError: "Select at least one Confirmed order to create a delivery run.",
    createRunError: "Failed to create delivery run.",
    updateStatusError: "Failed to update run status.",
    reconcileError: "Failed to reconcile delivery weights.",
    uploadProofError: "Failed to upload scale proof photo.",
    title: "Morning Milk-Run Dispatch",
    subtitle:
      "Batch farmer-confirmed orders into refrigerated morning runs and update pickup/transit status.",
    section1Title: "1. Batch Confirmed Orders Into a Delivery Run",
    loadingConfirmed: "Loading confirmed orders...",
    noUnassigned: "No unassigned Confirmed orders waiting for dispatch right now.",
    defaultFarmer: "Farmer",
    defaultRestaurant: "Restaurant",
    orderPrefix: "Order #",
    driverNamePlaceholder: "Driver Full Name",
    driverPhonePlaceholder: "Driver Phone (+99450...)",
    vehicleNotePlaceholder: "Vehicle / Route Note",
    selectedPrefix: "Selected:",
    selectedSuffix: "confirmed order(s)",
    dispatching: "Dispatching...",
    createRunButton: "Create Morning Milk-Run",
    section2Title: "2. Active & Scheduled Delivery Runs",
    loadingRuns: "Loading delivery runs...",
    noRuns: "No delivery runs scheduled yet.",
    runPrefix: "Run",
    phoneLabel: "Phone:",
    nextStatusLabels: {
      Planned: "Start Farm Pickups (PickingUp)",
      PickingUp: "Depart for Buyers (InTransit)",
      InTransit: "Complete Milk-Run",
      Completed: "Completed",
    },
    pickupLabel: "Pickup:",
    dropoffLabel: "Dropoff:",
    estShort: "Est",
    finalShort: "Final",
    closeScaleForm: "Close Scale Form",
    reconcileWeights: "Reconcile Weights",
    scaleFormTitle: "Doorstep Scale & Quality Entry (±10% variance triggers buyer sign-off)",
    varShort: "var",
    rejShort: "rej",
    buyerApprovalRequired: "Buyer approval required",
    actualWeightLabel: "Actual Weight (kg)",
    rejectedWeightLabel: "Rejected (kg)",
    scalePhotoLabel: "Scale Photo (Upload / URL)",
    pasteUrlPlaceholder: "or paste https://...",
    submitReconciled: "Submit Reconciled Delivery",
  },
  admin: {
    authRequired: "Admin verification console requires Admin role.",
    loadError: "Failed to load users.",
    verifyError: "Verification update failed.",
    title: "Pilot Onboarding & Verification",
    subtitle: "Approve pilot farmers, restaurants, and drivers before marketplace activity.",
    searchPlaceholder: "Search phone, name, business...",
    allStatuses: "All Statuses",
    pendingVerification: "Pending Verification",
    verified: "Verified",
    userCol: "User",
    businessCol: "Business",
    roleCol: "Role",
    statusCol: "Status",
    actionsCol: "Actions",
    loadingUsers: "Loading users...",
    noUsers: "No users matched.",
    noProfile: "No profile yet",
    revoke: "Revoke",
    approve: "Approve",
    makeDriver: "Make Driver",
  },
  discovery: {
    highlightedTitle: "Highlighted Farms & Featured Harvests",
    highlightedBadge: "Highlighted",
    topRatedBadge: "Top Rated",
    productsTab: "Products",
    farmersTab: "Farmers",
    filtersToggle: "Filters & Sort",
    minRatingLabel: "Min Rating",
    anyRating: "Any rating",
    maxDeliveryLabel: "Approx. Delivery",
    anyDelivery: "Any time",
    upTo12h: "Up to 12h",
    upTo24h: "Up to 24h",
    upTo48h: "Up to 48h",
    minPriceLabel: "Min price",
    maxPriceLabel: "Max price",
    sortLabel: "Sort by",
    sortRecommended: "Recommended",
    sortRating: "Highest rated",
    sortDelivery: "Fastest delivery",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortNewest: "Newest",
    inStockOnly: "In stock only",
    highlightedOnly: "Highlighted only",
    fulfillmentAny: "Any fulfillment",
    resetFilters: "Reset filters",
    filteringByFarmer: "Showing products from",
    clearFarmerFilter: "Show all farms",
    viewProducts: "View Products",
    viewReviews: "Reviews",
    noFarmers: "No farmers match these filters.",
    activeListingsSuffix: "active listings",
    approxDeliveryPrefix: "~",
    hoursUnit: "h",
  },
  ratings: {
    rateFarmerButton: "Rate Farmer",
    ratedBadge: "Rated",
    modalTitle: "Rate Farmer Performance",
    reviewsModalTitle: "Farmer Ratings & Reviews",
    qualityLabel: "Product Quality & Freshness",
    accuracyLabel: "Weight & Grade Accuracy",
    packagingLabel: "Packaging & Handling",
    deliveryLabel: "Delivery Punctuality",
    communicationLabel: "Communication & Reliability",
    valueLabel: "Value for Money",
    commentPlaceholder: "Share details on produce freshness, packaging, or delivery (optional)...",
    submitRating: "Submit Rating",
    submitting: "Submitting...",
    ratingSubmitted: "Rating submitted.",
    flaggedNotice: "Submitted — pending anti-fraud verification before publishing.",
    noReviewsYet: "No verified reviews yet.",
    farmerReplyLabel: "Farmer reply:",
    replyPlaceholder: "Write a public reply to this buyer review...",
    sendReply: "Post Reply",
    reviewsCountSuffix: "reviews",
    verifiedBuyerFallback: "Verified Buyer",
    buyerFallback: "Buyer",
    loadReviewsError: "Failed to load reviews.",
    submitError: "Failed to submit rating.",
    replyError: "Failed to post reply.",
  },
  stock: {
    lowStockBadge: "Low Stock",
    autoPausedBadge: "Auto-Paused",
    outOfStockBadge: "Out of Stock",
    lowStockThresholdLabel: "Low-stock alert (kg)",
    lowStockThresholdPlaceholder: "Auto (2× min)",
    dailyAutoRestockLabel: "Daily harvest auto-restock (kg)",
    dailyAutoRestockPlaceholder: "Optional",
    autoPauseLabel: "Auto-pause when stock < min order",
    stockHistoryButton: "Stock History",
    closeHistoryButton: "Hide History",
    noMovements: "No stock movements recorded yet.",
    approxDeliveryMinLabel: "Approx. Delivery Min (hours)",
    approxDeliveryMaxLabel: "Approx. Delivery Max (hours)",
  },
  trust: {
    usersTab: "Users & Highlights",
    fraudTab: "Fraud Alerts",
    reviewsTab: "Review Moderation",
    highlightBtn: "Highlight",
    unhighlightBtn: "Unhighlight",
    suspendBtn: "Suspend",
    unsuspendBtn: "Unsuspend",
    suspendedBadge: "Suspended",
    trustScoreLabel: "Trust",
    noAlerts: "No fraud alerts found.",
    resolveBtn: "Resolve",
    dismissBtn: "Dismiss",
    publishReviewBtn: "Publish",
    hideReviewBtn: "Hide",
    noReviewsToModerate: "No reviews in moderation queue.",
    allSeverities: "All Severities",
    moderateError: "Failed to moderate review.",
  },
};

export type Translations = typeof en;

const az: Translations = {
  common: {
    kg: "kq",
    signIn: "Daxil ol",
    signInOtp: "OTP ilə daxil ol",
    signInNavbar: "Daxil ol (OTP)",
    signOut: "Çıxış",
    pending: "Gözləmədə",
    verified: "Təsdiqlənib",
    saving: "Saxlanılır...",
    updating: "Yenilənir...",
    cancel: "Ləğv et",
    close: "Bağla",
    refresh: "Yenilə",
    languageSr: "Dil",
    languageAria: "Dil seçin",
    currencySr: "Valyuta",
    currencyAria: "Valyuta seçin",
  },
  nav: {
    badge: "B2B Səhər Reysi",
    produceCatalog: "Məhsul Kataloqu",
    orders: "Sifarişlər",
    farmerHub: "Fermer Mərkəzi",
    milkRunDispatch: "Logistika və Reyslər",
    adminVerify: "Admin Təsdiqi",
    businessProfile: "Biznes Profili",
    mobileCatalog: "Kataloq",
    mobileLogistics: "Logistika",
    mobileAdmin: "Admin",
    mobileProfile: "Profil",
  },
  categories: {
    all: "Bütün Kateqoriyalar",
    Tomatoes: "Pomidor",
    Cucumbers: "Xiyar",
    Potatoes: "Kartof",
    Greens: "Göyərti",
    Fruits: "Meyvələr",
    Onions: "Soğan",
  },
  roles: {
    Farmer: "Fermer",
    Restaurant: "Restoran",
    Driver: "Sürücü",
    Admin: "Admin",
  },
  orderStatuses: {
    Pending: "Gözləmədə",
    Confirmed: "Təsdiqləndi",
    PickedUp: "Götürüldü",
    InTransit: "Yolda",
    DeliveredPendingApproval: "Təsdiq gözləyir",
    Delivered: "Çatdırıldı",
    Disputed: "Mübahisəli",
    Cancelled: "Ləğv edildi",
  },
  runStatuses: {
    Planned: "Planlaşdırılıb",
    PickingUp: "Yığılır",
    InTransit: "Yolda",
    Completed: "Tamamlandı",
  },
  fulfillmentTypes: {
    PlatformCourier: "Səhər Toplu Çatdırılma",
    FarmerDelivery: "Fermer Çatdırılması",
    BuyerPickup: "Alıcı Götürməsi (Pulsuz)",
  },
  paymentMethods: {
    CashOnDelivery: "Çatdırılmada Nağd (COD)",
    BankTransfer: "Təhvil Zamanı Bank Köçürməsi",
    WeeklyInvoice: "Həftəlik Birləşdirilmiş Qaimə",
  },
  paymentStatuses: {
    Unpaid: "Ödənilməyib",
    Paid: "Ödənilib",
    Disputed: "Mübahisəli",
  },
  catalog: {
    heroEyebrow: "Birbaşa Təsərrüfat Qiymətləri • Regional İstehsalçılardan Birbaşa",
    heroTitle: "Birbaşa Fermer Qiymətləri ilə Alın",
    heroSubtitle:
      "Vasitəçi əlavəsi olmadan — fermerlərin sahə və bağdan satdığı real topdan qiymətlərlə sifariş edin, vahid səhər reysi ilə (06:00–10:00) çatdırılsın.",
    heroSignIn: "Telefon OTP ilə daxil ol",
    searchPlaceholder: "Pomidor, ferma axtar...",
    regionPlaceholder: "Bölgə (məs. Quba, Zirə)",
    organicOnly: "Yalnız orqanik",
    loadError: "Məhsul kataloqunu yükləmək mümkün olmadı.",
    checkoutError: "Sifarişin rəsmiləşdirilməsi uğursuz oldu.",
    emptyTitle: "Filtrlərinizə uyğun aktiv məhsul elanı tapılmadı.",
    emptySubtitlePrefix: "Təsdiqlənmiş fermerlər gündəlik məhsul elanlarını ",
    emptySubtitleLink: "Fermer Mərkəzindən",
    emptySubtitleSuffix: " paylaşa bilərlər.",
    organicBadge: "Orqanik",
    localFarm: "Yerli Ferma",
    tierAppliedPrefix: "Topdan tarif tətbiq edildi (əsas ",
    tierAppliedSuffix: ")",
    farmGateRate: "Birbaşa ferma qiyməti",
    stockLabel: "Stok:",
    minOrderLabel: "Min. sifariş:",
    gradeLabel: "Sort:",
    bulkTiersTitle: "Həcmə Görə Topdan Qiymət Pillələri",
    outOfStock: "Stokda yoxdur",
    addToCart: "Səbətə əlavə et",
    pageLabel: "Səhifə",
    ofLabel: "/",
    listingsSuffix: "elan",
    previous: "Əvvəlki",
    next: "Növbəti",
    cartTitle: "Səhər Səbəti",
    itemSingular: "məhsul",
    itemPlural: "məhsul",
    cartEmptyHint: "Bir neçə fermerin sifarişi 1 səhər çatdırılmasında birləşdirilir",
    cartFarmSingle: "ferma → 1 birləşdirilmiş səhər reysi",
    cartFarmPlural: "ferma → 1 birləşdirilmiş səhər reysi",
    clearAll: "Hamısını sil",
    cartEmptyBody:
      "Birləşdirilmiş səhər sifarişinizi görmək üçün təsdiqlənmiş fermalardan məhsul əlavə edin.",
    removeItemTitle: "Məhsulu sil",
    totalWeight: "Ümumi Çəki",
    estimatedSubtotal: "Təxmini Məhsul Cəmi",
    deliveryAddressLabel: "Çatdırılma Ünvanı (profildə saxlanıbsa istəyə bağlıdır)",
    deliveryAddressPlaceholder: "Biznes Profilindəki ünvanı istifadə et",
    fulfillmentLabel: "Çatdırılma növü",
    deliveryDateLabel: "Çatdırılma Tarixi",
    paymentMethodLabel: "Ödəniş Üsulu",
    placingOrder: "Birləşdirilmiş sifariş göndərilir...",
    placeOrder: "Birləşdirilmiş Sifariş Ver",
    signInToCheckout: "Sifariş üçün daxil olun",
  },
  login: {
    eyebrow: "Şifrəsiz Giriş",
    titlePhone: "Daxil ol və ya Qeydiyyat",
    titleOtp: "6 Rəqəmli OTP Kodunu Daxil Edin",
    subtitle:
      "Restoran təchizatı, fermer anbarı və ya admin idarəetməsinə daxil olmaq üçün telefon nömrənizdən istifadə edin.",
    accountTypeLabel: "Hesab Növü (yeni istifadəçilər üçün)",
    roleRestaurant: "Restoran / Kafe",
    roleFarmer: "Yerli Fermer",
    fullNameLabel: "Ad və Soyad (mövcud istifadəçilər üçün istəyə bağlı)",
    fullNamePlaceholder: "məs. Leyla Məmmədova",
    phoneLabel: "Telefon Nömrəsi (E.164)",
    sendingOtp: "OTP göndərilir...",
    sendOtp: "Təsdiq Kodu Göndər",
    devOtpLabel: "Test OTP Kodu:",
    codeSentPrefix: "Təsdiq kodu göndərildi:",
    back: "Geri",
    verifying: "Yoxlanılır...",
    verifyContinue: "Təsdiqlə və Davam Et",
    sendOtpError: "OTP kodu göndərmək mümkün olmadı.",
    verifyOtpError: "OTP təsdiqləməsi uğursuz oldu.",
  },
  profile: {
    signInPrompt: "Biznes profilinizi idarə etmək üçün daxil olun.",
    savedMessage: "Biznes profili yadda saxlanıldı.",
    saveError: "Profili yadda saxlamaq mümkün olmadı.",
    telegramError: "Telegram bağlantısı yaratmaq mümkün olmadı.",
    title: "Biznes Profili",
    roleLabel: "Rol:",
    verifiedAccount: "Təsdiqlənmiş Hesab",
    pendingVerification: "Admin Təsdiqi Gözləyir",
    contactName: "Əlaqə Şəxsi",
    businessName: "Ferma / Restoran Adı *",
    businessNamePlaceholder: "məs. Bakı Bistro və ya Quba Bağları",
    region: "Bölgə *",
    regionPlaceholder: "məs. Bakı, Quba, Lənkəran",
    preferredDeliveryWindow: "Üstünlük Verilən Çatdırılma Saatı",
    fullAddress: "Tam Ünvan *",
    taxId: "VÖEN",
    saveProfile: "Profili Saxla",
    telegramTitle: "Telegram Sifariş Bildirişləri",
    telegramLinkedPrefix: "Telegram çat ID",
    telegramLinkedSuffix: "ilə əlaqələndirilib.",
    telegramUnlinked:
      "Səhər sifariş bildirişlərini və ani [Qəbul et] / [Rədd et] düymələrini almaq üçün Telegram hesabınızı bağlayın.",
    generateTelegramLink: "Telegram Bağlantısı Yarat",
    deepLinkLabel: "Bağlantı URL-i (15 dəq etibarlıdır):",
  },
  orders: {
    signInPrompt: "Sifarişlərinizi görmək üçün daxil olun.",
    farmerTitle: "Gələn Ferma Sifarişləri",
    buyerTitle: "Birləşdirilmiş Sifarişlər",
    farmerSubtitle: "Səhər restoran sifarişlərindən ayrılmış ferma sifarişləri.",
    buyerSubtitle:
      "Növbəti səhər çatdırılması üçün qruplaşdırılmış sifarişlər və 1 kliklə təkrar sifariş imkanı.",
    browseProduce: "Məhsullara Bax",
    loadingOrders: "Sifarişlər yüklənir...",
    noFarmerOrders: "Hələ gələn sifariş yoxdur.",
    noBuyerOrders: "Hələ heç bir birləşdirilmiş sifariş verməmisiniz.",
    loadError: "Sifarişləri yükləmək mümkün olmadı.",
    repeatError: "Sifarişi təkrarlamaq mümkün olmadı.",
    confirmError: "Sifarişi təsdiqləmək mümkün olmadı.",
    rejectError: "Sifarişi rədd etmək mümkün olmadı.",
    approveWeightError: "Çatdırılma çəkisini təsdiqləmək mümkün olmadı.",
    disputeError: "Çatdırılmaya etiraz etmək mümkün olmadı.",
    uploadProofError: "Tərəzi sübut şəklini yükləmək mümkün olmadı.",
    reconcileError: "Çatdırılma çəkilərini dəqiqləşdirmək mümkün olmadı.",
    paymentUpdateError: "Ödəniş statusunu yeniləmək mümkün olmadı.",
    buyerLabel: "Alıcı:",
    defaultRestaurant: "Restoran",
    orderPrefix: "Sifariş #",
    expiresLabel: "Bitmə vaxtı:",
    buyerDisputeNote: "Alıcının Mübahisə Qeydi:",
    rejectRestoreStock: "Rədd et və Stoku Bərpa Et",
    acceptOrder: "Sifarişi Qəbul Et",
    selfDeliveryNote:
      "Özün Çatdırılma (Fermer) — təhvil zamanı tərəzi çəkilərini qeyd edin:",
    closeForm: "Formu Bağla",
    reconcileWeights: "Çəkiləri Təsdiqlə",
    estShort: "Təxm:",
    actualKgPlaceholder: "Faktiki kq",
    rejectedKgPlaceholder: "Qaytarılan kq",
    proofUrlPlaceholder: "Sübut foto URL (istəyə bağlı)",
    submitReconciledWeights: "Dəqiqləşdirilmiş Çəkiləri Göndər",
    scheduledMorningDelivery: "Planlaşdırılan Səhər Çatdırılması:",
    checkoutPrefix: "Sifariş Qrupu #",
    deliverTo: "Çatdırılma ünvanı:",
    deliveryFee: "Çatdırılma haqqı:",
    consolidatedInvoice: "Birləşdirilmiş Qaimə",
    repeating: "Təkrarlanır...",
    repeatOrder: "1 Kliklə Təkrar Sifariş",
    defaultFarm: "Ferma",
    actualLabel: "Faktiki",
    estLabel: "Təxm",
    rejLabel: "Qayt",
    viewScaleProof: "Çatdırılma / tərəzi sübutuna bax",
    finalTotalPrefix: "Yekun Məbləğ (",
    feeLabel: "xidmət +",
    delivLabel: "çatdırılma daxil)",
    disputeNoteLabel: "Mübahisə Qeydi:",
    disputedPrompt:
      "Sifariş mübahisəlidir — məsələ həll olunduqdan sonra yenilənmiş çəkini təsdiqləyin.",
    variancePrompt:
      "Çəki fərqi (> ±10%) və ya qaytarılan məhsul alıcı təsdiqi tələb edir.",
    disputePlaceholder:
      "Mübahisə səbəbi (təsdiqləyirsinizsə istəyə bağlı, məs. 3 kq əzilmiş)",
    approveFinalWeight: "Yekun Çəkini Təsdiqlə",
    disputeDelivery: "Çatdırılmaya Etiraz Et",
    markPaidCod: "Ödənilib (COD)",
    bankTransferPaid: "Bank Köçürməsi Ödənilib",
    weeklyInvoicePaid: "Həftəlik Qaimə Ödənilib",
    revertUnpaid: "Ödənilməmişə Qaytar",
    invoiceEyebrow: "AgroMarket B2B Birləşdirilmiş Hesabat",
    invoiceTitlePrefix: "Qaimə #",
    invoiceScheduled: "Planlaşdırılan Çatdırılma:",
    invoiceIssued: "Tarix:",
    printSavePdf: "Çap et / PDF Saxla",
    billTo: "Alıcı (Restoran)",
    restaurantBuyer: "Restoran Alıcısı",
    taxIdLabel: "VÖEN:",
    addressLabel: "Ünvan:",
    settlementSummary: "Hesablaşma Xülasəsi",
    methodLabel: "Üsul:",
    activeSubOrders: "Aktiv Ferma Alt-Sifarişləri:",
    supplierLabel: "Təchizatçı:",
    verifiedFarm: "Təsdiqlənmiş Ferma",
    voenShort: "VÖEN",
    itemCol: "Məhsul",
    estChargeableCol: "Təxm / Hesablanan kq",
    unitPriceCol: "Vahid Qiymət",
    lineTotalCol: "Sətir Cəmi",
    platformFeeLabel: "Platforma Haqqı:",
    splitDeliveryFeeLabel: "Bölünmüş Çatdırılma Haqqı:",
    subOrderTotalLabel: "Alt-Sifariş Cəmi:",
    consolidatedGrandTotal: "Ümumi Yekun Məbləğ",
  },
  farmer: {
    authRequired: "Fermer Mərkəzi üçün Fermer və ya Admin hesabı tələb olunur.",
    pendingBanner:
      "Fermer hesabınız admin təsdiqini gözləyir. Təsdiqləndikdən sonra restoranlar üçün məhsul elanları paylaşa bilərsiniz.",
    loadError: "Elanlarınızı yükləmək mümkün olmadı.",
    publishError: "Elanı paylaşmaq mümkün olmadı.",
    saveEditError: "Elan dəyişikliklərini saxlamaq mümkün olmadı.",
    updateError: "Elanı yeniləmək mümkün olmadı.",
    stockError: "Stoku yeniləmək mümkün olmadı.",
    deleteError: "Elanı silmək mümkün olmadı.",
    uploadPhotoError: "Məhsul şəklini yükləmək mümkün olmadı.",
    publishTitle: "Yeni Məhsul Elanı Paylaş",
    categoryLabel: "Kateqoriya",
    varietyLabel: "Növ / Sort",
    varietyPlaceholder: "Çəhrayı Zirə",
    titleLabel: "Elan Başlığı *",
    titlePlaceholder: "məs. Zirə Çəhrayı İstixana Pomidoru",
    descriptionLabel: "Təsvir",
    stockLabel: "Stok (kq)",
    minLabel: "Min (kq)",
    baseLabel: "Əsas",
    volumeTiersLabel: "Həcmə Görə Qiymət Pillələri (istəyə bağlı)",
    addTier: "+ Pillə Əlavə Et",
    minKgTierPlaceholder: "Min kq (məs. 50)",
    removeTierTitle: "Pilləni sil",
    gradePlaceholder: "Sort (A)",
    packagingPlaceholder: "10 kq yeşik",
    harvestDateTitle: "Yığım Tarixi",
    organicLabel: "Sertifikatlı / Orqanik məhsul",
    photosLabel:
      "Məhsul Şəkilləri (PNG / JPG / JPEG / WebP → avtomatik WebP formatına çevrilir)",
    convertingUploading: "Şəkil WebP formatına çevrilir və yüklənir...",
    previewAlt: "Məhsul önizləməsi",
    removePhotoTitle: "Şəkli sil",
    publishing: "Paylaşılır...",
    publishButton: "Elanı Paylaş",
    inventoryTitle: "Ferma Anbarınız",
    loadingListings: "Elanlarınız yüklənir...",
    noListings: "Hələ aktiv məhsul elanınız yoxdur.",
    activeBadge: "Aktiv",
    pausedBadge: "Dayandırılıb",
    stockPrefix: "Stok:",
    minPrefix: "Min:",
    basePrefix: "Əsas:",
    tiersPrefix: "Pillələr:",
    addStock25: "+25 kq",
    closeEdit: "Redaktəni Bağla",
    edit: "Redaktə et",
    pause: "Dayandır",
    activate: "Aktivləşdir",
    delete: "Sil",
    editTitleLabel: "Başlıq",
    editPhotosLabel: "Şəkillər (PNG/JPG/JPEG → WebP)",
    convertingShort: "WebP-yə çevrilir və yüklənir...",
    editTiersLabel: "Həcm Qiymət Pillələri",
    minKgPlaceholder: "Min kq",
    saveChanges: "Dəyişiklikləri Saxla",
  },
  logistics: {
    signInPrompt: "Səhər Çatdırılma İdarəetməsinə daxil olmaq üçün giriş edin.",
    accessDenied:
      "Səhər Çatdırılma Logistikası yalnız Admin dispetçerləri və Sürücülər üçündür.",
    loadError: "Logistika məlumatlarını yükləmək mümkün olmadı.",
    selectOrderError: "Çatdırılma reysi yaratmaq üçün ən azı bir təsdiqlənmiş sifariş seçin.",
    createRunError: "Çatdırılma reysi yaratmaq mümkün olmadı.",
    updateStatusError: "Reys statusunu yeniləmək mümkün olmadı.",
    reconcileError: "Çatdırılma çəkilərini dəqiqləşdirmək mümkün olmadı.",
    uploadProofError: "Tərəzi sübut şəklini yükləmək mümkün olmadı.",
    title: "Səhər Toplu Çatdırılma İdarəetməsi",
    subtitle:
      "Fermer tərəfindən təsdiqlənmiş sifarişləri soyuduculu səhər reyslərində birləşdirin və yığım/çatdırılma statusunu yeniləyin.",
    section1Title: "1. Təsdiqlənmiş Sifarişləri Çatdırılma Reysində Birləşdirin",
    loadingConfirmed: "Təsdiqlənmiş sifarişlər yüklənir...",
    noUnassigned: "Hazırda reysə təyin edilməmiş təsdiqlənmiş sifariş yoxdur.",
    defaultFarmer: "Fermer",
    defaultRestaurant: "Restoran",
    orderPrefix: "Sifariş #",
    driverNamePlaceholder: "Sürücünün Adı və Soyadı",
    driverPhonePlaceholder: "Sürücü Telefonu (+99450...)",
    vehicleNotePlaceholder: "Nəqliyyat / Marşrut Qeydi",
    selectedPrefix: "Seçildi:",
    selectedSuffix: "təsdiqlənmiş sifariş",
    dispatching: "Göndərilir...",
    createRunButton: "Səhər Reysi Yarat",
    section2Title: "2. Aktiv və Planlaşdırılan Çatdırılma Reysləri",
    loadingRuns: "Çatdırılma reysləri yüklənir...",
    noRuns: "Hələ heç bir çatdırılma reysi planlaşdırılmayıb.",
    runPrefix: "Reys",
    phoneLabel: "Telefon:",
    nextStatusLabels: {
      Planned: "Ferma Yığımına Başla",
      PickingUp: "Alıcılara Yola Düş",
      InTransit: "Reysi Tamamla",
      Completed: "Tamamlandı",
    },
    pickupLabel: "Götürmə:",
    dropoffLabel: "Təhvil:",
    estShort: "Təxm",
    finalShort: "Yekun",
    closeScaleForm: "Tərəzi Formunu Bağla",
    reconcileWeights: "Çəkiləri Təsdiqlə",
    scaleFormTitle:
      "Qapıda Tərəzi və Keyfiyyət Qeydi (±10% fərq alıcı təsdiqi tələb edir)",
    varShort: "fərq",
    rejShort: "qayt",
    buyerApprovalRequired: "Alıcı təsdiqi tələb olunur",
    actualWeightLabel: "Faktiki Çəki (kq)",
    rejectedWeightLabel: "Qaytarılan (kq)",
    scalePhotoLabel: "Tərəzi Şəkli (Yüklə / URL)",
    pasteUrlPlaceholder: "və ya https://... yapışdırın",
    submitReconciled: "Dəqiqləşdirilmiş Çatdırılmanı Göndər",
  },
  admin: {
    authRequired: "Admin təsdiq paneli üçün Admin rolu tələb olunur.",
    loadError: "İstifadəçiləri yükləmək mümkün olmadı.",
    verifyError: "Təsdiq yeniləməsi uğursuz oldu.",
    title: "Pilot Qeydiyyat və Təsdiqləmə",
    subtitle:
      "Bazar fəaliyyətindən əvvəl pilot fermerləri, restoranları və sürücüləri təsdiqləyin.",
    searchPlaceholder: "Telefon, ad, biznes axtar...",
    allStatuses: "Bütün Statuslar",
    pendingVerification: "Təsdiq Gözləyir",
    verified: "Təsdiqlənib",
    userCol: "İstifadəçi",
    businessCol: "Biznes",
    roleCol: "Rol",
    statusCol: "Status",
    actionsCol: "Əməliyyatlar",
    loadingUsers: "İstifadəçilər yüklənir...",
    noUsers: "Uyğun istifadəçi tapılmadı.",
    noProfile: "Hələ profil yoxdur",
    revoke: "Ləğv et",
    approve: "Təsdiqlə",
    makeDriver: "Sürücü Et",
  },
  discovery: {
    highlightedTitle: "Önə Çıxarılan Fermerlər və Məhsullar",
    highlightedBadge: "Önə çıxarılan",
    topRatedBadge: "Ən Yüksək Reytinqli",
    productsTab: "Məhsullar",
    farmersTab: "Fermerlər",
    filtersToggle: "Filtrlər və Sıralama",
    minRatingLabel: "Min. Reytinq",
    anyRating: "İstənilən reytinq",
    maxDeliveryLabel: "Təxmini Çatdırılma",
    anyDelivery: "İstənilən vaxt",
    upTo12h: "12 saata qədər",
    upTo24h: "24 saata qədər",
    upTo48h: "48 saata qədər",
    minPriceLabel: "Min. qiymət",
    maxPriceLabel: "Maks. qiymət",
    sortLabel: "Sıralama",
    sortRecommended: "Tövsiyə olunan",
    sortRating: "Ən yüksək reytinq",
    sortDelivery: "Ən sürətli çatdırılma",
    sortPriceAsc: "Qiymət: Ucuzdan bahaya",
    sortPriceDesc: "Qiymət: Bahadan ucuza",
    sortNewest: "Ən yenilər",
    inStockOnly: "Yalnız stokda olanlar",
    highlightedOnly: "Yalnız önə çıxarılanlar",
    fulfillmentAny: "İstənilən çatdırılma",
    resetFilters: "Filtrləri sıfırla",
    filteringByFarmer: "Seçilmiş fermerin məhsulları:",
    clearFarmerFilter: "Bütün fermerləri göstər",
    viewProducts: "Məhsullara bax",
    viewReviews: "Rəylər",
    noFarmers: "Bu filtrlərə uyğun fermer tapılmadı.",
    activeListingsSuffix: "aktiv elan",
    approxDeliveryPrefix: "~",
    hoursUnit: "s",
  },
  ratings: {
    rateFarmerButton: "Fermeri Qiymətləndir",
    ratedBadge: "Qiymətləndirilib",
    modalTitle: "Fermeri Qiymətləndir",
    reviewsModalTitle: "Fermer Reytinqi və Rəylər",
    qualityLabel: "Məhsul Keyfiyyəti və Təzəlik",
    accuracyLabel: "Çəki və Sort Dəqiqliyi",
    packagingLabel: "Qablaşdırma və Daşınma",
    deliveryLabel: "Çatdırılma Vaxtında Olması",
    communicationLabel: "Ünsiyyət və Etibarlılıq",
    valueLabel: "Qiymət / Keyfiyyət Nisbəti",
    commentPlaceholder: "Məhsulun təzəliyi, qablaşdırma və ya çatdırılma barədə fikriniz (istəyə bağlı)...",
    submitRating: "Qiymətləndirməni Göndər",
    submitting: "Göndərilir...",
    ratingSubmitted: "Qiymətləndirmə göndərildi.",
    flaggedNotice: "Göndərildi — dərc edilməzdən əvvəl anti-frod yoxlamasından keçəcək.",
    noReviewsYet: "Hələ təsdiqlənmiş rəy yoxdur.",
    farmerReplyLabel: "Fermerin cavabı:",
    replyPlaceholder: "Alıcı rəyinə ictimai cavab yazın...",
    sendReply: "Cavab Göndər",
    reviewsCountSuffix: "rəy",
    verifiedBuyerFallback: "Təsdiqlənmiş Alıcı",
    buyerFallback: "Alıcı",
    loadReviewsError: "Rəylər yüklənə bilmədi.",
    submitError: "Qiymətləndirmə göndərilə bilmədi.",
    replyError: "Cavab göndərilə bilmədi.",
  },
  stock: {
    lowStockBadge: "Az Stok",
    autoPausedBadge: "Avto-Dayandırılıb",
    outOfStockBadge: "Stokda Yoxdur",
    lowStockThresholdLabel: "Az stok xəbərdarlığı (kq)",
    lowStockThresholdPlaceholder: "Avto (2× min)",
    dailyAutoRestockLabel: "Gündəlik avto-yenilənmə (kq)",
    dailyAutoRestockPlaceholder: "İstəyə bağlı",
    autoPauseLabel: "Stok < min. sifariş olduqda avto-dayandır",
    stockHistoryButton: "Stok Tarixçəsi",
    closeHistoryButton: "Tarixçəni Gizlət",
    noMovements: "Hələ stok hərəkəti qeydə alınmayıb.",
    approxDeliveryMinLabel: "Təxmini Çatdırılma Min (saat)",
    approxDeliveryMaxLabel: "Təxmini Çatdırılma Maks (saat)",
  },
  trust: {
    usersTab: "İstifadəçilər və Önə Çıxarılanlar",
    fraudTab: "Frod Xəbərdarlıqları",
    reviewsTab: "Rəy Moderasiyası",
    highlightBtn: "Önə Çıxar",
    unhighlightBtn: "Ləğv Et",
    suspendBtn: "Dayandır",
    unsuspendBtn: "Aktiv Et",
    suspendedBadge: "Dayandırılıb",
    trustScoreLabel: "Etibar",
    noAlerts: "Frod xəbərdarlığı tapılmadı.",
    resolveBtn: "Həll Et",
    dismissBtn: "Rədd Et",
    publishReviewBtn: "Dərc Et",
    hideReviewBtn: "Gizlət",
    noReviewsToModerate: "Moderasiya gözləyən rəy yoxdur.",
    allSeverities: "Bütün Səviyyələr",
    moderateError: "Rəy moderasiyası yenilənə bilmədi.",
  },
};

const TRANSLATIONS: Record<LanguageCode, Translations> = { en, az };

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: Translations;
  dateLocale: string | undefined;
  translateCategory: (category: string) => string;
  translateRole: (role: UserRole) => string;
  translateOrderStatus: (status: OrderStatus) => string;
  translateRunStatus: (status: DeliveryRunStatus) => string;
  translateFulfillmentType: (type: FulfillmentType) => string;
  translatePaymentMethod: (method: PaymentMethod) => string;
  translatePaymentStatus: (status: PaymentStatus) => string;
  translateProductTitle: (title: string) => string;
  translateProductDescription: (title: string, description: string | null) => string | null;
  translateFarmName: (name: string | null | undefined) => string;
  translateRegion: (region: string | null | undefined) => string;
  translateHighlightBadge: (badge: string | null | undefined) => string;
  translateGrade: (grade: string | null | undefined) => string;
  translatePackaging: (packaging: string | null | undefined) => string;
  translateStockMovementType: (type: StockMovementType) => string;
  translateAlertStatus: (status: FraudAlertStatus) => string;
  translateAlertSeverity: (severity: FraudAlertSeverity) => string;
  translateAlertCategory: (category: FraudAlertCategory) => string;
  translateModerationStatus: (status: ReviewModerationStatus) => string;
  translateReviewComment: (comment: string | null | undefined) => string | null;
  translateModerationNote: (note: string | null | undefined) => string | null;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(
    subscribeLanguage,
    readLanguageSnapshot,
    () => "en" as LanguageCode
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code: LanguageCode) => {
    writeLanguageSnapshot(code);
  }, []);

  const t = TRANSLATIONS[lang];
  const dateLocale = lang === "az" ? "az-AZ" : undefined;

  const translateCategory = useCallback(
    (category: string) => {
      if (!category) return t.categories.all;
      return (t.categories as Record<string, string>)[category] ?? category;
    },
    [t]
  );

  const translateRole = useCallback(
    (role: UserRole) => t.roles[role] ?? role,
    [t]
  );

  const translateOrderStatus = useCallback(
    (status: OrderStatus) => t.orderStatuses[status] ?? status,
    [t]
  );

  const translateRunStatus = useCallback(
    (status: DeliveryRunStatus) => t.runStatuses[status] ?? status,
    [t]
  );

  const translateFulfillmentType = useCallback(
    (type: FulfillmentType) => t.fulfillmentTypes[type] ?? type,
    [t]
  );

  const translatePaymentMethod = useCallback(
    (method: PaymentMethod) => t.paymentMethods[method] ?? method,
    [t]
  );

  const translatePaymentStatus = useCallback(
    (status: PaymentStatus) => t.paymentStatuses[status] ?? status,
    [t]
  );

  const translateProductTitle = useCallback(
    (title: string) => localizeProductTitle(title, lang),
    [lang]
  );

  const translateProductDescription = useCallback(
    (title: string, description: string | null) =>
      localizeProductDescription(title, description, lang),
    [lang]
  );

  const translateFarmName = useCallback(
    (name: string | null | undefined) => localizeFarmName(name, lang),
    [lang]
  );

  const translateRegion = useCallback(
    (region: string | null | undefined) => localizeRegion(region, lang),
    [lang]
  );

  const translateHighlightBadge = useCallback(
    (badge: string | null | undefined) => localizeHighlightBadge(badge, lang),
    [lang]
  );

  const translateGrade = useCallback(
    (grade: string | null | undefined) => localizeGrade(grade, lang),
    [lang]
  );

  const translatePackaging = useCallback(
    (packaging: string | null | undefined) => localizePackaging(packaging, lang),
    [lang]
  );

  const translateStockMovementType = useCallback(
    (type: StockMovementType) => localizeStockMovementType(type, lang),
    [lang]
  );

  const translateAlertStatus = useCallback(
    (status: FraudAlertStatus) => localizeAlertStatus(status, lang),
    [lang]
  );

  const translateAlertSeverity = useCallback(
    (severity: FraudAlertSeverity) => localizeAlertSeverity(severity, lang),
    [lang]
  );

  const translateAlertCategory = useCallback(
    (category: FraudAlertCategory) => localizeAlertCategory(category, lang),
    [lang]
  );

  const translateModerationStatus = useCallback(
    (status: ReviewModerationStatus) => localizeModerationStatus(status, lang),
    [lang]
  );

  const translateReviewComment = useCallback(
    (comment: string | null | undefined) => localizeReviewComment(comment, lang),
    [lang]
  );

  const translateModerationNote = useCallback(
    (note: string | null | undefined) => localizeModerationNote(note, lang),
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t,
        dateLocale,
        translateCategory,
        translateRole,
        translateOrderStatus,
        translateRunStatus,
        translateFulfillmentType,
        translatePaymentMethod,
        translatePaymentStatus,
        translateProductTitle,
        translateProductDescription,
        translateFarmName,
        translateRegion,
        translateHighlightBadge,
        translateGrade,
        translatePackaging,
        translateStockMovementType,
        translateAlertStatus,
        translateAlertSeverity,
        translateAlertCategory,
        translateModerationStatus,
        translateReviewComment,
        translateModerationNote,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
