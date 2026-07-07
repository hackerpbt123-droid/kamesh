import React, { useEffect, useRef, useState } from 'react';
import { OrderStatus } from '../types';

interface GoogleMapLiveTrackerProps {
  originLat: number;
  originLng: number;
  originLabel: string;
  destLat: number;
  destLng: number;
  destLabel: string;
  riderName: string;
  riderProgress: number;
  orderStatus: OrderStatus;
  isActiveRiderMoving?: boolean; // If true, animate panTo
}

export default function GoogleMapLiveTracker({
  originLat,
  originLng,
  originLabel,
  destLat,
  destLng,
  destLabel,
  riderName,
  riderProgress,
  orderStatus,
  isActiveRiderMoving = true
}: GoogleMapLiveTrackerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<{ origin?: any; dest?: any; rider?: any }>({});
  const routeLineRef = useRef<any>(null);
  const [isLeafletLoaded, setIsLeafletLoaded] = useState(false);
  const [mapType, setMapType] = useState<'roadmap' | 'satellite' | 'terrain'>('roadmap');

  // Interpolated Rider Coordinates
  const currentRiderLat = originLat + (destLat - originLat) * riderProgress;
  const currentRiderLng = originLng + (destLng - originLng) * riderProgress;


  // 1. Dynamic script loader
  useEffect(() => {
    if ((window as any).L) {
      setIsLeafletLoaded(true);
      return;
    }

    // Load Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => {
      setIsLeafletLoaded(true);
    };
    document.head.appendChild(script);
  }, []);

  // 2. Map Initializer
  useEffect(() => {
    if (!isLeafletLoaded || !mapContainerRef.current) return;

    const L = (window as any).L;
    if (!L) return;

    // Destroy previous map if any
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    // Initialize map centered between Restaurant and Customer
    const centerLat = (originLat + destLat) / 2;
    const centerLng = (originLng + destLng) / 2;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false
    });

    mapRef.current = map;

    // Google Maps Styled Tile Layer
    const getLayerUrl = (type: 'roadmap' | 'satellite' | 'terrain') => {
      if (type === 'satellite') return 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
      if (type === 'terrain') return 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}';
      return 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
    };

    const tileLayer = L.tileLayer(getLayerUrl(mapType), {
      maxZoom: 20
    }).addTo(map);

    (map as any)._googleTileLayer = tileLayer;

    // Custom Icons using Leaflet divIcon
    const originIcon = L.divIcon({
      html: `
        <div class="flex flex-col items-center justify-center" style="transform: translate(0, 0);">
          <div class="bg-orange-500 text-white p-1 rounded-full border border-white shadow-md animate-pulse">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
          </div>
          <div class="bg-slate-900/90 text-[8.5px] text-white px-1.5 py-0.5 rounded shadow mt-0.5 font-bold whitespace-nowrap border border-slate-700">${originLabel}</div>
        </div>
      `,
      className: '',
      iconSize: [30, 42],
      iconAnchor: [15, 21]
    });

    const destIcon = L.divIcon({
      html: `
        <div class="flex flex-col items-center justify-center">
          <div class="bg-blue-600 text-white p-1 rounded-full border border-white shadow-md">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          </div>
          <div class="bg-slate-900/90 text-[8.5px] text-white px-1.5 py-0.5 rounded shadow mt-0.5 font-bold whitespace-nowrap border border-slate-700">${destLabel}</div>
        </div>
      `,
      className: '',
      iconSize: [30, 42],
      iconAnchor: [15, 21]
    });

    const riderIcon = L.divIcon({
      html: `
        <div class="flex flex-col items-center justify-center">
          <div class="bg-emerald-500 text-white p-1 rounded-full border-2 border-white shadow-lg animate-bounce">
            <span class="text-xs">🚴</span>
          </div>
          <div class="bg-emerald-950 text-[8px] text-white px-1.5 py-0.5 rounded shadow-sm font-black whitespace-nowrap border border-emerald-500">Live Rider</div>
        </div>
      `,
      className: '',
      iconSize: [30, 42],
      iconAnchor: [15, 21]
    });

    // Add Markers
    const restMarker = L.marker([originLat, originLng], { icon: originIcon }).addTo(map);
    const custMarker = L.marker([destLat, destLng], { icon: destIcon }).addTo(map);
    const rdrMarker = L.marker([currentRiderLat, currentRiderLng], { icon: riderIcon }).addTo(map);

    markersRef.current = { restaurant: restMarker, customer: custMarker, rider: rdrMarker };

    // Beautiful road polyline connecting Store to Customer
    const routeCoordinates = [
      [originLat, originLng],
      [originLat + (destLat - originLat) * 0.33, originLng + (destLng - originLng) * 0.25],
      [originLat + (destLat - originLat) * 0.66, originLng + (destLng - originLng) * 0.75],
      [destLat, destLng]
    ];

    const routePolyline = L.polyline(routeCoordinates, {
      color: '#4285f4', // Google Maps Blue route
      weight: 5,
      opacity: 0.85
    }).addTo(map);

    routeLineRef.current = routePolyline;

    // Fit bounds snugly with some padding
    map.fitBounds(routePolyline.getBounds(), { padding: [40, 40] });

  }, [isLeafletLoaded, originLat, originLng, destLat, destLng, originLabel, destLabel, riderName]);

  // 3. Handle live rider position updates & zoom
  useEffect(() => {
    if (!isLeafletLoaded || !mapRef.current || !markersRef.current.rider) return;

    markersRef.current.rider.setLatLng([currentRiderLat, currentRiderLng]);

    if (isActiveRiderMoving) {
      mapRef.current.panTo([currentRiderLat, currentRiderLng], { animate: true });
    }
  }, [currentRiderLat, currentRiderLng, isActiveRiderMoving, isLeafletLoaded]);

  // 4. Update tile layer dynamically on mapType state change
  useEffect(() => {
    if (!mapRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    const layerUrl = mapType === 'satellite' 
      ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}' 
      : mapType === 'terrain'
      ? 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}'
      : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

    if (mapRef.current._googleTileLayer) {
      mapRef.current.removeLayer(mapRef.current._googleTileLayer);
    }
    const newLayer = L.tileLayer(layerUrl, { maxZoom: 20 }).addTo(mapRef.current);
    mapRef.current._googleTileLayer = newLayer;
  }, [mapType]);

  const handleZoomIn = () => {
    if (mapRef.current) mapRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapRef.current) mapRef.current.zoomOut();
  };

  const handleRecenter = () => {
    if (mapRef.current && routeLineRef.current) {
      mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [40, 40] });
    }
  };

  return (
    <div className="w-full h-full relative bg-slate-100 flex items-center justify-center overflow-hidden">
      {!isLeafletLoaded ? (
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="w-8 h-8 border-4 border-[#fc8019] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-[10px] text-slate-500 font-extrabold tracking-wider uppercase">Booting Google Maps Engine...</span>
        </div>
      ) : (
        <>
          {/* Map Target DOM */}
          <div ref={mapContainerRef} className="w-full h-full absolute inset-0 z-0" />

          {/* Map Layer Mode Toggles */}
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-md border border-slate-200">
            <button
              type="button"
              onClick={() => setMapType('roadmap')}
              className={`text-[9px] font-black uppercase px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${mapType === 'roadmap' ? 'bg-[#fc8019] text-white font-extrabold' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => setMapType('satellite')}
              className={`text-[9px] font-black uppercase px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${mapType === 'satellite' ? 'bg-[#fc8019] text-white font-extrabold' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Satellite
            </button>
            <button
              type="button"
              onClick={() => setMapType('terrain')}
              className={`text-[9px] font-black uppercase px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${mapType === 'terrain' ? 'bg-[#fc8019] text-white font-extrabold' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Terrain
            </button>
          </div>

          {/* Map Custom Controls (Recenter + Zoom) */}
          <div className="absolute bottom-12 right-3 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleRecenter}
              title="Recenter Map"
              className="w-8 h-8 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-md flex items-center justify-center text-sm font-bold text-slate-700 transition-all active:scale-90 cursor-pointer"
            >
              🎯
            </button>
            <div className="flex flex-col rounded-xl bg-white border border-slate-200 shadow-md divide-y divide-slate-100 overflow-hidden">
              <button
                type="button"
                onClick={handleZoomIn}
                className="w-8 h-8 hover:bg-slate-50 flex items-center justify-center text-sm font-black text-slate-700 transition-all cursor-pointer"
              >
                +
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                className="w-8 h-8 hover:bg-slate-50 flex items-center justify-center text-sm font-black text-slate-700 transition-all cursor-pointer"
              >
                −
              </button>
            </div>
          </div>

          {/* Elegant Status Bar Label */}
          <div className="absolute top-3 left-3 z-10 bg-emerald-600 text-white text-[8.5px] font-black px-2.5 py-1.5 rounded-lg shadow-sm border border-emerald-400/20 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
            <span>GOOGLE MAPS API ENGINE ACTIVE</span>
          </div>
        </>
      )}
    </div>
  );
}
