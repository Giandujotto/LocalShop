import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import StartupScreen from './src/screens/StartupScreen';
import { FeedbackProvider } from './src/ui/feedback';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ BricolageGrotesque_700Bold });

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fontsLoaded || fontError ? (
        <AppProvider fallback={(status, retry) => <StartupScreen status={status} onRetry={retry} />}>
          <FeedbackProvider>
            <AppNavigator />
          </FeedbackProvider>
        </AppProvider>
      ) : (
        <StartupScreen status="loading" />
      )}
    </SafeAreaProvider>
  );
}
