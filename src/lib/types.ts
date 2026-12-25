export type Role = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";
export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus = "pending" | "active" | "sold" | "rejected";
export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";
export type TransactionStatus = "pending" | "paid" | "failed" | "refunded";

export interface FieldError {
  field: string;
  message: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  listingCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SellerSummary {
  id: string;
  name: string;
  image: string | null;
  businessName: string;
  businessDescription: string;
  address: string;
  memberSince?: string;
}

export interface AdminSellerSummary {
  id: string;
  name: string;
  email: string;
  businessName: string;
  image: string | null;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  category: { id: string; name: string; slug: string } | null;
  condition: ListingCondition;
  location: string;
  sellerId: string;
  seller: SellerSummary | AdminSellerSummary | null;
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  isReserved: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  reservedByOrderId?: string | null;
  reservedUntil?: string | null;
  rejectionReason?: string;
  sellerEmail?: string;
}

export interface ListingDetail extends Listing {
  sellerRating: { average: number; count: number };
  related: Listing[];
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  note?: string;
}

export interface OrderReview {
  id: string;
  rating: number;
  comment: string;
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: ShippingAddress;
  listingSnapshot: { title: string; image: string; condition: ListingCondition; location: string };
  buyerSnapshot: { name: string; email: string; phone?: string };
  sellerSnapshot: { name: string; businessName?: string };
  buyer: { id: string; name: string; email: string; image: string | null };
  seller: { id: string; name: string; businessName: string; image: string | null };
  reservedUntil: string | null;
  isReservationActive: boolean;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  review: OrderReview | null;
  canReview: boolean;
  payment?: {
    id: string;
    transactionId: string;
    amount: number;
    method: string;
    status: TransactionStatus;
    createdAt: string;
  } | null;
  payments?: AdminPayment[];
  refundedAt?: string | null;
}

export interface AdminPayment {
  id: string;
  transactionId: string;
  providerSessionId: string | null;
  providerPaymentIntentId: string | null;
  amount: number;
  currency: string;
  method: string;
  status: TransactionStatus;
  gatewayResponse: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRow {
  id: string;
  transactionId: string;
  orderId: string;
  amount: number;
  currency: string;
  method: string;
  status: TransactionStatus;
  providerSessionId: string | null;
  createdAt: string;
  updatedAt: string;
  orderStatus: OrderStatus | null;
  orderPaymentStatus: PaymentStatus | null;
  listingTitle: string;
  buyer: { id: string; name: string; email: string };
  seller: { id: string; name: string };
}

export interface TransactionSummary {
  paidVolume: number;
  paidCount: number;
  refundedVolume: number;
  refundedCount: number;
  pendingCount: number;
  failedCount: number;
}

export interface MyReview {
  id: string;
  orderId: string;
  listingId: string;
  sellerId: string;
  rating: number;
  comment: string;
  createdAt: string;
  listing: { id: string; title: string; image: string; condition?: ListingCondition; location?: string };
  seller: { id: string; name: string; businessName: string; image: string | null };
}

export interface AdminReview {
  id: string;
  orderId: string;
  listingId: string;
  rating: number;
  comment: string;
  createdAt: string;
  listingTitle: string;
  reviewer: { id: string; name: string; email: string };
  seller: { id: string; name: string; email: string };
}

export interface Testimonial {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer: { name: string; image: string | null; location: string };
  listingTitle: string;
}

export interface AppNotification {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface SellerApplication {
  id: string;
  userId: string;
  businessName: string;
  businessDescription: string;
  status: "pending" | "approved" | "rejected";
  reviewNote: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  hasDocument?: boolean;
  documentUrl?: string;
  applicant?: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: Role;
    sellerStatus: SellerStatus | null;
    isBanned: boolean;
    createdAt: string;
  } | null;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string;
  address: string;
  role: Role;
  sellerStatus: SellerStatus | null;
  isBanned: boolean;
  businessName?: string;
  businessDescription?: string;
  orderCount?: number;
  totalSpent?: number;
  listingCount?: number;
  activeListings?: number;
  pendingListings?: number;
  soldListings?: number;
  ordersCount?: number;
  salesCount?: number;
  revenue?: number;
  createdAt: string;
}

export interface TrendPoint {
  month: string;
  [key: string]: string | number;
}

export interface UserDashboard {
  stats: {
    totalOrders: number;
    totalSpent: number;
    activeOrders: number;
    deliveredOrders: number;
    refundedTotal: number;
    wishlistCount: number;
  };
  monthlySpending: TrendPoint[];
  recentOrders: Order[];
  recentReviews: Array<{
    id: string;
    orderId: string;
    rating: number;
    comment: string;
    createdAt: string;
    listingTitle: string;
    listingImage: string;
  }>;
}

export interface SellerDashboard {
  stats: {
    totalListings: number;
    active: number;
    pending: number;
    sold: number;
    rejected: number;
    totalOrders: number;
    revenue: number;
    pendingShipments: number;
    deliveredOrders: number;
  };
  listingStatus: Array<{ status: string; count: number }>;
  monthlyRevenue: TrendPoint[];
  recentOrders: Order[];
}

export interface AdminDashboard {
  stats: {
    totalUsers: number;
    totalSellers: number;
    approvedSellers: number;
    pendingSellers: number;
    bannedUsers: number;
    totalOrders: number;
    paidOrders: number;
    totalRevenue: number;
    refundedTotal: number;
    totalListings: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    pendingApplications: number;
  };
  listingStatus: Array<{ status: string; count: number }>;
  applicationCounts: { pending: number; approved: number; rejected: number };
  monthly: {
    listings: TrendPoint[];
    orders: TrendPoint[];
    applications: TrendPoint[];
  };
  categories: Array<{ name: string; count: number }>;
  recentOrders: Order[];
  generatedAt: string;
}

export interface AssistantReply {
  reply: string;
  listings: Listing[];
  intent: "search" | "faq" | "general";
  relaxed: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  listings?: Listing[];
  error?: boolean;
}

export interface OrderDetail extends Order {
  payment?: Order["payment"];
}
