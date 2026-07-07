import React, { useState } from 'react';
import { Restaurant, Order, OrderStatus, DeliveryPartner } from '../types';
import { 
  TrendingUp, 
  Coins, 
  Users, 
  Store, 
  CheckCircle, 
  PlusCircle, 
  RefreshCw, 
  Trash2, 
  Edit, 
  Lock, 
  CreditCard, 
  UserCheck, 
  Sliders, 
  Activity, 
  ClipboardList, 
  CheckSquare, 
  AlertTriangle,
  LogOut,
  Compass,
  MapPin
} from 'lucide-react';

interface AppOwnerAppProps {
  restaurants: Restaurant[];
  orders: Order[];
  partners: DeliveryPartner[];
  onToggleRestaurantStatus?: (restaurantId: string, isOnline: boolean) => void;
  onTogglePartnerStatus?: (partnerId: string, isOnline: boolean) => void;
  onPayoutRestaurant: (restaurantId: string) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onAddRestaurant: (name: string, address: string, image: string, categories: string[], latitude?: number, longitude?: number, loginId?: string, password?: string, phone?: string) => void;
  onAddPartner: (name: string, loginId?: string, password?: string, selfieUrl?: string) => void;
  onUpdateGpayAccount: (restaurantId: string, gpayAccount: string) => void;
  onUpdatePayoutCycle: (restaurantId: string, cycleDays: number) => void;
  onApproveRestaurant: (restaurantId: string) => void;
  onApprovePartner?: (partnerId: string) => void;
  onRemitCash?: (partnerId: string) => void;
  onUpdateFloatingCashMode?: (partnerId: string, mode: 'OVERWRITE' | 'ACCUMULATE' | 'ADD_2X' | 'REMOVE_2X') => void;
  onPayRiderSalary?: (partnerId: string) => void;
}

export default function AppOwnerApp({
  restaurants,
  orders,
  partners,
  onToggleRestaurantStatus,
  onTogglePartnerStatus,
  onPayoutRestaurant,
  onUpdateStatus,
  onAddRestaurant,
  onAddPartner,
  onUpdateGpayAccount,
  onUpdatePayoutCycle,
  onApproveRestaurant,
  onApprovePartner,
  onRemitCash,
  onUpdateFloatingCashMode,
  onPayRiderSalary
}: AppOwnerAppProps) {
  // Admin Login States
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    try {
      return localStorage.getItem('quickbolt_admin_session') === 'true';
    } catch {
      return false;
    }
  });
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPasscode === 'admin123' || adminPasscode === '1234') {
      try {
        localStorage.setItem('quickbolt_admin_session', 'true');
      } catch (err) {
        console.error(err);
      }
      setIsAdminLoggedIn(true);
      setAdminError('');
    } else {
      setAdminError('Invalid passcode! Use: admin123 or 1234');
    }
  };

  const handleAdminLogout = () => {
    try {
      localStorage.removeItem('quickbolt_admin_session');
    } catch (err) {
      console.error(err);
    }
    setIsAdminLoggedIn(false);
    setAdminPasscode('');
  };

  const [activeTab, setActiveTab] = useState<'payouts' | 'onboard_restaurant' | 'onboard_partner' | 'orders' | 'rider_remit'>('payouts');
  
  // New Restaurant state
  const [newRestName, setNewRestName] = useState('');
  const [newRestAddress, setNewRestAddress] = useState('');
  const [newRestImage, setNewRestImage] = useState('');
  const [newRestCategories, setNewRestCategories] = useState('Biryani, Shawarma, Sandwich');
  const [newRestLat, setNewRestLat] = useState<number | null>(null);
  const [newRestLng, setNewRestLng] = useState<number | null>(null);
  const [isGettingGPS, setIsGettingGPS] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [newRestLoginId, setNewRestLoginId] = useState('');
  const [newRestPassword, setNewRestPassword] = useState('');
  
  // New Partner State
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerLoginId, setNewPartnerLoginId] = useState('');
  const [newPartnerPassword, setNewPartnerPassword] = useState('');
  const [newPartnerSelfie, setNewPartnerSelfie] = useState('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80');

  // Editing GPay State
  const [editingGpayId, setEditingGpayId] = useState<string | null>(null);
  const [tempGpayVal, setTempGpayVal] = useState('');

  // Platform settings (Commission completely disabled/zeroed out)
  const platformCommissionRate = 0;
  
  // Calculate platform statistics
  const totalSalesVolume = orders
    .filter(o => o.status === OrderStatus.DELIVERED)
    .reduce((sum, o) => sum + o.total, 0);
    
  const estimatedCommission = 0;
  const totalInvoicedOrders = orders.filter(o => o.status === OrderStatus.DELIVERED).length;
  const activeOrdersCount = orders.filter(
    o => o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED
  ).length;

  if (!isAdminLoggedIn) {
    return (
      <div className="flex-1 flex flex-col bg-slate-950 text-white font-sans p-6 items-center justify-center min-h-[500px]">
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-amber-500 font-black text-xl tracking-tight">
              <span className="bg-amber-500 text-slate-950 p-1.5 rounded-xl text-xs font-black uppercase tracking-wider">QuickBolt</span>
              <span>Owner Console</span>
            </div>
            <p className="text-xs text-slate-400 font-semibold">Authorized Admin Access Only</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                Admin Passcode (Demo: 1234)
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={adminPasscode}
                  onChange={(e) => {
                    setAdminPasscode(e.target.value);
                    setAdminError('');
                  }}
                  className="w-full text-center tracking-widest text-lg bg-slate-950 border border-slate-800 rounded-xl py-2.5 text-white focus:outline-none focus:border-amber-500 font-bold"
                  placeholder="••••"
                />
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
              </div>
              {adminError && (
                <p className="text-[10px] text-red-400 font-bold mt-1 text-center">❌ {adminError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-3.5 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Unlock Terminal
            </button>
          </form>

          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-[9px] text-slate-400 text-center leading-relaxed font-semibold">
            🔒 This terminal is protected. Logins are maintained. Click logout when you are finished.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] text-slate-800 font-sans select-none overflow-y-auto">
      
      {/* Platform Owner Header Branding */}
      <div className="bg-slate-900 px-4 py-4 shrink-0 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-24 h-24 bg-orange-500/15 rounded-full blur-2xl"></div>
        <div className="absolute left-12 bottom-0 w-16 h-16 bg-blue-500/10 rounded-full blur-xl"></div>
        
        <div className="flex justify-between items-center relative z-10">
          <div>
            <span className="text-[9px] bg-amber-500/20 text-amber-400 font-black px-2 py-0.5 rounded-md uppercase tracking-wider border border-amber-500/30">
              ⚡ PLATFORM ADMIN
            </span>
            <h2 className="text-sm font-black text-white tracking-tight mt-1">QuickBolt Owner Console</h2>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleAdminLogout}
              className="bg-red-950/60 hover:bg-red-900 text-red-200 border border-red-800 px-2.5 py-1.5 rounded-lg text-[9px] font-black flex items-center gap-1 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              LOGOUT
            </button>
            <div className="w-8 h-8 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700">
              <Sliders className="w-4 h-4 text-amber-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Internal Navigation Tabs (Payouts, Onboard Restaurant, Onboard Partner, Orders, Rider Remit) */}
      <div className="bg-white border-b border-gray-150 px-2 flex gap-1 justify-between shrink-0 overflow-x-auto whitespace-nowrap custom-scrollbar">
        <button
          onClick={() => setActiveTab('payouts')}
          className={`flex-1 py-1.5 px-1 text-[9px] font-black rounded-lg transition-all flex flex-col items-center justify-center min-w-[65px] ${activeTab === 'payouts' ? 'bg-slate-100 text-slate-950 font-black' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <CreditCard className="w-3.5 h-3.5 mb-0.5" />
          PAYOUTS
        </button>
        <button
          onClick={() => setActiveTab('onboard_restaurant')}
          className={`flex-1 py-1.5 px-1 text-[9px] font-black rounded-lg transition-all flex flex-col items-center justify-center min-w-[75px] ${activeTab === 'onboard_restaurant' ? 'bg-slate-100 text-slate-950 font-black' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Store className="w-3.5 h-3.5 mb-0.5" />
          ONBOARD STORE
        </button>
        <button
          onClick={() => setActiveTab('onboard_partner')}
          className={`flex-1 py-1.5 px-1 text-[9px] font-black rounded-lg transition-all flex flex-col items-center justify-center min-w-[75px] ${activeTab === 'onboard_partner' ? 'bg-slate-100 text-slate-950 font-black' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <UserCheck className="w-3.5 h-3.5 mb-0.5" />
          ONBOARD RIDER
        </button>
        <button
          onClick={() => setActiveTab('rider_remit')}
          className={`flex-1 py-1.5 px-1 text-[9px] font-black rounded-lg transition-all flex flex-col items-center justify-center min-w-[70px] ${activeTab === 'rider_remit' ? 'bg-slate-100 text-slate-950 font-black font-extrabold text-amber-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Coins className="w-3.5 h-3.5 mb-0.5 text-amber-500" />
          RIDER CASH
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex-1 py-1.5 px-1 text-[9px] font-black rounded-lg transition-all flex flex-col items-center justify-center min-w-[55px] ${activeTab === 'orders' ? 'bg-slate-100 text-slate-950 font-black' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <ClipboardList className="w-3.5 h-3.5 mb-0.5" />
          AUDIT
        </button>
      </div>

      {/* Main View Container */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        


        {/* TAB 2: STORE WALLETS & GPAY PAYOUTS */}
        {activeTab === 'payouts' && (
          <div className="space-y-4">
            
            {/* Header Description */}
            <div className="bg-slate-900 text-white p-4 rounded-3xl border border-slate-800 space-y-1.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">Auto-Credit & GPay Manager</h4>
              <p className="text-[10px] text-slate-300 font-medium leading-relaxed">
                View instant wallet balances credited via customer digital orders. Process simulated payouts instantly to clear their weekly 7-day frequency cycle.
              </p>
            </div>

            {/* Restaurants Wallet List */}
            <div className="space-y-3">
              {restaurants.map(rest => {
                const isEditing = editingGpayId === rest.id;
                
                return (
                  <div key={rest.id} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                          <Store className="w-4 h-4 text-slate-600" />
                          <span>{rest.name}</span>
                        </h4>
                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">ID: {rest.id}</p>
                      </div>
                      
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase block">Wallet Balance</span>
                        <span className="font-black text-sm text-slate-950">₹{(rest.walletBalance || 0).toFixed(2)}</span>
                      </div>
                    </div>

                    {/* GPay configuration */}
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[10.5px] font-bold text-slate-600 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] text-slate-400 uppercase font-bold">GPay UPI ID</span>
                        
                        {isEditing ? (
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              value={tempGpayVal}
                              onChange={(e) => setTempGpayVal(e.target.value)}
                              className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded focus:outline-none focus:border-[#fc8019] text-slate-800 font-bold"
                            />
                            <button
                              onClick={() => {
                                onUpdateGpayAccount(rest.id, tempGpayVal.trim() || 'restaurant@okgpay');
                                setEditingGpayId(null);
                              }}
                              className="text-emerald-600 hover:underline text-[9px] font-extrabold"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingGpayId(null)}
                              className="text-red-500 hover:underline text-[9px] font-extrabold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-1.5 items-center">
                            <span className="font-mono text-slate-900 text-[11px]">{rest.gpayAccount || 'restaurant@okgpay'}</span>
                            <button
                              onClick={() => {
                                setEditingGpayId(rest.id);
                                setTempGpayVal(rest.gpayAccount || 'restaurant@okgpay');
                              }}
                              className="text-[#fc8019] hover:underline"
                            >
                              <Edit className="w-3 h-3 inline-block" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-between">
                        <span className="text-[9px] text-slate-400 uppercase font-bold">Auto-Payout Frequency</span>
                        <div className="flex gap-2 items-center">
                          <select
                            value={rest.payoutCycleDays || 7}
                            onChange={(e) => onUpdatePayoutCycle(rest.id, Number(e.target.value))}
                            className="bg-transparent border-none text-slate-800 font-bold text-[10.5px] focus:outline-none focus:ring-0 cursor-pointer"
                          >
                            <option value={1}>Daily (1 Day)</option>
                            <option value={3}>3 Days</option>
                            <option value={7}>Weekly (7 Days)</option>
                            <option value={15}>Bi-Weekly (15 Days)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-[9px] text-slate-400 uppercase font-bold">Next Scheduled Auto Payout</span>
                        <span className="text-emerald-600">{rest.nextPayoutDate || '09-Jul-2026'}</span>
                      </div>
                    </div>

                    {/* Instant GPay Payout Button */}
                    <button
                      disabled={!rest.walletBalance || rest.walletBalance <= 0}
                      onClick={() => onPayoutRestaurant(rest.id)}
                      className="w-full bg-[#34a853] hover:bg-green-600 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-black text-[10.5px] py-2.5 rounded-xl transition-all active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <span>Simulate Immediate GPay Credit 💸</span>
                    </button>
                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* TAB 3A: STORE ONBOARDING FORM */}
        {activeTab === 'onboard_restaurant' && (
          <div className="space-y-4">
            
            {/* Onboard Restaurant Form */}
            <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-3">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Store className="w-4 h-4 text-[#fc8019]" />
                <span>Onboard New Restaurant</span>
              </h4>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const name = newRestName.trim();
                const address = newRestAddress.trim() || 'Pernambut, Tamil Nadu';
                const image = newRestImage.trim() || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=500&auto=format&fit=crop&q=60';
                const cats = newRestCategories.split(',').map(c => c.trim()).filter(Boolean);
                const loginId = newRestLoginId.trim();
                const password = newRestPassword.trim();
                
                if (name) {
                  onAddRestaurant(name, address, image, cats, newRestLat || undefined, newRestLng || undefined, loginId || undefined, password || undefined, loginId);
                  setNewRestName('');
                  setNewRestAddress('');
                  setNewRestImage('');
                  setNewRestCategories('Biryani, Shawarma, Sandwich');
                  setNewRestLat(null);
                  setNewRestLng(null);
                  setNewRestLoginId('');
                  setNewRestPassword('');
                  setGpsError('');
                }
              }} className="space-y-3 text-xs font-semibold text-slate-600">
                <div>
                  <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRestName}
                    onChange={(e) => setNewRestName(e.target.value)}
                    placeholder="e.g. Al-Taj Hotel, Taj Bakery"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Store Mobile / Login ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={newRestLoginId}
                      onChange={(e) => setNewRestLoginId(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={newRestPassword}
                      onChange={(e) => setNewRestPassword(e.target.value)}
                      placeholder="e.g. taj123"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest">
                      Store Physical Address *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!navigator.geolocation) {
                          setGpsError('Geolocation is not supported.');
                          return;
                        }
                        setIsGettingGPS(true);
                        setGpsError('');
                        navigator.geolocation.getCurrentPosition(
                          async (pos) => {
                            const { latitude, longitude } = pos.coords;
                            setNewRestLat(latitude);
                            setNewRestLng(longitude);
                            try {
                              const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                              if (res.ok) {
                                const data = await res.json();
                                if (data.display_name) {
                                  setNewRestAddress(data.display_name);
                                } else {
                                  setNewRestAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                                }
                              } else {
                                setNewRestAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                              }
                            } catch (e) {
                              setNewRestAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                            } finally {
                              setIsGettingGPS(false);
                            }
                          },
                          (err) => {
                            setIsGettingGPS(false);
                            setGpsError('GPS Access Denied. Setting mock coords.');
                            setNewRestLat(12.9378);
                            setNewRestLng(78.6974);
                            setNewRestAddress('Main Bazar Road, Pernambut, Tamil Nadu 635810');
                          },
                          { enableHighAccuracy: true, timeout: 8000 }
                        );
                      }}
                      className="text-[8.5px] font-black text-[#fc8019] hover:text-orange-600 flex items-center gap-1 bg-orange-50 px-2 py-1 rounded-md cursor-pointer transition-all active:scale-95"
                    >
                      {isGettingGPS ? (
                        <>
                          <span className="w-2.5 h-2.5 border border-[#fc8019] border-t-transparent rounded-full animate-spin"></span>
                          <span>Locating...</span>
                        </>
                      ) : (
                        <>
                          <Compass className="w-3 h-3 animate-pulse text-[#fc8019]" />
                          <span>Fetch Live GPS 🎯</span>
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={newRestAddress}
                    onChange={(e) => setNewRestAddress(e.target.value)}
                    placeholder="e.g. 15 Bakkar Hussain Street, Pernambut"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                  />
                  {newRestLat && newRestLng && (
                    <div className="mt-1 flex items-center gap-1 text-[8.5px] text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                      <MapPin className="w-3 h-3 text-emerald-500" />
                      <span>Live Location Synchronized: {newRestLat.toFixed(5)}, {newRestLng.toFixed(5)}</span>
                    </div>
                  )}
                  {gpsError && (
                    <p className="text-[8.5px] text-amber-600 font-bold mt-1">⚠️ {gpsError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Categories (Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={newRestCategories}
                    onChange={(e) => setNewRestCategories(e.target.value)}
                    placeholder="e.g. Biryani, Shawarma, South Indian"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                  />
                </div>

                <div>
                  <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Store Image Banner URL
                  </label>
                  <input
                    type="text"
                    value={newRestImage}
                    onChange={(e) => setNewRestImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-black text-xs py-3 rounded-xl transition-all active:scale-95 shadow-sm uppercase tracking-wider cursor-pointer"
                >
                  Onboard Store & Live Sync 🏪
                </button>
              </form>
            </div>

            {/* Pending Approvals Section */}
            {(() => {
              const pendingRestaurants = restaurants.filter(r => r.isApproved === false);
              return (
                <div className="bg-slate-50 rounded-3xl border border-slate-200/80 p-4 space-y-3">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    <span>Pending Approvals ({pendingRestaurants.length})</span>
                  </h4>
                  
                  {pendingRestaurants.length === 0 ? (
                    <div className="text-center py-6 bg-white rounded-2xl border border-slate-100 p-3">
                      <p className="text-[11px] text-slate-400 font-extrabold">🎉 All registered stores are approved and live!</p>
                      <p className="text-[9px] text-slate-400 mt-1">New self-registered stores from the Restaurant App will stream here for review.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingRestaurants.map((r) => (
                        <div key={r.id} className="bg-white p-3 rounded-2xl border border-slate-100 shadow-3xs space-y-2">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="text-xs font-black text-slate-800">{r.name}</h5>
                              <p className="text-[9px] text-slate-400 font-bold mt-0.5 leading-tight">{r.address}</p>
                            </div>
                            <span className="bg-amber-100 text-amber-800 text-[8px] font-extrabold px-2 py-0.5 rounded-full tracking-wider uppercase shrink-0">
                              Pending
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 bg-slate-50 p-2 rounded-xl">
                            <div>
                              <span className="text-slate-400 font-black block text-[8px] uppercase tracking-wider">Login ID</span>
                              <span className="text-slate-700 font-extrabold font-mono text-[9px]">{r.loginId || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-black block text-[8px] uppercase tracking-wider">Password</span>
                              <span className="text-slate-700 font-extrabold font-mono text-[9px]">{r.password || 'N/A'}</span>
                            </div>
                          </div>

                          <div className="text-[9px] font-semibold text-slate-500">
                            <span className="text-slate-400 font-black block text-[8px] uppercase tracking-wider mb-0.5">Categories</span>
                            {r.categories.join(', ')}
                          </div>

                          <button
                            onClick={() => onApproveRestaurant(r.id)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] py-2 rounded-xl transition-all active:scale-95 uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve & Publish Store
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Restaurant Status Directory */}
            <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-orange-500" />
                  <span>Store Directory</span>
                </h4>
                <div className="flex gap-2">
                  <span className="text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100">
                    ● {restaurants.filter(r => r.isApproved && r.isOnline).length} Online
                  </span>
                  <span className="text-[9px] font-black bg-slate-50 text-slate-600 px-2 py-0.5 rounded-full border border-slate-100">
                    ○ {restaurants.filter(r => r.isApproved && !r.isOnline).length} Offline
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Online Restaurants Column/Section */}
                <div className="space-y-2">
                  <span className="block text-[9.5px] font-black text-emerald-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Online Stores ({restaurants.filter(r => r.isApproved && r.isOnline).length})
                  </span>
                  {restaurants.filter(r => r.isApproved && r.isOnline).length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-semibold p-2.5 bg-slate-50 rounded-xl text-center">No online stores</p>
                  ) : (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {restaurants.filter(r => r.isApproved && r.isOnline).map(r => (
                        <div key={r.id} className="p-2.5 bg-emerald-50/30 border border-emerald-100/60 rounded-2xl flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={r.image} className="w-9 h-9 rounded-xl object-cover border border-emerald-100" />
                            <div className="min-w-0 flex-1">
                              <h5 className="text-[11px] font-black text-slate-800 truncate">{r.name}</h5>
                              <p className="text-[9px] text-slate-400 font-bold truncate">{r.address}</p>
                              <p className="text-[9px] text-emerald-600 font-extrabold mt-0.5">📞 {r.phone || r.loginId || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0 bg-slate-100 p-0.5 rounded-xl">
                            <button
                              type="button"
                              onClick={() => {
                                if (onToggleRestaurantStatus) onToggleRestaurantStatus(r.id, true);
                              }}
                              className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                                r.isOnline 
                                  ? 'bg-emerald-600 text-white font-black shadow-xs' 
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              ON
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onToggleRestaurantStatus) onToggleRestaurantStatus(r.id, false);
                              }}
                              className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                                !r.isOnline 
                                  ? 'bg-red-600 text-white font-black shadow-xs' 
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              OFF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Offline Restaurants Column/Section */}
                <div className="space-y-2">
                  <span className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                    Offline Stores ({restaurants.filter(r => r.isApproved && !r.isOnline).length})
                  </span>
                  {restaurants.filter(r => r.isApproved && !r.isOnline).length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-semibold p-2.5 bg-slate-50 rounded-xl text-center">No offline stores</p>
                  ) : (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {restaurants.filter(r => r.isApproved && !r.isOnline).map(r => (
                        <div key={r.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between gap-3 opacity-90">
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={r.image} className="w-9 h-9 rounded-xl object-cover border border-slate-200 filter grayscale" />
                            <div className="min-w-0 flex-1">
                              <h5 className="text-[11px] font-black text-slate-800 truncate">{r.name}</h5>
                              <p className="text-[9px] text-slate-400 font-bold truncate">{r.address}</p>
                              <p className="text-[9px] text-slate-500 font-extrabold mt-0.5">📞 {r.phone || r.loginId || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0 bg-slate-100 p-0.5 rounded-xl">
                            <button
                              type="button"
                              onClick={() => {
                                if (onToggleRestaurantStatus) onToggleRestaurantStatus(r.id, true);
                              }}
                              className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                                r.isOnline 
                                  ? 'bg-emerald-600 text-white font-black shadow-xs' 
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              ON
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onToggleRestaurantStatus) onToggleRestaurantStatus(r.id, false);
                              }}
                              className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                                !r.isOnline 
                                  ? 'bg-red-600 text-white font-black shadow-xs' 
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              OFF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3B: PARTNER ONBOARDING FORM */}
        {activeTab === 'onboard_partner' && (
          <div className="space-y-4">

            {/* Onboard Delivery Rider Form */}
            <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-3">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Onboard New Delivery Rider</span>
              </h4>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const name = newPartnerName.trim();
                const loginId = newPartnerLoginId.trim();
                const password = newPartnerPassword.trim();
                if (name) {
                  onAddPartner(name, loginId || undefined, password || undefined, newPartnerSelfie);
                  setNewPartnerName('');
                  setNewPartnerLoginId('');
                  setNewPartnerPassword('');
                  setNewPartnerSelfie('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80');
                }
              }} className="space-y-3 text-xs font-semibold text-slate-600">
                
                {/* Onboarding Portrait Choice */}
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/60 space-y-2">
                  <span className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest text-center">
                    Select Onboarding Selfie Portrait
                  </span>
                  
                  <div className="flex justify-center items-center gap-4">
                    <img 
                      src={newPartnerSelfie} 
                      className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-3xs" 
                      alt="Selected Selfie" 
                    />
                    <div className="grid grid-cols-4 gap-1.5 flex-1 max-w-[180px]">
                      {[
                        { name: 'John', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80' },
                        { name: 'Sunita', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
                        { name: 'David', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
                        { name: 'Priya', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' }
                      ].map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setNewPartnerSelfie(p.url)}
                          className={`p-0.5 rounded-full border transition-all cursor-pointer ${
                            newPartnerSelfie === p.url ? 'border-emerald-600 ring-2 ring-emerald-600/25' : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <img src={p.url} className="w-6 h-6 rounded-full object-cover" alt={p.name} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Rider Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPartnerName}
                    onChange={(e) => setNewPartnerName(e.target.value)}
                    placeholder="e.g. SANGAR KAMESH"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#fc8019]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Login ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={newPartnerLoginId}
                      onChange={(e) => setNewPartnerLoginId(e.target.value)}
                      placeholder="e.g. kamesh99"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={newPartnerPassword}
                      onChange={(e) => setNewPartnerPassword(e.target.value)}
                      placeholder="e.g. pass123"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 rounded-xl transition-all active:scale-95 shadow-sm uppercase tracking-wider cursor-pointer"
                >
                  Onboard Rider & Shift Start 🚴
                </button>
              </form>
            </div>

            {/* Pending Rider Approvals Section */}
            {(() => {
              const pendingPartners = partners.filter(p => p.isApproved === false);
              return (
                <div className="bg-slate-50 rounded-3xl border border-slate-200/80 p-4 space-y-3">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    <span>Pending Rider Approvals ({pendingPartners.length})</span>
                  </h4>
                  
                  {pendingPartners.length === 0 ? (
                    <div className="text-center py-6 bg-white rounded-2xl border border-slate-100 p-3">
                      <p className="text-[11px] text-slate-400 font-extrabold">🎉 All registered riders are approved and active!</p>
                      <p className="text-[9px] text-slate-400 mt-1">New self-registered riders from the Rider App will stream here for review.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingPartners.map((p) => (
                        <div key={p.id} className="bg-white p-3 rounded-2xl border border-slate-100 shadow-3xs space-y-2">
                          <div className="flex gap-3 items-center bg-slate-50/50 p-2 rounded-2xl border border-slate-100">
                            <div className="relative shrink-0 w-11 h-11 rounded-full overflow-hidden border border-slate-200 shadow-3xs bg-slate-200">
                              <img 
                                src={p.selfieUrl || p.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60'} 
                                className="w-full h-full object-cover" 
                                alt="Selfie" 
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex justify-between items-center gap-2">
                                <h5 className="text-xs font-black text-slate-800 truncate">{p.name}</h5>
                                <span className="bg-amber-100 text-amber-800 text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0">
                                  Review Selfie
                                </span>
                              </div>
                              <p className="text-[9px] text-emerald-600 font-extrabold mt-0.5 leading-tight flex items-center gap-1">
                                📞 {p.phone || 'N/A'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 bg-slate-50 p-2 rounded-xl">
                            <div>
                              <span className="text-slate-400 font-black block text-[8px] uppercase tracking-wider">Login ID</span>
                              <span className="text-slate-700 font-extrabold font-mono text-[9px]">{p.loginId || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-black block text-[8px] uppercase tracking-wider">Password</span>
                              <span className="text-slate-700 font-extrabold font-mono text-[9px]">{p.password || 'N/A'}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => onApprovePartner && onApprovePartner(p.id)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] py-2 rounded-xl transition-all active:scale-95 uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve & Activate Rider
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Rider Status Directory */}
            <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>Rider Fleet Status</span>
                </h4>
                <div className="flex gap-2">
                  <span className="text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100">
                    ● {partners.filter(p => p.isApproved && p.isOnline).length} Active Online
                  </span>
                  <span className="text-[9px] font-black bg-slate-50 text-slate-600 px-2 py-0.5 rounded-full border border-slate-100">
                    ○ {partners.filter(p => p.isApproved && !p.isOnline).length} Offline
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Online Riders Section */}
                <div className="space-y-2">
                  <span className="block text-[9.5px] font-black text-emerald-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Online Riders ({partners.filter(p => p.isApproved && p.isOnline).length})
                  </span>
                  {partners.filter(p => p.isApproved && p.isOnline).length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-semibold p-2.5 bg-slate-50 rounded-xl text-center">No online riders</p>
                  ) : (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {partners.filter(p => p.isApproved && p.isOnline).map(p => (
                        <div key={p.id} className="p-2.5 bg-emerald-50/30 border border-emerald-100/60 rounded-2xl flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={p.selfieUrl || p.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60'} className="w-9 h-9 rounded-full object-cover border border-emerald-100 shadow-3xs bg-slate-200" />
                            <div className="min-w-0 flex-1">
                              <div className="flex justify-between items-center gap-1 flex-wrap">
                                <h5 className="text-[11px] font-black text-slate-800 truncate">{p.name}</h5>
                                <div className="flex gap-1 items-center">
                                  <span className={`text-[7.5px] font-black px-1.5 py-0.2 rounded uppercase shrink-0 ${
                                    p.status === 'IDLE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {p.status}
                                  </span>
                                  {(p.floatingCash || 0) >= 1000 && (
                                    <span className="text-[7.5px] font-black px-1.5 py-0.2 rounded uppercase shrink-0 bg-red-150 text-red-700 animate-pulse">
                                      LIMIT BLOCKED
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-[9px] text-emerald-600 font-extrabold mt-0.5">📞 {p.phone || p.loginId || 'N/A'}</p>
                              <div className="text-[8.5px] text-slate-400 font-semibold mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span>Earnings: ₹{p.earnings}</span>
                                <span>•</span>
                                <span>Count: {p.completedCount}</span>
                                <span>•</span>
                                <span className={(p.floatingCash || 0) >= 1000 ? "text-red-600 font-bold" : "text-amber-600 font-bold"}>
                                  Cash: ₹{p.floatingCash || 0}
                                </span>
                                {!!(p.floatingCash && p.floatingCash > 0) && onRemitCash && (
                                  <button
                                    onClick={() => onRemitCash(p.id)}
                                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[7.5px] px-1 py-0.2 rounded shrink-0 transition-all cursor-pointer uppercase tracking-wider"
                                  >
                                    Collect Cash
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input 
                              type="checkbox" 
                              className="sr-only peer" 
                              checked={p.isOnline}
                              onChange={(e) => {
                                if (onTogglePartnerStatus) onTogglePartnerStatus(p.id, e.target.checked);
                              }}
                            />
                            <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Offline Riders Section */}
                <div className="space-y-2">
                  <span className="block text-[9.5px] font-black text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                    Offline Riders ({partners.filter(p => p.isApproved && !p.isOnline).length})
                  </span>
                  {partners.filter(p => p.isApproved && !p.isOnline).length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-semibold p-2.5 bg-slate-50 rounded-xl text-center">No offline riders</p>
                  ) : (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {partners.filter(p => p.isApproved && !p.isOnline).map(p => (
                        <div key={p.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between gap-3 opacity-75">
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={p.selfieUrl || p.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60'} className="w-9 h-9 rounded-full object-cover border border-slate-200 filter grayscale bg-slate-200" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <h5 className="text-[11px] font-black text-slate-800 truncate">{p.name}</h5>
                                {(p.floatingCash || 0) >= 1000 && (
                                  <span className="text-[7.5px] font-black px-1.5 py-0.2 rounded uppercase shrink-0 bg-red-150 text-red-700">
                                    LIMIT BLOCKED
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-slate-500 font-extrabold mt-0.5">📞 {p.phone || p.loginId || 'N/A'}</p>
                              <div className="text-[8.5px] text-slate-400 font-semibold mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span>Earnings: ₹{p.earnings}</span>
                                <span>•</span>
                                <span>Count: {p.completedCount}</span>
                                <span>•</span>
                                <span className={(p.floatingCash || 0) >= 1000 ? "text-red-600 font-bold" : "text-amber-600 font-bold"}>
                                  Cash: ₹{p.floatingCash || 0}
                                </span>
                                {!!(p.floatingCash && p.floatingCash > 0) && onRemitCash && (
                                  <button
                                    onClick={() => onRemitCash(p.id)}
                                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[7.5px] px-1 py-0.2 rounded shrink-0 transition-all cursor-pointer uppercase tracking-wider"
                                  >
                                    Collect Cash
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input 
                              type="checkbox" 
                              className="sr-only peer" 
                              checked={p.isOnline}
                              onChange={(e) => {
                                if (onTogglePartnerStatus) onTogglePartnerStatus(p.id, e.target.checked);
                              }}
                            />
                            <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3C: SEPARATE ALL RIDER REMIT CASH & ACCUMULATION MODES */}
        {activeTab === 'rider_remit' && (
          <div className="space-y-4">
            {/* Outstanding Cash Summary Card */}
            <div className="bg-slate-900 text-white rounded-3xl p-4 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl"></div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <span>🏦</span> Hub Cash Remittance Control
              </h4>
              <p className="text-[9px] text-gray-400 font-semibold mt-0.5">
                Separate manager for tracking rider on-hand collections and floating limit thresholds.
              </p>
              
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-800">
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-gray-500 font-black block">Total Outstanding Cash</span>
                  <span className="text-xl font-mono font-black text-amber-400">
                    ₹{partners.reduce((sum, p) => sum + (p.floatingCash || 0), 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[8px] uppercase tracking-wider text-gray-500 font-black block">Blocked Riders (Exceeded ₹1000)</span>
                  <span className="text-xl font-mono font-black text-red-400">
                    {partners.filter(p => (p.floatingCash || 0) >= 1000).length} / {partners.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Rider Cash List & Actions */}
            <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-3">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-500" />
                <span>Rider Cash Remittances</span>
              </h4>

              {(() => {
                const activePartners = partners.filter(p => p.isApproved);
                if (activePartners.length === 0) {
                  return (
                    <p className="text-[10px] text-slate-400 italic text-center py-4 bg-slate-50 rounded-xl">No active riders onboarded</p>
                  );
                }
                return (
                  <div className="space-y-3">
                    {activePartners.map(p => {
                      const hasCash = (p.floatingCash || 0) > 0;
                      const isBlocked = (p.floatingCash || 0) >= 1000;
                      return (
                        <div key={p.id} className="bg-slate-50 border border-slate-100/80 rounded-2xl p-3 space-y-2.5">
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex items-center gap-2">
                              <img 
                                src={p.selfieUrl || p.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60'} 
                                className="w-8 h-8 rounded-full object-cover border border-slate-200" 
                                alt={p.name} 
                              />
                              <div className="text-left">
                                <h5 className="text-[10.5px] font-black text-slate-800">{p.name}</h5>
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-[7px] font-bold px-1 rounded ${p.isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                    {p.isOnline ? 'Online' : 'Offline'}
                                  </span>
                                  <span className="text-[8px] text-slate-400 font-bold">Wallet: ₹{p.wallet || 0}</span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right">
                              <span className="text-[8px] text-slate-400 uppercase font-black block text-right">Hand Cash</span>
                              <span className={`text-[11px] font-bold font-mono ${isBlocked ? 'text-red-600' : 'text-amber-600'}`}>
                                ₹{p.floatingCash || 0}
                              </span>
                            </div>
                          </div>

                          {/* Remittance collect action */}
                          {hasCash && onRemitCash && (
                            <button
                              onClick={() => onRemitCash(p.id)}
                              className={`w-full text-[9px] font-black py-2 rounded-xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 shadow-sm ${
                                isBlocked 
                                  ? 'bg-red-600 text-white hover:bg-red-700' 
                                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                              }`}
                            >
                              <span>💰</span> Collect & Remit ₹{p.floatingCash}
                            </button>
                          )}

                          {/* Pay Salary Action */}
                          {(p.wallet || 0) > 0 && onPayRiderSalary && (
                            <button
                              onClick={() => onPayRiderSalary(p.id)}
                              className="w-full text-[9px] font-black py-2 rounded-xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 shadow-sm bg-slate-800 text-white hover:bg-slate-700 mt-2"
                            >
                              <span>💸</span> Pay Salary: ₹{p.wallet}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 4: PLATFORM-WIDE AUDIT & ORDER OVERRIDE LOG */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            
            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs space-y-1">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Order Ledger Control</h4>
              <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                Super-admin logs of all orders. Override states to manually push stuck simulation states.
              </p>
            </div>

            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-bold text-[11px] bg-white rounded-3xl border border-slate-100">
                  No orders have been generated in this session yet.
                </div>
              ) : (
                orders.map(order => {
                  return (
                    <div key={order.id} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-2xs space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9px] font-mono text-slate-400 font-bold uppercase">Order #{order.shortId}</span>
                          <h4 className="font-extrabold text-xs text-slate-900 mt-0.5">{order.restaurantName}</h4>
                          <p className="text-[9.5px] text-slate-500 font-semibold leading-relaxed">
                            Customer: {order.customerName} | ₹{order.total.toFixed(2)}
                          </p>
                        </div>

                        <div>
                          <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider border ${
                            order.status === OrderStatus.DELIVERED ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                            order.status === OrderStatus.CANCELLED || order.status === OrderStatus.OUT_OF_STOCK ? 'bg-red-50 text-red-700 border-red-100' :
                            'bg-orange-50 text-orange-700 border-orange-100'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      {/* Items summaries */}
                      <div className="text-[10px] text-slate-400 font-semibold border-t border-slate-50 pt-2">
                        {order.items.map(item => (
                          <div key={item.dish.id} className="flex justify-between">
                            <span>{item.quantity}x {item.dish.name}</span>
                            <span className="font-mono">₹{(item.dish.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Super Override Buttons to test scenarios fast */}
                      <div className="flex flex-wrap gap-1.5 border-t border-slate-50 pt-2.5">
                        <span className="text-[8px] font-black uppercase text-slate-400 block w-full mb-0.5">Admin Overrides:</span>
                        
                        {order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.CANCELLED && (
                          <>
                            <button
                              onClick={() => onUpdateStatus(order.id, OrderStatus.READY)}
                              className="bg-orange-100 hover:bg-orange-200 text-orange-800 text-[9px] font-extrabold px-2 py-1 rounded-md"
                            >
                              Ready 📦
                            </button>
                            <button
                              onClick={() => onUpdateStatus(order.id, OrderStatus.DELIVERED)}
                              className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[9px] font-extrabold px-2 py-1 rounded-md"
                            >
                              Deliver ✓
                            </button>
                            <button
                              onClick={() => onUpdateStatus(order.id, OrderStatus.CANCELLED)}
                              className="bg-red-100 hover:bg-red-200 text-red-800 text-[9px] font-extrabold px-2 py-1 rounded-md"
                            >
                              Cancel ✕
                            </button>
                          </>
                        )}
                        <span className="text-[8.5px] font-bold text-slate-400 italic">
                          Passcode: {order.passcode} | Rider: {order.assignedPartnerName || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
