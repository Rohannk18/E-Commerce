import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useCart, CartItem } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  CreditCard,
  QrCode,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Lock,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const { cart, refreshCart } = useCart();
  const { user, role } = useAuth();
  const navigate = useNavigate();

  // Multi-step: 1 = Delivery, 2 = Review, 3 = Payment
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Delivery Form State
  const [shippingData, setShippingData] = useState({
    shipping_name: user?.name || '',
    shipping_phone: '',
    shipping_address: '',
    shipping_city: '',
    shipping_state: '',
    shipping_postal: '',
  });


  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (role === 'ADMIN') {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto shadow-md">
          <ShieldCheck className="w-9 h-9" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Admin Checkout Restricted</h2>
          <p className="text-xs text-slate-500">
            Administrators manage store inventory and delivery pipelines and are restricted from placing personal orders.
          </p>
        </div>


        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Storefront
        </Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Your Cart is Empty</h2>
        <p className="text-xs text-slate-500">Add products before accessing checkout.</p>
        <Link
          to="/products"
          className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const handleDeliverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !/^([+]?91)?[6-9]\d{9}$/.test(shippingData.shipping_phone.replace(/[ -]/g, '')) ||
      !/^[1-9]\d{5}$/.test(shippingData.shipping_postal.trim()) ||
      Object.values(shippingData).some(field => !field.trim()) ||
      !shippingData.shipping_name ||
      !shippingData.shipping_phone ||
      !shippingData.shipping_address ||
      !shippingData.shipping_city ||
      !shippingData.shipping_state ||
      !shippingData.shipping_postal
    ) {
      setErrorMessage('Enter a complete address, Indian mobile number and six-digit PIN.');
      return;
    }
    setErrorMessage(null);
    setCurrentStep(2);
  };

  const handleProcessPayment = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const payload = {
        ...shippingData,
        payment_method: 'COD',
        expected_total: cart.total,
        expected_items: cart.items.map(({ id, quantity, product }) => ({ id, quantity, price: product.price })),
      };

      const res = await api.post('/orders/checkout', payload);

      if (res.data?.success && res.data?.order) {
        void refreshCart();
        navigate(`/orders/confirmation/${res.data.order.order_number}`, {
          replace: true,
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to confirm order. Check your orders before trying again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-8">
      {/* Checkout Stepper */}
      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between max-w-lg mx-auto relative">
          <div className="flex flex-col items-center">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                currentStep >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              1
            </div>
            <span className="text-[11px] font-semibold text-slate-700 mt-1">Delivery</span>
          </div>

          <div
            className={`flex-1 h-0.5 mx-4 ${
              currentStep >= 2 ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
          />

          <div className="flex flex-col items-center">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                currentStep >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              2
            </div>
            <span className="text-[11px] font-semibold text-slate-700 mt-1">Review</span>
          </div>

          <div
            className={`flex-1 h-0.5 mx-4 ${
              currentStep >= 3 ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
          />

          <div className="flex flex-col items-center">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                currentStep === 3 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              3
            </div>
            <span className="text-[11px] font-semibold text-slate-700 mt-1">Payment</span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-700 text-xs">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Transaction / Validation Alert</p>
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      {/* STEP 1: Delivery Information */}
      {currentStep === 1 && (
        <form
          onSubmit={handleDeliverySubmit}
          className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Step 1: Delivery Address</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your shipping destination details
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="name" className="text-xs font-semibold text-slate-700">Full Name *</label>
              <input id="name" autoComplete="name"
                type="text"
                required
                value={shippingData.shipping_name}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_name: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tel" className="text-xs font-semibold text-slate-700">Phone Number *</label>
              <input id="tel" autoComplete="tel"
                type="tel"
                required
                value={shippingData.shipping_phone}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_phone: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="street-address" className="text-xs font-semibold text-slate-700">Street Address *</label>
              <input id="street-address" autoComplete="street-address"
                type="text"
                required
                value={shippingData.shipping_address}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_address: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="address-level2" className="text-xs font-semibold text-slate-700">City *</label>
              <input id="address-level2" autoComplete="address-level2"
                type="text"
                required
                value={shippingData.shipping_city}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_city: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="address-level1" className="text-xs font-semibold text-slate-700">State *</label>
              <input id="address-level1" autoComplete="address-level1"
                type="text"
                required
                value={shippingData.shipping_state}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_state: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="postal-code" className="text-xs font-semibold text-slate-700">Postal Code (PIN) *</label>
              <input id="postal-code" autoComplete="postal-code"
                type="text"
                required
                value={shippingData.shipping_postal}
                onChange={(e) =>
                  setShippingData({ ...shippingData, shipping_postal: e.target.value })
                }
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-md shadow-indigo-500/20"
            >
              Continue to Review <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: Order Review */}
      {currentStep === 2 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Step 2: Review Order Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify items, pricing, and destination before payment
            </p>
          </div>

          {/* Shipping Summary */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Shipping To:</span>
              <button
                onClick={() => setCurrentStep(1)}
                className="text-indigo-600 hover:underline font-semibold"
              >
                Edit Address
              </button>
            </div>
            <p className="text-slate-700 font-medium">
              {shippingData.shipping_name} ({shippingData.shipping_phone})
            </p>
            <p className="text-slate-500">
              {shippingData.shipping_address}, {shippingData.shipping_city},{' '}
              {shippingData.shipping_state} - {shippingData.shipping_postal}
            </p>
          </div>

          {/* Items breakdown */}
          <div className="divide-y divide-slate-100">
            {cart.items.map((item: CartItem) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                    <img
                      src={
                        item.product.image ||
                        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80'
                      }
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{item.product.name}</h4>
                    <p className="text-slate-400">
                      Qty: {item.quantity} × ₹{item.product.price.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-slate-900">
                  ₹{item.itemTotal.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          {/* Financial Breakdown */}
          <div className="p-4 bg-slate-50 rounded-2xl space-y-2 text-xs border border-slate-100">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span className="font-semibold text-slate-900">
                ₹{cart.subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charges</span>
              <span className="font-semibold text-slate-900">
                {cart.shipping_fee === 0 ? (
                  <span className="text-emerald-600 font-bold">FREE</span>
                ) : (
                  `₹${cart.shipping_fee}`
                )}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Payable</span>
              <span className="text-indigo-600 font-extrabold text-base">
                ₹{cart.total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setCurrentStep(1)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 text-xs font-semibold rounded-xl flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => setCurrentStep(3)}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-md shadow-indigo-500/20"
            >
              Proceed to Payment <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Payment */}
      {currentStep === 3 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 3: Confirm your order
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review the amount due at delivery
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
              <Lock className="w-3.5 h-3.5" /> Cash on delivery
            </span>
          </div>
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Pay with Cash on Delivery
              </p>
              <p className="text-emerald-700">
                You will pay ₹{cart.total.toLocaleString('en-IN')} in cash when our courier partner delivers your package.
              </p>
            </div>

          {/* Checkout Final Trigger */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => setCurrentStep(2)}
              disabled={isProcessing}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 text-xs font-semibold rounded-xl flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Review
            </button>

            <button
              onClick={handleProcessPayment}
              disabled={isProcessing}
              className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs font-extrabold rounded-xl shadow-xl shadow-indigo-500/20 hover:scale-102 active:scale-98 transition flex items-center gap-2"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Placing order...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Place order · ₹{cart.total.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
