import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Volume2, Search, ArrowLeft } from 'lucide-react';

interface PhoneFrameProps {
  children: React.ReactNode;
  title?: string;
  batteryPct?: number;
  timeString?: string;
}

export function PhoneFrame({ children, batteryPct = 30, timeString }: PhoneFrameProps) {
  const [currentTime, setCurrentTime] = useState(timeString || '19:47');

  useEffect(() => {
    if (!timeString) {
      const timer = setInterval(() => {
        const now = new Date();
        setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
      }, 30000);
      return () => clearInterval(timer);
    }
  }, [timeString]);

  return (
    <div className="relative mx-auto w-full max-w-[410px] h-[820px] bg-neutral-900 rounded-[48px] p-3 shadow-2xl border-4 border-neutral-800 ring-1 ring-neutral-700/50 flex flex-col overflow-hidden">
      {/* Ear Speaker Notch */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-50 flex items-center justify-center">
        <div className="w-12 h-1 bg-neutral-800 rounded-full mb-1"></div>
        <div className="w-2.5 h-2.5 bg-neutral-900 rounded-full absolute right-6 top-1.5 border border-neutral-800"></div>
      </div>

      {/* Screen Container */}
      <div className="w-full h-full bg-slate-50 text-neutral-800 rounded-[38px] overflow-hidden flex flex-col relative select-none">
        {/* Status Bar */}
        <div className="bg-transparent px-6 pt-3 pb-1 flex justify-between items-center text-[11px] font-semibold text-neutral-900 z-40 select-none">
          <div className="flex items-center gap-1.5">
            <span>{currentTime}</span>
            <Volume2 className="w-3 h-3 text-neutral-800 opacity-60" />
          </div>
          
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] bg-neutral-200 px-1 py-0.2 rounded text-neutral-800 font-bold scale-90 origin-right">VoNR</span>
            <span className="text-[10px] font-bold tracking-tighter">5G+</span>
            <div className="flex items-center">
              <div className="w-3 h-4 flex items-center justify-center mr-0.5">
                <Wifi className="w-3 h-3 text-neutral-800" />
              </div>
            </div>
            <div className="flex items-center gap-0.5 bg-neutral-200/60 rounded px-1 py-0.5">
              <span className="text-[9px] font-bold">{batteryPct}%</span>
              <div className="w-5 h-2.5 border border-neutral-700 rounded-sm p-0.5 flex items-center">
                <div 
                  className={`h-full rounded-2xs ${batteryPct <= 15 ? 'bg-red-500' : 'bg-emerald-600'}`} 
                  style={{ width: `${batteryPct}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic screen view */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {children}
        </div>

        {/* Bottom bar overlay */}
        <div className="h-6 w-full bg-slate-50 flex items-center justify-center pb-2 pt-1">
          <div className="w-28 h-1 bg-neutral-300 rounded-full"></div>
        </div>
      </div>
    </div>
  );
}

// Simple Vector Map Generator to simulate actual routes matching Screenshot 8
interface PathMapProps {
  status: 'IDLE' | 'GOING_TO_RESTAURANT' | 'WAITING_AT_RESTAURANT' | 'DELIVERING' | 'COMPLETED';
  restaurantName?: string;
  customerName?: string;
}

export function PathMap({ status, restaurantName = "Star Arabian Kitchen", customerName = "pournadevi" }: PathMapProps) {
  return (
    <div className="relative w-full h-full bg-[#e8ecef] overflow-hidden flex flex-col">
      {/* Decorative Grid and Road Layers */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#dcdfe2" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        {/* Simulated Road Paths */}
        {/* Main Road: Pernambut Road (Thore-Villupuram Rd) */}
        <path d="M 120 -50 L 110 500" stroke="#ffffff" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 120 -50 L 110 500" stroke="#a0aec0" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Secondary Roads */}
        <path d="M -10 120 L 400 110" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M -10 260 L 400 240" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 115 250 L 250 250 L 250 360 L 112 360" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Active Route highlighting path in orange if active */}
        {status === 'GOING_TO_RESTAURANT' && (
          <path d="M 120 -20 L 115 115" stroke="#f97316" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        )}
        {status === 'DELIVERING' && (
          <path d="M 115 115 L 115 250 L 250 250 L 250 355 L 113 355" stroke="#f97316" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        )}

        {/* Labels / Landmarks */}
        <text x="135" y="80" fill="#4a5568" fontSize="10" fontWeight="bold" fontFamily="sans-serif">Pernambut</text>
        <text x="135" y="93" fill="#718096" fontSize="9" fontFamily="sans-serif">பேர்ணாம்பட்டு</text>
        
        <text x="145" y="210" fill="#718096" fontSize="8" fontFamily="sans-serif">Lal Masjid</text>
        <text x="260" y="290" fill="#718096" fontSize="8" fontFamily="sans-serif">Charminar Function Hall</text>

        {/* Pins */}
        {/* Restaurant Pin (Star Arabian Kitchen) at 115, 115 */}
        <g transform="translate(115, 115)">
          <circle cx="0" cy="0" r="14" fill="#f97316" fillOpacity="0.2" />
          <circle cx="0" cy="0" r="7" fill="#f97316" stroke="#ffffff" strokeWidth="2" />
          <path d="M-15,-22 L15,-22 L15,-7 L5,-7 L0,-2 L-5,-7 L-15,-7 Z" fill="#2d3748" />
          <text x="0" y="-12" fill="#ffffff" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">STORE</text>
        </g>

        {/* Customer Pin (pournadevi) at 113, 355 */}
        <g transform="translate(113, 355)">
          <circle cx="0" cy="0" r="14" fill="#3b82f6" fillOpacity="0.2" />
          <circle cx="0" cy="0" r="7" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
          <path d="M-15,-22 L15,-22 L15,-7 L5,-7 L0,-2 L-5,-7 L-15,-7 Z" fill="#1e3a8a" />
          <text x="0" y="-12" fill="#ffffff" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">HOME</text>
        </g>
        
        {/* Delivery Rider Pin (SANGAR KAMESH) moves depending on status */}
        {status === 'GOING_TO_RESTAURANT' && (
          <g transform="translate(118, 40)">
            <circle cx="0" cy="0" r="10" fill="#10b981" fillOpacity="0.4" className="animate-ping" />
            <circle cx="0" cy="0" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
            <text x="10" y="4" fill="#065f46" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Rider (To Restaurant)</text>
          </g>
        )}
        {status === 'WAITING_AT_RESTAURANT' && (
          <g transform="translate(115, 130)">
            <circle cx="0" cy="0" r="10" fill="#10b981" fillOpacity="0.4" className="animate-ping" />
            <circle cx="0" cy="0" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
            <text x="10" y="4" fill="#065f46" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Rider (Waiting)</text>
          </g>
        )}
        {status === 'DELIVERING' && (
          <g transform="translate(250, 290)">
            <circle cx="0" cy="0" r="10" fill="#10b981" fillOpacity="0.4" className="animate-ping" />
            <circle cx="0" cy="0" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
            <text x="10" y="4" fill="#065f46" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Rider (In Transit)</text>
          </g>
        )}
      </svg>

      {/* Floating Buttons */}
      <div className="absolute top-4 left-4 flex gap-2">
        <button className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md border border-neutral-200 hover:bg-neutral-50">
          <ArrowLeft className="w-5 h-5 text-neutral-700" />
        </button>
      </div>

      <div className="absolute top-4 right-4 flex gap-2">
        <div className="bg-[#fc8019] text-white font-bold text-[10px] px-2 py-1 rounded shadow flex items-center gap-1">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          GPS TRACKING ACTIVE
        </div>
      </div>
    </div>
  );
}
