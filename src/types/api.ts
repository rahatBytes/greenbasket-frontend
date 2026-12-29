export type Role = 'admin' | 'manager' | 'customer';
export type AccountStatus = 'active' | 'suspended';
export type ManagerApprovalStatus = 'not_applicable' | 'pending' | 'approved' | 'rejected';
export type StoreApprovalStatus = 'pending' | 'approved' | 'rejected';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'ready_for_delivery'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';
export type PaymentStatus = 'Unpaid' | 'Paid' | 'Failed' | 'Cancelled';
export type TransactionStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export type Meta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: Meta;
};

export type StoreRef = {
  _id: string;
  name: string;
  approvalStatus?: StoreApprovalStatus;
  isActive?: boolean;
  rejectionReason?: string;
};

export type UserProfile = {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  phone?: string;
  address?: string;
  role: Role;
  accountStatus: AccountStatus;
  managerApprovalStatus: ManagerApprovalStatus;
  rejectionReason?: string;
  storeId?: StoreRef | null;
  createdAt: string;
  updatedAt: string;
};

export type ManagerRow = {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  phone?: string;
  role: Role;
  accountStatus: AccountStatus;
  managerApprovalStatus: ManagerApprovalStatus;
  rejectionReason?: string;
  storeId?: { _id: string; name: string; approvalStatus: StoreApprovalStatus; isActive: boolean } | null;
  createdAt: string;
};

export type Product = {
  _id: string;
  name: string;
  description?: string;
  category: string;
  storeId: string;
  storeName: string;
  image: string;
  unit: string;
  regularPrice: number;
  discountedPrice?: number | null;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  unitPrice: number;
  discountPercent: number;
  isSpecialOffer: boolean;
  offerEnded?: boolean;
  store?: { _id: string; name: string };
};

export type OfferStatus = 'upcoming' | 'active' | 'ended';

export type Offer = {
  _id: string;
  title: string;
  description?: string;
  badgeText?: string;
  startsAt: string;
  endsAt: string;
  status: OfferStatus;
  maxDiscountPercent: number;
  products: Product[];
};

export type AdminOffer = {
  _id: string;
  title: string;
  description?: string;
  badgeText?: string;
  startsAt: string;
  endsAt: string;
  productIds: string[];
  status: OfferStatus;
};

export type CategorySummary = {
  category: string;
  count: number;
};

export type Store = {
  _id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  coverImage?: string;
  managerId: string;
  approvalStatus: StoreApprovalStatus;
  rejectionReason?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  manager?: ManagerRow | null;
};

export type CartItem = {
  productId: string;
  storeId: string;
  storeName: string;
  name: string;
  image: string;
  unit: string;
  regularPrice: number;
  discountedPrice: number | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  available: boolean;
  offerEnded?: boolean;
};

export type CartGroup = {
  storeId: string;
  storeName: string;
  items: CartItem[];
  subtotal: number;
};

export type CartSummary = {
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  storeCount: number;
};

export type Cart = {
  groups: CartGroup[];
  summary: CartSummary;
};

export type DeliveryInfo = {
  customerName: string;
  contactNumber: string;
  deliveryAddress: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  image: string;
  unit: string;
  unitPrice: number;
  regularPriceAtPurchase: number;
  quantity: number;
  lineTotal: number;
};

export type StatusHistoryEntry = {
  status: OrderStatus;
  changedBy: string;
  note?: string;
  changedAt: string;
};

export type Order = {
  _id: string;
  orderNumber: string;
  checkoutGroupId: string;
  customerId: string;
  storeId: string | { _id?: string; name?: string };
  items: OrderItem[];
  deliveryInfo: DeliveryInfo;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: 'SSLCOMMERZ';
  paymentStatus: PaymentStatus;
  transactionId: string;
  orderStatus: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type CheckoutResponse = {
  checkoutGroupId: string;
  transactionId: string;
  redirectUrl: string;
  orders: { orderId: string; orderNumber: string; storeName: string; totalAmount: number }[];
};

export type PaymentMethod = {
  code: string;
  name: string;
  description: string;
};

export type Transaction = {
  _id: string;
  transactionId: string;
  checkoutGroupId: string;
  orderIds: string[];
  orderNumbers: string[];
  customerId: string | { _id: string; name: string; email: string };
  amount: number;
  currency: string;
  method: string;
  status: TransactionStatus;
  gatewayReference?: string;
  paidAt?: string;
  refundStatus?: string;
  createdAt: string;
  updatedAt: string;
};

export type PaymentStatusResult = {
  transactionId: string;
  checkoutGroupId: string;
  status: TransactionStatus;
  amount: number;
  currency: string;
  paidAt?: string;
  refundStatus?: string;
  createdAt: string;
  orders: {
    _id: string;
    orderNumber: string;
    storeId: string;
    totalAmount: number;
    orderStatus: OrderStatus;
    paymentStatus: PaymentStatus;
  }[];
};

export type AdminAnalytics = {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalManagers: number;
    pendingManagerRequests: number;
    totalStores: number;
    pendingStores: number;
    totalProducts: number;
    lowStockProducts: number;
  };
  charts: {
    monthlyRevenue: { month: string; revenue: number }[];
    orderStatusBreakdown: { status: OrderStatus; count: number }[];
    recentTransactions: Transaction[];
    lowStockProducts: {
      _id: string;
      name: string;
      storeName: string;
      unit: string;
      category: string;
      stock: number;
    }[];
  };
};

export type ManagerAnalytics = {
  kpis: {
    totalSales: number;
    totalOrders: number;
    pendingOrders: number;
    processingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalProducts: number;
    lowStockProducts: number;
  };
  charts: {
    monthlySales: { month: string; sales: number }[];
    topProducts: { productId: string; name: string; unitsSold: number; revenue: number }[];
  };
};

export type CustomerAnalytics = {
  kpis: {
    totalOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalSpent: number;
  };
  recentOrders: Order[];
};

export type AiProduct = {
  productId: string;
  name: string;
  category?: string;
  price: number;
  regularPrice?: number;
  discountedPrice?: number | null;
  discountPercent?: number;
  unit: string;
  stock: number;
  storeName: string;
  url: string;
  image?: string;
  description?: string;
  offerEnded?: boolean;
};

export type ProductPayload = {
  name: string;
  description?: string;
  category: string;
  unit: string;
  regularPrice: number;
  discountedPrice?: number | null;
  stock: number;
};
