/**
 * Cart Slice
 */
import { createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], coupon: null, couponDiscount: 0 },
  reducers: {
    addToCart: (state, action) => {
      const { cakeId, quantity = 1, weight = 1, flavor, shape, theme, cakeMessage, customizations } = action.payload;
      const key = `${cakeId}-${weight}-${flavor}-${shape}`;
      const existingIdx = state.items.findIndex(i => i.key === key);
      if (existingIdx >= 0) {
        state.items[existingIdx].quantity += quantity;
      } else {
        state.items.push({ key, cakeId, quantity, weight, flavor, shape, theme, cakeMessage, customizations, cake: action.payload.cake });
      }
    },
    removeFromCart: (state, action) => {
      state.items = state.items.filter(i => i.key !== action.payload);
    },
    updateQuantity: (state, action) => {
      const { key, quantity } = action.payload;
      const item = state.items.find(i => i.key === key);
      if (item) {
        if (quantity <= 0) state.items = state.items.filter(i => i.key !== key);
        else item.quantity = quantity;
      }
    },
    clearCart: (state) => { state.items = []; state.coupon = null; state.couponDiscount = 0; },
    applyCoupon: (state, action) => { state.coupon = action.payload.coupon; state.couponDiscount = action.payload.discount; },
    removeCoupon: (state) => { state.coupon = null; state.couponDiscount = 0; }
  }
});

export const { addToCart, removeFromCart, updateQuantity, clearCart, applyCoupon, removeCoupon } = cartSlice.actions;
export const selectCartCount = (state) => state.cart.items.reduce((s, i) => s + i.quantity, 0);
export const selectCartTotal = (state) =>
  state.cart.items.reduce((s, i) => s + (i.cake?.price || 0) * i.weight * i.quantity, 0);
export default cartSlice.reducer;

/**
 * Theme Slice
 */
import { createSlice as cs2 } from '@reduxjs/toolkit';
const themeSlice = cs2({
  name: 'theme',
  initialState: { mode: 'light' },
  reducers: {
    toggleTheme: (s) => { s.mode = s.mode === 'light' ? 'dark' : 'light'; },
    setTheme: (s, a) => { s.mode = a.payload; }
  }
});
export const { toggleTheme, setTheme } = themeSlice.actions;
export const themeReducer = themeSlice.reducer;

/**
 * Notification Slice
 */
const notificationSlice = cs2({
  name: 'notifications',
  initialState: { items: [], unreadCount: 0 },
  reducers: {
    addNotification: (s, a) => {
      s.items.unshift({ ...a.payload, id: Date.now(), read: false, createdAt: new Date().toISOString() });
      s.unreadCount++;
    },
    markAllRead: (s) => { s.items.forEach(n => n.read = true); s.unreadCount = 0; },
    markRead: (s, a) => {
      const n = s.items.find(i => i.id === a.payload);
      if (n && !n.read) { n.read = true; s.unreadCount = Math.max(0, s.unreadCount - 1); }
    },
    clearNotifications: (s) => { s.items = []; s.unreadCount = 0; }
  }
});
export const { addNotification, markAllRead, markRead, clearNotifications } = notificationSlice.actions;
export const notificationReducer = notificationSlice.reducer;
