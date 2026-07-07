import React, { useState, useEffect } from 'react';
import { DeliveryPartner, Order, OrderStatus } from '../types';

import GoogleMapLiveTracker from './GoogleMapLiveTracker';
import { Power, HelpCircle, AlertOctagon, Star, Wallet, Calendar, Users, Grid, Phone, MessageSquare, Check, Compass, ShieldAlert, LogOut, Lock, UserPlus, Bike, Camera, Upload } from 'lucide-react';

interface DeliveryAppProps {
  partner: DeliveryPartner | null;
  allPartners: DeliveryPartner[];
  orders: Order[];
  activeOrder?: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onAssignPartner: (orderId: string, partnerId: string) => void;
  onToggleOnline: (partnerId: string, isOnline: boolean) => void;
  onLoginPartner: (partnerId: string) => void;
  onLogoutPartner: () => void;
  onRegisterPartner: (name: string, loginId?: string, password?: string, phone?: string, selfieUrl?: string) => void;
  onRemitCash?: (partnerId: string) => void;
  onUpdateFloatingCashMode?: (partnerId: string, mode: 'OVERWRITE' | 'ACCUMULATE' | 'ADD_2X' | 'REMOVE_2X') => void;
  onRejectOrder?: (orderId: string, partnerId: string) => void;
}

export default function DeliveryApp({ 
  partner, 
  allPartners, 
  orders,
  activeOrder, 
  onUpdateStatus, 
  onAssignPartner, 
  onToggleOnline,
  onLoginPartner,
  onLogoutPartner,
  onRegisterPartner,
  onRemitCash,
  onUpdateFloatingCashMode,
  onRejectOrder
}: DeliveryAppProps) {
  const currentOrder = partner 
    ? (orders.find(o => o.deliveryPartnerId === partner.id && o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED) || 
       (orders.find(o => !o.deliveryPartnerId && (o.status === OrderStatus.PREPARING || o.status === OrderStatus.READY))))
    : undefined;

  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);
  const [activeNav, setActiveNav] = useState<'Home' | 'Earnings' | 'My Shifts' | 'More'>('Home');
  
  // Login states
  const [typedLoginId, setTypedLoginId] = useState('');
  const [typedPassword, setTypedPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  // Registration states
  const [newRiderName, setNewRiderName] = useState('');
  const [newRiderLoginId, setNewRiderLoginId] = useState('');
  const [newRiderPassword, setNewRiderPassword] = useState('');
  const [newRiderPhone, setNewRiderPhone] = useState('');
  const [newRiderSelfie, setNewRiderSelfie] = useState<string>('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Live selfie camera states
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    setIsCapturing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 300, height: 300, facingMode: 'user' } });
      setVideoStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access failed", err);
      setCameraError("Could not access camera. Please upload an image or select a preset below!");
      setIsCapturing(false);
    }
  };

  const stopCamera = () => {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
    setIsCapturing(false);
  };

  const captureSelfie = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 300, 300);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setNewRiderSelfie(dataUrl);
      }
      stopCamera();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setNewRiderSelfie(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [videoStream]);

  // Internal Delivery checkpoints
  // 0: OFFER_RECEIVED (if order is placed/preparing but rider is idle)
  // 1: EN_ROUTE_TO_RESTAURANT
  // 2: WAITING_AT_RESTAURANT (input passcode)
  // 3: EN_ROUTE_TO_CUSTOMER
  // 4: HANDOVER
  const [deliveryCheckpoint, setDeliveryCheckpoint] = useState<number>(0);
  const [enteredPasscode, setEnteredPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);
  const [enteredBillAmount, setEnteredBillAmount] = useState('');
  const [billAmountError, setBillAmountError] = useState(false);

  // Sync delivery checkpoint with active order status
  useEffect(() => {
    if (deliveryCheckpoint === 5) return; // Keep success screen visible until user clicks "Search New Order"

    if (currentOrder && partner && partner.isOnline) {
      if (currentOrder.deliveryPartnerId === partner.id) {
        if (currentOrder.status === OrderStatus.PREPARING) {
          if (deliveryCheckpoint === 0) {
            setDeliveryCheckpoint(1);
          }
        } else if (currentOrder.status === OrderStatus.READY) {
          if (deliveryCheckpoint < 2) {
            setDeliveryCheckpoint(2);
          }
        } else if (currentOrder.status === OrderStatus.PICKED_UP) {
          if (deliveryCheckpoint < 3) {
            setDeliveryCheckpoint(3);
          }
        }
      }
    } else if (!currentOrder || !partner || !partner.isOnline) {
      if (deliveryCheckpoint !== 0) {
        setDeliveryCheckpoint(0);
      }
    }
  }, [currentOrder?.status, currentOrder?.deliveryPartnerId, partner?.id, partner?.isOnline, deliveryCheckpoint]);

  const handlePartnerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const foundPartner = allPartners.find(p => 
      (p.loginId || '').toLowerCase().trim() === typedLoginId.toLowerCase().trim() && 
      (p.password || '').trim() === typedPassword.trim()
    );

    if (foundPartner) {
      onLoginPartner(foundPartner.id);
      setLoginError('');
      setTypedLoginId('');
      setTypedPassword('');
    } else {
      setLoginError('❌ Invalid Login ID or Password. Check Directory below!');
    }
  };

  const handlePartnerRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRiderName.trim()) {
      alert("Please enter a rider name!");
      return;
    }
    const phone = newRiderPhone.trim() || '+91 98765 43210';
    const loginId = phone; // Rider login id and rider mobile will be the same
    const password = newRiderPassword.trim();
    onRegisterPartner(newRiderName.trim(), loginId, password || undefined, phone, newRiderSelfie);
    setNewRiderName('');
    setNewRiderLoginId('');
    setNewRiderPassword('');
    setNewRiderPhone('');
    setNewRiderSelfie('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
    setIsRegisterMode(false);
  };

  if (!partner) {
    return (
      <div className="flex-1 flex flex-col bg-[#0b0e14] text-gray-100 font-sans p-6 overflow-y-auto select-none">
        <div className="text-center my-6">
          <div className="inline-flex items-center gap-1.5 text-emerald-500 font-black text-2xl tracking-tight mb-2">
            <span className="bg-emerald-500 text-slate-950 p-1.5 rounded-xl text-xs font-black uppercase tracking-wider">QuickBolt</span>
            <span>Rider Portal</span>
          </div>
          <p className="text-xs text-gray-400 font-semibold">Ready to start your shift and deliver smiles?</p>
        </div>

        {isRegisterMode ? (
          /* Register Mode */
          <form onSubmit={handlePartnerRegister} className="space-y-4 bg-[#141822] p-5 rounded-3xl border border-gray-800 shadow-xl">
            <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest text-center">New Rider Registration</h3>
            
            {/* Selfie Onboarding Section */}
            <div className="bg-[#0b0e14]/50 p-4 rounded-2xl border border-gray-800 space-y-3">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">
                Onboarding Selfie Photo *
              </label>

              <div className="relative flex flex-col items-center justify-center">
                {isCapturing ? (
                  <div className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-emerald-500 shadow-lg">
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-center pb-1">
                      <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest animate-pulse">Live Feed</span>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-slate-700 shadow-md group">
                    <img 
                      src={newRiderSelfie} 
                      alt="Selfie Preview" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </div>
                )}

                {cameraError && (
                  <p className="text-[9px] text-amber-500 font-extrabold text-center mt-2 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                    ⚠️ {cameraError}
                  </p>
                )}

                <div className="flex gap-2 mt-3 w-full justify-center">
                  {isCapturing ? (
                    <>
                      <button
                        type="button"
                        onClick={captureSelfie}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[9px] px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Camera className="w-3 h-3" /> Snap Photo
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-black text-[9px] px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={startCamera}
                        className="bg-slate-900 hover:bg-slate-850 text-emerald-400 border border-gray-800 font-black text-[9px] px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" /> Live Camera
                      </button>

                      <label className="bg-slate-900 hover:bg-slate-850 text-slate-300 border border-gray-800 font-black text-[9px] px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Upload File
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleFileChange} 
                          className="hidden" 
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Full Legal Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={newRiderName}
                  onChange={(e) => setNewRiderName(e.target.value)}
                  className="w-full pl-9 pr-3 bg-[#0b0e14] border border-gray-800 rounded-xl py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                  placeholder="e.g. Ramesh Babu"
                />
                <Bike className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Rider Mobile Number *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={newRiderPhone}
                  onChange={(e) => setNewRiderPhone(e.target.value)}
                  className="w-full pl-9 pr-3 bg-[#0b0e14] border border-gray-800 rounded-xl py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                  placeholder="e.g. +91 98765 43210"
                />
                <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
              </div>
              <p className="text-[9px] text-gray-500 font-bold mt-1 uppercase tracking-wider">
                💡 This mobile number will also serve as your Login ID.
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Create Password *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={newRiderPassword}
                  onChange={(e) => setNewRiderPassword(e.target.value)}
                  className="w-full pl-9 pr-3 bg-[#0b0e14] border border-gray-800 rounded-xl py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                  placeholder="e.g. ramesh123"
                />
                <Lock className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs py-3 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase cursor-pointer flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Create Profile & Start Shift
            </button>

            <button
              type="button"
              onClick={() => setIsRegisterMode(false)}
              className="w-full text-center text-[10px] text-gray-400 hover:text-white font-bold"
            >
              ← Back to login
            </button>
          </form>
        ) : (
          /* Login Mode with Username and Password */
          <form onSubmit={handlePartnerLogin} className="space-y-4 bg-[#141822] p-5 rounded-3xl border border-gray-800 shadow-xl">
            <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest text-center mb-2">Delivery Partner Sign In</h3>
            
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Login ID (Mobile Number)
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={typedLoginId}
                  onChange={(e) => setTypedLoginId(e.target.value)}
                  className="w-full pl-9 pr-3 bg-[#0b0e14] border border-gray-800 rounded-xl py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                  placeholder="Enter Mobile Number / Login ID"
                />
                <Phone className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={typedPassword}
                  onChange={(e) => setTypedPassword(e.target.value)}
                  className="w-full pl-9 pr-3 bg-[#0b0e14] border border-gray-800 rounded-xl py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                  placeholder="Enter Password"
                />
                <Lock className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
              </div>
            </div>

            {loginError && (
              <p className="text-[10px] text-red-400 font-bold mt-1 text-center">{loginError}</p>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs py-3.5 rounded-xl shadow-lg transition-all active:scale-98 tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer"
            >
              ⚡ Start Shift
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(true);
                setLoginError('');
              }}
              className="w-full text-center text-[10px] text-emerald-400 hover:text-emerald-300 font-bold"
            >
              + Register as a new Delivery Executive
            </button>
          </form>
        )}

        {/* Dynamic Registered Rider Directory */}
        {!isRegisterMode && (
          <div className="mt-4 p-4 rounded-2xl bg-[#141822]/60 border border-gray-800/80 text-xs text-gray-300 space-y-2">
            <p className="font-extrabold text-[#10b981] uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              <span>📋 REGISTERED RIDER DIRECTORY</span>
            </p>
            <div className="space-y-1 text-[11px] font-medium divide-y divide-gray-850 max-h-[140px] overflow-y-auto pr-1">
              {allPartners.map((p) => (
                <div key={p.id} className="py-2 flex justify-between items-center text-gray-400 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img 
                      src={p.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60'} 
                      className="w-5 h-5 rounded-full object-cover border border-gray-700 shrink-0" 
                      alt="Selfie"
                    />
                    <span className="text-white font-bold truncate">{p.name}</span>
                  </div>
                  <span className="shrink-0 text-slate-300">
                    ID: <code className="text-emerald-400 font-mono font-bold bg-[#0b0e14] px-1.5 py-0.5 rounded">{p.loginId || 'N/A'}</code> | Pass: <code className="text-emerald-400 font-mono font-bold bg-[#0b0e14] px-1.5 py-0.5 rounded">{p.password || 'N/A'}</code>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 p-4 rounded-2xl bg-[#141822] border border-gray-850 text-[10px] text-gray-400 font-semibold leading-relaxed text-center">
          💡 Live sync: When a customer orders food and a restaurant prepares it, it will stream to your active rider console in real-time as an available offer!
        </div>
      </div>
    );
  }

  if (partner && partner.isApproved === false) {
    return (
      <div className="flex-1 flex flex-col bg-[#0b0e14] text-gray-100 font-sans p-6 overflow-y-auto select-none items-center justify-center min-h-[450px]">
        <div className="text-center space-y-4 max-w-sm w-full my-auto">
          <div className="relative">
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-amber-500 shadow-md mx-auto">
              <img 
                src={partner.avatar || partner.selfieUrl} 
                className="w-full h-full object-cover" 
                alt="Rider Selfie" 
              />
              <div className="absolute inset-0 bg-black/20" />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-[#141822] text-amber-500 p-1.5 rounded-full border border-gray-800 animate-pulse">
              <Compass className="w-4 h-4 text-amber-500 animate-spin-slow" />
            </div>
          </div>
          <div>
            <h3 className="text-base font-black text-white uppercase tracking-wider">⏳ Registration Submitted</h3>
            <p className="text-xs text-amber-500 font-extrabold mt-1">Awaiting Onboarding Selfie Approval</p>
          </div>
          
          <div className="bg-[#141822] p-4 rounded-2xl border border-gray-850 text-left space-y-2.5">
            <p className="text-[11px] text-gray-300 font-medium leading-relaxed">
              Your profile <strong className="text-white font-black">{partner.name}</strong> is awaiting verification by the admin. Once approved, you can start accepting orders!
            </p>
            <div className="border-t border-gray-800 pt-2 text-[10px] text-gray-400 space-y-1">
              <div>📞 <strong className="text-gray-300 font-bold">Mobile:</strong> {partner.phone || 'N/A'}</div>
              <div>🔑 <strong className="text-gray-300 font-bold">Login ID:</strong> {partner.loginId}</div>
            </div>
          </div>

          <p className="text-[10px] text-gray-500 font-medium leading-normal">
            Contact the platform owner via the Owner App's Rider Onboarding tab to activate your profile instantly.
          </p>

          <button
            onClick={onLogoutPartner}
            className="w-full bg-[#141822] hover:bg-slate-900 text-slate-300 font-black text-[11px] py-2.5 rounded-xl transition-all cursor-pointer border border-gray-800 uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Sign Out / Go Back
          </button>
        </div>
      </div>
    );
  }

  // Determine what order can be assigned
  // If there is an active order in the system that doesn't have a delivery executive, or is assigned to this partner

  const handleAcceptOrder = () => {
    if (currentOrder) {
      onAssignPartner(currentOrder.id, partner.id);
      setDeliveryCheckpoint(1); // En route to restaurant
    }
  };

  const handleReachedRestaurant = () => {
    setDeliveryCheckpoint(2); // At restaurant, waiting
  };

  const handleConfirmPickup = () => {
    if (currentOrder) {
      onUpdateStatus(currentOrder.id, OrderStatus.PICKED_UP);
      setDeliveryCheckpoint(3); // En route to customer
      setPasscodeError(false);
    }
  };

  const handleReachedCustomer = () => {
    setDeliveryCheckpoint(4); // Handover state (Bill collection & confirm)
  };

  const handleCompleteDelivered = () => {
    if (currentOrder) {
      if (currentOrder.paymentMode !== 'GPAY' && enteredBillAmount !== currentOrder.total.toFixed(0) && enteredBillAmount !== currentOrder.total.toString()) {
        setBillAmountError(true);
        return;
      }
      setLastCompletedOrder(currentOrder);
      onUpdateStatus(currentOrder.id, OrderStatus.DELIVERED);
      setDeliveryCheckpoint(5); // Show success screen
      setEnteredPasscode('');
      setEnteredBillAmount('');
      setBillAmountError(false);
    }
  };

  const handleSearchNewOrder = () => {
    setLastCompletedOrder(null);
    setDeliveryCheckpoint(0); // Search new order (idle)
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 text-neutral-800 font-sans select-none overflow-y-auto relative">
      
      {/* Top Header Panel (Screenshot 5 style) */}
      <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          {/* Online Slider */}
          <button 
            onClick={() => {
              onToggleOnline(partner.id, !partner.isOnline);
              if (partner.isOnline) setDeliveryCheckpoint(0);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10.5px] font-black tracking-wide transition-all ${
              partner.isOnline 
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' 
                : 'bg-neutral-850 border border-neutral-700 text-gray-400'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{partner.isOnline ? 'Online' : 'Offline'}</span>
            <span className={`w-2 h-2 rounded-full ${partner.isOnline ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`}></span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button 
            onClick={() => alert("Connecting to QuickBolt Dispatch Helpline...")}
            className="bg-neutral-800 hover:bg-neutral-700 p-1.5 rounded-xl flex items-center gap-1 text-[10px] font-bold text-gray-200"
          >
            <HelpCircle className="w-3.5 h-3.5" /> HELP
          </button>
          
          <button 
            onClick={onLogoutPartner}
            title="Switch Rider / Log out"
            className="bg-neutral-800 hover:bg-red-950 hover:text-red-400 p-1.5 rounded-xl flex items-center gap-1 text-[10px] font-bold text-gray-200 border border-neutral-750 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> SWITCH
          </button>
        </div>
      </div>

      {!partner.isOnline ? (
        // Offline View
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-900 text-white">
          <div className="w-20 h-20 bg-neutral-800 rounded-full flex items-center justify-center mb-4">
            <Power className="w-10 h-10 text-neutral-500" />
          </div>
          <h3 className="text-sm font-black mb-1">You are Offline</h3>
          <p className="text-xs text-neutral-400 max-w-[200px] leading-relaxed mx-auto mb-6">
            Go Online to receive incoming order requests, track milestones, and start earning extra incentives.
          </p>
          <button 
            onClick={() => onToggleOnline(partner.id, true)}
            className="bg-[#fc8019] hover:bg-orange-600 text-white text-xs font-black px-6 py-3 rounded-2xl shadow-lg active:scale-97"
          >
            GO ONLINE NOW
          </button>
        </div>
      ) : (
        // Online View - Check if active delivery exists
        <div className="flex-1 flex flex-col overflow-hidden">
          
          {activeNav === 'Home' ? (
            /* ACTIVE DELIVERY WORKFLOW (Screenshot 8 / Maps) */
            partner.isOnline && deliveryCheckpoint > 0 ? (
              deliveryCheckpoint === 5 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-white min-h-[450px] overflow-y-auto">
                  <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 border-2 border-emerald-500/30">
                    <Check className="w-10 h-10 text-emerald-500 stroke-[3]" />
                  </div>
                  
                  <span className="bg-emerald-500/10 text-emerald-400 font-black text-[10px] tracking-widest uppercase px-3 py-1 rounded-full mb-3">
                    ✓ DELIVERED SUCCESSFULLY
                  </span>

                  <h3 className="text-xl font-black mb-1">Order Delivered!</h3>
                  <p className="text-xs text-neutral-400 max-w-[250px] leading-relaxed mx-auto mb-6">
                    Great job, {partner.name}! The customer's food has been handed over safely.
                  </p>

                  {/* Collected Cash summary card */}
                  <div className="w-full max-w-xs bg-[#141822] border border-gray-800 rounded-3xl p-4.5 space-y-3 mb-8 text-left">
                    <div className="flex justify-between items-center pb-2.5 border-b border-gray-800 text-xs">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Collected Cash (COD):</span>
                      <span className="text-sm font-black text-emerald-400">₹{lastCompletedOrder?.total.toFixed(0) || '0'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 text-xs">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Your Payout:</span>
                      <span className="text-sm font-black text-white">₹20.00</span>
                    </div>
                  </div>

                  <button 
                    onClick={handleSearchNewOrder}
                    className="w-full max-w-xs bg-emerald-500 hover:bg-emerald-600 text-slate-900 text-xs font-black py-4 rounded-2xl shadow-lg hover:shadow-xl active:scale-97 transition-all uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Compass className="w-4 h-4 animate-spin-slow" /> Search New Order
                  </button>
                </div>
              ) : currentOrder ? (
                <div className="flex-1 flex flex-col relative overflow-hidden">
                  {/* Map Portion */}
                  <div className="flex-1 relative">
                    <GoogleMapLiveTracker
                      originLat={deliveryCheckpoint <= 2 ? (partner?.lat || 12.9370) : (currentOrder.restaurantLat || 12.9378)}
                      originLng={deliveryCheckpoint <= 2 ? (partner?.lng || 78.6960) : (currentOrder.restaurantLng || 78.6974)}
                      originLabel={deliveryCheckpoint <= 2 ? "Your Location" : currentOrder.restaurantName}
                      destLat={deliveryCheckpoint <= 2 ? (currentOrder.restaurantLat || 12.9378) : (currentOrder.customerLat || 12.9360)}
                      destLng={deliveryCheckpoint <= 2 ? (currentOrder.restaurantLng || 78.6974) : (currentOrder.customerLng || 78.6950)}
                      destLabel={deliveryCheckpoint <= 2 ? currentOrder.restaurantName : "Delivery Home"}
                      riderName={partner.name}
                      riderProgress={deliveryCheckpoint === 1 ? 0.3 : deliveryCheckpoint === 2 ? 0.9 : deliveryCheckpoint === 3 ? 0.6 : 1.0}
                      orderStatus={currentOrder.status}
                      isActiveRiderMoving={deliveryCheckpoint === 1 || deliveryCheckpoint === 3}
                    />
                  </div>

                  {/* Bottom Drawer Overlay Sheet (Screenshot 8 style) */}
                  <div className="bg-white rounded-t-[32px] border-t border-gray-200 shadow-2xl p-4 space-y-4 relative z-20 max-h-[60vh] overflow-y-auto pb-8">
                    {/* Visual Pull indicator bar */}
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-1"></div>

                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wide">
                          {deliveryCheckpoint <= 2 ? "Pick up from Restaurant" : "Deliver to Customer"}
                        </h4>
                        <h3 className="font-extrabold text-sm text-gray-900 mt-0.5">
                          {deliveryCheckpoint <= 2 ? currentOrder.restaurantName : currentOrder.customerName}
                        </h3>
                        <p className="text-[10px] text-gray-500 font-medium">Order ID: {currentOrder.id}</p>
                      </div>

                      {/* Cash collection box */}
                      <div className="bg-slate-900 text-white px-3 py-1.5 rounded-xl text-center shadow animate-pulse">
                        <span className="text-[9px] text-orange-400 font-black tracking-wider uppercase">Collect Cash</span>
                        <p className="text-xs font-black">₹{currentOrder.total.toFixed(0)}</p>
                      </div>
                    </div>

                    {/* Destination Location Address */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs leading-relaxed">
                      <p className="font-extrabold text-slate-800 flex items-center gap-1">
                        📍 {deliveryCheckpoint <= 2 ? "Restaurant Location" : "Customer Location"}
                      </p>
                      <p className="text-[10.5px] text-slate-500 mt-1 font-semibold">
                        <a 
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(deliveryCheckpoint <= 2 ? currentOrder.restaurantAddress : currentOrder.customerAddress)}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-500 hover:underline"
                        >
                          {deliveryCheckpoint <= 2 ? currentOrder.restaurantAddress : currentOrder.customerAddress}
                        </a>
                      </p>
                    </div>

                    {/* Sub-actions Checkpoint Actions */}
                    {deliveryCheckpoint === 2 && (
                      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3 space-y-2.5">
                        <p className="text-[11px] font-black text-purple-900 flex items-center gap-1">
                          🔐 Enter Restaurant Verification Passcode:
                        </p>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            maxLength={4}
                            placeholder="e.g. 2606" 
                            value={enteredPasscode}
                            onChange={(e) => setEnteredPasscode(e.target.value)}
                            className="w-28 bg-white border border-purple-300 rounded-xl px-3 py-2 text-center font-black tracking-widest text-sm focus:outline-none"
                          />
                          <button 
                            onClick={handleConfirmPickup}
                            className="bg-[#7c4dff] hover:bg-[#5e35b1] text-white px-4 py-2 rounded-xl text-xs font-black cursor-pointer"
                          >
                            CONFIRM CODE
                          </button>
                        </div>
                        {passcodeError && (
                          <p className="text-[9px] text-red-500 font-bold">Incorrect passcode! Hint: view the Restaurant Dashboard tab to see the code ({currentOrder.passcode})</p>
                        )}
                      </div>
                    )}

                    {deliveryCheckpoint === 4 && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-2.5">
                        <p className="text-[11px] font-black text-emerald-900 flex items-center gap-1.5">
                          🧾 CASH BILL COLLECTION DETAILS (COD)
                        </p>
                        <div className="space-y-1.5 text-[11px] text-slate-700 bg-white border border-emerald-150 p-3 rounded-2xl">
                          <p className="font-bold text-[9.5px] text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                            Cash Collectible Breakdown:
                          </p>
                          {currentOrder.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-slate-600">
                              <span>{item.dish.name} × {item.quantity}</span>
                              <span className="font-bold">₹{(item.dish.price * item.quantity).toFixed(0)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between text-slate-500 text-[10px] pt-1">
                            <span>GST & Packing Charges:</span>
                            <span>₹{(currentOrder.gst + currentOrder.packingCharges).toFixed(0)}</span>
                          </div>
                          <div className="flex justify-between text-slate-500 text-[10px] pt-0.5">
                            <span>Delivery Fee:</span>
                            <span>₹{(currentOrder.deliveryCharge || 20).toFixed(0)}</span>
                          </div>
                          <div className="flex justify-between font-black text-slate-900 text-xs pt-1 border-t border-slate-100">
                            <span>TOTAL CASH TO COLLECT:</span>
                            <span className="text-emerald-600 text-sm font-mono">₹{currentOrder.total.toFixed(0)}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Communications Actions (Call, Chat) */}
                    <div className="flex gap-2 text-xs">
                      <a 
                        href={`tel:${deliveryCheckpoint <= 2 ? '+919876543210' : currentOrder.customerPhone || '+919876543210'}`}
                        className="flex-1 py-3 border border-orange-200 text-[#fc8019] rounded-2xl font-black flex items-center justify-center gap-1 hover:bg-orange-50 active:scale-95 cursor-pointer no-underline"
                      >
                        📞 Call
                      </a>
                      <button 
                        onClick={() => alert("Opening instant rider messaging...")}
                        className="flex-1 py-3 border border-gray-200 text-gray-700 rounded-2xl font-black flex items-center justify-center gap-1 hover:bg-gray-50 active:scale-95 cursor-pointer"
                      >
                        💬 Chat
                      </button>
                    </div>

                    {/* Giant Primary Checkpoint Action button */}
                    <div className="pt-2">
                      {deliveryCheckpoint === 1 && (
                        <button 
                          onClick={handleReachedRestaurant}
                          className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg hover:shadow-xl active:scale-99 transition-all text-center cursor-pointer"
                        >
                          REACHED RESTAURANT
                        </button>
                      )}
                      {deliveryCheckpoint === 2 && (
                        <div className="space-y-2">
                          <button 
                            onClick={handleConfirmPickup}
                            className="w-full bg-[#7c4dff] hover:bg-[#5e35b1] text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg hover:shadow-xl active:scale-99 transition-all text-center cursor-pointer uppercase tracking-wider flex items-center justify-center gap-1.5"
                          >
                            📦 CONFIRM PICKUP & START DELIVERY
                          </button>
                          <p className="text-center text-[9.5px] text-gray-400 font-semibold leading-relaxed">
                            💡 Click to confirm pickup (Passcode prefilled: <strong className="text-purple-600 font-mono font-black">{currentOrder.passcode}</strong>)
                          </p>
                        </div>
                      )}
                      {deliveryCheckpoint === 3 && (
                        <button 
                          onClick={handleReachedCustomer}
                          className="w-full bg-[#fc8019] hover:bg-orange-600 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg hover:shadow-xl active:scale-99 transition-all text-center cursor-pointer"
                        >
                          REACHED CUSTOMER LOCATION
                        </button>
                      )}
                      {deliveryCheckpoint === 4 && (
                        <div className="space-y-3">
                          {currentOrder.paymentMode !== 'GPAY' && (
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">Collect Cash from Customer</label>
                              <div className="flex flex-col gap-2">
                                <div className="relative">
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-800">₹</span>
                                  <input 
                                    type="number" 
                                    value={enteredBillAmount}
                                    onChange={(e) => {
                                      setEnteredBillAmount(e.target.value);
                                      if (billAmountError) setBillAmountError(false);
                                    }}
                                    placeholder={`Enter exactly ${currentOrder.total.toFixed(0)}`}
                                    className={`w-full bg-white border ${billAmountError ? 'border-red-500' : 'border-slate-300'} text-slate-800 text-lg font-black rounded-xl py-3 pl-8 pr-4 outline-none focus:border-emerald-500 transition-colors`}
                                  />
                                </div>
                                {billAmountError && (
                                  <p className="text-[10px] font-bold text-red-500">Amount must be exactly ₹{currentOrder.total.toFixed(0)}</p>
                                )}
                              </div>
                            </div>
                          )}
                          <button 
                            onClick={handleCompleteDelivered}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg hover:shadow-xl active:scale-99 transition-all text-center cursor-pointer flex flex-col items-center justify-center gap-0.5"
                          >
                            <span>✓ COMPLETE DELIVERY</span>
                            <span className="text-[10px] font-medium opacity-90">Collect ₹{currentOrder.total.toFixed(0)} & Add to Wallet</span>
                          </button>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-900 text-white min-h-[450px]">
                  <p className="text-xs text-gray-400 font-semibold">Active delivery session in progress, awaiting sync...</p>
                </div>
              )
            ) : currentOrder && currentOrder.status === OrderStatus.PREPARING && !currentOrder.deliveryPartnerId ? (
              <div className="absolute inset-0 z-50 flex flex-col bg-slate-900 text-white p-6 justify-center space-y-8 animate-in fade-in zoom-in duration-300">
                <div className="text-center space-y-2">
                  <div className="bg-[#fc8019] text-white font-black text-xs px-4 py-2 rounded-full inline-block mb-4 animate-bounce">
                    ⚡ NEW BOLT OFFER
                  </div>
                  <h4 className="text-xl font-extrabold text-orange-400">INCOMING DELIVERY REQUEST</h4>
                  <p className="text-3xl font-black mt-2 leading-tight">{currentOrder.restaurantName}</p>
                  <p className="text-sm text-gray-300 mt-2">Deliver to {currentOrder.customerName}</p>
                  <p className="text-sm text-gray-300">{currentOrder.restaurantAddress}</p>
                </div>
                
                <div className="flex justify-between items-center bg-neutral-800 p-6 rounded-3xl text-center shadow-2xl">
                  <div className="flex-1">
                    <span className="text-xs text-gray-400 font-bold block mb-1">EST. PAYOUT</span>
                    <span className="font-extrabold text-emerald-400 text-2xl">₹20.00</span>
                  </div>
                  <div className="w-px h-12 bg-neutral-700"></div>
                  <div className="flex-1">
                    <span className="text-xs text-gray-400 font-bold block mb-1">DISTANCE</span>
                    <span className="font-extrabold text-white text-2xl">0.8 km</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-4">
                  <button 
                    onClick={handleAcceptOrder}
                    className="w-full py-5 bg-[#fc8019] hover:bg-orange-600 text-white font-black text-lg rounded-2xl cursor-pointer shadow-[0_0_20px_rgba(252,128,25,0.4)] active:scale-95 transition-all"
                  >
                    ACCEPT DELIVERY
                  </button>
                  <button 
                    onClick={() => onRejectOrder && currentOrder && onRejectOrder(currentOrder.id, partner.id)}
                    className="w-full py-4 bg-transparent border-2 border-neutral-700 text-gray-400 font-bold text-sm rounded-2xl hover:bg-neutral-800 cursor-pointer active:scale-95 transition-all"
                  >
                    REJECT (-₹5)
                  </button>
                </div>
              </div>
            ) : (
              // Idle Dashboard with Earnings and incentives (Screenshot 5)
              <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto pb-20">
                
                {/* Loan and promotion banner (Screenshot 5 style) */}
                <div className="bg-gradient-to-r from-teal-800 to-slate-900 text-white rounded-3xl p-4 shadow-sm relative overflow-hidden flex items-center justify-between">
                  <div className="z-10 max-w-[200px]">
                    <span className="bg-white/10 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Exclusive Benefit</span>
                    <h3 className="text-sm font-black mt-1.5 leading-tight">Loan of up to ₹49,000 is Ready!</h3>
                    <p className="text-[9.5px] text-teal-200 mt-1 font-semibold">Instant transfer for Active Riders</p>
                    <button 
                      onClick={() => alert("Redirecting to QuickBolt FinShield portal...")}
                      className="mt-3 bg-white text-slate-900 font-black text-[10px] px-3 py-1.5 rounded-xl shadow hover:bg-gray-100 cursor-pointer"
                    >
                      APPLY NOW
                    </button>
                  </div>
                  {/* Vector icon display representation of holding cash */}
                  <div className="text-5xl opacity-40">💵</div>
                </div>

                {/* Daily Incentive Milestones Tracker (Screenshot 5 style) */}
                <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-2xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xs font-black text-gray-900">Daily incentive</h4>
                      <p className="text-[10px] text-gray-400 font-semibold">Complete orders to earn up to ₹100 extra today</p>
                    </div>
                    <span className="text-[11px] font-black text-orange-600">★ Milestone Details</span>
                  </div>

                  {/* Progress bar line */}
                  <div className="relative pt-3 pb-2">
                    <div className="h-1.5 bg-gray-150 rounded-full w-full relative">
                      <div 
                        className="absolute left-0 top-0 h-full bg-[#2eb85c] rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, (partner.completedCount / 20) * 100)}%` }}
                      ></div>
                      
                      {/* Scooter node overlay */}
                      <div 
                        className="absolute -top-1.5 -translate-x-1/2 transition-all duration-500"
                        style={{ left: `${Math.min(100, (partner.completedCount / 20) * 100)}%` }}
                      >
                        <span className="text-lg">🛵</span>
                      </div>
                    </div>

                    {/* Nodes milestones */}
                    <div className="flex justify-between text-[9px] font-bold text-gray-400 mt-2 relative min-h-[30px]">
                      <div className="text-center absolute" style={{left: '50%', transform: 'translateX(-50%)'}}>
                        <span className={partner.completedCount >= 10 ? "block text-[#fc8019] font-black" : "block text-gray-400"}>₹50</span>
                        <span className="text-gray-400">10 Orders</span>
                      </div>
                      <div className="text-center absolute" style={{left: '75%', transform: 'translateX(-50%)'}}>
                        <span className={partner.completedCount >= 15 ? "block text-[#fc8019] font-black" : "block text-gray-400"}>₹75</span>
                        <span className="text-gray-400">15 Orders</span>
                      </div>
                      <div className="text-center absolute" style={{right: '0'}}>
                        <span className={partner.completedCount >= 20 ? "block text-[#fc8019] font-black" : "block text-gray-400"}>₹100</span>
                        <span className="text-gray-400">20 Orders</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-50 pt-2.5 flex justify-between items-center text-xs mt-4">
                    <span className="text-gray-500 font-medium">Completed orders:</span>
                    <span className="font-extrabold text-[#fc8019]">{partner.completedCount} / 20</span>
                  </div>
                </div>


              </div>
            )
          ) : activeNav === 'Earnings' ? (
            /* EARNINGS LEDGER DISPLAY PAGE (Displays Completed Order List and How Orders complete) */
            (() => {
              const completedOrders = orders.filter(
                o => o.deliveryPartnerId === partner.id && o.status === OrderStatus.DELIVERED
              );
              return (
                <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto pb-20 bg-slate-50">
                  {/* Header balance card with Earnings and Floating Cash */}
                  <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-lg relative overflow-hidden space-y-4">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>
                    
                    <div className="grid grid-cols-1 gap-4 border-b border-gray-800 pb-4 relative z-10">
                      <div>
                        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Rider Ledger Wallet</h3>
                        <p className="text-2xl font-black text-emerald-400 mt-1">₹{partner.wallet !== undefined ? partner.wallet : partner.earnings}.00</p>
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold mt-1.5 inline-block">
                          Wallet Balance
                        </span>
                        <p className="text-[8px] text-gray-400 mt-1 font-semibold">Total Career Earnings: ₹{partner.earnings}</p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-gray-400 relative z-10 pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                        <p className="font-semibold text-[9px]">Settlements transferred weekly</p>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold">Rider ID: {partner.loginId}</span>
                    </div>
                  </div>

                  {/* Quick stats grid */}
                  <div className="grid grid-cols-1 gap-3">
                    <div className="bg-white p-3 border border-slate-150 rounded-2xl shadow-2xs">
                      <span className="text-[9px] text-gray-400 font-extrabold uppercase block">Trips Completed</span>
                      <span className="text-base font-black text-slate-800 mt-1 block">{partner.completedCount} Completed</span>
                      <span className="text-[8px] text-emerald-600 font-bold mt-0.5 block">₹{(partner.completedCount * 20).toFixed(2)} Delivery Pay</span>
                    </div>
                  </div>

                  {/* Educational block explaining how order will complete */}
                  <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">🏍️</span>
                      <div>
                        <h4 className="text-xs font-black text-white">How Order Completion Flow Works</h4>
                        <p className="text-[9.5px] text-gray-400 font-semibold leading-relaxed">Follow this sequential checklist inside the Rider App to successfully close orders:</p>
                      </div>
                    </div>

                    <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2.5 before:bottom-2.5 before:w-[1px] before:bg-gray-800">
                      <div className="flex gap-3.5 items-start relative z-10">
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">1</div>
                        <div>
                          <p className="text-[11px] font-black text-white">Accept Dispatch Assignment</p>
                          <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-0.5">When an order is placed, a matching delivery partner will see the new order details on their dashboard. Tap <strong className="text-[#fc8019]">Accept Order</strong> to claim it.</p>
                        </div>
                      </div>

                      <div className="flex gap-3.5 items-start relative z-10">
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">2</div>
                        <div>
                          <p className="text-[11px] font-black text-white">Reach Restaurant</p>
                          <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-0.5">Use the map to navigate to the merchant location. Tap the <strong className="text-[#fc8019]">Reached Restaurant</strong> button once you arrive to notify the kitchen.</p>
                        </div>
                      </div>

                      <div className="flex gap-3.5 items-start relative z-10">
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">3</div>
                        <div>
                          <p className="text-[11px] font-black text-white">Pickup Food package</p>
                          <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-0.5">The food package has a unique 4-digit security code. View this passcode and tap <strong className="text-purple-400">Confirm Pickup</strong> to begin customer transit.</p>
                        </div>
                      </div>

                      <div className="flex gap-3.5 items-start relative z-10">
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">4</div>
                        <div>
                          <p className="text-[11px] font-black text-white">Reach Customer & Collect Bill</p>
                          <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-0.5">Ride to customer location, tap <strong className="text-[#fc8019]">Reached Customer</strong>, and present the detailed Cash-on-Delivery bill breakdown to the customer.</p>
                        </div>
                      </div>

                      <div className="flex gap-3.5 items-start relative z-10">
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm">5</div>
                        <div>
                          <p className="text-[11px] font-black text-white">Confirm Bill & Add Floating Cash</p>
                          <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-0.5">Collect the exact amount from the customer and confirm. The order is set to <strong className="text-emerald-400">Delivered Completed</strong> and the cash total is instantly added to your <strong className="text-amber-400">Rider Floating Cash</strong> balance!</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Completed Trips List */}
                  <div className="space-y-3 pt-1">
                    <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest px-1">Order Completion History</h4>
                    
                    {completedOrders.length === 0 ? (
                      <div className="bg-white rounded-3xl border border-gray-150 p-6 text-center">
                        <span className="text-3xl block mb-2">🏍️</span>
                        <p className="text-[11.5px] font-black text-slate-700">No completed orders on this ledger</p>
                        <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                          Go back to the Home tab, slide online, and accept your first delivery to fill your wallet balance!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {completedOrders.map((order) => (
                          <div key={order.id} className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-black text-slate-800">Order #{order.shortId}</span>
                              <span className="bg-emerald-50 text-emerald-700 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                                <span className="w-1 h-1 bg-emerald-500 rounded-full"></span>
                                COMPLETED & SETTLED
                              </span>
                            </div>

                            <div className="border-t border-dashed border-gray-100 pt-2.5 space-y-1.5 text-[11px]">
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-medium">Pickup Rest:</span>
                                <span className="font-extrabold text-slate-700 truncate max-w-[175px]">{order.restaurantName}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-medium">Dropoff Cust:</span>
                                <span className="font-extrabold text-slate-700 truncate max-w-[175px]">{order.customerName}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-medium">Delivery Time:</span>
                                <span className="font-extrabold text-slate-500">{order.createdAt || 'Today'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-medium">Security Passcode:</span>
                                <span className="font-mono text-purple-600 font-black">{order.passcode}</span>
                              </div>
                            </div>

                            <div className="bg-slate-50 p-2.5 rounded-xl flex justify-between items-center text-xs">
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold block">BASE TRIP FARE</span>
                                <span className="font-mono text-gray-500 text-[10px]">0.8 km distance payout</span>
                              </div>
                              <span className="font-black text-emerald-600">₹20.00</span>
                            </div>

                            {/* Completed Steps checklist specifically showing how this order was completed */}
                            <div className="bg-slate-900 text-white rounded-xl p-2.5 space-y-1.5">
                              <p className="text-[8px] text-gray-400 font-black uppercase tracking-wider">Completion Milestones</p>
                              <div className="grid grid-cols-3 gap-1 text-[8.5px] text-gray-300">
                                <div className="bg-white/5 p-1 rounded border border-white/5 text-center">
                                  <span className="text-emerald-400 block font-black">✓ Step 1</span>
                                  <span>Accepted Offer</span>
                                </div>
                                <div className="bg-white/5 p-1 rounded border border-white/5 text-center">
                                  <span className="text-emerald-400 block font-black">✓ Step 2</span>
                                  <span>Verified Code</span>
                                </div>
                                <div className="bg-white/5 p-1 rounded border border-white/5 text-center">
                                  <span className="text-emerald-400 block font-black">✓ Step 3</span>
                                  <span>Handed Over</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              );
            })()
          ) : activeNav === 'My Shifts' ? (
            /* MY SHIFTS SCHEDULE VIEW */
            <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto pb-20 bg-slate-50">
              <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-lg">
                <h3 className="text-xs font-black text-orange-400 uppercase tracking-widest">Active Shift Schedule</h3>
                <p className="text-lg font-black mt-1">Pernambut Central region</p>
                <div className="mt-3 flex items-center gap-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
                  <Calendar className="w-5 h-5 text-orange-400" />
                  <div className="text-xs">
                    <p className="font-extrabold text-white">Evening Bolt Slot Active</p>
                    <p className="text-[10px] text-gray-400 font-medium">Daily 18:00 - 23:00 (5 hrs shift)</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-3xl border border-slate-100 space-y-3 shadow-2xs">
                <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider">Available Shift Slots</h4>
                <div className="space-y-2 text-xs">
                  {[
                    { id: 'shift-1', time: '08:00 - 12:00', label: 'Morning Breakfast Surge', payout: 'High Demand', booked: false },
                    { id: 'shift-2', time: '12:00 - 16:00', label: 'Lunch Bumper Rush', payout: 'High Demand', booked: false },
                    { id: 'shift-3', time: '18:00 - 23:00', label: 'Evening Bolt Slot', payout: 'Standard Slot', booked: true },
                    { id: 'shift-4', time: '23:00 - 02:00', label: 'Midnight Cravings Extra', payout: 'Surge Pricing', booked: false }
                  ].map(shift => (
                    <div key={shift.id} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <p className="font-black text-slate-800 text-[11px]">{shift.label}</p>
                        <p className="text-[10px] text-gray-500 font-medium">{shift.time} • {shift.payout}</p>
                      </div>
                      <button 
                        onClick={() => alert(`Shift booking successfully modified!`)}
                        className={`text-[9.5px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wider cursor-pointer ${
                          shift.booked 
                            ? 'bg-emerald-100 text-emerald-800 font-black' 
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {shift.booked ? 'Booked' : 'Reserve'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Bottom Tabs navigation (Screenshot 5 style) */}
          <div className="bg-white border-t border-gray-200 p-2 flex justify-around items-center shrink-0 text-[10px] font-bold text-gray-400 relative z-30">
            <button 
              onClick={() => setActiveNav('Home')}
              className={`flex flex-col items-center gap-0.5 cursor-pointer ${activeNav === 'Home' ? 'text-[#fc8019]' : 'hover:text-gray-600'}`}
            >
              <Power className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button 
              onClick={() => setActiveNav('Earnings')}
              className={`flex flex-col items-center gap-0.5 cursor-pointer ${activeNav === 'Earnings' ? 'text-[#fc8019]' : 'hover:text-gray-600'}`}
            >
              <Wallet className="w-4 h-4" />
              <span>Earnings</span>
            </button>
            <button 
              onClick={() => setActiveNav('My Shifts')}
              className={`flex flex-col items-center gap-0.5 cursor-pointer ${activeNav === 'My Shifts' ? 'text-[#fc8019]' : 'hover:text-gray-600'}`}
            >
              <Calendar className="w-4 h-4" />
              <span>My Shifts</span>
            </button>
            <button 
              onClick={() => alert(`Invite reference code: QB-RIDER-${partner.id.toUpperCase()}`)}
              className="flex flex-col items-center gap-0.5 hover:text-gray-600 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Refer</span>
            </button>
            <button 
              onClick={() => alert(`Active Session Hub: Version 2.4.12. Pernambut region.`)}
              className="flex flex-col items-center gap-0.5 hover:text-gray-600 cursor-pointer"
            >
              <Grid className="w-4 h-4" />
              <span>More</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
