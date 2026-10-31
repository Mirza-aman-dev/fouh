import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export const Dashboard = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [topProduct, setTopProduct] = useState('N/A');

  useEffect(() => {
    fetchDashboardData();
    askMerchantPermissions();
  }, []);

  const askMerchantPermissions = async () => {
    try {
      const hasPrompted = await AsyncStorage.getItem('@merchant_permissions_prompted');
      if (!hasPrompted) {
        await Notifications.requestPermissionsAsync();
        await ImagePicker.requestMediaLibraryPermissionsAsync();
        await ImagePicker.requestCameraPermissionsAsync();
        await AsyncStorage.setItem('@merchant_permissions_prompted', 'true');
      }
    } catch (e) {
      console.warn('Error requesting merchant permissions:', e);
    }
  };

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      // Fetch orders for this merchant
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('merchant_id', user.id);
        
      if (!ordersError && orders) {
        setOrderCount(orders.length);
        const revenue = orders.reduce((sum, order) => {
          if (order.status === 'cancelled' || order.status === 'refunded') {
            return sum;
          }
          return sum + Number(order.total_amount || 0);
        }, 0);
        setTotalRevenue(revenue);
      }

      // Fetch products to find the top one (just picking the latest for now if no advanced analytics)
      const { data: products } = await supabase
        .from('products')
        .select('title')
        .eq('merchant_id', user.id)
        .limit(1);

      if (products && products.length > 0) {
        setTopProduct(products[0].title);
      }
    } catch (error) {
      console.error(error);
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboardData(true);
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#FFF" size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DASHBOARD</Text>
        <Text style={styles.subtitle}>Overview & Performance</Text>
      </View>
      
      <ScrollView 
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFF"
          />
        }
      >
        <View style={styles.bentoGrid}>
          <View style={styles.bentoRow}>
            <View style={[styles.bentoBox, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.bentoLabel}>TOTAL REVENUE</Text>
              <Text style={styles.bentoValue}>₹{totalRevenue.toLocaleString()}</Text>
              {totalRevenue > 0 && <Text style={styles.bentoTrend}>+0% this week</Text>}
            </View>
            <View style={[styles.bentoBox, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.bentoLabel}>ORDERS</Text>
              <Text style={styles.bentoValue}>{orderCount}</Text>
              {orderCount > 0 && <Text style={styles.bentoTrend}>+0% this week</Text>}
            </View>
          </View>
          
          <View style={[styles.bentoBox, { marginTop: 16 }]}>
            <Text style={styles.bentoLabel}>REVENUE TREND</Text>
            <View style={styles.chartContainer}>
              <LineChart
                data={{
                  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                  datasets: [{ data: [0, 0, 0, 0, 0, 0, totalRevenue > 0 ? totalRevenue : 0] }]
                }}
                width={width - 80}
                height={180}
                withDots={false}
                withInnerLines={false}
                withOuterLines={false}
                chartConfig={{
                  backgroundColor: '#111',
                  backgroundGradientFrom: '#111',
                  backgroundGradientTo: '#111',
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(150, 150, 150, ${opacity})`,
                  strokeWidth: 2,
                  propsForLabels: { fontFamily: 'Outfit_400Regular' }
                }}
                bezier
                style={{ marginVertical: 8, borderRadius: 8, transform: [{ translateX: -10 }] }}
              />
            </View>
          </View>
          
          <View style={[styles.bentoRow, { marginTop: 16 }]}>
            <View style={[styles.bentoBox, { flex: 2, marginRight: 8 }]}>
              <Text style={styles.bentoLabel}>TOP PRODUCT</Text>
              <Text style={styles.bentoValue} numberOfLines={1}>{topProduct}</Text>
            </View>
            <View style={[styles.bentoBox, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.bentoLabel}>VIEWS</Text>
              <Text style={styles.bentoValue}>0</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 2,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  scroll: {
    padding: 24,
  },
  bentoGrid: {
    flexDirection: 'column',
  },
  bentoRow: {
    flexDirection: 'row',
  },
  bentoBox: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  bentoLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#888',
    letterSpacing: 1,
    marginBottom: 8,
  },
  bentoValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: '#FFF',
  },
  bentoTrend: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#44FF44',
    marginTop: 4,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
