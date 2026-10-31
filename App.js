import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Outfit_400Regular, Outfit_500Medium, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { RootNavigator } from './src/navigation/RootNavigator';
import { StatusBar } from 'expo-status-bar';
import { GlobalAlert } from './src/components/GlobalAlert';
import { usePushNotifications } from './src/hooks/usePushNotifications';

export default function App() {
  let [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_700Bold,
  });

  // Initialize push notifications
  usePushNotifications();

  if (!fontsLoaded) {
    return null; // The RootNavigator has a splash screen, but fonts need to load first
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <RootNavigator />
      <GlobalAlert />
    </SafeAreaProvider>
  );
}
