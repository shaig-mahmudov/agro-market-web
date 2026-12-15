export type UserRole = "Farmer" | "Restaurant" | "Driver" | "Admin";

export interface UserSummary {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: UserRole;
  isVerified: boolean;
  telegramChatId: number | null;
}

export interface BusinessProfile {
  businessName: string;
  region: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  preferredDeliveryWindow: string | null;
  taxId: string | null;
  approxDeliveryHoursMin?: number | null;
  approxDeliveryHoursMax?: number | null;
  supportedFulfillmentTypes?: string[] | null;
  averageRating?: number;
  reviewCount?: number;
  isHighlighted?: boolean;
  highlightBadge?: string | null;
}

export interface ProfileResponse extends UserSummary {
  businessProfile: BusinessProfile | null;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  isNewUser?: boolean;
  user: UserSummary;
}

export interface SendOtpResponse {
  phoneNumber: string;
  expiresAt: string;
  devOtpCode: string | null;
}

export interface TelegramDeepLinkResponse {
  token: string;
  deepLinkUrl: string;
  expiresAt: string;
}

export interface AdminUserItem {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: UserRole;
  isVerified: boolean;
  telegramChatId: number | null;
  createdAt: string;
  businessName: string | null;
  region: string | null;
  isSuspended?: boolean;
  suspendedReason?: string | null;
  trustScore?: number;
  isHighlighted?: boolean;
  highlightBadge?: string | null;
  highlightPriority?: number;
  averageRating?: number;
  reviewCount?: number;
}

export interface PriceTier {
  id?: string;
  minQuantityKg: number;
  pricePerKg: number;
}

export interface ProductMetadata {
  variety: string | null;
  harvestDate: string | null;
  grade: string | null;
  packaging: string | null;
  isOrganic: boolean;
}

export type StockStatus = "InStock" | "LowStock" | "OutOfStock" | "AutoPaused";

export type StockMovementType =
  | "CheckoutReserve"
  | "OrderRejectRestore"
  | "OrderExpiryRestore"
  | "DeliveryVarianceAdjust"
  | "ManualAdjustment"
  | "AutoPause"
  | "AutoReactivate"
  | "ScheduledRestock";

export interface StockMovement {
  id: string;
  productId: string;
  orderId: string | null;
  movementType: StockMovementType;
  deltaKg: number;
  balanceBeforeKg: number;
  balanceAfterKg: number;
  reason: string | null;
  createdAt: string;
}

export interface FarmerSummary {
  id: string;
  fullName: string;
  businessName: string | null;
  region: string | null;
  averageRating?: number;
  reviewCount?: number;
  approxDeliveryHoursMin?: number | null;
  approxDeliveryHoursMax?: number | null;
  isHighlighted?: boolean;
  highlightBadge?: string | null;
  isTopRated?: boolean;
}

export interface Product {
  id: string;
  farmerId: string;
  category: string;
  title: string;
  description: string | null;
  availableStockKg: number;
  minOrderKg: number;
  basePricePerKg: number;
  metadata: ProductMetadata;
  imageUrls: string[];
  isActive: boolean;
  updatedAt: string;
  rowVersion: number;
  priceTiers: PriceTier[];
  farmer: FarmerSummary | null;
  stockStatus?: StockStatus;
  lowStockThresholdKg?: number | null;
  autoPauseWhenOutOfStock?: boolean;
  isAutoPaused?: boolean;
  dailyAutoRestockKg?: number | null;
  isHighlighted?: boolean;
}

export type ReviewModerationStatus = "Published" | "Flagged" | "Hidden";

export interface OrderReviewSummary {
  id: string;
  overallRating: number;
  qualityRating: number;
  accuracyRating: number;
  packagingRating: number;
  deliveryRating: number;
  communicationRating: number;
  valueRating: number;
  comment: string | null;
  farmerReply: string | null;
  moderationStatus: ReviewModerationStatus;
  createdAt: string;
}

export interface FarmerReview {
  id: string;
  orderId: string;
  farmerId: string;
  restaurantId: string;
  restaurantName: string | null;
  qualityRating: number;
  accuracyRating: number;
  packagingRating: number;
  deliveryRating: number;
  communicationRating: number;
  valueRating: number;
  overallRating: number;
  comment: string | null;
  photoUrls: string[];
  farmerReply: string | null;
  farmerRepliedAt: string | null;
  moderationStatus: ReviewModerationStatus;
  moderationNote: string | null;
  createdAt: string;
}

export interface FarmerRatingSummary {
  farmerId: string;
  averageRating: number;
  reviewCount: number;
  avgQualityRating: number;
  avgAccuracyRating: number;
  avgPackagingRating: number;
  avgDeliveryRating: number;
  avgCommunicationRating: number;
  avgValueRating: number;
  starDistribution: Record<string, number>;
  isTopRated: boolean;
}

export interface FarmerReviewsPage {
  summary: FarmerRatingSummary;
  reviews: PagedResult<FarmerReview>;
}

export interface FarmerDirectoryItem {
  id: string;
  fullName: string;
  businessName: string | null;
  region: string | null;
  preferredDeliveryWindow: string | null;
  approxDeliveryHoursMin: number | null;
  approxDeliveryHoursMax: number | null;
  supportedFulfillmentTypes: string[];
  averageRating: number;
  reviewCount: number;
  avgQualityRating: number;
  avgAccuracyRating: number;
  avgPackagingRating: number;
  avgDeliveryRating: number;
  avgCommunicationRating: number;
  avgValueRating: number;
  isHighlighted: boolean;
  highlightBadge: string | null;
  highlightPriority: number;
  isTopRated: boolean;
  activeProductCount: number;
  categories: string[];
  hasOrganicProducts: boolean;
}

export interface HighlightedFarmer {
  farmer: FarmerDirectoryItem;
  topProducts: Product[];
}

export type FraudAlertCategory = "Auth" | "Order" | "Review" | "Inventory" | "Delivery" | "Profile";
export type FraudAlertSeverity = "Low" | "Medium" | "High" | "Critical";
export type FraudAlertStatus = "Open" | "Investigating" | "Resolved" | "Dismissed";

export interface FraudAlert {
  id: string;
  ruleCode: string;
  category: FraudAlertCategory;
  severity: FraudAlertSeverity;
  subjectUserId: string | null;
  subjectUserName: string | null;
  subjectUserPhone: string | null;
  relatedOrderId: string | null;
  relatedProductId: string | null;
  relatedReviewId: string | null;
  summary: string;
  metadataJson: string | null;
  status: FraudAlertStatus;
  resolvedByUserId: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface MediaUploadResult {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
  url: string;
}

export type FulfillmentType = "PlatformCourier" | "FarmerDelivery" | "BuyerPickup";
export type PaymentMethod = "CashOnDelivery" | "BankTransfer" | "WeeklyInvoice";
export type PaymentStatus = "Unpaid" | "Paid" | "Disputed";
export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "PickedUp"
  | "InTransit"
  | "DeliveredPendingApproval"
  | "Delivered"
  | "Disputed"
  | "Cancelled";

export interface OrderItem {
  id: string;
  productId: string;
  productTitleSnapshot: string;
  unitPriceApplied: number;
  estimatedWeightKg: number;
  actualDeliveredWeightKg: number | null;
  rejectedWeightKg: number | null;
  proofPhotoUrl: string | null;
}

export interface Order {
  id: string;
  checkoutGroupId: string;
  restaurantId: string;
  farmerId: string;
  farmerName: string | null;
  farmerTaxId: string | null;
  restaurantName: string | null;
  restaurantTaxId: string | null;
  deliveryRunId: string | null;
  fulfillmentType: FulfillmentType;
  status: OrderStatus;
  estimatedTotalAmount: number;
  platformFeeAmount: number;
  deliveryFeeAmount: number;
  finalTotalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  disputeNote: string | null;
  expiresAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items: OrderItem[];
  hasRating?: boolean;
  canRate?: boolean;
  review?: OrderReviewSummary | null;
}

export interface CheckoutGroup {
  id: string;
  restaurantId: string;
  restaurantName: string | null;
  restaurantTaxId: string | null;
  deliveryAddress: string;
  scheduledDeliveryDate: string;
  cutoffAt: string;
  totalDeliveryFee: number;
  createdAt: string;
  orders: Order[];
}

export type DeliveryRunStatus = "Planned" | "PickingUp" | "InTransit" | "Completed";

export interface DeliveryRunOrderSummary {
  id: string;
  checkoutGroupId: string;
  status: OrderStatus;
  fulfillmentType: FulfillmentType;
  farmerName: string | null;
  farmerAddress: string | null;
  restaurantName: string | null;
  deliveryAddress: string | null;
  estimatedTotalAmount: number;
  finalTotalAmount: number;
  totalEstimatedWeightKg: number;
  items: OrderItem[];
}

export interface DeliveryRun {
  id: string;
  driverName: string;
  driverPhone: string;
  vehicleNote: string | null;
  runDate: string;
  status: DeliveryRunStatus;
  createdAt: string;
  orders: DeliveryRunOrderSummary[];
}

export type BuyerType = "Restaurant" | "Market" | "Wholesaler" | "Individual" | "Other";
export type BuyerRequestStatus = "Open" | "Fulfilled" | "Cancelled" | "Expired";
export type BuyerRequestOfferStatus = "Pending" | "Accepted" | "Rejected" | "Withdrawn";

export interface BuyerRequestBuyerSummary {
  id: string;
  fullName: string;
  businessName: string | null;
  region: string | null;
  isVerified: boolean;
  phoneNumber: string | null;
}

export interface BuyerRequestOffer {
  id: string;
  buyerRequestId: string;
  farmerId: string;
  farmerName: string;
  farmerBusinessName: string | null;
  farmerRegion: string | null;
  farmerPhoneNumber: string | null;
  farmerAverageRating: number;
  farmerReviewCount: number;
  farmerIsVerified: boolean;
  offeredPricePerKg: number;
  availableQuantityKg: number;
  proposedDeliveryDate: string;
  message: string | null;
  status: BuyerRequestOfferStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerRequest {
  id: string;
  buyerId: string;
  buyerType: BuyerType;
  category: string;
  productName: string;
  quantityKg: number;
  neededByDate: string;
  region: string;
  deliveryAddress: string | null;
  targetMaxPricePerKg: number | null;
  fulfillmentType: FulfillmentType;
  isOrganicPreferred: boolean;
  contactPhone: string | null;
  notes: string | null;
  status: BuyerRequestStatus;
  acceptedOfferId: string | null;
  offerCount: number;
  lowestOfferPricePerKg: number | null;
  createdAt: string;
  updatedAt: string;
  buyer: BuyerRequestBuyerSummary;
  myOffer: BuyerRequestOffer | null;
  offers: BuyerRequestOffer[];
}

export interface FarmerSentOfferItem {
  offer: BuyerRequestOffer;
  request: BuyerRequest;
}

export interface BootstrapAccountInfo {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: UserRole;
  isVerified: boolean;
  businessName: string;
  region: string;
  address: string;
}

export interface BootstrapAccountsResponse {
  demoOtpEnabled: boolean;
  demoOtpCode: string | null;
  accounts: BootstrapAccountInfo[];
}

export interface AdminOverview {
  totalUsers: number;
  verifiedUsers: number;
  pendingUsers: number;
  suspendedUsers: number;
  farmersCount: number;
  restaurantsCount: number;
  driversCount: number;
  activeProductsCount: number;
  lowStockProductsCount: number;
  autoPausedProductsCount: number;
  highlightedProductsCount: number;
  totalOrdersCount: number;
  pendingOrdersCount: number;
  confirmedOrdersCount: number;
  inTransitOrdersCount: number;
  pendingApprovalOrdersCount: number;
  deliveredOrdersCount: number;
  disputedOrdersCount: number;
  cancelledOrdersCount: number;
  totalGmvUsd: number;
  totalPlatformFeesUsd: number;
  paidAmountUsd: number;
  unpaidAmountUsd: number;
  activeDeliveryRunsCount: number;
  openFraudAlertsCount: number;
  flaggedReviewsCount: number;
  openBuyerRequestsCount: number;
}

export interface AuditLogItem {
  id: string;
  actorUserId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  ipAddress: string | null;
  detailsJson: string | null;
  createdAt: string;
}


