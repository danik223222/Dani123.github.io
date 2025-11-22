
export enum OrderType {
  BUY = 'BUY', // User wants to BUY
  SELL = 'SELL' // User wants to SELL
}

export enum AssetCategory {
  SKIN = 'SKIN',
  GAME = 'GAME',
  BALANCE = 'BALANCE'
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  date: Date; // stored as string in JSON, converted back in app
}

export interface Transaction {
  id: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'P2P_LOCK' | 'P2P_RELEASE' | 'P2P_FEE';
  amount: number;
  date: Date;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
  description: string;
}

export interface User {
  id: string;
  email: string; // Login identifier
  passwordHash: string; // Simulated hash
  username: string;
  telegramHandle: string | null;
  telegramId: string | null; // Unique Telegram ID
  walletAddress: string; // Internal deposit address
  balance: number; // Available USDT
  lockedBalance: number; // In active P2P trades
  rating: number;
  ratingCount: number;
  reviews: Review[];
  tradesCount: number;
  completionRate: number;
  transactions: Transaction[];
  createdAt: Date;
}

export interface Order {
  id: string;
  type: OrderType;
  category: AssetCategory;
  title: string;
  price: number; // USDT
  description: string;
  authorId: string;
  authorName: string;
  telegramHandle?: string;
  createdAt: Date;
  status: 'ACTIVE' | 'LOCKED' | 'COMPLETED' | 'CANCELLED';
}

export type TradeStatus = 'CREATED' | 'PAID' | 'DISPUTE' | 'COMPLETED' | 'CANCELLED';

export interface Trade {
  id: string;
  orderId: string;
  orderTitle: string;
  price: number;
  category: AssetCategory;
  role: 'BUYER' | 'SELLER';
  partnerId: string;
  partnerName: string;
  partnerTelegram?: string;
  date: Date;
  status: TradeStatus;
  chatHistory: { sender: string; text: string; time: Date }[];
}

export interface ViewState {
  current: 'AUTH' | 'MARKET' | 'MY_ORDERS' | 'HISTORY' | 'AI_ADVISOR' | 'RULES';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  date: Date;
  type: 'success' | 'info' | 'warning';
}

export type Rarity = 'Consumer Grade' | 'Industrial Grade' | 'Mil-Spec' | 'Restricted' | 'Classified' | 'Covert' | 'Contraband';

export interface Skin {
  id: string;
  name: string;
  weapon: string;
  rarity: Rarity;
  float: number;
  isStattrak: boolean;
  price: number;
}
