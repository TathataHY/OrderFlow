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
