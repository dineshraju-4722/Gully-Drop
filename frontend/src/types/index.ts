export type Role = 'BUYER' | 'SELLER' | 'COMMUTER' | 'ADMIN';
export type KycStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type PackageTier = 'BACKPACK' | 'TWO_WHEELER_FOOTBOARD' | 'CAR_TRUNK';
export type TripStatus = 'OPEN' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type OrderStatus = 'CREATED' | 'MATCHED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED';
export type TransactionType = 'TOP_UP' | 'ESCROW_LOCK' | 'SELLER_PAYOUT' | 'COMMUTER_PAYOUT' | 'REFUND';

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  roles: Role[];
  kycStatus: KycStatus;
  kycDocUrl?: string;
  trustScore: number;
  completedTripsCount: number;
  isSuspended?: boolean;
  suspensionReason?: string;
  kycRejectionReason?: string;
  phone?: string;
  avatarUrl?: string;
  bio?: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  user: UserDto;
}

export interface WalletDto {
  id: number;
  userId: number;
  availableBalance: number;
  lockedEscrowBalance: number;
  totalBalance: number;
}

export interface WalletLedgerDto {
  id: number;
  walletId: number;
  orderId?: number;
  amount: number;
  transactionType: TransactionType;
  referenceNote?: string;
  createdAt: string;
}

export type ReviewType = 'PRODUCT' | 'SELLER' | 'DELIVERY';
export type TicketStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';

export interface ProductDto {
  id: number;
  sellerId: number;
  sellerName?: string;
  title: string;
  description: string;
  price: number;
  category: string;
  packageTier: PackageTier;
  maxTransitMinutes: number;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupAddress: string;
  isAvailable: boolean;
  stockQuantity?: number;
  lowStockThreshold?: number;
  lowStock?: boolean;
  imageUrl?: string;
  galleryUrls?: string[];
  averageRating?: number;
  reviewCount?: number;
  moderationStatus?: string;
  moderationNote?: string;
  createdAt: string;
}

export interface StorefrontDto {
  sellerId: number;
  sellerName: string;
  kycStatus: KycStatus;
  trustScore: number;
  completedTripsCount: number;
  productCount: number;
  averageSellerRating: number;
  sellerReviewCount: number;
  pickupAddress?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  tagline?: string;
  description?: string;
  primaryCategory?: string;
  logoUrl?: string;
  bannerUrl?: string;
  openingHours?: string;
  isOpen?: boolean;
  onHoliday?: boolean;
  holidayNote?: string;
  products: ProductDto[];
}

export interface SellerStoreDto {
  id: number;
  sellerId: number;
  storeName: string;
  tagline?: string;
  description?: string;
  primaryCategory?: string;
  logoUrl?: string;
  bannerUrl?: string;
  addressLine: string;
  latitude: number;
  longitude: number;
  openingHours: string;
  isOpen: boolean;
  onHoliday: boolean;
  holidayNote?: string;
  updatedAt?: string;
}

export interface SellerAnalyticsDto {
  sellerId: number;
  totalProducts: number;
  activeProducts: number;
  lowStockCount: number;
  totalOrders: number;
  pendingPickupOrders: number;
  completedOrders: number;
  realizedRevenue: number;
  pendingEscrowRevenue: number;
  availableWalletBalance: number;
  ordersByStatus: Record<string, number>;
  topProducts: {
    productId: number;
    title: string;
    unitsSold: number;
    grossRevenue: number;
  }[];
  lowStockProducts: ProductDto[];
}

export interface CommuterVehicleDto {
  id: number;
  vehicleType: 'WALK_TRANSIT' | 'BICYCLE' | 'TWO_WHEELER' | 'CAR';
  modelName: string;
  registrationNumber?: string;
  capacityTier: PackageTier;
  color?: string;
  isPrimary: boolean;
  updatedAt?: string;
}

export interface SavedRouteDto {
  id: number;
  routeName: string;
  originLabel: string;
  originLatitude: number;
  originLongitude: number;
  destinationLabel: string;
  destinationLatitude: number;
  destinationLongitude: number;
  preferredDepartureTime: string;
  daysOfWeek: string;
  maxDetourMinutes: number;
  capacityTier: PackageTier;
  isActive: boolean;
  updatedAt?: string;
}

export interface DeliveryIssueDto {
  id: number;
  orderId: number;
  reporterId: number;
  reporterName: string;
  issueType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  notes: string;
  status: string;
  createdAt: string;
}

export interface CommuterAnalyticsDto {
  commuterId: number;
  activeTripsCount: number;
  activeDeliveriesCount: number;
  completedDeliveriesCount: number;
  totalEarnedBounty: number;
  pendingEscrowBounty: number;
  availableWalletBalance: number;
  trustStatus?: TrustStatusDto | null;
  recentCompletedDeliveries: OrderDto[];
}

export interface AdminAuditLogDto {
  id: number;
  adminId: number;
  adminName: string;
  actionType: string;
  targetEntity: string;
  targetId?: number;
  details: string;
  createdAt: string;
}

export interface AdminAnalyticsDto {
  totalUsers: number;
  suspendedUsers: number;
  pendingKycCount: number;
  totalProducts: number;
  flaggedProducts: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalAvailableBalances: number;
  totalLockedEscrow: number;
  totalSettledOrderVolume: number;
  openDisputesCount: number;
  openTicketsCount: number;
  ordersByStatus: Record<string, number>;
  recentAuditLogs: AdminAuditLogDto[];
}

export interface AdminDisputeDto {
  id: number;
  orderId: number;
  productTitle: string;
  openedById: number;
  openedByName: string;
  reason: string;
  description: string;
  status: string;
  resolutionNote?: string;
  resolvedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettingDto {
  settingKey: string;
  settingValue: string;
  description?: string;
  updatedAt: string;
}

export interface NotificationDto {
  id: number;
  type: string;
  title: string;
  message: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferenceDto {
  orderUpdates: boolean;
  escrowAlerts: boolean;
  marketingUpdates: boolean;
}

export interface OrderDto {
  id: number;
  buyerId: number;
  buyerName?: string;
  sellerId: number;
  sellerName?: string;
  commuterId?: number;
  commuterName?: string;
  tripId?: number;
  productId: number;
  productTitle?: string;
  packageTier?: PackageTier;
  dropLatitude: number;
  dropLongitude: number;
  dropAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  pickupAddress?: string;
  itemAmount: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  pickupPhotoUrl?: string;
  deliveryPhotoUrl?: string;
  quantity?: number;
  orderGroupId?: string;
  cancellationReason?: string;
  refundRequested?: boolean;
  refundReason?: string;
  sellerPrepConfirmed?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TripDto {
  id: number;
  commuterId: number;
  commuterName?: string;
  originLatitude: number;
  originLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
  departureTime: string;
  maxDetourMinutes: number;
  availableCapacityTier: PackageTier;
  status: TripStatus;
  createdAt: string;
}

export interface MatchedOrderDto {
  order: OrderDto;
  pickupDistanceMeters: number;
  dropDistanceMeters: number;
  estimatedDetourMinutes: number;
  detourAcceptable: boolean;
}

export interface GpsLocationDto {
  commuterId: number;
  orderId?: number;
  latitude: number;
  longitude: number;
  heading?: number;
  speed?: number;
  accuracy?: number;
  timestamp?: string;
}

export interface ChatMessageDto {
  id: number;
  orderId: number;
  senderId: number;
  senderName: string;
  messageText: string;
  createdAt: string;
}

export interface TrustStatusDto {
  userId: number;
  trustScore: number;
  completedTripsCount: number;
  kycStatus?: KycStatus;
  canAcceptOrders: boolean;
  maxAllowedOrderAmount?: number | null;
  badgeLevel: string;
  unrestricted?: boolean;
  restrictionReason?: string | null;
}

export interface OtpDisplayResponse {
  orderId: number;
  otp: string;
  description: string;
}

export interface CartItemDto {
  id: number;
  productId: number;
  title: string;
  category: string;
  packageTier: PackageTier;
  sellerId: number;
  sellerName: string;
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stockQuantity?: number;
  isAvailable: boolean;
  imageUrl?: string;
}

export interface CartSellerGroupDto {
  sellerId: number;
  sellerName: string;
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  items: CartItemDto[];
  subtotal: number;
  suggestedDeliveryFee: number;
  estimatedTransitMinutes?: number | null;
  routingSource?: string;
  requiredTier: PackageTier;
}

export interface CartSummaryDto {
  items: CartItemDto[];
  sellerGroups: CartSellerGroupDto[];
  totalItemCount: number;
  totalItemAmount: number;
  warnings: string[];
}

export interface CheckoutPreviewDto {
  dropAddress: string;
  dropLatitude: number;
  dropLongitude: number;
  sellerGroups: CartSellerGroupDto[];
  totalItemAmount: number;
  totalDeliveryFee: number;
  grandTotal: number;
  walletAvailableBalance: number;
  sufficientBalance: boolean;
  canCheckout: boolean;
  warnings: string[];
}

export interface CheckoutResultDto {
  orderGroupId: string;
  orders: OrderDto[];
  totalItemAmount: number;
  totalDeliveryFee: number;
  totalPaid: number;
  remainingWalletBalance: number;
}

export interface WishlistItemDto {
  id: number;
  product: ProductDto;
  isFavourite: boolean;
  createdAt: string;
}

export interface SavedAddressDto {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  landmark?: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  updatedAt?: string;
}

export interface ReviewDto {
  id: number;
  orderId: number;
  reviewerId: number;
  reviewerName: string;
  reviewType: ReviewType;
  productId?: number;
  productTitle?: string;
  targetUserId?: number;
  targetUserName?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface OrderReceiptDto {
  receiptNumber: string;
  orderId: number;
  orderGroupId?: string;
  status: OrderStatus;
  buyerName: string;
  sellerName: string;
  commuterName: string;
  productTitle: string;
  quantity: number;
  itemAmount: number;
  deliveryFee: number;
  totalAmount: number;
  pickupAddress: string;
  dropAddress: string;
  createdAt: string;
  updatedAt: string;
  cancellationReason?: string;
  refundRequested: boolean;
  refundReason?: string;
  ledgerEntries: WalletLedgerDto[];
}

export interface SupportTicketDto {
  id: number;
  userId: number;
  userName: string;
  orderId?: number;
  category: string;
  subject: string;
  description: string;
  status: TicketStatus;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}
