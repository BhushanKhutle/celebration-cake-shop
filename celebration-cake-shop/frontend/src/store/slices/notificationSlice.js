import { createSlice } from '@reduxjs/toolkit';
const notificationSlice = createSlice({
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
export default notificationSlice.reducer;
