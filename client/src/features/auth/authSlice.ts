import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const readStoredAuth = () => {
  try {
    const accessToken = sessionStorage.getItem('at') ?? localStorage.getItem('at');
    const refreshToken = localStorage.getItem('rt');
    const user = localStorage.getItem('user');

    return {
      accessToken,
      refreshToken,
      user: user ? (JSON.parse(user) as User) : null,
    };
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
};

const stored = readStoredAuth();

const initialState: AuthState = {
  user: stored.user,
  accessToken: stored.accessToken,
  refreshToken: stored.refreshToken,
  isAuthenticated: !!stored.accessToken && !!stored.user,
};

const persistAuthStorage = ({ accessToken, refreshToken, user }: { accessToken?: string | null; refreshToken?: string | null; user?: User | null }) => {
  if (accessToken) {
    sessionStorage.setItem('at', accessToken);
    localStorage.setItem('at', accessToken);
  }

  if (refreshToken) {
    localStorage.setItem('rt', refreshToken);
  }

  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  }
};

const clearAuthStorage = () => {
  sessionStorage.removeItem('at');
  localStorage.removeItem('at');
  localStorage.removeItem('rt');
  localStorage.removeItem('user');
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<{ user: User; tokens: { accessToken: string; refreshToken: string } }>) {
      const { user, tokens } = action.payload;
      state.user = user;
      state.accessToken = tokens.accessToken;
      state.refreshToken = tokens.refreshToken;
      state.isAuthenticated = true;
      persistAuthStorage({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user });
    },
    setTokens(state, action: PayloadAction<{ accessToken: string; refreshToken: string }>) {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = !!state.user && !!action.payload.accessToken;
      persistAuthStorage({ accessToken: action.payload.accessToken, refreshToken: action.payload.refreshToken, user: state.user });
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isAuthenticated = !!state.accessToken && !!action.payload;
      persistAuthStorage({ accessToken: state.accessToken, refreshToken: state.refreshToken, user: action.payload });
    },
    logout(state) {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      clearAuthStorage();
    },
  },
});

export const { setCredentials, setTokens, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
