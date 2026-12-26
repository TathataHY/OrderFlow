export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
}

export interface OrderItem {
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  customerName: string;
  createdAtUtc: string;
  status: string;
  total: number;
  items: OrderItem[];
}

export interface CreateOrderItem {
  productId: number;
  quantity: number;
}

export interface CreateOrder {
  customerName: string;
  items: CreateOrderItem[];
}

export interface CreateProduct {
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
}

export interface UpdateProduct extends CreateProduct {
  id: number;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface AuthResult {
  token: string;
  username: string;
  role: string;
}

export interface OrdersByStatus {
  pending: number;
  confirmed: number;
  shipped: number;
  cancelled: number;
}

export interface RevenuePoint {
  date: string;
  total: number;
}

export interface LowStockItem {
  id: number;
  name: string;
  sku: string;
  stockQuantity: number;
}

export interface Dashboard {
  totalProducts: number;
  totalOrders: number;
  revenue: number;
  ordersByStatus: OrdersByStatus;
  lowStock: LowStockItem[];
  revenueByDay: RevenuePoint[];
}
