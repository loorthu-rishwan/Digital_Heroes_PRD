/**
 * Digital Heroes Order Types, Cart Data Models, and Checkout Pipelines
 * Pipeline: QUOTE -> ORDER -> ARTWORK -> PROOF -> PRODUCTION -> COMPLETED
 */

import { OrderStatus } from './database';

export interface Address {
  fullName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string;
}

export interface CheckoutFormData {
  customer: CustomerInfo;
  shippingAddress: Address;
  billingAddress: Address;
  useShippingAsBilling: boolean;
  orderNotes?: string;
}

export interface OrderItemOptionSelection {
  groupId: string;
  groupName: string;
  choiceId: string;
  choiceName: string;
  priceMultiplier?: number;
  priceFlatAdder?: number;
}

export interface CartItem {
  id: string; // Stable composite ID (hash of productSlug, dimensions, choices, designId)
  productId: string;
  productSlug: string;
  productName: string;
  divisionSlug: string;
  divisionName?: string;
  widthMm: number;
  heightMm: number;
  quantity: number;
  selectedChoices: Record<string, string>; // groupId -> choiceId
  selectedAddOns: string[];
  designId?: string;
  designName?: string;
  designPreviewUrl?: string;
  unitPrice: number; // Client display estimate; server authoritatively recalculates!
  subtotal: number;
  vatAmount: number;
  totalWithVat: number;
  volumeDiscountPercentage: number;
  leadTimeDays?: number;
  createdAt: number;
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotalNet: number;
  discountTotal: number;
  vatTotal: number;
  shippingTotal: number;
  grandTotal: number;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  productName?: string;
  divisionName?: string;
  designId?: string | null;
  designPreviewUrl?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  configuration: Record<string, unknown>;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  paymentStatus: string;
  currency: string;
  subtotal: number;
  discount: number;
  tax: number;
  shippingAmount: number;
  total: number;
  shippingAddress: Address;
  billingAddress: Address;
  customerNotes?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItemRecord[];
}

export interface OrderItemConfig {
  id?: string;
  productId: string;
  productSlug: string;
  productName: string;
  divisionSlug: string;
  quantity: number;
  widthMm: number;
  heightMm: number;
  selectedOptions: Record<string, OrderItemOptionSelection>;
  unitPrice: number;
  lineTotal: number;
  designId?: string;
  designPreviewUrl?: string;
}

export interface PricingBreakdown {
  baseUnitRate: number;
  areaSqMm: number;
  areaPrice: number;
  optionsMultiplier: number;
  optionsFlatAdders: number;
  addOnsTotal?: number;
  rawUnitPrice: number;
  volumeDiscountPercentage: number;
  discountedUnitPrice: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalWithVat: number;
  savingsAmount?: number;
}

export interface PipelineStageInfo {
  status: OrderStatus;
  label: string;
  description: string;
  stepNumber: number;
  colorClass: string;
}

export const PIPELINE_STAGES: Record<OrderStatus, PipelineStageInfo> = {
  quote: {
    status: 'quote',
    label: 'Quote Requested',
    description: 'Instant pricing calculated and pending order confirmation',
    stepNumber: 1,
    colorClass: 'bg-stone-200 text-stone-800',
  },
  order: {
    status: 'order',
    label: 'Order Placed (Pending Payment)',
    description: 'Order created; awaiting payment authorization',
    stepNumber: 2,
    colorClass: 'bg-amber-100 text-amber-900',
  },
  artwork: {
    status: 'artwork',
    label: 'Artwork Queued',
    description: 'Design submitted or uploaded; automated preflight check running',
    stepNumber: 3,
    colorClass: 'bg-blue-100 text-blue-900',
  },
  proof: {
    status: 'proof',
    label: 'Proof Approval',
    description: 'Awaiting customer sign-off on versioned visual proof',
    stepNumber: 4,
    colorClass: 'bg-purple-100 text-purple-900',
  },
  approved: {
    status: 'approved',
    label: 'Proof Approved',
    description: 'Customer approved prepress proof; queued for production dispatch',
    stepNumber: 5,
    colorClass: 'bg-emerald-100 text-emerald-900',
  },
  production: {
    status: 'production',
    label: 'In Production',
    description: 'Proof approved; high-res RIP files sent to press floor',
    stepNumber: 6,
    colorClass: 'bg-studio-orange/20 text-studio-orange',
  },
  completed: {
    status: 'completed',
    label: 'Dispatched & Completed',
    description: 'Inspected, packaged, and dispatched with tracking',
    stepNumber: 7,
    colorClass: 'bg-emerald-100 text-emerald-900',
  },
  cancelled: {
    status: 'cancelled',
    label: 'Cancelled',
    description: 'Order voided or cancelled prior to manufacturing',
    stepNumber: 0,
    colorClass: 'bg-rose-100 text-rose-900',
  },
};
