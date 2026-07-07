import React, { useState, useEffect } from 'react';
import { Restaurant, Dish, Order, OrderStatus, OrderItem, Customer, DeliveryPartner } from '../types';
import { Search, Heart, Star, ShoppingBag, ChevronRight, X, Minus, Plus, Compass, Clock, MapPin, CheckCircle, ArrowLeft, LogOut, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import GoogleMapLiveTracker from './GoogleMapLiveTracker';

interface CustomerAppProps {
  restaurants: Restaurant[];
  orders: Order[];
  partners: DeliveryPartner[];
  onPlaceOrder: (restaurant: Restaurant, items: OrderItem[], notes: string, paymentMode: 'GPAY' | 'COD') => void;
  activeOrder?: Order;
  customer: Customer | null;
  onLogin: (customer: Customer) => void;
  onLogout: () => void;
  onSwapOrderItem?: (orderId: string, oldDishId: string, newDish: Dish) => void;
  onAddOrderReview: (orderId: string, rating: number, review: string) => void;
  onCancelOrder?: (orderId: string) => void;
}

export default function CustomerApp({ restaurants, orders, partners, onPlaceOrder, activeOrder, customer, onLogin, onLogout, onSwapOrderItem, onAddOrderReview, onCancelOrder }: CustomerAppProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [instructions, setInstructions] = useState('Do not send cutlery');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [filterBolt, setFilterBolt] = useState(false);
  const [filterOffers, setFilterOffers] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(['rest-1']);
  const [showActiveTracking, setShowActiveTracking] = useState(false);
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<'GPAY' | 'COD'>('COD');
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [reviewInput, setReviewInput] = useState<string>('');

  // OTP simulation states
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [typedOtp, setTypedOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpTimer, setOtpTimer] = useState(60);
  const [otpError, setOtpError] = useState('');
  const [smsNotification, setSmsNotification] = useState<string | null>(null);

  // Rider live tracking progress (0 to 1)
  const [riderProgress, setRiderProgress] = useState(0);

  // Checkout Address Editing & GPS
  const [isEditingCheckoutAddress, setIsEditingCheckoutAddress] = useState(false);
  const [checkoutDoorNo, setCheckoutDoorNo] = useState('');
  const [checkoutStreet, setCheckoutStreet] = useState('');
  const [checkoutCity, setCheckoutCity] = useState('');
  const [checkoutLat, setCheckoutLat] = useState<number | null>(null);
  const [checkoutLng, setCheckoutLng] = useState<number | null>(null);
  const [isCheckoutDetecting, setIsCheckoutDetecting] = useState(false);
  const [checkoutGpsError, setCheckoutGpsError] = useState('');

  // Address re-confirmation modal before order is finalized
  const [showAddressConfirmModal, setShowAddressConfirmModal] = useState(false);
  const [confirmPlacedTime, setConfirmPlacedTime] = useState('');

  // Sync checkout address states when cart is opened or customer updates
  useEffect(() => {
    if (isCartOpen && customer) {
      const parts = customer.address.split(',');
      if (parts.length >= 3) {
        setCheckoutDoorNo(parts[0]?.trim() || '');
        setCheckoutStreet(parts[1]?.trim() || '');
        setCheckoutCity(parts.slice(2).join(', ').trim() || '');
      } else {
        setCheckoutDoorNo('');
        setCheckoutStreet(customer.address);
        setCheckoutCity('Pernambut, Tamil Nadu');
      }
      setCheckoutLat(customer.latitude || null);
      setCheckoutLng(customer.longitude || null);
      setIsEditingCheckoutAddress(false);
      setCheckoutGpsError('');
    }
  }, [isCartOpen, customer]);

  const handleGetCheckoutLocation = () => {
    if (!navigator.geolocation) {
      setCheckoutGpsError("Geolocation is not supported by your browser");
      return;
    }
    
    setIsCheckoutDetecting(true);
    setCheckoutGpsError('');
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCheckoutLat(latitude);
        setCheckoutLng(longitude);
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
          if (response.ok) {
            const data = await response.json();
            const addressObj = data.address || {};
            
            const door = addressObj.house_number || addressObj.building || 'No. 12';
            const street = addressObj.road || addressObj.suburb || addressObj.neighbourhood || 'Gandhi Street';
            const city = addressObj.city || addressObj.town || addressObj.village || addressObj.state_district || 'Pernambut';
            const state = addressObj.state || 'Tamil Nadu';
            const postcode = addressObj.postcode || '635810';
            
            setCheckoutDoorNo(door);
            setCheckoutStreet(street);
            setCheckoutCity(`${city}, ${state} ${postcode}`.trim());
            setCheckoutGpsError('');
          } else {
            setCheckoutDoorNo('No. 12');
            setCheckoutStreet(`Main Rd (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
            setCheckoutCity('Pernambut, Tamil Nadu');
          }
        } catch (err) {
          console.error(err);
          setCheckoutDoorNo('No. 12');
          setCheckoutStreet(`Main Rd (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
          setCheckoutCity('Pernambut, Tamil Nadu');
        } finally {
          setIsCheckoutDetecting(false);
        }
      },
      (error) => {
        setIsCheckoutDetecting(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setCheckoutGpsError("GPS Access Denied. Setting fallback coordinates.");
            break;
          case error.POSITION_UNAVAILABLE:
            setCheckoutGpsError("GPS position unavailable.");
            break;
          case error.TIMEOUT:
            setCheckoutGpsError("Request timed out. Try again.");
            break;
          default:
            setCheckoutGpsError("Failed to get live position.");
        }
        setCheckoutLat(12.9360);
        setCheckoutLng(78.6950);
        setCheckoutDoorNo('No. 18/1');
        setCheckoutStreet('Bakkar Hussain Street');
        setCheckoutCity('Pernambut, Tamil Nadu 635810');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveCheckoutAddress = () => {
    if (!customer) return;
    const combined = [checkoutDoorNo, checkoutStreet, checkoutCity]
      .map(s => s.trim())
      .filter(Boolean)
      .join(', ');
      
    if (!combined) {
      alert("Address cannot be empty!");
      return;
    }

    onLogin({
      ...customer,
      address: combined,
      latitude: checkoutLat || undefined,
      longitude: checkoutLng || undefined
    });
    setIsEditingCheckoutAddress(false);
  };

  // Smoothly animate rider movement when status is PICKED_UP
  useEffect(() => {
    if (activeOrder && activeOrder.status === OrderStatus.PICKED_UP) {
      // Start moving rider smoothly from Restaurant (0) to Customer (1)
      const interval = setInterval(() => {
        setRiderProgress(prev => {
          if (prev >= 1) {
            return 1; // Stay at destination
          }
          return prev + 0.0033; // Complete route in ~30 seconds (0.0033 per 100ms)
        });
      }, 100);
      return () => clearInterval(interval);
    } else {
      setRiderProgress(0);
    }
  }, [activeOrder?.status, activeOrder?.id]);

  // Interpolate coordinates along the road path for SANGAR KAMESH
  const getRiderCoordinate = (progress: number) => {
    const points = [
      { x: 115, y: 115 }, // Restaurant (Star Arabian Kitchen)
      { x: 115, y: 250 }, // Junction 1
      { x: 250, y: 250 }, // Junction 2
      { x: 250, y: 355 }, // Junction 3
      { x: 113, y: 355 }  // Customer Home
    ];

    const segs = [135, 135, 105, 137]; // Segment lengths
    const total = 512;
    const targetDist = progress * total;

    let accumulated = 0;
    for (let i = 0; i < segs.length; i++) {
      if (targetDist <= accumulated + segs[i]) {
        const segProgress = (targetDist - accumulated) / segs[i];
        const pStart = points[i];
        const pEnd = points[i + 1];
        return {
          x: pStart.x + (pEnd.x - pStart.x) * segProgress,
          y: pStart.y + (pEnd.y - pStart.y) * segProgress
        };
      }
      accumulated += segs[i];
    }
    return points[points.length - 1];
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (otpSent && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpSent, otpTimer]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')} mins`;
  };

  const getSimilarPriceAlternatives = (originalDish: Dish, restaurantId: string) => {
    const activeOrderRestaurant = restaurants.find(r => r.id === restaurantId);
    const restaurantMenu = activeOrderRestaurant?.menu || [];
    const alreadyOrderedIds = activeOrder?.items.map(item => item.dish.id) || [];
    const otherDishes = restaurantMenu.filter(d => d.id !== originalDish.id && !alreadyOrderedIds.includes(d.id));
    
    return otherDishes
      .map(dish => ({
        dish,
        diff: Math.abs(dish.price - originalDish.price)
      }))
      .sort((a, b) => a.diff - b.diff)
      .slice(0, 3)
      .map(item => item.dish);
  };

  // Login inputs
  const [typedName, setTypedName] = useState('');
  const [typedPhone, setTypedPhone] = useState('');
  
  // 3-part address states
  const [typedDoorNo, setTypedDoorNo] = useState('');
  const [typedStreet, setTypedStreet] = useState('');
  const [typedCity, setTypedCity] = useState('');
  
  const [typedAddress, setTypedAddress] = useState('');
  const [activeProfileSelect, setActiveProfileSelect] = useState('');

  // Synchronize 3-part address to typedAddress
  useEffect(() => {
    const combined = [typedDoorNo, typedStreet, typedCity]
      .map(s => s.trim())
      .filter(Boolean)
      .join(', ');
    setTypedAddress(combined);
  }, [typedDoorNo, typedStreet, typedCity]);

  // Geolocation states
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [custLat, setCustLat] = useState<number | null>(null);
  const [custLng, setCustLng] = useState<number | null>(null);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }
    
    setIsDetectingLocation(true);
    setLocationError('');
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCustLat(latitude);
        setCustLng(longitude);
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
          if (response.ok) {
            const data = await response.json();
            const addressObj = data.address || {};
            
            const door = addressObj.house_number || addressObj.building || 'No. 12';
            const street = addressObj.road || addressObj.suburb || addressObj.neighbourhood || 'Ghandhi Street';
            const city = addressObj.city || addressObj.town || addressObj.village || addressObj.state_district || 'Pernambut';
            const state = addressObj.state || 'Tamil Nadu';
            const postcode = addressObj.postcode || '635810';
            
            setTypedDoorNo(door);
            setTypedStreet(street);
            setTypedCity(`${city}, ${state} ${postcode}`.trim());
            setLocationError('');
          } else {
            setTypedDoorNo('Lat ' + latitude.toFixed(4));
            setTypedStreet('Lon ' + longitude.toFixed(4));
            setTypedCity('Pernambut, Tamil Nadu');
          }
        } catch (err) {
          console.error(err);
          setTypedDoorNo('Lat ' + latitude.toFixed(4));
          setTypedStreet('Lon ' + longitude.toFixed(4));
          setTypedCity('Pernambut, Tamil Nadu');
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        setIsDetectingLocation(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("GPS access denied. Please allow location permissions.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("GPS position unavailable.");
            break;
          case error.TIMEOUT:
            setLocationError("Request timed out. Try again.");
            break;
          default:
            setLocationError("Failed to get live position.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const demoUsers = [
    { name: 'pournadevi', phone: '+91 98452 10452', address: '18/1, bakkar hussain street 4th pernambut, Pernampattu, Tamil Nadu 635810, India' },
    { name: 'kavinraj', phone: '+91 94432 87361', address: '5/2, Gandhi Road, Pernambut, Tamil Nadu 635810, India' },
    { name: 'madhumitha', phone: '+91 98941 23456', address: '12, Railway Station Road, Pernambut, Tamil Nadu 635810, India' }
  ];

  const handleDemoSelect = (user: typeof demoUsers[0]) => {
    setTypedName(user.name);
    setTypedPhone(user.phone);
    setActiveProfileSelect(user.name);
    
    // Parse address parts for 3-part inputs
    const parts = user.address.split(',');
    if (parts.length >= 3) {
      setTypedDoorNo(parts[0]?.trim() || '');
      setTypedStreet(parts[1]?.trim() || '');
      setTypedCity(parts.slice(2).join(', ').trim() || '');
    } else {
      setTypedDoorNo('');
      setTypedStreet(parts[0]?.trim() || '');
      setTypedCity('Pernambut');
    }
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedName.trim() || !typedPhone.trim() || !typedAddress.trim()) {
      alert("Please fill in all fields or select a profile!");
      return;
    }

    setIsSendingOtp(true);
    setOtpError('');
    setSmsNotification(null);
    
    // Simulate API network delay
    setTimeout(() => {
      const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
      setGeneratedOtp(code);
      setOtpSent(true);
      setIsSendingOtp(false);
      setOtpTimer(60);
      setTypedOtp('');
      
      // Show simulated SMS pop-up banner
      setSmsNotification(`📨 SMS received from "QuickBolt": Your food delivery authentication OTP is ${code}. Valid for 5 minutes.`);
    }, 1200);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (typedOtp === generatedOtp || typedOtp === '1234' || typedOtp === '123456') {
      onLogin({
        name: typedName.trim(),
        phone: typedPhone.trim(),
        address: typedAddress.trim(),
        latitude: custLat || undefined,
        longitude: custLng || undefined
      });
      setOtpSent(false);
      setSmsNotification(null);
    } else {
      setOtpError('Invalid OTP code. Please enter the correct code shown in the SMS alert above.');
    }
  };

  // Categories as shown in Screenshot 1
  const categoriesList = [
    { name: 'Sandwich', icon: '🥪', img: 'https://images.unsplash.com/photo-1567234669003-dce7a7a88821?w=120&auto=format&fit=crop&q=60' },
    { name: 'Shawarma', icon: '🌯', img: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=120&auto=format&fit=crop&q=60' },
    { name: 'Chinese', icon: '🍜', img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=120&auto=format&fit=crop&q=60' },
    { name: 'Biryani', icon: '🍛', img: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=120&auto=format&fit=crop&q=60' },
    { name: 'South Indian', icon: '🥞', img: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=120&auto=format&fit=crop&q=60' },
  ];

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id]
    );
  };

  const addToCart = (dish: Dish) => {
    setCart(prev => {
      const existing = prev.find(item => item.dish.id === dish.id);
      if (existing) {
        return prev.map(item => 
          item.dish.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const updateQuantity = (dishId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.dish.id === dishId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter((item): item is OrderItem => item !== null);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + (item.dish.price * item.quantity), 0);
  };

  const handleCheckout = () => {
    if (!selectedRestaurant || cart.length === 0) return;
    // Set simulated target order placed time
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setConfirmPlacedTime(timeStr);
    setShowAddressConfirmModal(true);
  };

  const handleFinalConfirmCheckout = () => {
    if (!selectedRestaurant || cart.length === 0) return;
    onPlaceOrder(selectedRestaurant, cart, instructions, selectedPaymentMode);
    setCart([]);
    setIsCartOpen(false);
    setSelectedRestaurant(null);
    setShowAddressConfirmModal(false);
    setShowActiveTracking(true);
  };

  // Filter restaurants
  const onlineRestaurants = restaurants.filter(rest => {
    if (rest.isApproved === false) return false;
    if (rest.isOnline === false) return false;
    if (filterBolt && rest.deliveryTimeMax > 15) return false;
    if (filterOffers && !rest.offers) return false;
    if (selectedCategory) {
      const hasCat = rest.categories.some(c => c.toLowerCase() === selectedCategory.toLowerCase()) || 
                     rest.menu.some(d => d.category.toLowerCase() === selectedCategory.toLowerCase());
      if (!hasCat) return false;
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchName = rest.name.toLowerCase().includes(query);
      const matchMenu = rest.menu.some(d => d.name.toLowerCase().includes(query));
      if (!matchName && !matchMenu) return false;
    }
    return true;
  });

  const offlineRestaurants = restaurants.filter(rest => {
    if (rest.isApproved === false) return false;
    if (rest.isOnline === true) return false;
    if (filterBolt && rest.deliveryTimeMax > 15) return false;
    if (filterOffers && !rest.offers) return false;
    if (selectedCategory) {
      const hasCat = rest.categories.some(c => c.toLowerCase() === selectedCategory.toLowerCase()) || 
                     rest.menu.some(d => d.category.toLowerCase() === selectedCategory.toLowerCase());
      if (!hasCat) return false;
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchName = rest.name.toLowerCase().includes(query);
      const matchMenu = rest.menu.some(d => d.name.toLowerCase().includes(query));
      if (!matchName && !matchMenu) return false;
    }
    return true;
  });

  const hasAnyRestaurants = onlineRestaurants.length > 0 || offlineRestaurants.length > 0;

  if (!customer) {
    return (
      <div className="flex-1 flex flex-col bg-slate-50 text-neutral-800 font-sans p-5 overflow-y-auto relative">
        
        {/* Animated Simulated SMS Notification Banner */}
        <AnimatePresence>
          {smsNotification && (
            <motion.div 
              initial={{ opacity: 0, y: -40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="absolute top-4 left-4 right-4 z-50 bg-neutral-900/95 text-white rounded-2xl p-3 border border-neutral-800 shadow-xl backdrop-blur-xs"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#fc8019] animate-ping shrink-0"></span>
                <span className="text-[10px] text-orange-400 font-black uppercase tracking-widest">MESSAGES • Just Now</span>
                <button 
                  onClick={() => setSmsNotification(null)}
                  className="ml-auto text-neutral-500 hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-neutral-200 font-extrabold leading-relaxed">
                {smsNotification}
              </p>
              <div className="mt-2 flex gap-1.5 pt-2 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setTypedOtp(generatedOtp);
                    setSmsNotification(null);
                  }}
                  className="bg-orange-500/20 text-orange-400 border border-orange-500/30 font-black text-[9px] px-2.5 py-1 rounded-lg hover:bg-orange-500 hover:text-white transition-all cursor-pointer"
                >
                  ⚡ Autofill OTP ({generatedOtp})
                </button>
                <button
                  type="button"
                  onClick={() => setSmsNotification(null)}
                  className="bg-neutral-800 text-neutral-400 font-bold text-[9px] px-2.5 py-1 rounded-lg hover:bg-neutral-700 transition-all cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-center my-6">
          <div className="inline-flex items-center gap-1.5 text-[#fc8019] font-black text-3xl tracking-tight mb-2">
            <span className="bg-[#fc8019] text-white px-2 py-1 rounded-xl text-sm font-bold uppercase tracking-widest">Bolt</span>
            <span>feastfood</span>
          </div>
          <p className="text-xs text-gray-500 font-medium">Fastest food delivery with instant status feeds</p>
        </div>

        {!otpSent ? (
          <>
            {/* Step 1: Input Mobile Number & Personal Details */}
            <form onSubmit={handleSendOtp} className="space-y-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-2xs">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest pl-0.5">Mobile Login Details</h3>
              
              <div>
                <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={typedName}
                  onChange={(e) => {
                    setTypedName(e.target.value);
                    setActiveProfileSelect('');
                  }}
                  className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 text-gray-800 font-bold focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                  placeholder="e.g. feast food"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-1">
                  Mobile Phone Number
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-400 font-bold">🇮🇳 +91</span>
                  <input
                    type="tel"
                    required
                    value={typedPhone ? typedPhone.replace('+91', '').trim() : ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9xX\s-]/g, '');
                      setTypedPhone(val ? '+91 ' + val : '');
                      setActiveProfileSelect('');
                    }}
                    className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 pl-14 text-gray-800 font-bold focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                    placeholder="e.g. 7092xxxx17"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center pl-0.5">
                  <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">
                    Delivery Address
                  </label>
                  <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={isDetectingLocation}
                    className="text-[9px] font-black text-orange-500 hover:text-orange-600 flex items-center gap-1 bg-orange-50 hover:bg-orange-100/80 px-2 py-1 rounded-lg transition-all cursor-pointer shadow-3xs"
                  >
                    {isDetectingLocation ? (
                      <>
                        <span className="w-2.5 h-2.5 border border-orange-500 border-t-transparent rounded-full animate-spin"></span>
                        <span>Locating...</span>
                      </>
                    ) : (
                      <>
                        <Compass className="w-3 h-3 animate-pulse text-orange-500" />
                        <span>Use Live GPS</span>
                      </>
                    )}
                  </button>
                </div>
                {locationError && (
                  <p className="text-[9px] text-red-500 font-bold pl-0.5">⚠️ {locationError}</p>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <span className="block text-[8px] font-black text-gray-400 uppercase mb-0.5 ml-1">Door No.</span>
                    <input
                      type="text"
                      required
                      value={typedDoorNo}
                      onChange={(e) => {
                        setTypedDoorNo(e.target.value);
                        setActiveProfileSelect('');
                      }}
                      className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 text-gray-800 font-bold focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                      placeholder="e.g. 18/1"
                    />
                  </div>
                  
                  <div className="col-span-2">
                    <span className="block text-[8px] font-black text-gray-400 uppercase mb-0.5 ml-1">Street / Locality</span>
                    <input
                      type="text"
                      required
                      value={typedStreet}
                      onChange={(e) => {
                        setTypedStreet(e.target.value);
                        setActiveProfileSelect('');
                      }}
                      className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 text-gray-800 font-bold focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                      placeholder="e.g. bakkar hussain street"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[8px] font-black text-gray-400 uppercase mb-0.5 ml-1">City / Town</span>
                  <input
                    type="text"
                    required
                    value={typedCity}
                    onChange={(e) => {
                      setTypedCity(e.target.value);
                      setActiveProfileSelect('');
                    }}
                    className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 text-gray-800 font-bold focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                    placeholder="e.g. Pernambut"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSendingOtp}
                className="w-full bg-[#fc8019] hover:bg-orange-600 disabled:bg-orange-300 text-white font-black text-xs py-3 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSendingOtp ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Sending SMS OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification OTP 📨</span>
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          /* Step 2: Enter OTP Code Screen */
          <div className="space-y-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-2xs">
            <div className="flex items-center gap-1 text-xs font-bold text-gray-400">
              <button 
                onClick={() => setOtpSent(false)}
                className="text-gray-400 hover:text-gray-800 transition-colors flex items-center gap-1 py-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Edit details
              </button>
            </div>

            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center mx-auto mb-2.5 text-xl">
                💬
              </div>
              <h3 className="text-sm font-black text-gray-800">Verify Mobile Number</h3>
              <p className="text-[11px] text-gray-400 font-bold mt-1 leading-relaxed">
                An SMS with a 6-digit OTP has been dispatched to <span className="text-gray-800">{typedPhone}</span>
              </p>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-1.5 text-center">
                  Enter 6-Digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={typedOtp}
                  onChange={(e) => {
                    setTypedOtp(e.target.value.replace(/\D/g, ''));
                    setOtpError('');
                  }}
                  className="w-full text-center text-lg tracking-widest bg-slate-50 border border-gray-100 rounded-xl p-3 text-gray-800 font-black focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                  placeholder="------"
                />
              </div>

              {otpError && (
                <p className="text-[10px] text-red-500 font-bold text-center">{otpError}</p>
              )}

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs py-3 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase cursor-pointer"
              >
                Verify & Login ⚡
              </button>

              <div className="text-center pt-2">
                {otpTimer > 0 ? (
                  <span className="text-[10px] text-gray-400 font-bold">
                    Resend SMS OTP in <span className="text-orange-500">{otpTimer}s</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="text-[10px] text-[#fc8019] hover:underline font-extrabold cursor-pointer"
                  >
                    Resend SMS OTP 🔄
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        <div className="text-center mt-6 p-4 rounded-2xl bg-orange-50 border border-orange-100 text-[10px] text-orange-800 font-semibold leading-relaxed">
          💡 Placing an order will automatically synchronize live payloads across the active Restaurant kitchen console and Delivery rider screen!
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-y-auto relative text-neutral-800 font-sans">
      
      {/* Header and Search / Switcher to Active order */}
      {!selectedRestaurant && !showActiveTracking && !showOrderHistory && (
        <div className="px-4 pt-3 pb-2 sticky top-0 bg-slate-50 z-20 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-[#fc8019] font-black text-xl tracking-tight">
              <span className="bg-[#fc8019] text-white p-1 rounded-lg text-xs font-bold uppercase tracking-widest">Bolt</span>
              <span>FastFood</span>
            </div>
            
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setShowOrderHistory(true)}
                title="Order History"
                className="text-gray-600 hover:text-[#fc8019] hover:bg-orange-50/50 transition-colors px-2.5 py-1 bg-white border border-gray-100 rounded-full flex items-center gap-1 text-[10px] font-black cursor-pointer shadow-3xs"
              >
                <span>📜</span> History
              </button>

              <span className="text-[10px] text-gray-500 font-bold max-w-[80px] truncate capitalize bg-white px-2 py-1 rounded-full border border-gray-100" title={customer.name}>
                👤 {customer.name}
              </span>
              <button 
                onClick={onLogout}
                title="Logout / Switch User"
                className="text-gray-400 hover:text-red-500 transition-colors p-1.5 bg-white hover:bg-red-50 border border-gray-100 rounded-full flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
              </button>
              
              {activeOrder && (
                <button 
                  onClick={() => setShowActiveTracking(true)}
                  className="bg-orange-100 hover:bg-orange-200 text-[#fc8019] text-[10px] font-bold px-2 py-1 rounded-full animate-pulse flex items-center gap-1"
                >
                  <Clock className="w-3 h-3" /> ({activeOrder.shortId})
                </button>
              )}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search for restaurants, biryani, burgers..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-100 rounded-2xl text-xs focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 shadow-xs"
            />
          </div>

          {/* Filters Bar - Matching Screenshot 1 */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none text-[11px] font-semibold">
            <button 
              onClick={() => { setSelectedCategory(null); setFilterBolt(false); setFilterOffers(false); }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded-full shrink-0 flex items-center gap-1 hover:border-gray-300"
            >
              Clear
            </button>
            <button 
              onClick={() => setFilterBolt(prev => !prev)}
              className={`px-3 py-1.5 border rounded-full shrink-0 flex items-center gap-1 transition-colors ${filterBolt ? 'bg-orange-50 border-orange-400 text-[#fc8019]' : 'bg-white border-gray-200 text-gray-600'}`}
            >
              ⚡ Bolt 15 mins
            </button>
            <button 
              onClick={() => setFilterOffers(prev => !prev)}
              className={`px-3 py-1.5 border rounded-full shrink-0 transition-colors ${filterOffers ? 'bg-orange-50 border-orange-400 text-[#fc8019]' : 'bg-white border-gray-200 text-gray-600'}`}
            >
              Offers
            </button>
            <button className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-full shrink-0">
              Ratings 4.0+
            </button>
          </div>
        </div>
      )}

      {/* Main browse content */}
      {!selectedRestaurant && !showActiveTracking && !showOrderHistory && (
        <div className="px-4 flex-1 pb-20">
          
          {/* Categories List (Screenshot 1 top horizontal scrolling list) */}
          <div className="my-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">What's on your mind?</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
              {categoriesList.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                  className={`flex flex-col items-center shrink-0 p-1.5 rounded-2xl transition-all ${selectedCategory === cat.name ? 'bg-orange-50 ring-2 ring-[#fc8019]' : 'bg-white border border-gray-100 hover:border-gray-200 shadow-2xs'}`}
                >
                  <div className="w-12 h-12 rounded-full overflow-hidden mb-1 flex items-center justify-center bg-orange-50">
                    <img src={cat.img} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[10px] font-bold text-gray-700">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Restaurant Section header */}
          <div className="flex items-center justify-between mb-3 mt-1">
            <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-1.5">
              <span>Restaurants To Explore</span>
              <span className="text-[10px] text-gray-500 font-normal">({onlineRestaurants.length + offlineRestaurants.length} found)</span>
            </h2>
          </div>

          {/* Restaurants list - Styled exactly like Screenshot 1 */}
          <div className="space-y-4">
            {/* Online Restaurants */}
            {onlineRestaurants.map((rest) => (
              <div 
                key={rest.id} 
                onClick={() => { setSelectedRestaurant(rest); setCart([]); }}
                className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="relative h-44 overflow-hidden bg-gray-200">
                  <img 
                    src={rest.image} 
                    alt={rest.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  />
                  {/* Offer Overlay */}
                  {rest.offers && (
                    <div className="absolute bottom-3 left-3 bg-gradient-to-r from-orange-600 to-red-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-1">
                      <span>🏷️</span> {rest.offers}
                    </div>
                  )}
                  {/* Favorite heart */}
                  <button 
                    onClick={(e) => handleToggleFavorite(rest.id, e)}
                    className="absolute top-3 right-3 w-8 h-8 bg-white/95 rounded-full flex items-center justify-center shadow-md border border-gray-100/30 hover:bg-white active:scale-95 transition-all"
                  >
                    <Heart className={`w-4 h-4 ${favorites.includes(rest.id) ? 'fill-red-500 stroke-red-500' : 'text-gray-400'}`} />
                  </button>

                  {/* Bolt Badge */}
                  {rest.deliveryTimeMax <= 15 && (
                    <div className="absolute top-3 left-3 bg-[#fc8019] text-white text-[9px] font-extrabold px-2 py-1 rounded-lg flex items-center gap-0.5 uppercase tracking-wide">
                      ⚡ Bolt Food
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between mb-1.5">
                    <div>
                      {rest.deliveryTimeMax <= 15 && (
                        <div className="flex items-center gap-1 text-xs font-black text-[#fc8019] mb-0.5">
                          <span>Bolt</span>
                          <span>• Food in {rest.deliveryTimeMin}-{rest.deliveryTimeMax} min</span>
                        </div>
                      )}
                      <h4 className="font-extrabold text-sm text-gray-900 group-hover:text-[#fc8019] transition-colors">{rest.name}</h4>
                    </div>
                    
                    {/* Rating badge */}
                    <div className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-lg flex items-center gap-0.5 text-[10px] font-extrabold">
                      <Star className="w-3 h-3 fill-emerald-600 stroke-emerald-600" />
                      <span>{rest.rating}</span>
                      <span className="text-gray-500 font-medium">({rest.ratingCount})</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-gray-500 font-medium truncate mb-2.5">
                    {rest.categories.join(', ')} • Pernambut • {rest.distanceKm} km
                  </p>

                  <div className="flex items-center justify-between border-t border-gray-50 pt-2.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-300" /> Open: {rest.opensAt || '11:00 am'} - {rest.closesAt}
                    </span>

                    {/* FREE DELIVERY badge like in screens */}
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] font-extrabold tracking-wide text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                        FREE DELIVERY
                      </span>
                      {rest.hasOneBenefits && (
                        <span className="text-[9.5px] font-black text-white bg-[#0e3047] px-2 py-0.5 rounded">
                          one <span className="text-[#fc8019]">BENEFITS</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Offline Restaurants */}
            {offlineRestaurants.length > 0 && (
              <div className="mt-8">
                <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <span className="w-full h-px bg-gray-200"></span>
                  <span className="shrink-0">Currently Closed</span>
                  <span className="w-full h-px bg-gray-200"></span>
                </h3>
                
                <div className="space-y-4">
                  {offlineRestaurants.map((rest) => (
                    <div 
                      key={rest.id} 
                      onClick={() => { setSelectedRestaurant(rest); setCart([]); }}
                      className="bg-gray-50 rounded-3xl border border-gray-100 overflow-hidden shadow-xs cursor-pointer opacity-75 grayscale"
                    >
                      <div className="relative h-28 overflow-hidden bg-gray-300">
                        <img 
                          src={rest.image} 
                          alt={rest.name} 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute inset-0 bg-gray-900/40 flex items-center justify-center backdrop-blur-[1px]">
                          <span className="bg-white text-gray-800 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full shadow-lg">
                            Store Closed
                          </span>
                        </div>
                      </div>

                      <div className="p-4">
                        <div className="flex items-start justify-between mb-1.5">
                          <h4 className="font-extrabold text-sm text-gray-900">{rest.name}</h4>
                          <div className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-lg flex items-center gap-0.5 text-[10px] font-extrabold">
                            <Star className="w-3 h-3 fill-gray-400 stroke-gray-400" />
                            <span>{rest.rating}</span>
                          </div>
                        </div>

                        <p className="text-[10px] text-gray-500 font-medium truncate mb-2.5">
                          {rest.categories.join(', ')} • {rest.distanceKm} km
                        </p>

                        <div className="flex items-center justify-between border-t border-gray-200 pt-2.5">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gray-400" /> Opens at {rest.opensAt || '11:00 am'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!hasAnyRestaurants && (
              <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-gray-200">
                <Compass className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                <p className="text-xs text-gray-500 font-bold">No partner restaurants match your filters.</p>
                <button 
                  onClick={() => { setSelectedCategory(null); setFilterBolt(false); setFilterOffers(false); }}
                  className="mt-3 text-xs text-[#fc8019] font-extrabold underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detailed Restaurant Menu Screen */}
      {selectedRestaurant && (
        <div className="flex-1 flex flex-col bg-slate-50 relative z-30">
          {/* Menu Header banner */}
          <div className="bg-white px-4 pt-3 pb-4 border-b border-gray-100 shadow-2xs">
            <button 
              onClick={() => setSelectedRestaurant(null)}
              className="flex items-center gap-1 text-xs text-gray-500 font-bold mb-3 hover:text-gray-800"
            >
              <ArrowLeft className="w-4 h-4" /> Back to restaurants
            </button>

            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-base font-black text-gray-900 mb-1">{selectedRestaurant.name}</h2>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded-md font-extrabold flex items-center gap-0.5">
                    ★ {selectedRestaurant.rating} ({selectedRestaurant.ratingCount}+ ratings)
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="text-[10px] text-gray-500 font-semibold">{selectedRestaurant.deliveryTimeMin}-{selectedRestaurant.deliveryTimeMax} mins</span>
                  <span className="text-gray-300">•</span>
                  <span className="text-[10px] text-gray-500 font-semibold">{selectedRestaurant.distanceKm} km</span>
                </div>
                <p className="text-[10px] text-gray-400 font-medium">{selectedRestaurant.address}</p>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#f25e0a] font-extrabold bg-orange-50 px-2.5 py-1 rounded-xl w-fit border border-orange-500/10">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Hours: {selectedRestaurant.opensAt || '11:00 am'} - {selectedRestaurant.closesAt}</span>
                </div>
              </div>
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-2 text-center text-[10px] shrink-0 font-bold text-orange-700">
                <div>🏷️ {selectedRestaurant.offers}</div>
                <div className="text-[8px] text-orange-500 font-semibold">Limited period deal</div>
              </div>
            </div>

            {selectedRestaurant.hasOneBenefits && (
              <div className="mt-3 bg-[#0e3047] text-white text-[10px] px-3 py-1.5 rounded-xl flex items-center justify-between">
                <span className="font-semibold">Unlock extra discounts & free items with <span className="text-[#fc8019] font-black">one</span> benefits</span>
                <span className="bg-white/10 px-2 py-0.5 rounded-lg text-[8px] font-bold">ACTIVE</span>
              </div>
            )}
          </div>

          {/* Menu Items List */}
          <div className="flex-1 px-4 py-4 space-y-4 pb-24 overflow-y-auto">
            {/* Customer Reviews section */}
            {(() => {
              const restaurantReviews = orders.filter(o => o.restaurantId === selectedRestaurant.id && o.rating !== undefined);
              return (
                <div className="bg-white p-3.5 rounded-2xl border border-gray-100 mb-2">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer Reviews</h4>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                      ★ {selectedRestaurant.rating} ({restaurantReviews.length} verified)
                    </span>
                  </div>
                  
                  {restaurantReviews.length === 0 ? (
                    <div className="text-center py-2">
                      <p className="text-[10.5px] text-gray-400 font-bold">No verified reviews yet</p>
                      <p className="text-[9px] text-gray-400 mt-0.5">Place an order and be the first to rate your experience!</p>
                    </div>
                  ) : (
                    <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none snap-x">
                      {restaurantReviews.map((rev, index) => (
                        <div key={index} className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 min-w-[190px] max-w-[190px] snap-start shrink-0 text-left flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10.5px] font-extrabold text-gray-800 truncate max-w-[110px] capitalize">{rev.customerName}</span>
                              <div className="flex text-amber-500 text-[10px] shrink-0">
                                {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                                  <span key={i}>★</span>
                                ))}
                              </div>
                            </div>
                            <p className="text-[10px] text-gray-600 font-medium italic leading-relaxed line-clamp-2">
                              "{rev.review || 'No written comment'}"
                            </p>
                          </div>
                          <span className="text-[8px] text-gray-400 font-semibold block mt-1.5 self-end">📅 {rev.createdAt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Recommended Menu</h3>
            
            {selectedRestaurant.menu.map(dish => {
              const cartItem = cart.find(item => item.dish.id === dish.id);
              const isAvailable = dish.isAvailable !== false;
              
              const restockLabel = dish.restockTime 
                ? (dish.restockTime === 'manual' ? 'When manually turned on' : 
                   dish.restockTime === 'next' ? 'Next working date' : 
                   dish.restockTime === '15m' ? 'After 15 mins' : 
                   dish.restockTime === '30m' ? 'After 30 mins' : 
                   dish.restockTime === '1h' ? 'After 1 hour' : 
                   dish.restockTime === '2h' ? 'After 2 hours' : '')
                : 'Will restock soon';

              return (
                <div key={dish.id} className={`bg-white rounded-2xl p-3 border border-gray-100 flex gap-3 shadow-2xs relative ${!isAvailable ? 'opacity-60 grayscale-[50%]' : ''}`}>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-3.5 h-3.5 border border-red-500 flex items-center justify-center p-0.5 scale-90">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-red-500 bg-red-50 px-1 py-0.2 rounded scale-90 origin-left">Non-Veg</span>
                      </div>
                      <h4 className="font-extrabold text-sm text-gray-900 mb-0.5">{dish.name}</h4>
                      <p className="text-xs font-black text-gray-700 mb-1.5">₹{dish.price.toFixed(2)}</p>
                      <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed">{dish.description}</p>
                      {!isAvailable && (
                        <p className="text-[9px] font-bold text-orange-600 mt-2 bg-orange-50 inline-block px-2 py-0.5 rounded border border-orange-100">
                          Out of stock • {restockLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="w-24 h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0 relative flex items-center justify-center">
                    {dish.image ? (
                      <img src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg">🍽️</span>
                    )}
                    
                    {/* Add to Cart button */}
                    {isAvailable && (
                      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white rounded-lg shadow-md border border-orange-200 px-2.5 py-1 min-w-[70px] text-center">
                        {!cartItem ? (
                          <button 
                            onClick={() => addToCart(dish)}
                            className="w-full text-[10px] font-black text-[#fc8019] uppercase tracking-wide py-0.5"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="flex items-center justify-between text-[#fc8019]">
                            <button onClick={() => updateQuantity(dish.id, -1)} className="p-0.5 hover:bg-orange-50 rounded">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-[10px] font-black">{cartItem.quantity}</span>
                            <button onClick={() => addToCart(dish)} className="p-0.5 hover:bg-orange-50 rounded">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-white/40 flex items-center justify-center backdrop-blur-[1px]">
                        <span className="bg-white/90 text-gray-800 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded shadow-sm">
                          Unavailable
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky view cart button */}
          {cart.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 bg-[#fc8019] text-white p-3.5 rounded-2xl flex items-center justify-between shadow-lg cursor-pointer z-40 active:scale-98 transition-all"
              onClick={() => setIsCartOpen(true)}
            >
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-white animate-bounce" />
                <div>
                  <div className="text-[11px] font-black">{cart.reduce((s, i) => s + i.quantity, 0)} Items Added</div>
                  <div className="text-[10px] text-orange-100 font-medium">From {selectedRestaurant.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-black">View Cart (₹{getCartTotal().toFixed(2)})</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cart Drawer / Overlay */}
      <AnimatePresence>
        {isCartOpen && selectedRestaurant && (
          <motion.div 
            initial={{ translateY: '100%' }}
            animate={{ translateY: 0 }}
            exit={{ translateY: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="absolute inset-0 bg-slate-50 z-50 flex flex-col pt-12 rounded-t-[32px] shadow-2xl"
          >
            {/* Cart Header */}
            <div className="px-4 pb-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">Checkout Basket</h3>
                <p className="text-[10px] text-gray-500 font-semibold">{selectedRestaurant.name}</p>
              </div>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="w-7 h-7 bg-gray-150 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              
              {/* Added Items */}
              <div className="bg-white rounded-2xl p-3 border border-gray-100 space-y-3">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Your Selected Dishes</h4>
                {cart.map(item => (
                  <div key={item.dish.id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 border border-red-500 flex items-center justify-center p-0.5 scale-90">
                        <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      </span>
                      <span className="font-extrabold text-gray-800">{item.dish.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 border border-orange-100 rounded-lg px-1.5 py-0.5 text-[#fc8019]">
                        <button onClick={() => updateQuantity(item.dish.id, -1)} className="p-0.5">
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="text-[10px] font-black">{item.quantity}</span>
                        <button onClick={() => addToCart(item.dish)} className="p-0.5">
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                      <span className="font-bold text-gray-800 w-14 text-right">₹{(item.dish.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Address Box */}
              <div className="bg-white rounded-2xl p-4.5 border border-gray-150 shadow-xs">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Delivery Location</h4>
                  {!isEditingCheckoutAddress ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingCheckoutAddress(true)}
                      className="text-[10px] text-[#fc8019] font-black hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      ✏️ Edit / Adjust
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingCheckoutAddress(false)}
                      className="text-[10px] text-slate-400 font-bold hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {!isEditingCheckoutAddress ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-black text-slate-800">{customer.name}</p>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed font-semibold">
                      🏠 {customer.address}
                    </p>
                    <p className="text-[9.5px] text-slate-400 font-medium">
                      📞 Phone: {customer.phone}
                    </p>
                    
                    {/* Live GPS Coordinates Confirmation */}
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[9.5px] text-slate-400 font-extrabold">GPS COORDINATES</span>
                      {customer.latitude && customer.longitude ? (
                        <span className="bg-emerald-50 text-emerald-700 text-[8.5px] font-black px-2 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1 animate-pulse">
                          <span>📍</span> LIVE GPS ATTACHED ({customer.latitude.toFixed(4)}, {customer.longitude.toFixed(4)})
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-600 text-[8.5px] font-black px-2 py-0.5 rounded-lg border border-amber-200 flex items-center gap-1">
                          <span>⚠️</span> NO COORDS (Defaulting)
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5 mt-2">
                    {/* Live GPS Button */}
                    <div>
                      <button
                        type="button"
                        onClick={handleGetCheckoutLocation}
                        disabled={isCheckoutDetecting}
                        className={`w-full py-2 px-3 rounded-xl border font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-98 cursor-pointer ${
                          isCheckoutDetecting 
                            ? 'bg-slate-50 border-slate-200 text-slate-400' 
                            : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                        }`}
                      >
                        {isCheckoutDetecting ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
                            Detecting Live GPS...
                          </>
                        ) : (
                          <>
                            <span>🎯</span> Get Live GPS Position
                          </>
                        )}
                      </button>
                      
                      {checkoutGpsError && (
                        <p className="text-[9.5px] text-red-500 font-bold mt-1 text-center">{checkoutGpsError}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Flat / Door No / Landmark</label>
                        <input
                          type="text"
                          value={checkoutDoorNo}
                          onChange={(e) => setCheckoutDoorNo(e.target.value)}
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 mt-0.5 text-slate-800 focus:outline-none focus:border-orange-400"
                          placeholder="e.g. Flat 3B, Sunshine Apts"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">Street Address / Road</label>
                        <input
                          type="text"
                          value={checkoutStreet}
                          onChange={(e) => setCheckoutStreet(e.target.value)}
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 mt-0.5 text-slate-800 focus:outline-none focus:border-orange-400"
                          placeholder="e.g. 4th Cross Street, Bakkar Hussain St"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase">City, State & Pincode</label>
                        <input
                          type="text"
                          value={checkoutCity}
                          onChange={(e) => setCheckoutCity(e.target.value)}
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 mt-0.5 text-slate-800 focus:outline-none focus:border-orange-400"
                          placeholder="e.g. Pernambut, Tamil Nadu 635810"
                        />
                      </div>
                    </div>

                    {/* Coordinate fine tuning inputs */}
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-extrabold text-slate-500 uppercase">Interactive Coordinates</span>
                        <span className="text-[8.5px] bg-slate-200 text-slate-600 font-bold px-1.5 py-0.2 rounded">Custom Selection</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[8px] font-extrabold text-slate-400 uppercase">Latitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={checkoutLat || 12.9360}
                            onChange={(e) => setCheckoutLat(parseFloat(e.target.value) || 12.9360)}
                            className="w-full text-[10.5px] font-mono bg-white border border-slate-200 rounded p-1 mt-0.5 text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="text-[8px] font-extrabold text-slate-400 uppercase">Longitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={checkoutLng || 78.6950}
                            onChange={(e) => setCheckoutLng(parseFloat(e.target.value) || 78.6950)}
                            className="w-full text-[10.5px] font-mono bg-white border border-slate-200 rounded p-1 mt-0.5 text-slate-700"
                          />
                        </div>
                      </div>

                      {/* Manual coordinate presets helper */}
                      <div className="pt-1.5 flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutLat(12.9378);
                            setCheckoutLng(78.6974);
                          }}
                          className="text-[8px] font-bold bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          📍 Central Pernambut
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutLat(12.9360);
                            setCheckoutLng(78.6950);
                          }}
                          className="text-[8px] font-bold bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          📍 South Sector
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutLat(12.9410);
                            setCheckoutLng(78.7010);
                          }}
                          className="text-[8px] font-bold bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          📍 North Sector
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveCheckoutAddress}
                      className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-extrabold text-[11px] py-2.5 rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      💾 Save & Confirm Location
                    </button>
                  </div>
                )}
              </div>

              {/* Delivery Note (Customizable) */}
              <div className="bg-white rounded-2xl p-3 border border-gray-100">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Custom instructions</h4>
                <div className="relative">
                  <input 
                    type="text" 
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-gray-100 rounded-xl p-2.5 text-gray-700 focus:outline-none focus:border-orange-300"
                    placeholder="E.g. Don't ring bell, avoid plastic cutlery"
                  />
                  {instructions && (
                    <button 
                      onClick={() => setInstructions('')}
                      className="absolute right-2 top-2.5 text-xs font-bold text-gray-400 hover:text-gray-600"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Payment Mode Option */}
              <div className="bg-white rounded-2xl p-3 border border-gray-100">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Payment Method</h4>
                <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 p-2.5 rounded-xl border border-emerald-100">
                  <span className="text-sm">💵</span>
                  <span className="text-xs font-bold">Cash on Delivery (COD)</span>
                </div>
              </div>

              {/* Billing Summary */}
              <div className="bg-white rounded-2xl p-3 border border-gray-100 space-y-2 text-xs">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Billing Summary</h4>
                <div className="flex justify-between text-gray-600">
                  <span>Item total ({cart.reduce((s, i) => s + i.quantity, 0)} Items)</span>
                  <span>₹{getCartTotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Packing charges</span>
                  <span className="text-emerald-600 font-bold">FREE</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery charges</span>
                  <span className="text-slate-800 font-extrabold">₹20.00</span>
                </div>
                <div className="border-t border-dashed border-gray-100 my-2 pt-2 flex justify-between font-extrabold text-sm text-gray-900">
                  <span>Bill Total</span>
                  <span>₹{(getCartTotal() + 20).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Sticky Order Action Button */}
            <div className="p-4 bg-white border-t border-gray-100">
              <button 
                onClick={handleCheckout}
                className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg hover:shadow-xl active:scale-99 transition-all text-center flex items-center justify-center gap-2"
              >
                <span>⚡</span> PLACE BOLT ORDER (₹{(getCartTotal() + 20).toFixed(2)})
              </button>
              <p className="text-[9px] text-gray-400 text-center font-bold mt-2">By clicking, you authorize QuickBolt to assign a partner instantly</p>
            </div>

            {/* Address Re-confirmation Overlay Dialog */}
            <AnimatePresence>
              {showAddressConfirmModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs z-55 flex items-center justify-center p-4 rounded-t-[32px]"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-white rounded-3xl p-5 shadow-2xl max-w-sm w-full border border-slate-100 flex flex-col text-left"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center text-lg animate-bounce">
                        📍
                      </div>
                      <div>
                        <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ONE MORE STEP</h4>
                        <h3 className="text-sm font-black text-slate-800">Confirm Delivery Address</h3>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed mb-4">
                      Please confirm your destination address is correct so our partner can deliver to the exact spot.
                    </p>

                    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3.5 space-y-2.5 mb-4">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">🏠 DELIVERING TO</p>
                        <p className="text-xs font-black text-slate-800 mt-0.5">{customer.name}</p>
                        <p className="text-[11px] text-slate-600 font-bold mt-0.5 leading-normal">
                          {customer.address}
                        </p>
                        <p className="text-[10px] text-slate-400 font-semibold mt-1">
                          📞 Contact: {customer.phone}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-bold">⏱️ EST DELIVERY:</span>
                        <span className="text-[#fc8019] font-black uppercase">15-20 Mins Instant</span>
                      </div>

                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-bold">📅 ORDER PLACED AT:</span>
                        <span className="text-slate-700 font-black">{confirmPlacedTime || "Right Now"}</span>
                      </div>

                      {customer.latitude && customer.longitude ? (
                        <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5">
                          <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-black px-1.5 py-0.5 rounded-md flex items-center gap-1">
                            📍 Live GPS coordinatesbound
                          </span>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5">
                          <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 font-black px-1.5 py-0.5 rounded-md flex items-center gap-1">
                            ⚠️ Standard address (No GPS coordinates)
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={handleFinalConfirmCheckout}
                        className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-extrabold text-xs py-3 rounded-xl shadow-lg hover:shadow-xl active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        ✅ CONFIRM ADDRESS & PLACE ORDER
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => setShowAddressConfirmModal(false)}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[11px] py-2.5 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1"
                      >
                        ✏️ Change or Edit Address
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ACTIVE TRACKING SCREEN - Dynamic Order Tracking */}
      {showActiveTracking && (
        <div className="flex-1 flex flex-col bg-slate-50 relative z-30">
          {/* Header */}
          <div className="bg-white px-4 py-2 border-b border-gray-100 shadow-2xs flex items-center justify-between sticky top-0 z-40 gap-2 shrink-0">
            <button 
              onClick={() => setShowActiveTracking(false)}
              className="flex items-center gap-1 text-xs text-gray-500 font-bold hover:text-gray-850 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" /> Back to store
            </button>
            
            <span className="bg-orange-100 text-[#fc8019] text-[9px] font-black px-2 py-0.5 rounded-lg shrink-0">LIVE</span>
          </div>

          {activeOrder ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              
              {/* LIVE MAP TRACKER */}
              <div className="h-[270px] w-full relative border-b border-gray-200 bg-[#e8ecef] overflow-hidden shrink-0">
                  <GoogleMapLiveTracker
                    originLat={activeOrder.restaurantLat || 12.9378}
                    originLng={activeOrder.restaurantLng || 78.6974}
                    originLabel={activeOrder.restaurantName}
                    destLat={activeOrder.customerLat || 12.9360}
                    destLng={activeOrder.customerLng || 78.6950}
                    destLabel="Delivery Home"
                    riderName={activeOrder.assignedPartnerName || 'SANGAR KAMESH'}
                    riderProgress={riderProgress}
                    orderStatus={activeOrder.status}
                    isActiveRiderMoving={activeOrder.status === OrderStatus.PICKED_UP}
                  />

                {/* Floating Map Stats Overlay */}
                <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xs border border-gray-150 p-2.5 rounded-2xl shadow-md flex items-center justify-between text-xs font-semibold text-neutral-800">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🚴</span>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Live Tracking</p>
                      <p className="text-[11px] font-extrabold text-gray-800">
                        {activeOrder.status === OrderStatus.PICKED_UP 
                          ? `Rider is navigating to your door`
                          : `Rider is arriving at restaurant`
                        }
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Estimated Time</p>
                    <p className="text-[11px] font-black text-[#fc8019]">
                      {activeOrder.status === OrderStatus.PICKED_UP 
                        ? riderProgress >= 1 
                          ? "Arrived! 🎉" 
                          : `${Math.ceil((1 - riderProgress) * 3)} mins`
                        : `Arriving in ~${activeOrder.preparationTimeLeftSec > 0 ? Math.ceil(activeOrder.preparationTimeLeftSec / 10) : 4} mins`
                      }
                    </p>
                  </div>
                </div>

                {/* Live Banner */}
                <div className="absolute top-3 right-3">
                  <span className="bg-[#fc8019] text-white text-[8px] font-black tracking-widest px-2 py-1 rounded-lg shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-ping"></span>
                    GPS LIVE FEED
                  </span>
                </div>
              </div>

              {/* SCROLLABLE DETAILS AREA */}
              <div className="flex-1 overflow-y-auto">
                {/* Top Summary Card */}
                <div className="bg-white p-4 border-b border-gray-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-[10px] text-gray-400 font-bold">ORDER ID: {activeOrder.id}</p>
                    <h3 className="font-extrabold text-sm text-gray-900 mt-0.5">{activeOrder.restaurantName}</h3>
                  </div>
                  <span className={`text-[10.5px] font-extrabold px-3 py-1 rounded-full ${
                    activeOrder.status === OrderStatus.DELIVERED ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-[#fc8019]'
                  }`}>
                    {activeOrder.status}
                  </span>
                </div>

                {/* Estimate or message */}
                <div className="mt-3 flex items-center gap-3 bg-neutral-50 rounded-2xl p-3 border border-neutral-100">
                  <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold shrink-0">
                    ⏱️
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-extrabold text-neutral-800">
                      {activeOrder.status === OrderStatus.PLACED && (
                        activeOrder.restaurantConfirmCountdownSec && activeOrder.restaurantConfirmCountdownSec > 0
                          ? `Confirming with restaurant... (${activeOrder.restaurantConfirmCountdownSec}s)`
                          : "Confirming with restaurant..."
                      )}
                      {activeOrder.status === OrderStatus.OUT_OF_STOCK && "⚠️ Out of Stock! Some items are unavailable."}
                      {activeOrder.status === OrderStatus.PREPARING && (
                        activeOrder.deliveryPartnerId
                          ? `Preparing your food (Est: ~${formatCountdown(activeOrder.preparationTimeLeftSec)})`
                          : `Confirming delivery partner... (${activeOrder.partnerAssignCountdownSec || 4}s)`
                      )}
                      {activeOrder.status === OrderStatus.READY && "Food is ready! Handing over to partner..."}
                      {activeOrder.status === OrderStatus.PICKED_UP && "Out for delivery! Your partner is on their way."}
                      {activeOrder.status === OrderStatus.DELIVERED && "Delivered! Hope you enjoy your meal!"}
                    </p>
                    <p className="text-[9px] text-gray-500 mt-0.5 font-bold uppercase tracking-wider">
                      📅 ORDER PLACED TIME: {activeOrder.createdAt}
                    </p>
                  </div>
                </div>

                {/* Confirmed Delivery Address & Coordinates display */}
                <div className="mt-3 bg-slate-50 border border-slate-150 rounded-2xl p-3 text-left">
                  <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-dashed border-slate-200">
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">CONFIRMED DELIVERY DETAILS</span>
                    <span className="bg-emerald-50 text-emerald-700 text-[8px] font-extrabold px-1.5 py-0.2 rounded border border-emerald-200 flex items-center gap-0.5">
                      <span>✓</span> LOCKED IN
                    </span>
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="flex items-start gap-1.5 text-xs text-slate-700">
                      <span className="text-xs">🏠</span>
                      <div>
                        <p className="font-extrabold text-slate-900 text-[11px]">{activeOrder.customerName}</p>
                        <p className="text-[10px] text-slate-600 font-semibold mt-0.5 leading-relaxed">
                          {activeOrder.customerAddress}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2 text-[9.5px] text-slate-500 font-bold pt-1.5 border-t border-slate-100">
                      <span>📱 Phone: {activeOrder.customerPhone}</span>
                      <span>•</span>
                      <span className="text-slate-600">Payment: COD (Cash on Delivery)</span>
                    </div>

                    {activeOrder.customerLat && activeOrder.customerLng && (
                      <div className="text-[8.5px] text-slate-400 font-semibold flex items-center gap-1 bg-white p-1 rounded border border-slate-100">
                        <span>🎯 Live GPS Coordinates Pinpointed:</span>
                        <span className="font-mono font-bold text-slate-600">{activeOrder.customerLat.toFixed(5)}, {activeOrder.customerLng.toFixed(5)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {activeOrder.status === OrderStatus.OUT_OF_STOCK ? (
                /* Out Of Stock Alternatives swap panel */
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                  <div className="bg-red-50 border border-red-100 rounded-3xl p-4 shadow-2xs">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center font-bold text-lg shrink-0">
                        ⚠️
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-red-900">Items Out of Stock</h4>
                        <p className="text-[11px] text-red-700 font-bold mt-1 leading-relaxed">
                          The restaurant noted that some items in your order are currently out of stock. Swap them with recommended similar-priced options below to instantly update and resume your order!
                        </p>
                      </div>
                    </div>
                  </div>

                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 mt-2">Your Order Items</h3>

                  {activeOrder.items.map(item => {
                    const alternatives = getSimilarPriceAlternatives(item.dish, activeOrder.restaurantId);
                    return (
                      <div key={item.dish.id} className="bg-white rounded-3xl p-3.5 border border-gray-100 shadow-3xs space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2">
                            <span className="w-3.5 h-3.5 border border-red-500 flex items-center justify-center p-0.5 scale-90 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                            </span>
                            <div>
                              <p className="text-xs font-extrabold text-gray-800">{item.dish.name}</p>
                              <p className="text-[10px] text-gray-400 font-bold mt-0.5">₹{item.dish.price.toFixed(2)} × {item.quantity}</p>
                            </div>
                          </div>
                          <span className="bg-red-50 text-red-600 text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wide">Out of Stock</span>
                        </div>

                        {/* Alternatives list */}
                        <div className="pt-2 border-t border-gray-100">
                          <p className="text-[9.5px] text-gray-400 font-bold uppercase tracking-wider mb-2">
                            🔄 Recommended Replacements (Similar Price)
                          </p>
                          <div className="space-y-2">
                            {alternatives.map(altDish => {
                              const priceDiff = altDish.price - item.dish.price;
                              const priceDiffText = priceDiff === 0 
                                ? 'Same Price' 
                                : priceDiff > 0 
                                  ? `+₹${priceDiff.toFixed(2)}` 
                                  : `-₹${Math.abs(priceDiff).toFixed(2)}`;
                              return (
                                <div key={altDish.id} className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100 p-2 rounded-2xl border border-slate-100 transition-all">
                                  <img src={altDish.image} className="w-9 h-9 rounded-xl object-cover shrink-0" alt="" />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-extrabold text-gray-800 truncate">{altDish.name}</p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="text-[10px] font-black text-gray-700">₹{altDish.price.toFixed(2)}</span>
                                      <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded-full ${priceDiff > 0 ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                                        {priceDiffText}
                                      </span>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => onSwapOrderItem && onSwapOrderItem(activeOrder.id, item.dish.id, altDish)}
                                    className="bg-[#fc8019] hover:bg-orange-600 text-white font-black text-[9px] px-2.5 py-1.5 rounded-lg transition-all active:scale-95 shrink-0 cursor-pointer"
                                  >
                                    Swap Item
                                  </button>
                                </div>
                              );
                            })}
                            {alternatives.length === 0 && (
                              <p className="text-[10px] text-gray-400 italic">No alternative items of similar price found.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Cancel Order Button */}
                  <div className="pt-2">
                    <button 
                      onClick={() => onCancelOrder && onCancelOrder(activeOrder.id)}
                      className="w-full border-2 border-red-500 text-red-600 hover:bg-red-50 font-black text-xs px-4 py-3 rounded-2xl transition-all cursor-pointer"
                    >
                      CANCEL ENTIRE ORDER
                    </button>
                  </div>
                </div>
              ) : (
                /* Normal Progress steps tracker */
                <>
                  {/* Progress Steps Indicator */}
                  <div className="bg-white p-4 my-2 border-y border-gray-100">
                    <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Live Progress</h4>
                    
                    <div className="relative pl-6 space-y-4">
                      {/* Vertical Line */}
                      <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-gray-200"></div>

                      {/* Step 1: Placed */}
                      <div className="relative">
                        <div className={`absolute -left-6 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center ${
                          activeOrder.status !== OrderStatus.CANCELLED ? 'bg-[#fc8019]' : 'bg-gray-300'
                        }`}></div>
                        <p className="text-xs font-bold text-neutral-800">Order Placed & Confirmed</p>
                        <p className="text-[9px] text-gray-400 font-medium">{activeOrder.restaurantName} is preparing the items</p>
                      </div>

                      {/* Step 2: Preparing */}
                      <div className="relative">
                        <div className={`absolute -left-6 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center ${
                          [OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.PICKED_UP, OrderStatus.DELIVERED].includes(activeOrder.status) ? 'bg-[#fc8019]' : 'bg-gray-200'
                        }`}></div>
                        <p className="text-xs font-bold text-neutral-800">Food in Kitchen</p>
                        <p className="text-[9px] text-gray-400 font-medium">Chef is preparing your delicious meal</p>
                      </div>

                      {/* Step 3: Ready / Assigned */}
                      <div className="relative">
                        <div className={`absolute -left-6 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center ${
                          [OrderStatus.READY, OrderStatus.PICKED_UP, OrderStatus.DELIVERED].includes(activeOrder.status) ? 'bg-[#fc8019]' : 'bg-gray-200'
                        }`}></div>
                        <p className="text-xs font-bold text-neutral-800">Food Ready for Handover</p>
                        <p className="text-[9px] text-gray-400 font-medium">
                          {activeOrder.assignedPartnerName ? `Partner ${activeOrder.assignedPartnerName} is at the restaurant` : "Waiting to assign delivery partner"}
                        </p>
                      </div>

                      {/* Step 4: Picked Up */}
                      <div className="relative">
                        <div className={`absolute -left-6 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center ${
                          [OrderStatus.PICKED_UP, OrderStatus.DELIVERED].includes(activeOrder.status) ? 'bg-[#fc8019]' : 'bg-gray-200'
                        }`}></div>
                        <p className="text-xs font-bold text-neutral-800">Out for Delivery</p>
                        <p className="text-[9px] text-gray-400 font-medium">Rider is navigating through Pernambut Road</p>
                      </div>

                      {/* Step 5: Delivered */}
                      <div className="relative">
                        <div className={`absolute -left-6 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center ${
                          activeOrder.status === OrderStatus.DELIVERED ? 'bg-emerald-500' : 'bg-gray-200'
                        }`}></div>
                        <p className="text-xs font-bold text-neutral-800">Delivered</p>
                        <p className="text-[9px] text-gray-400 font-medium">Handed over safely with warm regards</p>
                      </div>
                    </div>
                  </div>

                  {/* Rate Order Card when Delivered in Tracking Screen */}
                  {activeOrder.status === OrderStatus.DELIVERED && (
                    <div className="bg-white p-4 border-b border-gray-100 mt-1 space-y-3 text-left">
                      <h4 className="text-[11px] font-black text-[#fc8019] uppercase tracking-wider flex items-center gap-1">
                        <span>🌟</span> Share your experience!
                      </h4>
                      
                      {activeOrder.rating !== undefined ? (
                        <div className="bg-emerald-50 rounded-2xl p-3.5 border border-emerald-100 text-xs">
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="font-extrabold text-emerald-800">Your Rating & Review</span>
                            <div className="flex text-amber-500 text-xs shrink-0">
                              {Array.from({ length: activeOrder.rating }).map((_, i) => (
                                <span key={i}>★</span>
                              ))}
                            </div>
                          </div>
                          <p className="text-gray-700 font-medium italic">
                            "{activeOrder.review || 'No written comment'}"
                          </p>
                          <p className="text-[9px] text-emerald-600 font-extrabold mt-2">Thank you! Your feedback has been shared with the restaurant.</p>
                        </div>
                      ) : (
                        <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 space-y-3">
                          <p className="text-xs font-bold text-gray-700">How was your food from {activeOrder.restaurantName}?</p>
                          
                          {/* Star rating selector */}
                          <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((stars) => (
                              <button
                                key={stars}
                                type="button"
                                onClick={() => setRatingInput(stars)}
                                className={`text-2xl transition-transform hover:scale-125 cursor-pointer ${
                                  stars <= ratingInput ? 'text-amber-500' : 'text-gray-300'
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>

                          <textarea
                            placeholder="Tell us what you liked (or didn't like) about the dishes, packaging, and speed..."
                            value={reviewInput}
                            onChange={(e) => setReviewInput(e.target.value)}
                            className="w-full bg-white text-xs border border-gray-200 rounded-xl p-2.5 focus:outline-[#fc8019] text-gray-800"
                            rows={3}
                          />

                          <button
                            onClick={() => {
                              onAddOrderReview(activeOrder.id, ratingInput, reviewInput);
                              setReviewInput('');
                              setRatingInput(5);
                            }}
                            className="w-full bg-[#fc8019] hover:bg-orange-600 text-white text-xs font-black py-2.5 rounded-xl transition-all shadow text-center uppercase tracking-wider cursor-pointer"
                          >
                            Submit Rating & Review
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Delivery Partner Assigned Card */}
                  {activeOrder.assignedPartnerName && (
                    <div className="bg-white p-4 border-b border-gray-100 mt-1">
                      <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Your Delivery Executive</h4>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-orange-100">
                            <img src={activeOrder.assignedPartnerAvatar} alt={activeOrder.assignedPartnerName} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-gray-800">{activeOrder.assignedPartnerName}</p>
                            <p className="text-[9px] text-gray-400 font-semibold">★ 4.9 • Delivery Superhero</p>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <a 
                            href={`tel:${partners.find(p => p.id === activeOrder.deliveryPartnerId)?.phone || '+919771204512'}`}
                            className="bg-orange-50 border border-orange-200 text-[#fc8019] font-bold text-[10px] px-3 py-1.5 rounded-lg active:scale-95 cursor-pointer block text-center"
                          >
                            📞 Call Partner
                          </a>
                          <button 
                            onClick={() => alert('Opening live chat with delivery superhero...')}
                            className="bg-gray-50 border border-gray-200 text-gray-700 font-bold text-[10px] px-3 py-1.5 rounded-lg active:scale-95 cursor-pointer"
                          >
                            💬 Chat
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              </div> {/* Close scrollable details panel */}
            </div>
          ) : (
            <div className="p-8 text-center bg-white flex-1 flex flex-col items-center justify-center">
              <Compass className="w-16 h-16 text-gray-200 mb-3" />
              <h4 className="text-sm font-extrabold text-gray-800 mb-1">No Active Order</h4>
              <p className="text-xs text-gray-500 max-w-[200px] leading-relaxed mx-auto">
                Explore restaurants and place a fresh order to view tracking.
              </p>
              <button 
                onClick={() => setShowActiveTracking(false)}
                className="mt-4 bg-[#fc8019] text-white text-xs font-bold px-4 py-2 rounded-xl shadow"
              >
                Go Browse Menu
              </button>
            </div>
          )}
        </div>
      )}
      {/* ORDER HISTORY SCREEN */}
      {showOrderHistory && (
        <div className="flex-1 flex flex-col bg-slate-50 relative z-30">
          {/* Header */}
          <div className="bg-white px-4 py-3 border-b border-gray-100 shadow-2xs flex items-center justify-between sticky top-0 z-40">
            <button 
              onClick={() => setShowOrderHistory(false)}
              className="flex items-center gap-1 text-xs text-gray-500 font-bold hover:text-gray-800 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <h3 className="text-xs font-black text-gray-800">YOUR ORDER HISTORY</h3>
            <span className="bg-orange-100 text-[#fc8019] text-[9px] font-black px-2 py-0.5 rounded-lg">ALL TIME</span>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {orders.filter(o => o.customerPhone === customer.phone || o.customerName === customer.name).length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-gray-200">
                <span className="text-3xl block mb-2">📜</span>
                <p className="text-xs text-gray-500 font-bold">No orders placed yet!</p>
                <p className="text-[10px] text-gray-400 mt-1">Place your first order and it will show up here.</p>
                <button 
                  onClick={() => setShowOrderHistory(false)}
                  className="mt-4 bg-[#fc8019] text-white text-xs font-bold px-4 py-2 rounded-xl shadow cursor-pointer"
                >
                  Start Ordering
                </button>
              </div>
            ) : (
              orders
                .filter(o => o.customerPhone === customer.phone || o.customerName === customer.name)
                .map((order) => {
                  return (
                    <div key={order.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-3xs space-y-3 relative text-left">
                      {/* Top section: Restaurant & status */}
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-extrabold text-sm text-gray-900">{order.restaurantName}</h4>
                          <p className="text-[9px] text-gray-400 font-bold mt-0.5">ORDER ID: {order.id}</p>
                          <p className="text-[10px] text-gray-500 font-semibold">{order.createdAt}</p>
                        </div>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                          order.status === OrderStatus.DELIVERED 
                            ? 'bg-emerald-50 text-emerald-700' 
                            : order.status === OrderStatus.CANCELLED 
                            ? 'bg-red-50 text-red-600' 
                            : 'bg-orange-50 text-[#fc8019] animate-pulse'
                        }`}>
                          {order.status}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="border-t border-b border-gray-50 py-2 space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-[11px] text-gray-600">
                            <span className="font-semibold">{item.dish.name} <span className="text-gray-400 text-[10px]">x{item.quantity}</span></span>
                            <span className="font-bold">₹{(item.dish.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Payment mode and total */}
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1 text-[10px] text-gray-500 font-bold bg-slate-50 px-2 py-1 rounded-lg">
                          <span>{order.paymentMode === 'GPAY' ? '📱 Google Pay' : '💵 Cash on Delivery'}</span>
                        </div>
                        <p className="font-black text-gray-900">
                          Total Paid: <span className="text-sm">₹{order.total.toFixed(2)}</span>
                        </p>
                      </div>

                      {/* Rating and Review section inside Order History */}
                      {order.rating !== undefined ? (
                        <div className="bg-orange-50/50 rounded-xl p-2.5 border border-orange-100 text-xs text-left">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-extrabold text-orange-850 text-[9px] tracking-wider uppercase">YOUR RATING & REVIEW</span>
                            <div className="flex text-amber-500 text-[10px] shrink-0">
                              {Array.from({ length: order.rating }).map((_, i) => (
                                <span key={i}>★</span>
                              ))}
                            </div>
                          </div>
                          <p className="text-[10.5px] text-gray-600 font-medium italic">
                            "{order.review || 'No written comment'}"
                          </p>
                        </div>
                      ) : (
                        order.status === OrderStatus.DELIVERED && (
                          <div className="bg-slate-50 border border-dashed border-gray-200 rounded-xl p-2.5 text-center">
                            {reviewingOrderId === order.id ? (
                              <div className="space-y-2 text-left">
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-wider">Rate food & restaurant:</p>
                                <div className="flex gap-1.5">
                                  {[1, 2, 3, 4, 5].map((stars) => (
                                    <button
                                      key={stars}
                                      type="button"
                                      onClick={() => setRatingInput(stars)}
                                      className={`text-xl transition-transform hover:scale-125 cursor-pointer ${
                                        stars <= ratingInput ? 'text-amber-500' : 'text-gray-300'
                                      }`}
                                    >
                                      ★
                                    </button>
                                  ))}
                                </div>
                                <textarea
                                  placeholder="How was the taste, packaging, and rider speed?"
                                  value={reviewInput}
                                  onChange={(e) => setReviewInput(e.target.value)}
                                  className="w-full bg-white text-xs border border-gray-200 rounded-lg p-2 focus:outline-[#fc8019] text-gray-800 font-medium"
                                  rows={2}
                                />
                                <div className="flex gap-2 justify-end pt-1">
                                  <button
                                    onClick={() => setReviewingOrderId(null)}
                                    className="text-[10px] font-bold text-gray-500 hover:text-gray-700 px-2 py-1 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => {
                                      onAddOrderReview(order.id, ratingInput, reviewInput);
                                      setReviewingOrderId(null);
                                      setReviewInput('');
                                      setRatingInput(5);
                                    }}
                                    className="bg-[#fc8019] text-white text-[10px] font-black px-3 py-1 rounded-lg cursor-pointer transition-all hover:bg-orange-600 shadow"
                                  >
                                    Submit Review
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setReviewingOrderId(order.id);
                                  setRatingInput(5);
                                  setReviewInput('');
                                }}
                                className="w-full text-[#fc8019] hover:text-orange-600 text-[11px] font-black py-1 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                ⭐ Rate & Review Order
                              </button>
                            )}
                          </div>
                        )
                      )}

                      {/* Reorder button */}
                      <div className="pt-1 flex gap-2">
                        {order.status === OrderStatus.DELIVERED && (
                          <button
                            onClick={() => {
                              // Find the restaurant matching this order
                              const matchedRestaurant = restaurants.find(r => r.id === order.restaurantId);
                              if (matchedRestaurant) {
                                // Add items to cart
                                setCart(order.items);
                                setSelectedRestaurant(matchedRestaurant);
                                setShowOrderHistory(false);
                                setIsCartOpen(true);
                              } else {
                                alert("Sorry, this restaurant is currently unavailable!");
                              }
                            }}
                            className="w-full bg-[#fc8019] text-white text-[10px] font-black py-2 rounded-xl transition-all hover:bg-orange-600 text-center uppercase tracking-wider cursor-pointer"
                          >
                            🔄 Reorder Items
                          </button>
                        )}
                        
                        {(order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.CANCELLED) && (
                          <button
                            onClick={() => {
                              setShowOrderHistory(false);
                              setShowActiveTracking(true);
                            }}
                            className="w-full bg-[#0e3047] text-white text-[10px] font-black py-2 rounded-xl transition-all hover:bg-slate-800 text-center uppercase tracking-wider cursor-pointer"
                          >
                            📍 Track Active Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

    </div>
  );
}
