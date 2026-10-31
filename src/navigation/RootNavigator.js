import React, { useEffect } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/useAuthStore';
import { View, Text, ActivityIndicator } from 'react-native';
import { supabase } from '../lib/supabase';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Splash } from '../screens/Splash';
import { Onboarding } from '../screens/Onboarding';
import { AuthNavigator } from './AuthNavigator';
import { BuyerNavigator } from './BuyerNavigator';
import { MerchantNavigator } from './MerchantNavigator';
import { AdminNavigator } from './AdminNavigator';
import { Legal } from '../screens/Legal';
import { OrderHistory } from '../screens/Buyer/OrderHistory';
import { AccountSettings } from '../screens/Buyer/AccountSettings';
import { MerchantKYC } from '../screens/Merchant/MerchantKYC';
import { MerchantOrders } from '../screens/Merchant/MerchantOrders';
import { InvoiceScreen } from '../screens/Buyer/InvoiceScreen';
import { AdsManager } from '../screens/Admin/AdsManager';

const Stack = createNativeStackNavigator();

export const navigationRef = createNavigationContainerRef();

export const RootNavigator = () => {
  const { role, isLoading, isFirstLaunch } = useAuthStore();

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        if (navigationRef.isReady()) {
          navigationRef.navigate('Auth', { screen: 'UpdatePassword' });
        }
      }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const askGlobalPermissions = async () => {
      try {
        const hasPrompted = await AsyncStorage.getItem('@global_push_prompted');
        if (!hasPrompted) {
          await Notifications.requestPermissionsAsync();
          await AsyncStorage.setItem('@global_push_prompted', 'true');
        }
      } catch (e) {
        console.warn('Error requesting global push permissions:', e);
      }
    };
    askGlobalPermissions();
  }, []);

  if (isLoading) {
    return <Splash />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isFirstLaunch ? (
          <Stack.Screen name="Onboarding" component={Onboarding} />
        ) : role === 'guest' ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : role === 'buyer' ? (
          <Stack.Screen name="Buyer" component={BuyerNavigator} />
        ) : role === 'merchant' ? (
          <Stack.Screen name="Merchant" component={MerchantNavigator} />
        ) : role === 'admin' ? (
          <Stack.Screen name="Admin" component={AdminNavigator} />
        ) : null}
        <Stack.Screen name="Legal" component={Legal} />
        <Stack.Screen name="OrderHistory" component={OrderHistory} />
        <Stack.Screen name="AccountSettings" component={AccountSettings} />
        <Stack.Screen name="MerchantKYC" component={MerchantKYC} />
        <Stack.Screen name="MerchantOrders" component={MerchantOrders} />
        <Stack.Screen name="InvoiceScreen" component={InvoiceScreen} />
        <Stack.Screen name="AdsManager" component={AdsManager} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
