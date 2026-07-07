import React, { useState, useEffect } from 'react';
import { Order, OrderStatus, Restaurant } from '../types';
import { Search, Menu, HelpCircle, User, Phone, CheckCircle, AlertTriangle, Printer, ChevronDown, ChevronUp, Lock, Store, LogOut, Eye, EyeOff, Key, Clock, Wallet, Sparkles, Plus, FolderPlus, PlusCircle } from 'lucide-react';

interface RestaurantAppProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  restaurant: Restaurant | null;
  allRestaurants: Restaurant[];
  onLoginRestaurant: (restaurantId: string) => void;
  onLogoutRestaurant: () => void;
  onUpdateRestaurantHours?: (id: string, opensAt: string, closesAt: string) => void;
  onToggleRestaurantStatus?: (restaurantId: string, isOnline: boolean) => void;
  onPayoutRestaurant?: (restaurantId: string) => void;
  onToggleDishAvailability?: (restaurantId: string, dishId: string, isAvailable: boolean, restockTime?: string) => void;
  onAddCategory?: (restaurantId: string, categoryName: string) => void;
  onAddDish?: (restaurantId: string, categoryName: string, dishData: { name: string; price: number; description: string; image: string }) => void;
  onRegisterRestaurant?: (name: string, address: string, image: string, categories: string[], latitude?: number, longitude?: number, loginId?: string, password?: string, phone?: string) => void;
}

export default function RestaurantApp({ 
  orders, 
  onUpdateStatus, 
  restaurant, 
  allRestaurants, 
  onLoginRestaurant, 
  onLogoutRestaurant,
  onUpdateRestaurantHours,
  onToggleRestaurantStatus,
  onPayoutRestaurant,
  onToggleDishAvailability,
  onAddCategory,
  onAddDish,
  onRegisterRestaurant
}: RestaurantAppProps) {
  const [activeTab, setActiveTab] = useState<'Preparing' | 'Ready' | 'Picked up'>('Preparing');
  const [activeMainMode, setActiveMainMode] = useState<'orders' | 'business' | 'menu'>('orders');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<string | null>(null);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  
  // Offline toggle modal states
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [offlineDuration, setOfflineDuration] = useState<string>('manual');

  // Restock modal states
  const [dishToRestock, setDishToRestock] = useState<string | null>(null);
  const [restockDuration, setRestockDuration] = useState<string>('manual');


  const getOrdersForDate = (dateStr: string) => {
    if (!restaurant) return [];
    
    if (dateStr === '02-Jul-2026') {
      const liveOrders = orders.filter(o => o.restaurantId === restaurant.id);
      if (liveOrders.length > 0) {
        return liveOrders.map(o => ({
          id: o.id,
          shortId: o.shortId,
          customerName: o.customerName,
          items: o.items.map(item => `${item.dish.name} (x${item.quantity})`),
          total: o.itemTotal,
          time: o.createdAt,
          status: o.status,
          paymentMode: o.paymentMode || 'COD',
          isLive: true
        }));
      }
    }

    const record = restaurant.salesHistory?.find(s => s.date === dateStr);
    if (!record) return [];

    const count = record.orderCount;
    const totalAmount = record.amount;

    const generated: any[] = [];
    const baseNames = [
      'Arvind Swamy', 'Karan Johar', 'Meena Kumari', 'Suresh Raina', 'Priya Patel', 
      'Rahul Sharma', 'Neha Gupta', 'Amit Verma', 'Sneha Reddy', 'Vijay Kumar', 
      'Aishwarya R.', 'Ganesh Acharya', 'Sanjay Dutt', 'Deepika P.', 'Rohan Mehra', 
      'Siddharth M.', 'Anjali Sen', 'Vikram Seth', 'Aditi Rao', 'Kabir Khan'
    ];
    
    const seedString = `${restaurant.id}-${dateStr}`;
    let seed = 0;
    for (let i = 0; i < seedString.length; i++) {
      seed += seedString.charCodeAt(i);
    }

    const random = () => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };

    const dishes = restaurant.menu || [];
    if (dishes.length === 0) return [];

    let remainingAmount = totalAmount;
    for (let i = 0; i < count; i++) {
      const isLast = i === count - 1;
      let orderAmount = 0;
      
      if (isLast) {
        orderAmount = remainingAmount;
      } else {
        const avg = remainingAmount / (count - i);
        orderAmount = Math.round((avg * (0.5 + random())) * 100) / 100;
        if (orderAmount < 20) orderAmount = 20;
        if (orderAmount > remainingAmount - 20) orderAmount = remainingAmount / 2;
        remainingAmount -= orderAmount;
      }

      const numItems = Math.floor(random() * 2) + 1;
      const orderItems: string[] = [];
      for (let j = 0; j < numItems; j++) {
        const dish = dishes[Math.floor(random() * dishes.length)];
        const qty = Math.floor(random() * 2) + 1;
        orderItems.push(`${dish.name} (x${qty})`);
      }

      const hour = 11 + Math.floor(random() * 10);
      const min = Math.floor(random() * 60);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour > 12 ? hour - 12 : hour;
      const timeStr = `${displayHour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')} ${ampm}`;

      const custName = baseNames[Math.floor(random() * baseNames.length)];
      const shortId = (1000 + Math.floor(random() * 9000)).toString();

      generated.push({
        id: `mock-${dateStr}-${i}`,
        shortId,
        customerName: custName,
        items: orderItems,
        total: orderAmount,
        time: timeStr,
        status: 'DELIVERED',
        paymentMode: random() > 0.4 ? 'GPAY' : 'COD',
        isLive: false
      });
    }

    return generated.sort((a, b) => b.time.localeCompare(a.time));
  };

  // Add Category form state
  const [newCategoryInput, setNewCategoryInput] = useState('');
  
  // Add Dish form state
  const [showAddDishForm, setShowAddDishForm] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishCategory, setDishCategory] = useState('');
  const [dishImage, setDishImage] = useState('');

  // Manual operating hours form state
  const [localOpensAt, setLocalOpensAt] = useState('');
  const [localClosesAt, setLocalClosesAt] = useState('');
  const [savedNotification, setSavedNotification] = useState(false);

  useEffect(() => {
    if (restaurant) {
      setLocalOpensAt(restaurant.opensAt || '09:00 am');
      setLocalClosesAt(restaurant.closesAt || '11:00 pm');
    }
  }, [restaurant?.id, restaurant?.opensAt, restaurant?.closesAt]);

  // Login form state
  const [loginIdInput, setLoginIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Registration Form States
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [regName, setRegName] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCategories, setRegCategories] = useState('Biryani, Shawarma, Sandwich');
  const [regLoginId, setRegLoginId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regImage, setRegImage] = useState('');
  const [regLat, setRegLat] = useState<number | null>(null);
  const [regLng, setRegLng] = useState<number | null>(null);
  const [regGpsError, setRegGpsError] = useState('');
  const [regIsGettingGPS, setRegIsGettingGPS] = useState(false);

  const handleRestLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredId = loginIdInput.toLowerCase().trim();
    const enteredPass = passwordInput.trim();

    if (!enteredId || !enteredPass) {
      setPinError(true);
      setErrorMessage('Please enter both Login ID and Password!');
      return;
    }

    const matchedRest = allRestaurants.find(
      r => (r.loginId || '').toLowerCase().trim() === enteredId && (r.password || '').trim() === enteredPass
    );

    if (matchedRest) {
      onLoginRestaurant(matchedRest.id);
      setPinError(false);
      setErrorMessage('');
    } else {
      setPinError(true);
      setErrorMessage('Access Denied: Invalid Login ID or Password!');
    }
  };

  if (!restaurant) {
    return (
      <div className="flex-1 flex flex-col bg-[#11171d] text-[#eef1f4] font-sans p-6 overflow-y-auto select-none">
        
        {/* Toggle between Login and Register */}
        <div className="flex bg-[#1f2934] p-1 rounded-xl mb-4 border border-slate-800 shrink-0">
          <button
            onClick={() => setIsRegisterMode(false)}
            className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${!isRegisterMode ? 'bg-[#f25e0a] text-white shadow-md font-black' : 'text-slate-400 hover:text-white'}`}
          >
            SIGN IN
          </button>
          <button
            onClick={() => setIsRegisterMode(true)}
            className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${isRegisterMode ? 'bg-[#f25e0a] text-white shadow-md font-black' : 'text-slate-400 hover:text-white'}`}
          >
            REGISTER STORE
          </button>
        </div>

        {isRegisterMode ? (
          <div className="space-y-4">
            <div className="text-center my-2">
              <div className="inline-flex items-center gap-2 text-[#f25e0a] font-black text-xl tracking-tight mb-1">
                <span>Register Restaurant</span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">Join the platform and start accepting instant orders!</p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const name = regName.trim();
              const address = regAddress.trim() || 'Pernambut, Tamil Nadu';
              const categoriesList = regCategories.split(',').map(c => c.trim()).filter(Boolean);
              const loginId = regLoginId.trim(); // Mobile number acts as Login ID
              const password = regPassword.trim();
              const imgUrl = regImage.trim() || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=500&auto=format&fit=crop&q=60';
              
              if (name && loginId && password) {
                if (onRegisterRestaurant) {
                  onRegisterRestaurant(name, address, imgUrl, categoriesList, regLat || undefined, regLng || undefined, loginId, password, loginId);
                }
                setRegName('');
                setRegAddress('');
                setRegCategories('Biryani, Shawarma, Sandwich');
                setRegLoginId('');
                setRegPassword('');
                setRegImage('');
                setRegLat(null);
                setRegLng(null);
                setRegGpsError('');
                setIsRegisterMode(false);
              }
            }} className="space-y-3 bg-[#1f2934] p-5 rounded-3xl border border-slate-800 shadow-xl text-xs font-semibold text-slate-300">
              
              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Store Name *
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Al-Taj Arabian, Pernambut Cafe"
                  className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Store Mobile / Login ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={regLoginId}
                    onChange={(e) => setRegLoginId(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-bold"
                  />
                </div>
              </div>

              <p className="text-[8px] text-amber-500 font-extrabold uppercase tracking-wide">
                💡 Your Store Mobile number will also serve as your Sign In Login ID.
              </p>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Store Address *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!navigator.geolocation) {
                        setRegGpsError('Geolocation is not supported.');
                        return;
                      }
                      setRegIsGettingGPS(true);
                      setRegGpsError('');
                      navigator.geolocation.getCurrentPosition(
                        async (pos) => {
                          const { latitude, longitude } = pos.coords;
                          setRegLat(latitude);
                          setRegLng(longitude);
                          try {
                            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                            if (res.ok) {
                              const data = await res.json();
                              if (data.display_name) {
                                setRegAddress(data.display_name);
                              } else {
                                setRegAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                              }
                            } else {
                              setRegAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                            }
                          } catch (e) {
                            setRegAddress(`No. 12, Main Road, Pernambut (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
                          } finally {
                            setRegIsGettingGPS(false);
                          }
                        },
                        (err) => {
                          setRegIsGettingGPS(false);
                          setRegGpsError('GPS Access Denied. Setting mock coords.');
                          setRegLat(12.9378);
                          setRegLng(78.6974);
                          setRegAddress('Main Bazar Road, Pernambut, Tamil Nadu 635810');
                        },
                        { enableHighAccuracy: true, timeout: 8000 }
                      );
                    }}
                    className="text-[9px] font-black text-[#f25e0a] hover:text-orange-500 flex items-center gap-1 bg-[#1f2934] border border-slate-800 px-2 py-1 rounded-md cursor-pointer transition-all active:scale-95"
                  >
                    {regIsGettingGPS ? (
                      <>
                        <span className="w-2.5 h-2.5 border border-[#f25e0a] border-t-transparent rounded-full animate-spin"></span>
                        <span>Locating...</span>
                      </>
                    ) : (
                      <span>Fetch Live GPS 🎯</span>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  placeholder="e.g. 15 Gandhi Road, Pernambut"
                  className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-bold"
                />
                {regLat && regLng && (
                  <div className="mt-1 text-[8px] text-emerald-400 font-bold bg-emerald-950/20 px-2 py-0.5 rounded border border-emerald-900/30">
                    Live GPS Linked: {regLat.toFixed(4)}, {regLng.toFixed(4)}
                  </div>
                )}
                {regGpsError && (
                  <p className="text-[8.5px] text-amber-500 font-bold mt-1">⚠️ {regGpsError}</p>
                )}
              </div>

              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Categories (Comma Separated)
                </label>
                <input
                  type="text"
                  value={regCategories}
                  onChange={(e) => setRegCategories(e.target.value)}
                  className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-bold"
                />
              </div>

              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Store Banner Image URL (Optional)
                </label>
                <input
                  type="text"
                  value={regImage}
                  onChange={(e) => setRegImage(e.target.value)}
                  placeholder="Leave empty for preset image"
                  className="w-full text-sm bg-[#161e26] border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#f25e0a] font-semibold"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#f25e0a] hover:bg-orange-600 text-white font-black text-xs py-3 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer mt-2"
              >
                <PlusCircle className="w-4 h-4" /> Submit For Approval
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="text-center my-4">
              <div className="inline-flex items-center gap-2 text-[#f25e0a] font-black text-2xl tracking-tight mb-2">
                <span className="bg-[#f25e0a] text-white p-1.5 rounded-xl text-xs font-bold uppercase tracking-wider">Console</span>
                <span>Kitchen Portal</span>
              </div>
              <p className="text-xs text-slate-400 font-semibold">Sign in using separate credentials for each restaurant location</p>
            </div>

            {/* Form container */}
            <form onSubmit={handleRestLogin} className="space-y-4 bg-[#1f2934] p-5 rounded-3xl border border-slate-800 shadow-xl">
              
              {/* Login ID input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Login ID (Mobile / Store ID)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginIdInput}
                    onChange={(e) => {
                      setLoginIdInput(e.target.value);
                      setPinError(false);
                    }}
                    className={`w-full text-sm bg-[#161e26] border rounded-xl pl-9 pr-3 py-2.5 text-white focus:outline-none placeholder-slate-600 font-semibold ${
                      pinError ? 'border-red-500' : 'border-slate-800 focus:border-[#f25e0a]'
                    }`}
                    placeholder="Enter Store Mobile or Store ID"
                  />
                  <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setPinError(false);
                    }}
                    className={`w-full text-sm bg-[#161e26] border rounded-xl pl-9 pr-10 py-2.5 text-white focus:outline-none placeholder-slate-600 font-semibold ${
                      pinError ? 'border-red-500' : 'border-slate-800 focus:border-[#f25e0a]'
                    }`}
                    placeholder="Enter separate Password"
                  />
                  <Key className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {pinError && (
                <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-center">
                  <p className="text-[10px] text-red-400 font-extrabold flex items-center justify-center gap-1">
                    ⚠️ {errorMessage || 'Access Denied: Invalid Credentials!'}
                  </p>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#f25e0a] hover:bg-orange-600 text-white font-black text-xs py-3.5 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer mt-2"
              >
                <Store className="w-4 h-4" /> Verify & Connect Terminal
              </button>
            </form>
          </>
        )}

        {/* Registered Restaurants list (Informational only, no quick-fill buttons) */}
        <div className="mt-4 p-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300 space-y-2">
          <p className="font-extrabold text-[#f25e0a] uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <span>📋 REGISTERED RESTAURANT DIRECTORY</span>
          </p>
          <div className="space-y-1 text-[11px] font-medium divide-y divide-slate-800 max-h-[150px] overflow-y-auto pr-1">
            {allRestaurants.map((r) => (
              <div key={r.id} className="py-2 flex justify-between items-center text-slate-400 gap-2">
                <span className="text-white font-bold truncate">
                  {r.name}
                  {r.isApproved === false && (
                    <span className="text-[8px] bg-amber-500/10 text-amber-500 px-1 py-0.5 rounded ml-1 font-black">Pending</span>
                  )}
                </span>
                <span className="shrink-0">
                  ID: <code className="text-orange-400 font-mono font-bold bg-slate-900 px-1.5 py-0.5 rounded">{r.loginId || 'N/A'}</code> | Pass: <code className="text-orange-400 font-mono font-bold bg-slate-900 px-1.5 py-0.5 rounded">{r.password || 'N/A'}</code>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 p-4 rounded-2xl bg-slate-850 border border-slate-800 text-[10px] text-slate-400 font-semibold leading-relaxed text-center">
          ⚡ Each restaurant console exclusively streams and prints orders addressed to its location. Enter the specific unique login credentials for the chosen restaurant to unlock its kitchen receipts!
        </div>
      </div>
    );
  }

  if (restaurant && restaurant.isApproved === false) {
    return (
      <div className="flex-1 flex flex-col bg-[#11171d] text-[#eef1f4] font-sans p-6 overflow-y-auto select-none items-center justify-center">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
            <Clock className="w-8 h-8 text-[#f25e0a]" />
          </div>
          <div>
            <h3 className="text-base font-black text-white uppercase tracking-wider">⏳ Registration Submitted</h3>
            <p className="text-xs text-amber-500 font-extrabold mt-1">Pending Approval by Admin</p>
          </div>
          
          <div className="bg-[#1f2934] p-4 rounded-2xl border border-slate-800 text-left space-y-2.5">
            <p className="text-[11px] text-slate-300 font-medium leading-relaxed">
              Your store <strong className="text-white font-black">{restaurant.name}</strong> is awaiting review. Once approved, you will gain access to the active kitchen order stream.
            </p>
            <div className="border-t border-slate-800 pt-2 text-[10px] text-slate-400 space-y-1">
              <div>📍 <strong className="text-slate-300 font-bold">Address:</strong> {restaurant.address}</div>
              <div>🏷️ <strong className="text-slate-300">Categories:</strong> {restaurant.categories.join(', ')}</div>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 font-medium leading-normal">
            Contact the platform owner via the Owner App's Onboarding section to approve your registration instantly.
          </p>

          <button
            onClick={onLogoutRestaurant}
            className="w-full bg-[#1f2934] hover:bg-slate-800 text-slate-300 font-black text-[11px] py-2.5 rounded-xl transition-all cursor-pointer border border-slate-800 uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Sign Out / Go Back
          </button>
        </div>
      </div>
    );
  }

  // Filter orders addressed strictly to this logged-in restaurant
  const restaurantOrders = orders.filter(order => order.restaurantId === restaurant.id);

  // Filter orders based on active tab
  const tabOrders = restaurantOrders.filter(order => {
    if (activeTab === 'Preparing') {
      return order.status === OrderStatus.PLACED || order.status === OrderStatus.PREPARING || order.status === OrderStatus.OUT_OF_STOCK;
    } else if (activeTab === 'Ready') {
      return order.status === OrderStatus.READY;
    } else if (activeTab === 'Picked up') {
      return order.status === OrderStatus.PICKED_UP;
    }
    return false;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#eef1f4] text-neutral-800 font-sans select-none overflow-y-auto">
      
      {/* Top Selector: ORDERS vs BUSINESS vs MENU */}
      <div className="bg-[#f25e0a] px-4 pt-3 pb-3 shrink-0">
        <div className="bg-[#d44e05] p-1 rounded-2xl flex gap-1">
          <button 
            onClick={() => setActiveMainMode('orders')}
            className={`flex-1 py-2 text-[10.5px] font-black rounded-xl transition-all flex items-center justify-center gap-1 ${activeMainMode === 'orders' ? 'bg-white text-gray-900 shadow-sm' : 'text-white hover:bg-white/5'}`}
          >
            📦 ORDERS
          </button>
          <button 
            onClick={() => setActiveMainMode('business')}
            className={`flex-1 py-2 text-[10.5px] font-black rounded-xl transition-all flex items-center justify-center gap-1 ${activeMainMode === 'business' ? 'bg-white text-gray-900 shadow-sm' : 'text-white hover:bg-white/5'}`}
          >
            🏪 BUSINESS
          </button>
          <button 
            onClick={() => setActiveMainMode('menu')}
            className={`flex-1 py-2 text-[10.5px] font-black rounded-xl transition-all flex items-center justify-center gap-1 ${activeMainMode === 'menu' ? 'bg-white text-gray-900 shadow-sm' : 'text-white hover:bg-white/5'}`}
          >
            🍔 MENU
          </button>
        </div>
      </div>

      {activeMainMode === 'business' ? (
        // Business statistics tab
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          
          {/* Restaurant Online/Offline Status Toggle */}
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            restaurant.isOnline 
              ? 'bg-emerald-50 border-emerald-100' 
              : 'bg-slate-50 border-slate-200'
          }`}>
            <div>
              <h4 className={`text-[13px] font-black uppercase tracking-widest ${
                restaurant.isOnline ? 'text-emerald-700' : 'text-slate-600'
              }`}>
                {restaurant.isOnline ? '🟢 Accepting Orders' : '🔴 Store Closed'}
              </h4>
              <p className={`text-[10px] font-bold mt-0.5 ${
                restaurant.isOnline ? 'text-emerald-600/80' : 'text-slate-500'
              }`}>
                {restaurant.isOnline ? 'Visible to customers' : 'Not visible to customers'}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={restaurant.isOnline}
                onChange={(e) => {
                  if (onToggleRestaurantStatus) {
                    if (!e.target.checked) {
                      setShowOfflineModal(true);
                    } else {
                      onToggleRestaurantStatus(restaurant.id, true);
                    }
                  }
                }}
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
            </label>
          </div>

          {/* Google Pay Wallet & Payout Card */}
          <div className="bg-gradient-to-br from-[#1a1c24] to-[#2d3240] text-white p-5 rounded-3xl border border-gray-800 shadow-lg space-y-4 relative overflow-hidden">
            {/* Ambient glows */}
            <div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl"></div>
            <div className="absolute left-1/3 bottom-0 w-20 h-20 bg-orange-500/10 rounded-full blur-xl"></div>
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] bg-blue-500/20 text-blue-400 font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider border border-blue-500/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></span>
                  Google Pay Wallet
                </span>
                <p className="text-2xl font-black mt-2 text-white">
                  ₹{(restaurant.walletBalance || 0).toFixed(2)}
                </p>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Current Unbilled Wallet Balance</p>
              </div>
              
              <div className="w-10 h-10 bg-slate-800/80 rounded-2xl flex items-center justify-center border border-gray-700/50">
                <Wallet className="w-5 h-5 text-blue-400" />
              </div>
            </div>

            <div className="bg-slate-800/40 border border-gray-800 p-3 rounded-2xl space-y-2 text-[11px] font-bold text-gray-300">
              <div className="flex justify-between">
                <span className="text-gray-400 font-semibold">GPay UPI Account</span>
                <span className="font-mono text-white text-xs">{restaurant.gpayAccount || 'restaurant@okgpay'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-semibold">Payout Frequency</span>
                <span className="text-[#fc8019]">7 Days Cycle</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-semibold">Next Auto Credit</span>
                <span className="text-emerald-400">{restaurant.nextPayoutDate || '09-Jul-2026'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (onPayoutRestaurant) {
                    onPayoutRestaurant(restaurant.id);
                  }
                }}
                disabled={!restaurant.walletBalance || restaurant.walletBalance <= 0}
                className="w-full bg-[#34a853] hover:bg-green-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-slate-950 disabled:shadow-none font-black text-xs py-3 rounded-xl transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Simulate Immediate GPay Payout ⚡</span>
              </button>
              <p className="text-[9.5px] text-gray-400 text-center font-medium leading-relaxed">
                ℹ️ Delivery orders instantly add earnings to your wallet. Balance credits to your GPay account every 7 days, or use this simulator button to clear the cycle instantly!
              </p>
            </div>
          </div>

          {/* Operational Sales Summary (Dynamic Cards) */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-wide">Live Orders Summary</h3>
            <p className="text-base font-black text-gray-800 mt-1">Operational Indicators</p>
            
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="bg-orange-50 p-3 rounded-2xl border border-orange-150">
                <span className="text-[10px] text-orange-700 font-bold">Today's Orders</span>
                <p className="text-xl font-black text-orange-900 mt-1">{restaurantOrders.length}</p>
              </div>
              <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-150">
                <span className="text-[10px] text-emerald-700 font-bold">Today's Live Sales</span>
                <p className="text-xl font-black text-emerald-900 mt-1">
                  ₹{restaurantOrders.reduce((sum, o) => sum + o.itemTotal, 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Day-by-Day Sales History */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <span>📆 Day-by-Day Sales Records</span>
              </h4>
              <span className="text-[10px] bg-orange-100 text-[#f25e0a] font-extrabold px-2 py-0.5 rounded-md">Live Store</span>
            </div>
            
            <div className="space-y-3 text-xs">
              {restaurant.salesHistory && restaurant.salesHistory.length > 0 ? (
                [...restaurant.salesHistory].reverse().map((day, idx) => {
                  const isExpanded = expandedDate === day.date;
                  const dayOrders = getOrdersForDate(day.date);
                  
                  return (
                    <div 
                      key={day.date + idx} 
                      className={`border border-gray-100 rounded-2xl p-3 transition-all ${
                        isExpanded ? 'bg-slate-50/50 border-[#f25e0a]/30 shadow-xs' : 'bg-white hover:bg-slate-50/30'
                      }`}
                    >
                      <div 
                        onClick={() => setExpandedDate(isExpanded ? null : day.date)}
                        className="flex justify-between items-center cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${day.date === '02-Jul-2026' ? 'bg-[#f25e0a] animate-ping' : 'bg-emerald-500'}`}></span>
                          <span className="font-extrabold text-gray-800 text-[11.5px]">{day.date}</span>
                          {day.date === '02-Jul-2026' && (
                            <span className="text-[8px] bg-red-100 text-red-600 font-black px-1.5 py-0.2 rounded uppercase tracking-wider">Today</span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-black text-gray-900 text-xs">₹{day.amount.toFixed(2)}</p>
                            <p className="text-gray-400 text-[9px] font-semibold">{day.orderCount} orders</p>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-gray-150 space-y-2.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">
                              📋 Order Breakdown
                            </span>
                            <span className="text-[9px] font-black text-[#f25e0a] uppercase tracking-widest">
                              ₹{day.amount.toFixed(2)} Total
                            </span>
                          </div>

                          {dayOrders.length === 0 ? (
                            <div className="text-center py-6 bg-white rounded-xl border border-dashed border-gray-150 p-2 text-gray-400">
                              <p className="text-[10px] font-bold">No orders logged for this date yet.</p>
                              <p className="text-[8.5px] mt-0.5">Use the customer application to place orders at this restaurant!</p>
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                              {dayOrders.map((ord: any) => (
                                <div 
                                  key={ord.id} 
                                  className="bg-white p-3 rounded-xl border border-gray-100 shadow-3xs space-y-1.5 hover:border-gray-200 transition-colors"
                                >
                                  <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-extrabold text-gray-900">#{ord.shortId}</span>
                                      <span className="text-[9px] text-gray-400 font-bold">{ord.time}</span>
                                      {ord.isLive && (
                                        <span className="bg-red-50 text-red-600 text-[8px] font-black px-1.5 py-0.5 rounded border border-red-100 uppercase tracking-wider animate-pulse">Live</span>
                                      )}
                                    </div>
                                    <span className="font-black text-gray-900 text-[11px]">₹{ord.total.toFixed(2)}</span>
                                  </div>

                                  <div className="text-[10px] text-gray-500 leading-normal font-medium space-y-0.5">
                                    <div className="flex gap-1.5">
                                      <span className="font-black text-gray-400 shrink-0">Customer:</span>
                                      <span className="text-gray-700 font-bold">{ord.customerName}</span>
                                    </div>
                                    <div className="flex gap-1.5 items-start">
                                      <span className="font-black text-gray-400 shrink-0">Ordered:</span>
                                      <span className="text-gray-600 font-semibold">{ord.items.join(', ')}</span>
                                    </div>
                                  </div>

                                  <div className="flex justify-between items-center pt-2 border-t border-gray-50 text-[9px] font-black tracking-wider uppercase">
                                    <span className={`px-1.5 py-0.5 rounded ${ord.paymentMode === 'GPAY' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-amber-50 text-amber-800 border border-amber-100'}`}>
                                      💳 {ord.paymentMode}
                                    </span>
                                    <span className={`px-1.5 py-0.5 rounded ${
                                      ord.status === OrderStatus.DELIVERED ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                      ord.status === OrderStatus.OUT_OF_STOCK ? 'bg-red-50 text-red-700 border border-red-100' :
                                      'bg-orange-50 text-orange-700 border border-orange-100'
                                    }`}>
                                      {ord.status}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-center py-4 text-gray-400 font-bold text-[11px]">No sales logged yet.</p>
              )}
            </div>
          </div>

          {/* GPay Credit Logs / Payout History */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>💸 GPay Bank Payout Logs (7-Day Cycles)</span>
            </h4>
            
            <div className="space-y-2.5 text-[11px] font-bold">
              {restaurant.payoutHistory && restaurant.payoutHistory.length > 0 ? (
                restaurant.payoutHistory.map((payout, idx) => (
                  <div key={payout.txId + idx} className="bg-slate-50 p-3 rounded-2xl border border-gray-100 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 text-[10px] font-semibold">{payout.date}</span>
                      <span className="text-emerald-700 font-extrabold bg-emerald-100 px-2 py-0.5 rounded-md text-[9px] uppercase tracking-wider">
                        ✓ Credited to GPay
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[9px] text-gray-400">ID: {payout.txId}</span>
                      <span className="text-xs font-black text-gray-800">₹{payout.amount.toFixed(2)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-4 text-gray-400 font-bold text-[10px]">No payouts credited yet on this cycle.</p>
              )}
            </div>
          </div>
          
          {/* Configure Operating Hours Card */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
            <h4 className="text-xs font-extrabold text-gray-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#f25e0a]" />
              <span>Configure Operating Hours</span>
            </h4>
            <p className="text-[10px] text-gray-400 font-semibold leading-relaxed">
              Manually set opening and closing times. These values update the Customer App interface in real-time.
            </p>
            
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                  Opening Time
                </label>
                <input
                  type="text"
                  value={localOpensAt}
                  onChange={(e) => setLocalOpensAt(e.target.value)}
                  placeholder="e.g. 09:00 am"
                  className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                />
              </div>
              <div>
                <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                  Closing Time
                </label>
                <input
                  type="text"
                  value={localClosesAt}
                  onChange={(e) => setLocalClosesAt(e.target.value)}
                  placeholder="e.g. 11:00 pm"
                  className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onUpdateRestaurantHours && restaurant) {
                  onUpdateRestaurantHours(restaurant.id, localOpensAt, localClosesAt);
                  setSavedNotification(true);
                  setTimeout(() => setSavedNotification(false), 3000);
                }
              }}
              className="w-full bg-[#f25e0a] hover:bg-orange-600 text-white font-extrabold text-[11px] py-2.5 rounded-xl transition-all active:scale-95 shadow-sm"
            >
              Save & Sync Hours ⚡
            </button>

            {savedNotification && (
              <p className="text-[10px] text-emerald-600 font-black text-center animate-pulse">
                ✓ Operating hours saved & synced!
              </p>
            )}
          </div>

          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs">
            <h4 className="text-xs font-extrabold text-gray-800 mb-3">Partner Information</h4>
            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex justify-between border-b border-gray-50 pb-2">
                <span>Restaurant Name</span>
                <span className="font-bold text-gray-900">{restaurant.name}</span>
              </div>
              <div className="flex justify-between border-b border-gray-50 pb-2">
                <span>Address</span>
                <span className="font-semibold text-gray-900 text-right w-48 truncate">{restaurant.address}</span>
              </div>
              <div className="flex justify-between pb-3">
                <span>Opening hours</span>
                <span className="text-emerald-600 font-bold">{restaurant.opensAt || '09:00 am'} - {restaurant.closesAt}</span>
              </div>
              <div className="pt-2 border-t border-dashed border-gray-150">
                <button
                  type="button"
                  onClick={onLogoutRestaurant}
                  className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-black text-[11px] py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Disconnect Terminal / Switch Restaurant
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : activeMainMode === 'menu' ? (
        // Menu & Category management tab
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {/* Header Card */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-2xs space-y-2">
            <h3 className="text-sm font-black text-gray-800 flex items-center gap-1.5">
              <span>🍔 Menu & Category Manager</span>
            </h3>
            <p className="text-[11px] text-gray-400 font-semibold leading-relaxed">
              Organize your restaurant's menu by grouping items into categories. Control item stock visibility in the customer app in real-time.
            </p>
          </div>

          {/* Create New Category Card */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <FolderPlus className="w-4 h-4 text-[#f25e0a]" />
              <span>Create New Category</span>
            </h4>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const catName = newCategoryInput.trim();
              if (catName && onAddCategory) {
                onAddCategory(restaurant.id, catName);
                setNewCategoryInput('');
              }
            }} className="flex gap-2">
              <input
                type="text"
                required
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                placeholder="e.g. Cold Drinks, Starters..."
                className="flex-1 text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
              />
              <button
                type="submit"
                className="bg-[#f25e0a] hover:bg-orange-600 text-white font-black text-xs px-4 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>
          </div>

          {/* Add New Item Card */}
          <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-[#f25e0a]" />
                <span>Add New Menu Item</span>
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowAddDishForm(!showAddDishForm);
                  if (!dishCategory && restaurant.categories && restaurant.categories.length > 0) {
                    setDishCategory(restaurant.categories[0]);
                  }
                }}
                className="text-[11px] font-extrabold text-[#f25e0a] hover:underline cursor-pointer"
              >
                {showAddDishForm ? 'Collapse' : 'Expand Form'}
              </button>
            </div>

            {showAddDishForm && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const name = dishName.trim();
                const price = parseFloat(dishPrice);
                const desc = dishDesc.trim();
                const cat = dishCategory || (restaurant.categories && restaurant.categories[0]) || 'Biryani';
                
                if (name && !isNaN(price) && onAddDish) {
                  onAddDish(restaurant.id, cat, {
                    name,
                    price,
                    description: desc,
                    image: dishImage.trim()
                  });
                  setDishName('');
                  setDishPrice('');
                  setDishDesc('');
                  setDishImage('');
                  setShowAddDishForm(false);
                }
              }} className="space-y-3 pt-1 border-t border-gray-50">
                <div>
                  <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                    placeholder="e.g. Butter Paneer, Club Sandwich"
                    className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={dishPrice}
                      onChange={(e) => setDishPrice(e.target.value)}
                      placeholder="e.g. 150"
                      className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                      Category *
                    </label>
                    <select
                      value={dishCategory || (restaurant.categories && restaurant.categories[0]) || 'Biryani'}
                      onChange={(e) => setDishCategory(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                    >
                      {(restaurant.categories || ['Biryani', 'Shawarma', 'Sandwich', 'Chinese', 'South Indian', 'Dessert']).map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                    Description
                  </label>
                  <textarea
                    value={dishDesc}
                    onChange={(e) => setDishDesc(e.target.value)}
                    placeholder="Brief ingredients or savory description..."
                    rows={2}
                    className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">
                    Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-xs bg-slate-50 border border-gray-150 rounded-xl p-2.5 font-bold text-gray-800 focus:outline-none focus:border-[#f25e0a]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#f25e0a] hover:bg-orange-600 text-white font-black text-xs py-3 rounded-xl transition-all active:scale-95 shadow-sm uppercase tracking-wider"
                >
                  Create Item & Sync ⚡
                </button>
              </form>
            )}
          </div>

          {/* Categories & Dynamic Items List */}
          <div className="space-y-4">
            {/* Find distinct categories present in categories, or from existing items, and sort them */}
            {(() => {
              const categoriesList = restaurant.categories && restaurant.categories.length > 0 
                ? restaurant.categories 
                : Array.from(new Set(restaurant.menu.map(d => d.category)));

              return categoriesList.map(cat => {
                const categoryDishes = restaurant.menu.filter(d => d.category.toLowerCase() === cat.toLowerCase());
                
                return (
                  <div key={cat} className="bg-white rounded-3xl border border-gray-100 shadow-2xs overflow-hidden">
                    {/* Category Title bar */}
                    <div className="bg-slate-50 px-4 py-3 border-b border-gray-150 flex justify-between items-center">
                      <span className="font-extrabold text-xs text-gray-700 uppercase tracking-wider">
                        📂 {cat} <span className="ml-1 text-[10px] text-gray-400 font-semibold">({categoryDishes.length} Items)</span>
                      </span>
                    </div>

                    {/* Dishes list */}
                    <div className="divide-y divide-gray-50">
                      {categoryDishes.length > 0 ? (
                        categoryDishes.map(dish => (
                          <div key={dish.id} className="p-4 flex gap-3 justify-between items-start">
                            <div className="flex-1 min-w-0">
                              <h5 className="font-extrabold text-xs text-gray-900 truncate">{dish.name}</h5>
                              <p className="font-black text-[#f25e0a] text-[10px] mt-0.5">₹{dish.price.toFixed(2)}</p>
                              <p className="text-[10px] text-gray-400 font-medium line-clamp-2 mt-1 leading-normal">{dish.description || 'No description provided.'}</p>
                            </div>

                            <div className="flex flex-col items-end gap-2 shrink-0">
                              {/* Stock Switcher Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  if (dish.isAvailable !== false) {
                                    setDishToRestock(dish.id);
                                    setRestockDuration('manual');
                                  } else if (onToggleDishAvailability) {
                                    onToggleDishAvailability(restaurant.id, dish.id, true);
                                  }
                                }}
                                className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                                  dish.isAvailable !== false
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                                    : 'bg-red-100 text-red-800 border border-red-300 hover:bg-red-200'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${dish.isAvailable !== false ? 'bg-emerald-600 animate-pulse' : 'bg-red-600'}`}></span>
                                <span>{dish.isAvailable !== false ? 'In Stock' : 'Out of Stock'}</span>
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="p-4 text-center text-gray-400 text-[10px] font-semibold">No items under this category yet.</p>
                      )}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      ) : (
        // Core order management list (matches Screenshots)
        <div className="flex-1 flex flex-col overflow-hidden">
          
          {/* Sub Header / Online Toggle Bar */}
          <div className="bg-white px-4 py-3 border-b border-gray-100 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
              <div className="leading-tight">
                <h4 className="text-xs font-black text-gray-900 flex items-center gap-1">
                  <span>{restaurant.name}</span>
                  <span className="text-[10px] text-emerald-600 font-bold">Online</span>
                </h4>
                <p className="text-[9px] text-gray-400 font-medium">Open: {restaurant.opensAt || '09:00 am'} - {restaurant.closesAt}, Today</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button 
                onClick={onLogoutRestaurant}
                title="Switch Restaurant"
                className="text-gray-400 hover:text-red-500 transition-colors p-1.5 bg-gray-50 rounded-full flex items-center justify-center cursor-pointer border border-gray-100"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
              <button className="p-1.5 text-gray-400 hover:text-gray-600">
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Green Status bar */}
          <div className="bg-[#2eb85c] text-white text-[10px] font-bold px-4 py-2 flex justify-between items-center shrink-0">
            <span>🟢 You are online</span>
          </div>

          {/* Tabs header - Preparing, Ready, Picked Up */}
          <div className="bg-white border-b border-gray-200 flex shrink-0">
            {(['Preparing', 'Ready', 'Picked up'] as const).map(tab => {
              const count = restaurantOrders.filter(o => {
                if (tab === 'Preparing') return o.status === OrderStatus.PLACED || o.status === OrderStatus.PREPARING || o.status === OrderStatus.OUT_OF_STOCK;
                if (tab === 'Ready') return o.status === OrderStatus.READY;
                return o.status === OrderStatus.PICKED_UP;
              }).length;

              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 text-center py-3 text-xs font-black transition-all border-b-2 ${
                    activeTab === tab 
                      ? 'border-[#f25e0a] text-[#f25e0a]' 
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {tab} {count > 0 && <span className="ml-1.5 bg-[#f25e0a] text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">{count}</span>}
                </button>
              );
            })}
          </div>

          {/* Tab Orders Container */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {tabOrders.map(order => {
              const isSelected = selectedOrderDetails === order.id;
              
              return (
                <div 
                  key={order.id} 
                  className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs flex flex-col transition-all"
                >
                  
                  {/* Summary Header of Card */}
                  <div className="p-4 border-b border-gray-50 flex justify-between items-start">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 bg-orange-100 text-[#f25e0a] rounded-2xl flex items-center justify-center font-extrabold text-sm shadow-2xs shrink-0">
                        🛵
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-sm text-gray-900">#{order.shortId}</h4>
                          <span className="text-[10px] text-gray-400 font-bold">{order.createdAt}</span>
                        </div>
                        <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Order Total: ₹{order.itemTotal.toFixed(2)}</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => setSelectedOrderDetails(isSelected ? null : order.id)}
                      className="text-gray-400 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 px-2 py-1 rounded-xl flex items-center gap-0.5 text-[10px] font-bold"
                    >
                      {isSelected ? 'Hide Bill' : 'View Bill'} {isSelected ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Security Passcode Purple Ticket and Agent Assigned Status (Matches Screenshots) */}
                  <div className="px-4 py-3 bg-slate-50 border-b border-gray-50 flex justify-between items-center flex-wrap gap-2 text-xs">
                    
                    {/* Security Passcode */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Passcode</span>
                      <div className="relative overflow-hidden bg-[#7c4dff] text-white font-extrabold px-3 py-1 rounded-lg text-[11px] tracking-wide border-2 border-dashed border-[#5e35b1] select-none shadow-2xs">
                        {order.passcode}
                        {/* Cutouts on left and right */}
                        <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-3 bg-slate-50 rounded-r-full"></div>
                        <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-1.5 h-3 bg-slate-50 rounded-l-full"></div>
                      </div>
                    </div>

                    {/* Delivery Partner Assigned status */}
                    <div className="flex-1 min-w-[200px]">
                      {order.status === OrderStatus.OUT_OF_STOCK ? (
                      <p className="text-[10.5px] text-red-600 font-extrabold flex items-center gap-1.5 animate-pulse">
                        ⚠️ Out of Stock - waiting for customer selection...
                      </p>
                    ) : order.status === OrderStatus.PLACED || !order.deliveryPartnerId ? (
                        <p className="text-[10px] text-gray-500 font-semibold italic flex items-center gap-1">
                          🛵 Delivery Partner will be assigned as per order preparation time
                        </p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <img src={order.assignedPartnerAvatar} className="w-7 h-7 rounded-full object-cover border border-orange-100 shrink-0" alt="" />
                          <div className="leading-tight">
                            <p className="text-[10.5px] font-bold text-gray-800">
                              {order.assignedPartnerName} 
                              {order.status === OrderStatus.PREPARING && " is waiting"}
                              {order.status === OrderStatus.READY && " is waiting"}
                              {order.status === OrderStatus.PICKED_UP && " picked up the order"}
                              {order.status === OrderStatus.DELIVERED && " completed delivery"}
                            </p>
                            <p className="text-[9px] text-gray-400 font-semibold">
                              {order.status === OrderStatus.PREPARING && `Waiting since ${order.assignedPartnerWaitingMin || 16} mins`}
                              {order.status === OrderStatus.READY && "Ready for collection"}
                              {order.status === OrderStatus.PICKED_UP && "In Transit"}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Bill & Items Breakdown (Screenshot 3 details frame) */}
                  {isSelected && (
                    <div className="p-4 bg-white border-b border-gray-100 space-y-4">
                      
                      {/* Urgent Label & Header */}
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5">
                          <span className="bg-[#fc8019] text-white text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide">BOLT - URGENT ORDER</span>
                          <span className="text-[10.5px] font-extrabold text-neutral-800">{order.items.length} items</span>
                        </div>
                        <button className="text-gray-400 hover:text-gray-600">
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Items */}
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-xs font-bold text-gray-800">
                            <div className="flex items-center gap-2">
                              <span className="w-3 h-3 border border-red-500 flex items-center justify-center p-0.5 scale-90 shrink-0">
                                <span className="w-1 h-1 rounded-full bg-red-500"></span>
                              </span>
                              <span>{item.dish.name}</span>
                              <span className="text-orange-600 font-extrabold font-mono">x{item.quantity}</span>
                            </div>
                            <span>₹{(item.dish.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Special Notes (Cutlery message matching Screenshot 3) */}
                      {order.notes && (
                        <div className="bg-[#f2f4f7] border border-gray-200 rounded-xl p-2.5 text-xs text-gray-600 flex items-center gap-2">
                          <span>🍴</span>
                          <span className="font-semibold italic text-gray-700">{order.notes}</span>
                        </div>
                      )}

                      {/* Billing detail math */}
                      <div className="border-t border-dashed border-gray-200 pt-3 space-y-1.5 text-xs text-gray-500">
                        <div className="flex justify-between">
                          <span>Item total</span>
                          <span>₹{order.itemTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Packing charges</span>
                          <span>₹0.00</span>
                        </div>
                        <div className="flex justify-between font-black text-sm text-gray-900 border-t border-gray-100 pt-2">
                          <span>Bill Total</span>
                          <span>₹{order.itemTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Client info */}
                      <div className="bg-orange-50/50 p-2.5 rounded-xl text-xs flex justify-between items-center">
                        <div>
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Customer</span>
                          <p className="font-extrabold text-gray-800">{order.customerName}</p>
                        </div>
                        <a 
                          href={`tel:${order.customerPhone || ''}`}
                          className="bg-white border border-orange-200 text-[#fc8019] text-[10px] px-2.5 py-1 rounded-lg font-bold shadow-2xs hover:bg-orange-50 block text-center"
                        >
                          📞 Call Customer
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Warning message if DELAYED (Screenshot 6 visual warning indicator) */}
                  {order.status === OrderStatus.PREPARING && order.delayedMin && (
                    <div className="bg-red-50 text-red-700 px-4 py-2.5 text-[11px] font-bold border-b border-red-100 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                      <div>
                        <span>DELAYED BY {order.delayedMin.toFixed(1)} min • </span>
                        <span className="text-gray-500 font-medium">{order.customerName} might give a low rating for this order</span>
                      </div>
                    </div>
                  )}

                  {/* Bottom Action Section with custom timers/buttons (Screenshots 3, 4, 6, 7, 9) */}
                  <div className="p-4 bg-white">
                    {/* Preparing status (Accept / Mark ready timers) */}
                    {order.status === OrderStatus.PLACED && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => onUpdateStatus(order.id, OrderStatus.OUT_OF_STOCK)}
                          className="flex-1 py-3 border border-gray-200 rounded-2xl text-xs font-black text-red-600 border-red-200 hover:bg-red-50 bg-red-50/20"
                        >
                          REJECT / OUT OF STOCK?
                        </button>
                        <button 
                          onClick={() => onUpdateStatus(order.id, OrderStatus.PREPARING)}
                          className="flex-1 py-3 bg-[#f25e0a] hover:bg-[#d44e05] text-white rounded-2xl text-xs font-black shadow"
                        >
                          ACCEPT & PREPARE
                        </button>
                      </div>
                    )}

                    {order.status === OrderStatus.PREPARING && (
                      <div className="space-y-3">
                        {/* Preparation Alert Header */}
                        <div className="bg-orange-50 border border-orange-100 text-orange-800 text-[11px] font-semibold p-2.5 rounded-xl flex items-center gap-2">
                          <span className="bg-orange-600 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold text-[10px]">1</span>
                          <span>BOLT Order Preparation Time - Lower preparation time shown for fast delivery</span>
                        </div>

                        {/* Mark Ready Buttons */}
                        <div className="flex gap-2">
                          <button 
                            onClick={() => onUpdateStatus(order.id, OrderStatus.OUT_OF_STOCK)}
                            className="px-3 border border-red-200 text-red-600 rounded-2xl hover:bg-red-50 text-xs font-bold bg-red-50/10"
                          >
                            OUT OF STOCK?
                          </button>
                          
                          {/* Animated countdown or solid ready button */}
                          <button 
                            onClick={() => onUpdateStatus(order.id, OrderStatus.READY)}
                            className="flex-1 relative overflow-hidden py-3 bg-gradient-to-r from-[#fc8019] to-[#f25e0a] text-white rounded-2xl text-xs font-black shadow flex items-center justify-center gap-1 hover:brightness-95"
                          >
                            <span className="relative z-10">MARK FOOD READY NOW</span>
                            {/* Visual background progress simulation (Screenshot 4 style) */}
                            <div className="absolute left-0 top-0 bottom-0 bg-[#d44e05]/30" style={{ width: '60%' }}></div>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Ready state (Screenshot 7 Handover Timer countdown) */}
                    {order.status === OrderStatus.READY && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-3 flex justify-between items-center">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                          <div>
                            <p className="text-emerald-900 font-extrabold">Handover in 02:59 mins</p>
                            <p className="text-[10px] text-gray-500 font-medium">SANGAR KAMESH is waiting at the counter</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => onUpdateStatus(order.id, OrderStatus.PICKED_UP)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] px-3.5 py-2 rounded-xl shadow"
                        >
                          CONFIRM HANDOVER
                        </button>
                      </div>
                    )}

                    {/* Picked up state (Screenshot 9 handover checklist confirmation) */}
                    {order.status === OrderStatus.PICKED_UP && (
                      <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                          <div>
                            <p className="text-emerald-900 font-extrabold">Order Handover Complete</p>
                            <p className="text-[10px] text-emerald-700 font-bold">Rider is delivering to customer</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => onUpdateStatus(order.id, OrderStatus.DELIVERED)}
                          className="bg-slate-800 text-white text-[10px] px-3 py-1.5 rounded-lg font-bold"
                        >
                          Simulate Delivery
                        </button>
                      </div>
                    )}

                    {/* Delivered state */}
                    {order.status === OrderStatus.DELIVERED && (
                      <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 flex items-center gap-2 text-xs font-semibold text-gray-600">
                        <CheckCircle className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Order delivered to customer pournadevi safely.</span>
                      </div>
                    )}

                    {/* Out of Stock state */}
                    {order.status === OrderStatus.OUT_OF_STOCK && (
                      <div className="bg-red-50 border border-red-150 rounded-2xl p-3.5 text-center text-xs font-black text-red-700">
                        ⏳ Waiting for customer to select alternative items...
                      </div>
                    )}

                  </div>
                </div>
              );
            })}

            {tabOrders.length === 0 && (
              <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-gray-200 my-8">
                {/* Visual element: cooking wok */}
                <div className="relative w-28 h-28 mx-auto mb-4 bg-orange-50/50 rounded-full flex items-center justify-center">
                  <span className="text-5xl animate-bounce">🍳</span>
                  <span className="absolute text-xl right-2 top-2 animate-pulse">🔥</span>
                </div>
                <h4 className="font-black text-gray-800 text-sm">No Active Orders</h4>
                <p className="text-xs text-gray-400 mt-1.5 leading-relaxed max-w-[240px] mx-auto">
                  Orders that are currently getting prepared will be shown here. Use the Customer App to place an order!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Restock Duration Selection Modal */}
      {dishToRestock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-4">
          <div 
            className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 fade-in duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-slate-50 p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800 text-sm">Out of Stock</h3>
              <button 
                onClick={() => setDishToRestock(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 transition-colors"
              >
                <span className="text-lg leading-none">×</span>
              </button>
            </div>
            
            <div className="p-5">
              <p className="text-xs font-bold text-slate-500 mb-4">When will this item be restocked?</p>
              
              <div className="space-y-2">
                {[
                  { id: '15m', label: 'After 15 mins' },
                  { id: '30m', label: 'After 30 mins' },
                  { id: '1h', label: 'After 1 hour' },
                  { id: '2h', label: 'After 2 hours' },
                  { id: 'next', label: 'Next working date' },
                  { id: 'manual', label: 'When I manually turn it on' },
                ].map(option => (
                  <label 
                    key={option.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                      restockDuration === option.id 
                        ? 'border-[#f25e0a] bg-orange-50/50' 
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      restockDuration === option.id ? 'border-[#f25e0a]' : 'border-slate-300'
                    }`}>
                      {restockDuration === option.id && <div className="w-2 h-2 rounded-full bg-[#f25e0a]" />}
                    </div>
                    <span className={`text-xs font-bold ${restockDuration === option.id ? 'text-orange-700' : 'text-slate-700'}`}>
                      {option.label}
                    </span>
                    <input 
                      type="radio" 
                      name="restockDuration" 
                      className="sr-only" 
                      checked={restockDuration === option.id}
                      onChange={() => setRestockDuration(option.id)}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setDishToRestock(null)}
                className="flex-1 py-3 text-xs font-black text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onToggleDishAvailability) {
                    onToggleDishAvailability(restaurant.id, dishToRestock, false, restockDuration);
                  }
                  setDishToRestock(null);
                }}
                className="flex-1 py-3 text-xs font-black text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors shadow-md"
              >
                Confirm Out of Stock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Duration Selection Modal */}
      {showOfflineModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-4">
          <div 
            className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 fade-in duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-slate-50 p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800 text-sm">Close Store</h3>
              <button 
                onClick={() => setShowOfflineModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 transition-colors"
              >
                <span className="text-lg leading-none">×</span>
              </button>
            </div>
            
            <div className="p-5">
              <p className="text-xs font-bold text-slate-500 mb-4">When should the store automatically open again?</p>
              
              <div className="space-y-2">
                {[
                  { id: '15m', label: 'After 15 mins' },
                  { id: '30m', label: 'After 30 mins' },
                  { id: '1h', label: 'After 1 hour' },
                  { id: '2h', label: 'After 2 hours' },
                  { id: 'next', label: 'Next working date' },
                  { id: 'manual', label: 'When I manually turn it on' },
                ].map(option => (
                  <label 
                    key={option.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                      offlineDuration === option.id 
                        ? 'border-[#f25e0a] bg-orange-50/50' 
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      offlineDuration === option.id ? 'border-[#f25e0a]' : 'border-slate-300'
                    }`}>
                      {offlineDuration === option.id && <div className="w-2 h-2 rounded-full bg-[#f25e0a]" />}
                    </div>
                    <span className={`text-xs font-bold ${offlineDuration === option.id ? 'text-orange-700' : 'text-slate-700'}`}>
                      {option.label}
                    </span>
                    <input 
                      type="radio" 
                      name="offlineDuration" 
                      className="sr-only" 
                      checked={offlineDuration === option.id}
                      onChange={() => setOfflineDuration(option.id)}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setShowOfflineModal(false)}
                className="flex-1 py-3 text-xs font-black text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onToggleRestaurantStatus) {
                    onToggleRestaurantStatus(restaurant.id, false);
                  }
                  setShowOfflineModal(false);
                }}
                className="flex-1 py-3 text-xs font-black text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors shadow-md"
              >
                Confirm Offline
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
