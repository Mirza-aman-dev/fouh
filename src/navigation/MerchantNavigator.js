import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { Dashboard } from '../screens/Merchant/Dashboard';
import { Products } from '../screens/Merchant/Products';
import { EditProduct } from '../screens/Merchant/EditProduct';
import { ProductReviews } from '../screens/Merchant/ProductReviews';
import { Profile } from '../screens/Buyer/Profile';
import { useAuthStore } from '../store/useAuthStore';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MerchantTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: '#000',
        borderTopWidth: 1,
        borderTopColor: '#111',
        paddingBottom: 8,
        paddingTop: 8,
        height: 60,
      },
      tabBarActiveTintColor: '#FFF',
      tabBarInactiveTintColor: '#666',
      tabBarShowLabel: false,
    }}
  >
    <Tab.Screen 
      name="DashboardTab" 
      component={Dashboard} 
      options={{ tabBarIcon: ({ color }) => <Feather name="bar-chart-2" size={24} color={color} /> }} 
    />
    <Tab.Screen 
      name="ProductsTab" 
      component={Products} 
      options={{ tabBarIcon: ({ color }) => <Feather name="box" size={24} color={color} /> }} 
    />
    <Tab.Screen 
      name="ProfileTab" 
      component={Profile} 
      options={{ tabBarIcon: ({ color }) => <Feather name="user" size={24} color={color} /> }} 
    />
  </Tab.Navigator>
);

export const MerchantNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Dashboard">
      <Stack.Screen name="Dashboard" component={MerchantTabs} />
      <Stack.Screen name="EditProduct" component={EditProduct} />
      <Stack.Screen name="ProductReviews" component={ProductReviews} />
    </Stack.Navigator>
  );
};
