import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  define: {
    // Force React development builds so React.act is exported (required by @testing-library/react)
    'process.env.NODE_ENV': '"development"',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    globalSetup: './src/__tests__/globalSetup.ts',
    setupFiles: ['./src/__tests__/setup.ts'],
    css: false,
    server: {
      deps: {
        // Inline react packages so the NODE_ENV define above affects them,
        // ensuring React.act is available (required by @testing-library/react v16+)
        inline: ['react', 'react-dom'],
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
