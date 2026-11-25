import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchAdminConversations } from '../../features/admin/messages/api/messagesApi';
import {
  deactivateAccountThunk,
  deleteAccountThunk,
  logoutUser,
} from './authSlice';

const initialState = {
  unreadCount: 0,
};

export const fetchAdminUnreadMessageCount = createAsyncThunk(
  'adminMessages/fetchUnreadCount',
  async token => {
    if (!token) return 0;
    const conversations = await fetchAdminConversations(token);
    return (conversations || []).reduce(
      (total, conversation) => total + (Number(conversation.unreadCount) || 0),
      0,
    );
  },
);

const adminMessagesSlice = createSlice({
  name: 'adminMessages',
  initialState,
  reducers: {
    setAdminUnreadMessageCount(state, action) {
      state.unreadCount = Math.max(0, Number(action.payload) || 0);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchAdminUnreadMessageCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(logoutUser.fulfilled, () => initialState)
      .addCase(deactivateAccountThunk.fulfilled, () => initialState)
      .addCase(deleteAccountThunk.fulfilled, () => initialState);
  },
});

export const { setAdminUnreadMessageCount } = adminMessagesSlice.actions;
export default adminMessagesSlice.reducer;
