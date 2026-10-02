import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { AppRoutes } from './routes';
import { useTheme } from './hooks/useTheme';

function ThemeInitializer({ children }: { children: React.ReactNode }) {
  useTheme();
  return <>{children}</>;
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <ThemeInitializer>
          <AppRoutes />
        </ThemeInitializer>
      </BrowserRouter>
    </Provider>
  );
}
