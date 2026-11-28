import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import '@mantine/notifications/styles.css';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';

import './index.css';
import App from './App.tsx';
import { useThemeStore } from './store/useThemeStore.ts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// ✅ Hook ကို ခေါ်ဖို့ component အသစ်
function Root() {
  const { mode, theme } = useThemeStore();   // ← component ထဲမှာ ခေါ်

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider forceColorScheme={mode} theme={{ primaryColor: theme.badgeColor }}>
        <Notifications position="top-right" zIndex={1000} />
        <App />
      </MantineProvider>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);