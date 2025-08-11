
export interface CustomerHistory {
  date: string;
  type: 'earned' | 'redeemed';
  points: number;
  description: string;
}

export interface Customer {
  id: string;
  createdAt: string;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  loyaltyCard: string;
  points: number;
  history?: CustomerHistory[];
}

export interface Product {
  id: string;
  createdAt: string;
  name: string;
  price: number;
  category: string;
  imageUrl: string;
  stock: number;
}

export interface Prize {
  id: string;
  createdAt: string;
  name: string;
  pointsRequired: number;
  stock: number;
  imageUrl: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export type PaymentMethod = 'cash' | 'card' | 'pix';

export interface Sale {
  id: string;
  items: CartItem[];
  customerId?: string;
  attendantId: string;
  total: number;
  pointsGenerated: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
}
