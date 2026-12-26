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
  customerId: number | null;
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
  customerId?: number | null;
}

export interface Customer {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  createdAtUtc: string;
  ordersCount: number;
  totalSpent: number;
}

export interface CustomerDetail extends Customer {
  orders: Order[];
}

export interface CreateCustomer {
  name: string;
  email: string | null;
  phone: string | null;
}

export interface UpdateCustomer extends CreateCustomer {
  id: number;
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
  delivered: number;
}

export interface ShipmentsByStatus {
  inTransit: number;
  delivered: number;
  failed: number;
}

export interface Carrier {
  id: number;
  name: string;
  code: string;
  color: string;
  activeShipments: number;
}

export interface SaveCarrier {
  id?: number;
  name: string;
  code: string;
  color: string;
}

export interface Shipment {
  id: number;
  orderId: number;
  customerName: string;
  carrierId: number;
  carrierName: string;
  carrierColor: string;
  trackingNumber: string;
  status: string;
  createdAtUtc: string;
  deliveredAtUtc: string | null;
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
  shipments: ShipmentsByStatus;
  lowStock: LowStockItem[];
  revenueByDay: RevenuePoint[];
}
