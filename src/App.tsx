import React, { useState, useEffect } from 'react';
import { Restaurant, Order, OrderStatus, DeliveryPartner, OrderItem, Customer, Dish } from './types';
import { INITIAL_RESTAURANTS, INITIAL_PARTNERS, INITIAL_ORDERS } from './data';
import { PhoneFrame } from './components/SharedElements';
import CustomerApp from './components/CustomerApp';
import RestaurantApp from './components/RestaurantApp';
import DeliveryApp from './components/DeliveryApp';
import AppOwnerApp from './components/AppOwnerApp';
import { Shield, Sparkles, Smartphone, Layers, RefreshCw, PlusCircle, CheckSquare } from 'lucide-react';

export default function App() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(INITIAL_RESTAURANTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [partners, setPartners] = useState<DeliveryPartner[]>(INITIAL_PARTNERS);
  
  // Login states (persisted via localStorage)
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() => {
    try {
      const saved = localStorage.getItem('quickbolt_customer_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [currentRestaurantId, setCurrentRestaurantId] = useState<string | null>(null);
  const [currentPartnerId, setCurrentPartnerId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('quickbolt_partner_session') || null;
    } catch {
      return null;
    }
  });

  // Tab/view state for mobile/focused views
  const [activeViewMode, setActiveViewMode] = useState<'split' | 'customer' | 'restaurant' | 'delivery' | 'admin'>('split');
  const [sandboxNotification, setSandboxNotification] = useState<string | null>(null);

  // Automatically hide notifications after 4 seconds
  useEffect(() => {
    if (sandboxNotification) {
      const timer = setTimeout(() => setSandboxNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [sandboxNotification]);

  // Keep refs of latest orders and partners to avoid stale closures in the interval
  const ordersRef = React.useRef(orders);
  const partnersRef = React.useRef(partners);
  ordersRef.current = orders;
  partnersRef.current = partners;

  // Handle automatic simulation events like decrementing countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      const currentOrders = ordersRef.current;
      const currentPartners = partnersRef.current;

      // Keep track of any changes we want to make
      let nextOrders = [...currentOrders];
      let nextPartners = [...currentPartners];
      let hasOrderChanges = false;
      let hasPartnerChanges = false;

      // 1. Identify which partners are currently assigned to active orders (to prevent double-assignment)
      const activeOrderPartnerIds = new Set(
        nextOrders
          .filter(o => o.deliveryPartnerId && o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED)
          .map(o => o.deliveryPartnerId)
      );

      // 2. Process countdowns and status transitions
      nextOrders = nextOrders.map(order => {
        let updatedOrder = { ...order };

        // Handle preparation time countdown
        if (updatedOrder.status === OrderStatus.PREPARING) {
          if (updatedOrder.preparationTimeLeftSec > 0) {
            updatedOrder.preparationTimeLeftSec -= 1;
            hasOrderChanges = true;
          }
        }

        // Handle partner assignment countdown (active for PLACED, PREPARING, READY)
        if (!updatedOrder.deliveryPartnerId && [OrderStatus.PLACED, OrderStatus.PREPARING, OrderStatus.READY].includes(updatedOrder.status)) {
          const currentAssignCd = updatedOrder.partnerAssignCountdownSec !== undefined ? updatedOrder.partnerAssignCountdownSec : 120;
          const nextAssignCd = currentAssignCd - 1;
          hasOrderChanges = true;

          if (nextAssignCd <= 0) {
            // Find a partner who is ONLINE and NOT currently assigned to an active order and is APPROVED and has not reached the floating cash limit of 1000
            const availablePartners = nextPartners.filter(
              p => p.isOnline && p.isApproved !== false && !activeOrderPartnerIds.has(p.id) && (p.status === 'IDLE' || p.status === 'COMPLETED') && (p.floatingCash || 0) < 1000
            );

            let chosenPartner = null;
            if (availablePartners.length > 0) {
              // Select any one of the online available partners (random selection)
              chosenPartner = availablePartners[Math.floor(Math.random() * availablePartners.length)];
            } else {
              // Self-healing fallback: find any partner who is offline and idle and is APPROVED and has not reached the floating cash limit of 1000
              const offlineIdlePartners = nextPartners.filter(
                p => !p.isOnline && p.isApproved !== false && !activeOrderPartnerIds.has(p.id) && (p.status === 'IDLE' || p.status === 'COMPLETED') && (p.floatingCash || 0) < 1000
              );
              if (offlineIdlePartners.length > 0) {
                chosenPartner = offlineIdlePartners[0];
              } else {
                // Final fallback to the first approved partner
                chosenPartner = nextPartners.find(p => p.isApproved !== false) || nextPartners[0];
              }
            }

            if (chosenPartner) {
              // Update partner's state in our temporary nextPartners list
              nextPartners = nextPartners.map(p =>
                p.id === chosenPartner!.id
                  ? { ...p, status: 'GOING_TO_RESTAURANT', isOnline: true, activeOrderId: updatedOrder.id }
                  : p
              );
              hasPartnerChanges = true;
              activeOrderPartnerIds.add(chosenPartner.id);

              setSandboxNotification(`🚴 Partner ${chosenPartner.name} assigned to Order #${updatedOrder.shortId}!`);

              updatedOrder.partnerAssignCountdownSec = 0;
              updatedOrder.deliveryPartnerId = chosenPartner.id;
              updatedOrder.assignedPartnerName = chosenPartner.name;
              updatedOrder.assignedPartnerAvatar = chosenPartner.avatar;
              updatedOrder.assignedPartnerWaitingMin = 1;
            } else {
              updatedOrder.partnerAssignCountdownSec = nextAssignCd;
            }
          } else {
            updatedOrder.partnerAssignCountdownSec = nextAssignCd;
          }
        }

        return updatedOrder;
      });

      // 3. Update the states if changes occurred
      if (hasOrderChanges) {
        setOrders(nextOrders);
      }
      if (hasPartnerChanges) {
        setPartners(nextPartners);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Action: Customer places order
  const handlePlaceOrder = (restaurant: Restaurant, items: OrderItem[], notes: string, paymentMode: 'GPAY' | 'COD' = 'COD') => {
    const itemTotal = items.reduce((sum, item) => sum + (item.dish.price * item.quantity), 0);
    const gst = 0;
    const deliveryCharge = 20;
    const total = itemTotal + deliveryCharge;

    const shortId = Math.floor(1000 + Math.random() * 9000).toString();
    const passcode = Math.floor(1000 + Math.random() * 9000).toString();
    const id = `#24179725133-${shortId}`;

    const newOrder: Order = {
      id,
      shortId,
      passcode,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantAddress: restaurant.address,
      items,
      itemTotal,
      packingCharges: 0,
      gst,
      deliveryCharge,
      total,
      status: OrderStatus.PLACED,
      customerName: currentCustomer ? currentCustomer.name : 'Guest User',
      customerPhone: currentCustomer ? currentCustomer.phone : '+91 99999 99999',
      customerAddress: currentCustomer ? currentCustomer.address : 'Default address, Pernambut',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      notes,
      preparationTimeLeftSec: 45,
      partnerAssignCountdownSec: 120, // 2 minutes (120 seconds) to assign delivery partner after confirmation
      isUrgent: true,
      paymentMode,
      restaurantLat: restaurant.latitude || (12.9378 + (Math.random() - 0.5) * 0.006),
      restaurantLng: restaurant.longitude || (78.6974 + (Math.random() - 0.5) * 0.006),
      customerLat: currentCustomer?.latitude || (12.9378 + (Math.random() - 0.5) * 0.006),
      customerLng: currentCustomer?.longitude || (78.6974 + (Math.random() - 0.5) * 0.006),
      orderDate: '02-Jul-2026',
    };

    setOrders(prev => [newOrder, ...prev]);
    setSandboxNotification(`🛒 Order #${shortId} placed successfully by ${newOrder.customerName}!`);
  };

  // Action: Update order status (Preparing, Ready, Picked Up, Delivered)
  const handleUpdateStatus = (orderId: string, status: OrderStatus) => {
    const orderToUpdate = orders.find(o => o.id === orderId);
    if (!orderToUpdate) return;
    
    const targetRestaurantId = orderToUpdate.restaurantId;
    const orderTotal = orderToUpdate.total;
    const orderItemTotal = orderToUpdate.itemTotal;
    const orderDeliveryCharge = orderToUpdate.deliveryCharge || 20;

    setOrders(prev => 
      prev.map(order => {
        if (order.id === orderId) {
          const updated = { ...order, status };
          if (status === OrderStatus.PREPARING) {
            updated.preparationTimeLeftSec = 1500; // minimum 25 minutes (25 * 60)
            updated.partnerAssignCountdownSec = 120; // Ensure it's 120 seconds from when it enters PREPARING
          }
          return updated;
        }
        return order;
      })
    );

    // Sync delivery partner state
    if (status === OrderStatus.PICKED_UP && orderToUpdate.deliveryPartnerId) {
      setPartners(pPrev => 
        pPrev.map(p => p.id === orderToUpdate.deliveryPartnerId ? { ...p, status: 'DELIVERING' } : p)
      );
    }
    
    if (status === OrderStatus.DELIVERED && orderToUpdate.deliveryPartnerId) {
      setPartners(pPrev => 
        pPrev.map(p => {
          if (p.id === orderToUpdate.deliveryPartnerId) {
            const deliveryChargeAmount = orderDeliveryCharge;
            const newCount = p.completedCount + 1;
            let incentiveBonus = 0;
            
            if (newCount === 10) incentiveBonus = 50;
            else if (newCount === 15) incentiveBonus = 75;
            else if (newCount === 20) incentiveBonus = 100;

            const currentMode = p.floatingCashMode || 'ACCUMULATE';
            let nextFloatingCash = p.floatingCash || 0;

            if (orderToUpdate.paymentMode !== 'GPAY') {
              if (currentMode === 'OVERWRITE') {
                nextFloatingCash = orderTotal;
              } else if (currentMode === 'REMOVE_2X') {
                nextFloatingCash = Math.max(0, (p.floatingCash || 0) - (2 * orderTotal));
              } else if (currentMode === 'ADD_2X') {
                nextFloatingCash = (p.floatingCash || 0) + (2 * orderTotal);
              } else {
                nextFloatingCash = (p.floatingCash || 0) + orderTotal;
              }
            }

            return {
              ...p,
              status: 'COMPLETED',
              earnings: p.earnings + deliveryChargeAmount + incentiveBonus,
              wallet: (p.wallet || 0) + deliveryChargeAmount + incentiveBonus,
              completedCount: newCount,
              dailyIncentiveProgress: (p.dailyIncentiveProgress || 0) + 1,
              floatingCash: nextFloatingCash
            };
          }
          return p;
        })
      );
    }

    // If order was delivered, credit the restaurant's wallet and update sales history
    if (status === OrderStatus.DELIVERED && targetRestaurantId) {
      setRestaurants(rPrev => 
        rPrev.map(r => {
          if (r.id === targetRestaurantId) {
            const currentBalance = r.walletBalance || 0;
            const newBalance = currentBalance + orderItemTotal;

            // Day-by-day sales history update
            const todayStr = '02-Jul-2026';
            const existingSales = r.salesHistory || [];
            const dayIdx = existingSales.findIndex(s => s.date === todayStr);

            let updatedSales = [...existingSales];
            if (dayIdx >= 0) {
              updatedSales[dayIdx] = {
                ...updatedSales[dayIdx],
                amount: updatedSales[dayIdx].amount + orderItemTotal,
                orderCount: updatedSales[dayIdx].orderCount + 1
              };
            } else {
              updatedSales.push({
                date: todayStr,
                amount: orderItemTotal,
                orderCount: 1
              });
            }

            return {
              ...r,
              walletBalance: newBalance,
              salesHistory: updatedSales
            };
          }
          return r;
        })
      );
    }

    const shortId = orderId.split('-')[1] || orderId;
    setSandboxNotification(`🔄 Order #${shortId} updated to state: ${status}`);
  };

  const handleCancelOrder = (orderId: string) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: OrderStatus.CANCELLED } : o));
    setSandboxNotification(`🚫 Order cancelled by customer.`);
  };

  const handleRejectOrder = (orderId: string, partnerId: string) => {
    // Deduct 5 rupees from partner wallet
    setPartners(prev => prev.map(p => {
      if (p.id === partnerId) {
        return {
          ...p,
          status: 'IDLE',
          activeOrderId: undefined,
          earnings: p.earnings - 5,
          wallet: (p.wallet || 0) - 5
        };
      }
      return p;
    }));
    // Remove partner from order, allowing it to be reassigned
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          deliveryPartnerId: undefined,
          assignedPartnerName: undefined,
          assignedPartnerAvatar: undefined,
          assignedPartnerWaitingMin: undefined,
          partnerAssignCountdownSec: 2 // Assign to someone else quickly
        };
      }
      return o;
    }));
    setSandboxNotification(`⚠️ Partner rejected order. ₹5 penalty applied. Reassigning...`);
  };

  const handlePayoutRestaurant = (restaurantId: string) => {
    let paidAmount = 0;
    let restaurantName = 'Restaurant';
    let gpayId = '';

    setRestaurants(prev => 
      prev.map(r => {
        if (r.id === restaurantId) {
          const balance = r.walletBalance || 0;
          paidAmount = balance;
          restaurantName = r.name;
          gpayId = r.gpayAccount || '';
          if (balance <= 0) return r;

          const newPayout = {
            date: '02-Jul-2026',
            amount: balance,
            txId: `TXN${Math.floor(10000000000 + Math.random() * 90000000000)}`,
            status: 'COMPLETED' as const
          };

          return {
            ...r,
            walletBalance: 0,
            payoutHistory: [newPayout, ...(r.payoutHistory || [])]
          };
        }
        return r;
      })
    );

    if (paidAmount > 0) {
      setSandboxNotification(`💸 Credited ₹${paidAmount.toFixed(2)} to ${restaurantName}'s GPay account (${gpayId})!`);
    }
  };

  // Action: Swap an out of stock item with another item of similar price
  const handleSwapOrderItem = (orderId: string, oldDishId: string, newDish: Dish) => {
    setOrders(prev =>
      prev.map(order => {
        if (order.id === orderId) {
          const updatedItems = order.items.map(item => {
            if (item.dish.id === oldDishId) {
              return {
                ...item,
                dish: newDish
              };
            }
            return item;
          });
          const itemTotal = updatedItems.reduce((sum, item) => sum + (item.dish.price * item.quantity), 0);
          const gst = 0;
          const total = itemTotal;
          return {
            ...order,
            items: updatedItems,
            itemTotal,
            gst,
            total,
            status: OrderStatus.PLACED, // Put back to PLACED status
            preparationTimeLeftSec: 1500
          };
        }
        return order;
      })
    );

    const shortId = orderId.split('-')[1] || orderId;
    setSandboxNotification(`🔄 Swapped items on Order #${shortId} with ${newDish.name}!`);
  };
  
  // Action: Add order review and rate restaurant
  const handleAddOrderReview = (orderId: string, rating: number, review: string) => {
    let targetRestaurantId = '';
    setOrders(prev => 
      prev.map(order => {
        if (order.id === orderId) {
          targetRestaurantId = order.restaurantId;
          return {
            ...order,
            rating,
            review
          };
        }
        return order;
      })
    );

    if (targetRestaurantId) {
      setRestaurants(prev =>
        prev.map(rest => {
          if (rest.id === targetRestaurantId) {
            const currentPoints = rest.rating * rest.ratingCount;
            const newCount = rest.ratingCount + 1;
            const newRating = Number(((currentPoints + rating) / newCount).toFixed(1));
            return {
              ...rest,
              rating: newRating,
              ratingCount: newCount
            };
          }
          return rest;
        })
      );
    }
    
    const shortId = orderId.split('-')[1] || orderId;
    setSandboxNotification(`⭐ Rated Order #${shortId} with ${rating} stars!`);
  };

  // Action: Assign partner to order
  const handleAssignPartner = (orderId: string, partnerId: string) => {
    const partner = partners.find(p => p.id === partnerId);
    if (!partner) return;

    if ((partner.floatingCash || 0) >= 1000) {
      setSandboxNotification(`❌ Cannot assign Order to ${partner.name}: Rider has reached floating cash limit (₹${partner.floatingCash})!`);
      return;
    }

    setOrders(prev => 
      prev.map(order => {
        if (order.id === orderId) {
          return {
            ...order,
            deliveryPartnerId: partnerId,
            assignedPartnerName: partner.name,
            assignedPartnerAvatar: partner.avatar,
            assignedPartnerWaitingMin: 1
          };
        }
        return order;
      })
    );

    setPartners(prev => 
      prev.map(p => p.id === partnerId ? { ...p, status: 'GOING_TO_RESTAURANT', activeOrderId: orderId } : p)
    );

    const shortId = orderId.split('-')[1] || orderId;
    setSandboxNotification(`🚴 ${partner.name} accepted delivery for Order #${shortId}!`);
  };

  // Action: Toggle Rider Online Status
  const handleToggleOnline = (partnerId: string, isOnline: boolean) => {
    setPartners(prev => 
      prev.map(p => p.id === partnerId ? { ...p, isOnline } : p)
    );
    const partner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`🚴 Rider ${partner?.name} is now ${isOnline ? 'ONLINE 🟢' : 'OFFLINE 🔴'}`);
  };

  // Action: Remit Floating Cash
  const handleRemitCash = (partnerId: string) => {
    setPartners(prev => 
      prev.map(p => p.id === partnerId ? { ...p, floatingCash: 0 } : p)
    );
    const partner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`💰 Cleared and remitted floating cash for ${partner?.name || 'Rider'}!`);
  };

  // Action: Pay Rider Salary
  const handlePayRiderSalary = (partnerId: string) => {
    setPartners(prev => 
      prev.map(p => p.id === partnerId ? { ...p, wallet: 0, earnings: 0 } : p)
    );
    const partner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`💸 Paid salary and cleared wallet for ${partner?.name || 'Rider'}!`);
  };

  // Action: Update Floating Cash Accumulation Mode
  const handleUpdateFloatingCashMode = (partnerId: string, mode: 'OVERWRITE' | 'ACCUMULATE' | 'ADD_2X' | 'REMOVE_2X') => {
    setPartners(prev =>
      prev.map(p => p.id === partnerId ? { ...p, floatingCashMode: mode } : p)
    );
    const partner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`⚙️ Mode for ${partner?.name || 'Rider'} set to: ${mode}!`);
  };

  // Sandbox: Inject a random order to make play easier
  const handleInjectRandomOrder = () => {
    const randomItems = [
      {
        dish: {
          id: 'dish-1-3',
          name: 'Special Chicken Biryani',
          price: 180.00,
          description: 'Classic basmati rice layered with chicken',
          category: 'Biryani' as const,
          image: '',
          isAvailable: true
        },
        quantity: Math.floor(1 + Math.random() * 2)
      },
      {
        dish: {
          id: 'dish-1-1',
          name: 'Chicken Kati Roll',
          price: 114.00,
          description: 'Savory chicken rolls',
          category: 'Shawarma' as const,
          image: '',
          isAvailable: true
        },
        quantity: 1
      }
    ];

    const shortId = Math.floor(1000 + Math.random() * 9000).toString();
    const passcode = Math.floor(1000 + Math.random() * 9000).toString();
    const id = `#24179725133-${shortId}`;
    const itemTotal = randomItems.reduce((sum, item) => sum + (item.dish.price * item.quantity), 0);

    const injectedOrder: Order = {
      id,
      shortId,
      passcode,
      restaurantId: 'rest-1',
      restaurantName: 'Star Arabian Kitchen',
      restaurantAddress: '1157090, Pernambut, Ambur, Tamil Nadu',
      items: randomItems,
      itemTotal,
      packingCharges: 0,
      gst: Number((itemTotal * 0.05).toFixed(2)),
      total: Number((itemTotal * 1.05).toFixed(2)),
      status: OrderStatus.PREPARING,
      customerName: ['pournadevi', 'kavinraj', 'madhumitha'][Math.floor(Math.random() * 3)],
      customerPhone: '+91 94432 ' + Math.floor(10000 + Math.random() * 90000),
      customerAddress: '18/1 bakkar hussain street 4th pernambut, Pernampattu, Tamil Nadu 635810, India',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      notes: 'Do not send cutlery',
      preparationTimeLeftSec: 47,
      isUrgent: true,
      delayedMin: 0
    };

    setOrders(prev => [injectedOrder, ...prev]);
    setSandboxNotification(`⚙️ Sandbox: Injected new test order #${shortId}!`);
  };

  const handleResetEcosystem = () => {
    setRestaurants(INITIAL_RESTAURANTS);
    setOrders(INITIAL_ORDERS);
    setPartners(INITIAL_PARTNERS);
    setSandboxNotification('⚙️ Sandbox: Ecosystem state restored to defaults!');
  };

  // Login event handlers
  const handleLoginCustomer = (customer: Customer) => {
    setCurrentCustomer(customer);
    try {
      localStorage.setItem('quickbolt_customer_session', JSON.stringify(customer));
    } catch (e) {
      console.error(e);
    }
    setSandboxNotification(`👤 Logged in customer: ${customer.name}`);
  };

  const handleLogoutCustomer = () => {
    setCurrentCustomer(null);
    try {
      localStorage.removeItem('quickbolt_customer_session');
    } catch (e) {
      console.error(e);
    }
    setSandboxNotification('👤 Logged out customer');
  };

  const handleLoginRestaurant = (id: string) => {
    setCurrentRestaurantId(id);
    const rest = restaurants.find(r => r.id === id);
    if (rest) {
      setSandboxNotification(`🏪 Logged in restaurant terminal: ${rest.name}`);
    }
  };

  const handleLogoutRestaurant = () => {
    setCurrentRestaurantId(null);
    setSandboxNotification('🏪 Disconnected terminal');
  };

  const handleUpdateRestaurantHours = (restaurantId: string, opensAt: string, closesAt: string) => {
    setRestaurants(prev => prev.map(r => r.id === restaurantId ? { ...r, opensAt, closesAt } : r));
    const rest = restaurants.find(r => r.id === restaurantId);
    setSandboxNotification(`⏰ Syncing operating hours for ${rest?.name || 'Restaurant'}: ${opensAt} - ${closesAt}`);
  };

  const handleToggleRestaurantOnlineStatus = (restaurantId: string, isOnline: boolean) => {
    setRestaurants(prev => prev.map(r => r.id === restaurantId ? { ...r, isOnline } : r));
    const rest = restaurants.find(r => r.id === restaurantId);
    setSandboxNotification(`🟢 Store ${rest?.name || 'Restaurant'} is now ${isOnline ? 'Online' : 'Offline'}`);
  };

  const handleTogglePartnerOnlineStatus = (partnerId: string, isOnline: boolean) => {
    setPartners(prev => prev.map(p => p.id === partnerId ? { ...p, isOnline } : p));
    const partner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`🚴 Rider ${partner?.name || 'Partner'} is now ${isOnline ? 'Online' : 'Offline'}`);
  };

  const handleToggleDishAvailability = (restaurantId: string, dishId: string, isAvailable: boolean, restockTime?: string) => {
    setRestaurants(prev => prev.map(r => {
      if (r.id === restaurantId) {
        return {
          ...r,
          menu: r.menu.map(d => d.id === dishId ? { ...d, isAvailable, restockTime } : d)
        };
      }
      return r;
    }));
    const rest = restaurants.find(r => r.id === restaurantId);
    const dish = rest?.menu.find(d => d.id === dishId);
    setSandboxNotification(`🍔 ${dish?.name || 'Item'} is now ${isAvailable ? 'IN STOCK 🟢' : 'OUT OF STOCK 🔴'}`);
  };

  const handleAddCategory = (restaurantId: string, categoryName: string) => {
    setRestaurants(prev => prev.map(r => {
      if (r.id === restaurantId) {
        const categories = r.categories || [];
        if (!categories.includes(categoryName)) {
          return {
            ...r,
            categories: [...categories, categoryName]
          };
        }
      }
      return r;
    }));
    setSandboxNotification(`📁 Added category "${categoryName}"`);
  };

  const handleAddDish = (restaurantId: string, categoryName: string, dishData: { name: string; price: number; description: string; image: string }) => {
    const newDish: Dish = {
      id: `dish-${restaurantId}-${Date.now()}`,
      name: dishData.name,
      price: dishData.price,
      description: dishData.description,
      category: categoryName,
      image: dishData.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60',
      isAvailable: true
    };

    setRestaurants(prev => prev.map(r => {
      if (r.id === restaurantId) {
        // Also ensure the category exists in restaurant's categories
        const categories = r.categories || [];
        const updatedCategories = categories.includes(categoryName) ? categories : [...categories, categoryName];
        return {
          ...r,
          categories: updatedCategories,
          menu: [...r.menu, newDish]
        };
      }
      return r;
    }));
    setSandboxNotification(`🍳 Added new item "${dishData.name}" under ${categoryName}!`);
  };

  const handleLoginPartner = (id: string) => {
    setCurrentPartnerId(id);
    try {
      localStorage.setItem('quickbolt_partner_session', id);
    } catch (e) {
      console.error(e);
    }
    const part = partners.find(p => p.id === id);
    if (part) {
      setSandboxNotification(`🚴 Logged in delivery rider: ${part.name}`);
    }
  };

  const handleLogoutPartner = () => {
    setCurrentPartnerId(null);
    try {
      localStorage.removeItem('quickbolt_partner_session');
    } catch (e) {
      console.error(e);
    }
    setSandboxNotification('🚴 Shift ended / Logged out rider');
  };

  const handleRegisterPartner = (name: string, loginId?: string, password?: string, phone?: string, isApprovedByOwner: boolean = false, selfieUrl?: string) => {
    const newId = `partner-${Date.now()}`;
    const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60';
    const newPartner: DeliveryPartner = {
      id: newId,
      name: name.toUpperCase(),
      avatar: selfieUrl || defaultAvatar,
      isOnline: true,
      status: 'IDLE',
      earnings: 0,
      completedCount: 0,
      dailyIncentiveProgress: 0,
      loginId: loginId || `rider-${Date.now().toString().slice(-4)}`,
      password: password || '1234',
      phone: phone || '9876543210',
      isApproved: isApprovedByOwner,
      selfieUrl: selfieUrl,
      floatingCash: 0,
      wallet: 0,
      floatingCashMode: 'ACCUMULATE'
    };
    setPartners(prev => [...prev, newPartner]);
    setCurrentPartnerId(newId);
    try {
      localStorage.setItem('quickbolt_partner_session', newId);
    } catch (e) {
      console.error(e);
    }
    if (isApprovedByOwner) {
      setSandboxNotification(`🚴 Registered & Approved Partner: ${newPartner.name}`);
    } else {
      setSandboxNotification(`⏳ Registered Rider: ${newPartner.name} - Awaiting Admin Approval!`);
    }
  };

  const handleApprovePartner = (partnerId: string) => {
    setPartners(prev => prev.map(p => p.id === partnerId ? { ...p, isApproved: true } : p));
    const approvedPartner = partners.find(p => p.id === partnerId);
    setSandboxNotification(`✅ Approved Rider: ${approvedPartner?.name || 'Rider'} is now active!`);
  };

  const handleOnboardRestaurant = (name: string, address: string, image: string, categories: string[], latitude?: number, longitude?: number, loginId?: string, password?: string, phone?: string) => {
    const newId = `rest-${restaurants.length + 1}`;
    const finalLoginId = phone?.trim() || loginId?.trim() || newId;
    const newRest: Restaurant = {
      id: newId,
      name,
      rating: 4.5,
      ratingCount: 1,
      deliveryTimeMin: 20,
      deliveryTimeMax: 30,
      categories,
      address,
      distanceKm: 2.1,
      image,
      offers: '30% OFF up to ₹75',
      hasOneBenefits: true,
      menu: [
        {
          id: `dish-${newId}-1`,
          name: 'Classic Club Sandwich',
          price: 120,
          description: 'Toasted bread filled with chicken, cheese & fried egg',
          category: categories[0] || 'Sandwich',
          image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&auto=format&fit=crop&q=60',
          isAvailable: true
        }
      ],
      closesAt: '23:30',
      opensAt: '08:00',
      isOnline: true,
      loginId: finalLoginId,
      password: password || 'password',
      walletBalance: 0,
      gpayAccount: `${name.toLowerCase().replace(/\s+/g, '')}@okgpay`,
      payoutCycleDays: 7,
      nextPayoutDate: '09-Jul-2026',
      salesHistory: [],
      payoutHistory: [],
      latitude,
      longitude,
      isApproved: true,
      phone: phone || undefined
    };

    setRestaurants(prev => [...prev, newRest]);
    setSandboxNotification(`🏪 Onboarded new restaurant: ${name}!`);
  };

  const handleRegisterRestaurant = (name: string, address: string, image: string, categories: string[], latitude?: number, longitude?: number, loginId?: string, password?: string, phone?: string) => {
    const newId = `rest-${restaurants.length + 1}`;
    const finalLoginId = phone?.trim() || loginId?.trim() || newId;
    const newRest: Restaurant = {
      id: newId,
      name,
      rating: 4.5,
      ratingCount: 1,
      deliveryTimeMin: 20,
      deliveryTimeMax: 30,
      categories,
      address,
      distanceKm: 2.1,
      image: image || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=500&auto=format&fit=crop&q=60',
      offers: '30% OFF up to ₹75',
      hasOneBenefits: true,
      menu: [
        {
          id: `dish-${newId}-1`,
          name: 'Classic Club Sandwich',
          price: 120,
          description: 'Toasted bread filled with chicken, cheese & fried egg',
          category: categories[0] || 'Sandwich',
          image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&auto=format&fit=crop&q=60',
          isAvailable: true
        }
      ],
      closesAt: '23:30',
      opensAt: '08:00',
      isOnline: true,
      loginId: finalLoginId,
      password: password || 'password',
      walletBalance: 0,
      gpayAccount: `${name.toLowerCase().replace(/\s+/g, '')}@okgpay`,
      payoutCycleDays: 7,
      nextPayoutDate: '09-Jul-2026',
      salesHistory: [],
      payoutHistory: [],
      latitude,
      longitude,
      isApproved: false, // Starts as unapproved! Wait for owner's approval
      phone: phone || undefined
    };

    setRestaurants(prev => [...prev, newRest]);
    setSandboxNotification(`⏳ Registered restaurant: ${name} is pending admin approval!`);
  };

  const handleApproveRestaurant = (restaurantId: string) => {
    setRestaurants(prev => prev.map(r => r.id === restaurantId ? { ...r, isApproved: true } : r));
    const approvedRest = restaurants.find(r => r.id === restaurantId);
    setSandboxNotification(`✅ Approved Restaurant: ${approvedRest?.name || 'Store'} is now live!`);
  };

  const handleOnboardPartner = (name: string, loginId?: string, password?: string, selfieUrl?: string) => {
    handleRegisterPartner(name, loginId, password, undefined, true, selfieUrl);
  };

  const handleUpdateGpayAccount = (restaurantId: string, gpayAccount: string) => {
    setRestaurants(prev => prev.map(r => r.id === restaurantId ? { ...r, gpayAccount } : r));
    setSandboxNotification(`💳 Updated GPay ID for store to: ${gpayAccount}`);
  };

  const handleUpdatePayoutCycle = (restaurantId: string, payoutCycleDays: number) => {
    setRestaurants(prev => prev.map(r => r.id === restaurantId ? { ...r, payoutCycleDays } : r));
    setSandboxNotification(`⏰ Payout cycle for store adjusted to ${payoutCycleDays} days`);
  };

  const activeCustomerOrder = orders.find(o => o.customerName === currentCustomer?.name && o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED);
  const activeRestaurant = restaurants.find(r => r.id === currentRestaurantId) || null;
  const activeDeliveryPartner = partners.find(p => p.id === currentPartnerId) || null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      
      {/* Ecosystem Control Topbar */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#fc8019] rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg">
            ⚡
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-white flex items-center gap-2">
              <span>QuickBolt Live Sandbox Portal</span>
              <span className="bg-orange-500/10 text-[#fc8019] text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-500/20">4-in-1 Suite</span>
            </h1>
            <p className="text-xs text-slate-400">Customer app, Restaurant kitchen, Delivery tracking, and App Owner console operating in unified real-time sync.</p>
          </div>
        </div>

        {/* View mode switcher */}
        <div className="flex items-center gap-2.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          <button 
            onClick={() => setActiveViewMode('split')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeViewMode === 'split' ? 'bg-[#fc8019] text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">All Devices</span>
          </button>
          
          <button 
            onClick={() => setActiveViewMode('customer')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeViewMode === 'customer' ? 'bg-[#fc8019] text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Customer</span>
          </button>

          <button 
            onClick={() => setActiveViewMode('restaurant')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeViewMode === 'restaurant' ? 'bg-[#fc8019] text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Restaurant</span>
          </button>

          <button 
            onClick={() => setActiveViewMode('delivery')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeViewMode === 'delivery' ? 'bg-[#fc8019] text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Rider</span>
          </button>

          <button 
            onClick={() => setActiveViewMode('admin')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeViewMode === 'admin' ? 'bg-[#fc8019] text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>App Owner</span>
          </button>
        </div>
      </header>

      {/* Sandbox notifications alert */}
      {sandboxNotification && (
        <div className="bg-orange-500 text-slate-950 font-extrabold text-xs py-2 px-6 shadow-md text-center flex items-center justify-center gap-2 transition-all animate-bounce">
          <Sparkles className="w-4 h-4 text-slate-950" />
          <span>{sandboxNotification}</span>
        </div>
      )}

      {/* Main Sandbox Interactive Area */}
      <main className="flex-1 p-6 flex flex-col justify-between overflow-hidden">
        
        {/* Device Viewport Panels */}
        <div className="flex-1 flex justify-center items-center gap-6 overflow-x-auto pb-4 scrollbar-thin">
          
          {/* View 1: Customer Mobile Phone Frame */}
          {(activeViewMode === 'split' || activeViewMode === 'customer') && (
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span> Device 1: Customer App
              </span>
              <PhoneFrame batteryPct={33}>
                <CustomerApp 
                  restaurants={restaurants} 
                  orders={orders}
                  partners={partners}
                  onPlaceOrder={handlePlaceOrder}
                  activeOrder={activeCustomerOrder}
                  customer={currentCustomer}
                  onLogin={handleLoginCustomer}
                  onLogout={handleLogoutCustomer}
                  onSwapOrderItem={handleSwapOrderItem}
                  onAddOrderReview={handleAddOrderReview}
                  onCancelOrder={handleCancelOrder}
                />
              </PhoneFrame>
            </div>
          )}

          {/* View 2: Restaurant Mobile Phone Frame */}
          {(activeViewMode === 'split' || activeViewMode === 'restaurant') && (
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 bg-[#f25e0a] rounded-full"></span> Device 2: Restaurant Kitchen
              </span>
              <PhoneFrame batteryPct={21}>
                <RestaurantApp 
                  orders={orders}
                  onUpdateStatus={handleUpdateStatus}
                  restaurant={activeRestaurant}
                  allRestaurants={restaurants}
                  onLoginRestaurant={handleLoginRestaurant}
                  onLogoutRestaurant={handleLogoutRestaurant}
                  onUpdateRestaurantHours={handleUpdateRestaurantHours}
                  onToggleRestaurantStatus={handleToggleRestaurantOnlineStatus}
                  onPayoutRestaurant={handlePayoutRestaurant}
                  onToggleDishAvailability={handleToggleDishAvailability}
                  onAddCategory={handleAddCategory}
                  onAddDish={handleAddDish}
                  onRegisterRestaurant={handleRegisterRestaurant}
                />
              </PhoneFrame>
            </div>
          )}

          {/* View 3: Delivery Mobile Phone Frame */}
          {(activeViewMode === 'split' || activeViewMode === 'delivery') && (
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-500 rounded-full"></span> Device 3: Delivery Rider Hub
              </span>
              <PhoneFrame batteryPct={30}>
                <DeliveryApp 
                  partner={activeDeliveryPartner}
                  allPartners={partners}
                  orders={orders}
                  activeOrder={activeCustomerOrder}
                  onUpdateStatus={handleUpdateStatus}
                  onAssignPartner={handleAssignPartner}
                  onToggleOnline={handleToggleOnline}
                  onLoginPartner={handleLoginPartner}
                  onLogoutPartner={handleLogoutPartner}
                  onRegisterPartner={(name, loginId, password, phone, selfieUrl) => handleRegisterPartner(name, loginId, password, phone, false, selfieUrl)}
                  onRemitCash={handleRemitCash}
                  onUpdateFloatingCashMode={handleUpdateFloatingCashMode}
                  onRejectOrder={handleRejectOrder}
                />
              </PhoneFrame>
            </div>
          )}

          {/* View 4: App Owner Mobile Phone Frame */}
          {(activeViewMode === 'split' || activeViewMode === 'admin') && (
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 bg-amber-500 rounded-full"></span> Device 4: Platform Admin
              </span>
              <PhoneFrame batteryPct={85}>
                <AppOwnerApp 
                  restaurants={restaurants}
                  orders={orders}
                  partners={partners}
                  onToggleRestaurantStatus={handleToggleRestaurantOnlineStatus}
                  onTogglePartnerStatus={handleTogglePartnerOnlineStatus}
                  onPayoutRestaurant={handlePayoutRestaurant}
                  onUpdateStatus={handleUpdateStatus}
                  onAddRestaurant={handleOnboardRestaurant}
                  onAddPartner={handleOnboardPartner}
                  onUpdateGpayAccount={handleUpdateGpayAccount}
                  onUpdatePayoutCycle={handleUpdatePayoutCycle}
                  onApproveRestaurant={handleApproveRestaurant}
                  onApprovePartner={handleApprovePartner}
                  onRemitCash={handleRemitCash}
                  onUpdateFloatingCashMode={handleUpdateFloatingCashMode}
                  onPayRiderSalary={handlePayRiderSalary}
                />
              </PhoneFrame>
            </div>
          )}

        </div>

        {/* Sandbox Admin Event Console Bottom Bar (Allows testing workflows easily) */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4 mt-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#fc8019]" />
            <div>
              <h4 className="text-xs font-black text-white">Interactive Ecosystem Controller</h4>
              <p className="text-[10px] text-slate-400">Trigger simulated backend event payloads to test real-time state synchronization across devices.</p>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button 
              onClick={handleInjectRandomOrder}
              className="bg-[#fc8019] hover:bg-orange-600 text-slate-950 font-extrabold text-[11px] px-4 py-2 rounded-xl flex items-center gap-1.5 shadow active:scale-95 transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Inject Test Customer Order
            </button>

            <button 
              onClick={() => {
                setOrders(prev => 
                  prev.map(o => o.status === OrderStatus.PREPARING ? { ...o, delayedMin: 22.5 } : o)
                );
                setSandboxNotification("⚙️ Simulated alarm: Marked active preparing orders as delayed!");
              }}
              className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold text-[11px] px-4 py-2 rounded-xl active:scale-95 transition-all"
            >
              ⚠️ Sim Delay warning
            </button>

            <button 
              onClick={handleResetEcosystem}
              className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-[11px] px-4 py-2 rounded-xl flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Ecosystem State
            </button>
          </div>
        </div>

      </main>
    </div>
  );
}
