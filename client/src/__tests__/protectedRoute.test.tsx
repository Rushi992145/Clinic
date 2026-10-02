import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { baseApi } from '@/api/baseApi';
import authReducer from '@/features/auth/authSlice';
import uiReducer from '@/features/ui/uiSlice';
import notificationsReducer from '@/features/notifications/notificationsSlice';
import type { User } from '@/types';

function makeStore(user: User | null, accessToken: string | null) {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      auth: authReducer,
      ui: uiReducer,
      notifications: notificationsReducer,
    },
    middleware: (gDM) => gDM().concat(baseApi.middleware),
    preloadedState: {
      auth: {
        user,
        accessToken,
        refreshToken: null,
        isAuthenticated: !!accessToken && !!user,
      },
    },
  });
}

const patientUser: User = {
  id: 'p1',
  name: 'Priya',
  mobile: '9000000001',
  role: 'PATIENT',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const doctorUser: User = {
  id: 'd1',
  name: 'Dr. Rajan',
  mobile: '9000000002',
  role: 'DOCTOR',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function renderWithStore(ui: React.ReactElement, store: ReturnType<typeof makeStore>) {
  return render(<Provider store={store}>{ui}</Provider>);
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated user to /login', () => {
    const store = makeStore(null, null);
    renderWithStore(
      <MemoryRouter initialEntries={['/app/patient/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/app/patient/dashboard"
            element={
              <ProtectedRoute>
                <div>Patient Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
      store,
    );
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Patient Dashboard')).not.toBeInTheDocument();
  });

  it('renders children for authenticated user with no role restriction', () => {
    const store = makeStore(patientUser, 'token');
    renderWithStore(
      <MemoryRouter initialEntries={['/app/patient/dashboard']}>
        <Routes>
          <Route
            path="/app/patient/dashboard"
            element={
              <ProtectedRoute>
                <div>Patient Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
      store,
    );
    expect(screen.getByText('Patient Dashboard')).toBeInTheDocument();
  });

  it('renders children when user role matches allowedRoles', () => {
    const store = makeStore(patientUser, 'token');
    renderWithStore(
      <MemoryRouter initialEntries={['/app/patient/dashboard']}>
        <Routes>
          <Route
            path="/app/patient/dashboard"
            element={
              <ProtectedRoute allowedRoles={['PATIENT']}>
                <div>Patient Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
      store,
    );
    expect(screen.getByText('Patient Dashboard')).toBeInTheDocument();
  });

  it('redirects to role-specific dashboard when role does not match', () => {
    const store = makeStore(doctorUser, 'token');
    renderWithStore(
      <MemoryRouter initialEntries={['/app/patient/dashboard']}>
        <Routes>
          <Route path="/app/doctor/dashboard" element={<div>Doctor Dashboard</div>} />
          <Route
            path="/app/patient/dashboard"
            element={
              <ProtectedRoute allowedRoles={['PATIENT']}>
                <div>Patient Only</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
      store,
    );
    expect(screen.getByText('Doctor Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Patient Only')).not.toBeInTheDocument();
  });

  it('redirects RECEPTIONIST to their dashboard when accessing admin routes', () => {
    const receptionistUser: User = { ...patientUser, id: 'r1', role: 'RECEPTIONIST' };
    const store = makeStore(receptionistUser, 'token');
    renderWithStore(
      <MemoryRouter initialEntries={['/app/admin/dashboard']}>
        <Routes>
          <Route path="/app/receptionist/dashboard" element={<div>Receptionist Dashboard</div>} />
          <Route
            path="/app/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <div>Admin Only</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
      store,
    );
    expect(screen.getByText('Receptionist Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Admin Only')).not.toBeInTheDocument();
  });
});
