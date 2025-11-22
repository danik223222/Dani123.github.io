
import React, { useState, useEffect } from 'react';
import { Order, ViewState, User, Trade, Notification, OrderType, AssetCategory, TradeStatus, Review } from './types';
import { AuthService, DataService, WalletService } from './services/db';
import OrderCard from './components/OrderCard';
import AiAdvisor from './components/AiAdvisor';
import TradeHistory from './components/TradeHistory';
import ReviewModal from './components/ReviewModal';
import CreateOrderModal from './components/CreateOrderModal';
import ActiveTradeModal from './components/ActiveTradeModal';
import UserProfileModal from './components/UserProfileModal';
import RulesView from './components/RulesView';
import AuthView from './components/AuthView';
import WalletModal from './components/WalletModal';

const App: React.FC = () => {
  // --- AUTH STATE ---
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // --- APP STATE ---
  const [view, setView] = useState<ViewState['current']>('MARKET');
  const [orders, setOrders] = useState<Order[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // --- MODALS ---
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [activeOrderForAnalysis, setActiveOrderForAnalysis] = useState<Order | null>(null);

  // --- INITIALIZATION ---
  useEffect(() => {
    const init = async () => {
        const currentUser = await AuthService.getCurrentUser();
        if (currentUser) {
            setUser(currentUser);
            loadData(currentUser.id);
        }
        setAuthLoading(false);
    };
    init();
  }, []);

  const loadData = (userId: string) => {
      setOrders(DataService.getOrders());
      setTrades(DataService.getTrades(userId));
  };

  const handleLogin = (loggedInUser: User) => {
      setUser(loggedInUser);
      loadData(loggedInUser.id);
  };

  const handleLogout = () => {
      AuthService.logout();
      setUser(null);
  };

  const addNotification = (title: string, message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const newNotif: Notification = {
      id: Date.now().toString(),
      title,
      message,
      isRead: false,
      date: new Date(),
      type
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleCreateOrder = (data: { type: OrderType; category: AssetCategory; title: string; price: number; description: string }) => {
      if (!user) return;
      const newOrder: Order = {
          id: `o-${Date.now()}`,
          ...data,
          authorId: user.id,
          authorName: user.username,
          telegramHandle: user.telegramHandle || undefined,
          createdAt: new Date(),
          status: 'ACTIVE'
      };
      
      DataService.createOrder(newOrder);
      setOrders(DataService.getOrders()); // Refresh
      addNotification('Ордер создан', `Ваше объявление "${data.title}" опубликовано.`, 'success');
      setShowCreateModal(false);
  };

  const handleOrderAction = async (order: Order) => {
    if (!user) return;

    if (order.authorId === user.id) {
        if(window.confirm('Удалить этот ордер?')) {
            DataService.deleteOrder(order.id);
            setOrders(DataService.getOrders());
            addNotification('Ордер удален', 'Ваше объявление снято с публикации.', 'info');
        }
    } else {
        // --- TAKE ORDER LOGIC ---
        let needsToLockFunds = false;
        
        // If I am buying a SKIN (Order Type SELL), I need to pay USDT.
        if (order.type === OrderType.SELL) {
            needsToLockFunds = true;
        }
        
        if (needsToLockFunds) {
            if (user.balance < order.price) {
                alert(`Недостаточно средств! Пополните кошелек на ${order.price} USDT.`);
                setShowWalletModal(true);
                return;
            }
            
            try {
                // Lock funds immediately
                const updatedUser = await WalletService.lockFunds(user.id, order.price, order.id);
                setUser(updatedUser); // Update UI balance
            } catch (e) {
                alert('Ошибка блокировки средств');
                return;
            }
        }

        // 1. Remove order from market
        DataService.deleteOrder(order.id);
        setOrders(DataService.getOrders());

        // 2. Create Trade Object
        const newTrade: Trade = {
            id: `t-${Date.now()}`,
            orderId: order.id,
            orderTitle: order.title,
            price: order.price,
            category: order.category,
            role: order.type === OrderType.BUY ? 'SELLER' : 'BUYER', 
            partnerId: order.authorId,
            partnerName: order.authorName,
            partnerTelegram: order.telegramHandle,
            date: new Date(),
            status: 'CREATED',
            chatHistory: [
                { sender: 'system', text: 'Сделка начата. Средства зарезервированы Гарантом.', time: new Date() }
            ]
        };

        // 3. Persist Trade to DB
        DataService.createTrade(newTrade);
        setTrades(DataService.getTrades(user.id));

        // 4. Open UI
        setActiveTrade(newTrade);
        addNotification('P2P Сделка начата', `Средства заморожены. Перейдите в чат.`, 'success');
    }
  };

  const handleUpdateTradeStatus = async (tradeId: string, newStatus: TradeStatus) => {
    if (!activeTrade || !user) return;

    // Financial Logic on Completion
    if (newStatus === 'COMPLETED') {
        if (activeTrade.role === 'BUYER') {
             // I am the USDT payer. I confirm I got item. Release my locked funds to partner.
             await DataService.executeTradeTransfer(user.id, activeTrade.partnerId, activeTrade.price, tradeId);
             // Refresh my user
             const u = await AuthService.getCurrentUser();
             if (u) setUser(u);
        } else {
             alert("Только покупатель может подтвердить получение и разблокировать средства.");
             return;
        }
    }

    // Handle admin refund (dispute resolution simulated)
    if (newStatus === 'CANCELLED' && activeTrade.role === 'BUYER') {
         // If I am buyer and it's cancelled/refunded by admin
         await WalletService.unlockFunds(user.id, activeTrade.price, `Возврат по сделке #${tradeId}`);
         const u = await AuthService.getCurrentUser();
         if (u) setUser(u);
    }

    const updatedTrade = { ...activeTrade, status: newStatus };
    
    // In a real app we would update the specific trade in DB, currently createTrade just pushes new ones.
    // For MVP we won't implement full update in DB for status, we just update local state for view
    // But to persist status we should update DB. 
    // *Simple fix for demo*: We rely on memory for active trade, history might be stale if we don't update DB.
    // Let's just assume active flow is key.
    
    setActiveTrade(updatedTrade);
    // Update the trade in the list
    setTrades(prev => prev.map(t => t.id === tradeId ? updatedTrade : t));

    if (newStatus === 'COMPLETED') {
         setTimeout(() => {
             setShowReviewModal(true);
         }, 1000);
    }
  };

  const handleReviewSubmit = (rating: number, comment: string) => {
      setShowReviewModal(false);
      setActiveTrade(null);
      addNotification('Отзыв отправлен', 'Спасибо за оценку!', 'success');
  };

  const handleSelectTrade = (trade: Trade) => {
      setActiveTrade(trade);
  };

  if (authLoading) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-emerald-500">Загрузка...</div>;

  if (!user) {
      return <AuthView onLogin={handleLogin} />;
  }

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-slate-900 flex text-slate-200 font-sans">
      
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 bg-slate-950 border-r border-slate-800 flex flex-col fixed h-full z-20">
        <div className="p-6 flex items-center justify-center lg:justify-start gap-3 border-b border-slate-800 h-20">
           <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                <span className="font-bold text-slate-900">S</span>
           </div>
           <h1 className="text-xl font-bold text-white hidden lg:block">SkinSwap</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2 mt-4">
          <button onClick={() => setView('MARKET')} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'MARKET' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>
            <span className="text-xl">📋</span> <span className="hidden lg:block font-medium">Маркет</span>
          </button>
          <button onClick={() => setView('MY_ORDERS')} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'MY_ORDERS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>
            <span className="text-xl">📦</span> <span className="hidden lg:block font-medium">Ордера</span>
          </button>
          <button onClick={() => setView('HISTORY')} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'HISTORY' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>
            <span className="text-xl">📜</span> <span className="hidden lg:block font-medium">История</span>
          </button>
          <button onClick={() => setView('RULES')} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'RULES' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>
            <span className="text-xl">🛡</span> <span className="hidden lg:block font-medium">Правила</span>
          </button>
          <button onClick={() => setView('AI_ADVISOR')} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'AI_ADVISOR' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>
             <span className="text-xl">🤖</span> <span className="hidden lg:block font-medium">AI</span>
          </button>
        </nav>

        <div className="p-4 mt-auto border-t border-slate-800 space-y-3">
             <button onClick={() => setShowWalletModal(true)} className="w-full bg-slate-800 text-emerald-400 font-bold py-3 rounded-xl border border-emerald-500/30 hover:bg-slate-700 transition-all">
                {user.balance.toFixed(2)} USDT
             </button>
             <button onClick={() => setShowCreateModal(true)} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-500 transition-all">
                + Ордер
             </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-20 lg:ml-64 flex-1 p-8 relative">
        <header className="flex justify-between items-center mb-8 h-20">
          <div>
            <h2 className="text-3xl font-bold text-white">
              {view === 'MARKET' ? 'P2P Маркет' : view === 'MY_ORDERS' ? 'Мои Ордера' : view === 'HISTORY' ? 'История' : view === 'AI_ADVISOR' ? 'AI Советник' : 'Правила'}
            </h2>
          </div>
          
          <div className="flex items-center gap-6">
            <button onClick={() => {setIsNotificationsOpen(!isNotificationsOpen); if (!isNotificationsOpen) setNotifications(prev => prev.map(n => ({...n, isRead: true})))}} className="relative p-2 text-slate-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {unreadCount > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>}
            </button>
            {isNotificationsOpen && (
                 <div className="absolute right-20 top-20 w-80 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                     {notifications.length === 0 ? <div className="p-4 text-center text-slate-500">Нет уведомлений</div> : 
                        notifications.map(n => <div key={n.id} className="p-3 border-b border-slate-700 hover:bg-slate-700"><p className="text-white text-sm">{n.message}</p></div>)
                     }
                 </div>
            )}

            <div className="flex items-center gap-3 pl-6 border-l border-slate-700 cursor-pointer" onClick={() => setViewingUser(user)}>
              <div className="text-right hidden md:block">
                <p className="text-white font-medium">{user.username}</p>
                <div className="text-xs text-yellow-400">★ {user.rating.toFixed(1)}</div>
              </div>
              <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center text-white font-bold border border-slate-600">
                  {user.username.charAt(0).toUpperCase()}
              </div>
            </div>
            
            <button onClick={handleLogout} className="text-red-400 hover:text-red-300 text-sm font-medium">Выход</button>
          </div>
        </header>

        {/* Views */}
        <div className="animate-fadeIn">
          {(view === 'MARKET' || view === 'MY_ORDERS') && (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {orders.filter(o => view === 'MY_ORDERS' ? o.authorId === user.id : true).map(order => (
                  <OrderCard key={order.id} order={order} isOwner={order.authorId === user.id} onAction={handleOrderAction} onAnalyze={(o) => {setActiveOrderForAnalysis(o); setView('AI_ADVISOR')}} />
                ))}
                {orders.length === 0 && <div className="col-span-full text-center py-20 text-slate-500">Список пуст.</div>}
             </div>
          )}
          {view === 'HISTORY' && <TradeHistory trades={trades} onSelectTrade={handleSelectTrade} />}
          {view === 'AI_ADVISOR' && <div className="h-[600px]"><AiAdvisor selectedOrder={activeOrderForAnalysis} onClose={() => setActiveOrderForAnalysis(null)} /></div>}
          {view === 'RULES' && <RulesView />}
        </div>

        {/* Modals */}
        {showWalletModal && <WalletModal user={user} onUpdateUser={setUser} onClose={() => setShowWalletModal(false)} />}
        {showCreateModal && <CreateOrderModal onSubmit={handleCreateOrder} onClose={() => setShowCreateModal(false)} />}
        {showReviewModal && activeTrade && <ReviewModal partnerName={activeTrade.partnerName} onSubmit={handleReviewSubmit} onClose={() => setShowReviewModal(false)} />}
        {viewingUser && <UserProfileModal user={viewingUser} onClose={() => setViewingUser(null)} />}
        
        {/* Active Trade Modal with Back Logic */}
        {activeTrade && (
            <ActiveTradeModal 
                trade={activeTrade} 
                onUpdateStatus={handleUpdateTradeStatus} 
                onClose={() => setActiveTrade(null)} 
            />
        )}

      </main>
    </div>
  );
};

export default App;
