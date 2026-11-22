import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { wsService } from '../services/websocketService';
import { OrderDto, GpsLocationDto, ChatMessageDto, ProductDto } from '../types';
import { useAuth } from '../hooks/useAuth';
import { DeliveryMap } from '../components/DeliveryMap';
import {
  Package,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  ArrowLeft,
  KeyRound,
  CheckCircle,
} from 'lucide-react';
import { OtpVerificationModal } from '../components/OtpVerificationModal';

export const OrderTrackingPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useAuth();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Live GPS tracking state
  const [commuterLocation, setCommuterLocation] = useState<GpsLocationDto | null>(null);
  const [simulatingGps, setSimulatingGps] = useState<boolean>(false);
  const simulationTimerRef = useRef<any>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [sendingMsg, setSendingMsg] = useState<boolean>(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // OTP Modal state
  const [otpModalOpen, setOtpModalOpen] = useState<boolean>(false);
  const [otpType, setOtpType] = useState<'PICKUP' | 'DELIVERY'>('PICKUP');

  const fetchOrderDetails = async () => {
    if (!orderId) return;
    try {
      setLoading(true);
      const orderRes = await apiClient.get<OrderDto>(`/api/orders/${orderId}`);
      setOrder(orderRes.data);

      const prodRes = await apiClient.get<ProductDto>(`/api/products/${orderRes.data.productId}`);
      setProduct(prodRes.data);

      // Fetch message history
      const chatRes = await apiClient.get<ChatMessageDto[]>(`/api/orders/${orderId}/chat`);
      setMessages(chatRes.data);

      // Check initial GPS location from Redis cache
      try {
        const gpsRes = await apiClient.get<GpsLocationDto>(`/api/tracking/order/${orderId}`);
        if (gpsRes.data && typeof gpsRes.data.latitude === 'number' && typeof gpsRes.data.longitude === 'number') {
          setCommuterLocation(gpsRes.data);
        } else {
          setCommuterLocation(null);
        }
      } catch (e) {
        // GPS not yet published
        setCommuterLocation(null);
      }
    } catch (err) {
      console.error('Failed to load tracking details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();

    if (!orderId) return;

    // Connect WebSocket and subscribe to order tracking & chat topics
    const unsubGps = wsService.subscribe(`/topic/tracking/order/${orderId}`, (msg) => {
      try {
        const loc: GpsLocationDto = JSON.parse(msg.body);
        if (loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
          setCommuterLocation(loc);
        }
      } catch (e) {
        console.warn('Failed to parse GPS update:', e);
      }
    });

    const unsubChat = wsService.subscribe(`/topic/chat/order/${orderId}`, (msg) => {
      try {
        const newMsg: ChatMessageDto = JSON.parse(msg.body);
        setMessages((prev) => [...prev, newMsg]);
      } catch (e) {
        console.warn('Failed to parse chat message:', e);
      }
    });

    return () => {
      unsubGps();
      unsubChat();
      if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
    };
  }, [orderId]);

  useEffect(() => {
    // Auto-scroll chat to bottom
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !orderId) return;

    setSendingMsg(true);
    try {
      await apiClient.post<ChatMessageDto>(`/api/orders/${orderId}/chat`, {
        orderId: parseInt(orderId),
        messageText: inputMessage,
      });
      setInputMessage('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  // Live GPS Simulation loop (Interpolates between pickup and drop)
  const toggleGpsSimulation = () => {
    if (simulatingGps) {
      if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
      setSimulatingGps(false);
      return;
    }

    if (!product || !order) return;

    setSimulatingGps(true);
    let step = 0;
    const totalSteps = 10;

    const startLat = product.pickupLatitude;
    const startLng = product.pickupLongitude;
    const endLat = order.dropLatitude;
    const endLng = order.dropLongitude;

    simulationTimerRef.current = setInterval(async () => {
      step = (step + 1) % (totalSteps + 1);
      const fraction = step / totalSteps;
      const currentLat = startLat + (endLat - startLat) * fraction;
      const currentLng = startLng + (endLng - startLng) * fraction;

      const payload: GpsLocationDto = {
        commuterId: order.commuterId || user?.id || 1,
        orderId: order.id,
        latitude: currentLat,
        longitude: currentLng,
        speed: 35.0,
        heading: 90.0,
        accuracy: 3.0,
      };

      try {
        await apiClient.post('/api/tracking/gps', payload);
      } catch (err) {
        console.warn('GPS simulation push error:', err);
      }
    }, 3000);
  };

  const isCommuter = user && order && user.id === order.commuterId;

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-slate-400 text-sm">
        Loading live tracking telemetry...
      </div>
    );
  }

  if (!order || !product) {
    return (
      <div className="p-8 text-center text-slate-500">
        Order not found.{' '}
        <Link to="/" className="text-emerald-600 font-bold hover:underline">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900">
                Delivery #{order.id} — {product.title}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                {order.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Escrow Value: ₹{order.totalAmount} (Item: ₹{order.itemAmount} + Bounty: ₹{order.deliveryFee})
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Commuter Handoff action */}
          {isCommuter && order.status === 'MATCHED' && (
            <button
              onClick={() => {
                setOtpType('PICKUP');
                setOtpModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Verify Pickup OTP</span>
            </button>
          )}

          {isCommuter && ['PICKED_UP', 'IN_TRANSIT'].includes(order.status) && (
            <button
              onClick={() => {
                setOtpType('DELIVERY');
                setOtpModalOpen(true);
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Complete Delivery (Submit OTP)</span>
            </button>
          )}

          {/* GPS Simulation button */}
          <button
            onClick={toggleGpsSimulation}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
              simulatingGps
                ? 'bg-amber-500 text-white border-amber-600 animate-pulse'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>{simulatingGps ? 'Stop GPS Simulation' : 'Simulate Commuter GPS'}</span>
          </button>
        </div>
      </div>

      {/* Grid: Map on Left, Order Telemetry & Chat on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map Panel (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs">
            <DeliveryMap
              height="480px"
              pickup={{
                lat: product.pickupLatitude,
                lng: product.pickupLongitude,
                label: `Pickup Store: ${product.pickupAddress}`,
              }}
              drop={{
                lat: order.dropLatitude,
                lng: order.dropLongitude,
                label: `Buyer Drop: ${order.dropAddress}`,
              }}
              commuterLocation={
                commuterLocation && typeof commuterLocation.latitude === 'number' && typeof commuterLocation.longitude === 'number'
                  ? {
                      lat: commuterLocation.latitude,
                      lng: commuterLocation.longitude,
                      label: `Commuter GPS: ${commuterLocation.speed != null ? Number(commuterLocation.speed).toFixed(1) : '30'} km/h`,
                    }
                  : undefined
              }
            />

            {/* Live GPS Telemetry Bar */}
            <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-bold text-slate-800">WebSocket Telemetry:</span>
                <span>
                  {commuterLocation && typeof commuterLocation.latitude === 'number' && typeof commuterLocation.longitude === 'number'
                    ? `Lat: ${commuterLocation.latitude.toFixed(4)}, Lng: ${commuterLocation.longitude.toFixed(4)}`
                    : 'Awaiting commuter GPS broadcast...'}
                </span>
              </div>
              {commuterLocation && commuterLocation.speed != null && (
                <div className="font-semibold text-purple-700">
                  Speed: {Math.round(Number(commuterLocation.speed))} km/h
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chat & Handoff Panel (1 Col) */}
        <div className="space-y-4">
          {/* Order Details Mini-Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-2.5 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">Delivery Handoff Workflow</h3>
            <div className="text-slate-600 space-y-1">
              <div><span className="font-semibold">Pickup:</span> {product.pickupAddress}</div>
              <div><span className="font-semibold">Drop:</span> {order.dropAddress}</div>
              <div><span className="font-semibold">Capacity Tier:</span> {product.packageTier}</div>
            </div>
            {order.pickupPhotoUrl && (
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-emerald-700 font-semibold">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Pickup Photo Verified</span>
              </div>
            )}
            {order.deliveryPhotoUrl && (
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Delivery Photo Verified</span>
              </div>
            )}
          </div>

          {/* Real-Time Order Chat Box */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col h-[380px] overflow-hidden">
            {/* Chat Header */}
            <div className="p-3.5 bg-slate-100/80 border-b border-slate-200 flex items-center gap-2 text-xs font-bold text-slate-800">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Order Communication (Private)</span>
            </div>

            {/* Message List */}
            <div ref={chatScrollRef} className="flex-1 p-4 overflow-y-auto space-y-3">
              {messages.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  No messages yet. Send a note to the commuter or buyer!
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = user && m.senderId === user.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5">
                        {m.senderName} • {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div
                        className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs ${
                          isMe
                            ? 'bg-emerald-600 text-white rounded-br-none shadow-xs'
                            : 'bg-slate-100 text-slate-800 rounded-bl-none'
                        }`}
                      >
                        {m.messageText}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type a message (phone numbers auto-masked)..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800"
              />
              <button
                type="submit"
                disabled={sendingMsg || !inputMessage.trim()}
                className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* OTP Handoff Modal */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        orderId={order.id}
        otpType={otpType}
        onClose={() => setOtpModalOpen(false)}
        onSuccess={() => {
          setOtpModalOpen(false);
          fetchOrderDetails();
        }}
      />
    </div>
  );
};
