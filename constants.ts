import { Order, OrderType, AssetCategory, User } from './types';

export const MOCK_REVIEWS = [
  { id: 'r1', authorName: 'CryptoKing', rating: 5, comment: 'Быстро и честно, рекомендую!', date: new Date('2023-11-01') },
  { id: 'r2', authorName: 'FastTrader', rating: 4, comment: 'Все ок, но отвечал долго.', date: new Date('2023-10-25') },
  { id: 'r3', authorName: 'SkinLover', rating: 5, comment: '+rep good trader', date: new Date('2023-10-10') }
];

export const MOCK_ORDERS: Order[] = [
  {
    id: '1',
    type: OrderType.SELL,
    category: AssetCategory.SKIN,
    title: 'AWP | Dragon Lore (FN)',
    price: 2500,
    description: 'Float 0.01, sticker on scope. Only USDT TRC20.',
    authorId: 'u2',
    authorName: 'S1mple_Fan',
    telegramHandle: 's1mple_fan_real',
    createdAt: new Date(Date.now() - 10000000),
    status: 'ACTIVE'
  },
  {
    id: '2',
    type: OrderType.BUY,
    category: AssetCategory.GAME,
    title: 'Cyberpunk 2077 Key',
    price: 25,
    description: 'Looking for a global steam key. Fast deal.',
    authorId: 'u3',
    authorName: 'Gamer_2024',
    createdAt: new Date(Date.now() - 5000000),
    status: 'ACTIVE'
  },
  {
    id: '3',
    type: OrderType.SELL,
    category: AssetCategory.BALANCE,
    title: '5000 RUB Steam Balance',
    price: 45, // USDT
    description: 'Selling balance via market transfer. You pay fees.',
    authorId: 'u4',
    authorName: 'BalanceKing',
    createdAt: new Date(Date.now() - 2000000),
    status: 'ACTIVE'
  },
  {
    id: '4',
    type: OrderType.BUY,
    category: AssetCategory.SKIN,
    title: 'Butterfly Knife | Fade',
    price: 1800,
    description: 'Buying 95%+ fade only.',
    authorId: 'u5',
    authorName: 'KnifeGuy',
    createdAt: new Date(Date.now() - 100000),
    status: 'ACTIVE'
  }
];

export const INITIAL_USER: User = {
    id: 'u1',
    email: 'trader@example.com',
    passwordHash: 'dummyhash',
    username: 'TraderPro',
    telegramHandle: null,
    telegramId: null,
    walletAddress: 'TMp7G...x5Y9',
    balance: 500,
    lockedBalance: 0,
    rating: 4.8,
    ratingCount: 42,
    reviews: MOCK_REVIEWS,
    tradesCount: 156,
    completionRate: 98.5,
    transactions: [],
    createdAt: new Date()
};

export const MOCK_USERS_DB: Record<string, User> = {
  'u2': { 
      id: 'u2', 
      email: 's1mple@example.com',
      passwordHash: 'dummy',
      username: 'S1mple_Fan', 
      telegramHandle: 's1mple', 
      telegramId: 'tg_u2',
      walletAddress: 'TRC...', 
      balance: 100, 
      lockedBalance: 0,
      rating: 5.0, 
      ratingCount: 10, 
      reviews: [MOCK_REVIEWS[0]], 
      tradesCount: 12, 
      completionRate: 100,
      transactions: [],
      createdAt: new Date()
  },
  'u3': { 
      id: 'u3', 
      email: 'gamer@example.com',
      passwordHash: 'dummy',
      username: 'Gamer_2024', 
      telegramHandle: 'gamer', 
      telegramId: 'tg_u3',
      walletAddress: 'TRC...', 
      balance: 10, 
      lockedBalance: 0,
      rating: 3.5, 
      ratingCount: 2, 
      reviews: [MOCK_REVIEWS[1]], 
      tradesCount: 5, 
      completionRate: 80,
      transactions: [],
      createdAt: new Date()
  },
  'u4': { 
      id: 'u4', 
      email: 'balance@example.com',
      passwordHash: 'dummy',
      username: 'BalanceKing', 
      telegramHandle: 'balance', 
      telegramId: 'tg_u4',
      walletAddress: 'TRC...', 
      balance: 1000, 
      lockedBalance: 0,
      rating: 4.9, 
      ratingCount: 150, 
      reviews: MOCK_REVIEWS, 
      tradesCount: 500, 
      completionRate: 99,
      transactions: [],
      createdAt: new Date()
  },
  'u5': { 
      id: 'u5', 
      email: 'knife@example.com',
      passwordHash: 'dummy',
      username: 'KnifeGuy', 
      telegramHandle: 'knife', 
      telegramId: 'tg_u5',
      walletAddress: 'TRC...', 
      balance: 5000, 
      lockedBalance: 0,
      rating: 4.2, 
      ratingCount: 8, 
      reviews: [], 
      tradesCount: 20, 
      completionRate: 90,
      transactions: [],
      createdAt: new Date()
  },
};

export const RARITY_COLORS: Record<string, string> = {
  'Consumer Grade': 'text-slate-400 border-slate-400',
  'Industrial Grade': 'text-cyan-400 border-cyan-400',
  'Mil-Spec': 'text-blue-500 border-blue-500',
  'Restricted': 'text-purple-500 border-purple-500',
  'Classified': 'text-pink-500 border-pink-500',
  'Covert': 'text-red-500 border-red-500',
  'Contraband': 'text-yellow-500 border-yellow-500',
};

export const RARITY_BG_GRADIENTS: Record<string, string> = {
  'Consumer Grade': 'from-slate-600 to-slate-800',
  'Industrial Grade': 'from-cyan-900 to-slate-900',
  'Mil-Spec': 'from-blue-900 to-slate-900',
  'Restricted': 'from-purple-900 to-slate-900',
  'Classified': 'from-pink-900 to-slate-900',
  'Covert': 'from-red-900 to-slate-900',
  'Contraband': 'from-yellow-700 to-slate-900',
};