import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { SuperDashboard } from '../screens/Admin/SuperDashboard';
import { MerchantDirectory } from '../screens/Admin/MerchantDirectory';
import { MerchantDetails } from '../screens/Admin/MerchantDetails';
import { Products } from '../screens/Merchant/Products';
import { EditProduct } from '../screens/Merchant/EditProduct';
import { MerchantOrders } from '../screens/Merchant/MerchantOrders';
import { Profile } from '../screens/Buyer/Profile';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: '#000',
        borderTopWidth: 1,
        borderTopColor: '#111',
        height: 80,
        paddingTop: 12,
      },
      tabBarActiveTintColor: '#FFF',
      tabBarInactiveTintColor: '#666',
      tabBarShowLabel: false,
    }}
  >
    <Tab.Screen 
      name="Dashboard" 
      component={SuperDashboard} 
      options={{ tabBarIcon: ({ color }) => <Feather name="globe" size={24} color={color} /> }} 
    />
    <Tab.Screen 
      name="Inventory" 
      component={Products} 
      options={{ tabBarIcon: ({ color }) => <Feather name="package" size={24} color={color} /> }} 
    />
    <Tab.Screen 
      name="Merchants" 
      component={MerchantDirectory} 
      options={{ tabBarIcon: ({ color }) => <Feather name="users" size={24} color={color} /> }} 
    />
    <Tab.Screen 
      name="Profile" 
      component={Profile} 
      options={{ tabBarIcon: ({ color }) => <Feather name="user" size={24} color={color} /> }} 
    />
  </Tab.Navigator>
);

export const AdminNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminHome" component={AdminTabs} />
      <Stack.Screen name="MerchantDetails" component={MerchantDetails} />
      <Stack.Screen name="EditProduct" component={EditProduct} />
      <Stack.Screen name="MerchantOrders" component={MerchantOrders} />
    </Stack.Navigator>
  );
};
