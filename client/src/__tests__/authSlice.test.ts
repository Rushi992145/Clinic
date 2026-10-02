import { describe, it, expect, beforeEach } from 'vitest';
import authReducer, { setCredentials, setTokens, setUser, logout } from '@/features/auth/authSlice';
import type { User } from '@/types';

const mockUser: User = {
  id: 'u1',
  name: 'Priya Sharma',
  mobile: '9876543210',
  role: 'PATIENT',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const mockTokens = {
  accessToken: 'access-token-xyz',
  refreshToken: 'refresh-token-xyz',
};

const emptyState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe('authSlice', () => {
  it('returns initial state with all nulls when storage is empty', () => {
    const state = authReducer(undefined, { type: '@@INIT' });
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });

  describe('setCredentials', () => {
    it('sets user and tokens, marks authenticated', () => {
      const state = authReducer(emptyState, setCredentials({ user: mockUser, tokens: mockTokens }));
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.accessToken).toBe(mockTokens.accessToken);
      expect(state.refreshToken).toBe(mockTokens.refreshToken);
    });

    it('persists accessToken to sessionStorage', () => {
      authReducer(emptyState, setCredentials({ user: mockUser, tokens: mockTokens }));
      expect(sessionStorage.getItem('at')).toBe(mockTokens.accessToken);
    });

    it('persists accessToken to localStorage as a fallback for rehydration', () => {
      authReducer(emptyState, setCredentials({ user: mockUser, tokens: mockTokens }));
      expect(localStorage.getItem('at')).toBe(mockTokens.accessToken);
    });

    it('persists refreshToken and user to localStorage', () => {
      authReducer(emptyState, setCredentials({ user: mockUser, tokens: mockTokens }));
      expect(localStorage.getItem('rt')).toBe(mockTokens.refreshToken);
      expect(JSON.parse(localStorage.getItem('user')!)).toEqual(mockUser);
    });
  });

  describe('setTokens', () => {
    it('updates tokens without affecting user', () => {
      const initial = { user: mockUser, accessToken: 'old-at', refreshToken: 'old-rt', isAuthenticated: true };
      const newTokens = { accessToken: 'new-at', refreshToken: 'new-rt' };
      const state = authReducer(initial, setTokens(newTokens));
      expect(state.accessToken).toBe('new-at');
      expect(state.refreshToken).toBe('new-rt');
      expect(state.user).toEqual(mockUser);
    });
  });

  describe('setUser', () => {
    it('updates the user in state and localStorage', () => {
      const initial = { user: mockUser, accessToken: 'at', refreshToken: 'rt', isAuthenticated: true };
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      const state = authReducer(initial, setUser(updatedUser));
      expect(state.user?.name).toBe('Updated Name');
      expect(JSON.parse(localStorage.getItem('user')!).name).toBe('Updated Name');
    });
  });

  describe('logout', () => {
    it('clears all auth state', () => {
      const loggedIn = { user: mockUser, accessToken: 'at', refreshToken: 'rt', isAuthenticated: true };
      const state = authReducer(loggedIn, logout());
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.accessToken).toBeNull();
      expect(state.refreshToken).toBeNull();
    });

    it('removes tokens and user from storage', () => {
      sessionStorage.setItem('at', 'at');
      localStorage.setItem('rt', 'rt');
      localStorage.setItem('user', JSON.stringify(mockUser));

      const loggedIn = { user: mockUser, accessToken: 'at', refreshToken: 'rt', isAuthenticated: true };
      authReducer(loggedIn, logout());

      expect(sessionStorage.getItem('at')).toBeNull();
      expect(localStorage.getItem('rt')).toBeNull();
      expect(localStorage.getItem('user')).toBeNull();
    });
  });
});
