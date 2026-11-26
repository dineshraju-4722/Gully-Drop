export type Role = 'BUYER' | 'SELLER' | 'COMMUTER' | 'ADMIN';
export type KycStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED';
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

export interface ProductDto {
  id: number;
  sellerId: number;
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
  createdAt: string;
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
