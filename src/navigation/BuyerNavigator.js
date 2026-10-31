import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Home } from '../screens/Buyer/Home';
import { Explore } from '../screens/Buyer/Explore';
import { Favorites } from '../screens/Buyer/Favorites';
import { Cart } from '../screens/Buyer/Cart';
import { Profile } from '../screens/Buyer/Profile';
import { ProductDetails } from '../screens/Buyer/ProductDetails';
import { CheckoutSummary } from '../screens/Buyer/CheckoutSummary';
import { OrderSuccess } from '../screens/Buyer/OrderSuccess';
import { WriteReview } from '../screens/Buyer/WriteReview';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  
  return (
    <View style={styles.tabBarContainer}>
      <View style={[styles.tabBarBlur, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.tabBarContent}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            // Map route name to icon and label
            let iconName = '';
            let label = '';
            switch (route.name) {
              case 'HomeTab': iconName = 'home'; label = 'Home'; break;
              case 'ExploreTab': iconName = 'search'; label = 'Search'; break;
              case 'CartTab': iconName = 'shopping-bag'; label = 'Bag'; break;
              case 'ProfileTab': iconName = 'user'; label = 'Profile'; break;
            }

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                style={styles.tabButton}
                activeOpacity={0.7}
              >
                {isFocused && (
                  <View style={styles.activeDot} />
                )}
                <Feather 
                  name={iconName} 
                  size={22} 
                  color={isFocused ? '#FFF' : '#888'} 
                  style={{ marginBottom: 4 }}
                />
                <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const BuyerTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={props => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="HomeTab" component={Home} />
      <Tab.Screen name="ExploreTab" component={Explore} />
      <Tab.Screen name="CartTab" component={Cart} />
      <Tab.Screen name="ProfileTab" component={Profile} />
    </Tab.Navigator>
  );
};

export const BuyerNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Home">
      <Stack.Screen name="Home" component={BuyerTabs} />
      <Stack.Screen name="ProductDetails" component={ProductDetails} />
      <Stack.Screen name="Favorites" component={Favorites} />
      <Stack.Screen name="CheckoutSummary" component={CheckoutSummary} />
      <Stack.Screen name="OrderSuccess" component={OrderSuccess} options={{ gestureEnabled: false }} />
      <Stack.Screen name="WriteReview" component={WriteReview} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  tabBarBlur: {
    paddingTop: 12,
    backgroundColor: 'rgba(5,5,5,0.95)',
  },
  tabBarContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: -12,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFF',
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 4,
  },
  tabLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: '#888',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tabLabelActive: {
    color: '#FFF',
  }
});
