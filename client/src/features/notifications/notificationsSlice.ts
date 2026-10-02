import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Notification } from '@/types';

interface NotificationsState {
  unreadCount: number;
  recentNotifications: Notification[];
}

const initialState: NotificationsState = {
  unreadCount: 0,
  recentNotifications: [],
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    setUnreadCount(state, action: PayloadAction<number>) {
      state.unreadCount = action.payload;
    },
    incrementUnread(state) {
      state.unreadCount += 1;
    },
    decrementUnread(state) {
      if (state.unreadCount > 0) state.unreadCount -= 1;
    },
    addNotification(state, action: PayloadAction<Notification>) {
      state.recentNotifications.unshift(action.payload);
      if (state.recentNotifications.length > 20) state.recentNotifications.pop();
      state.unreadCount += 1;
    },
    clearAll(state) {
      state.unreadCount = 0;
      state.recentNotifications = [];
    },
  },
});

export const { setUnreadCount, incrementUnread, decrementUnread, addNotification, clearAll } = notificationsSlice.actions;
export default notificationsSlice.reducer;
