export type OrderStatus = 'Processing' | 'Shipped' | 'Delivered';

export type Order = {
  id: string;
  date: string;
  status: OrderStatus;
  items: string[];
  total: string;
  trackingUrl: string;
};

// Mock orders until auth (Prompt 2) gives us the customer email.
// API INSERTION POINT: fetch from Shopify Storefront / Admin orders-by-email here,
// map to Order[], and return instead of MOCK_ORDERS.
const MOCK_ORDERS: Order[] = [
  {
    id: '#1042',
    date: '20 Jun 2026',
    status: 'Shipped',
    items: ['5% Vitamin C Gel Sunscreen', 'Oil Control Serum'],
    total: '₹848',
    trackingUrl: 'https://thedeconstruct.clickpost.ai/en',
  },
  {
    id: '#1021',
    date: '02 Jun 2026',
    status: 'Delivered',
    items: ['Salicylic Acid Oil Control Face Wash', 'Exfoliating 7% Glycolic Acid Toner'],
    total: '₹561',
    trackingUrl: 'https://thedeconstruct.clickpost.ai/en',
  },
  {
    id: '#0987',
    date: '14 May 2026',
    status: 'Delivered',
    items: ['Hydrocolloid Acne Pimple Patch'],
    total: '₹224',
    trackingUrl: 'https://thedeconstruct.clickpost.ai/en',
  },
];

export function useOrders(): { orders: Order[]; loading: boolean } {
  // When auth lands, replace with a real fetch (loading state already wired).
  return { orders: MOCK_ORDERS, loading: false };
}

export function getOrderById(id: string): Order | undefined {
  return MOCK_ORDERS.find((o) => o.id === id);
}
