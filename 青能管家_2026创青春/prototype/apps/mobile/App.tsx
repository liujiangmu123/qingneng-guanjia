import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { AppRoot } from './src/AppRoot';

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AppRoot />
    </SafeAreaProvider>
  );
}
