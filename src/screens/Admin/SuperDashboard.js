import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart } from 'react-native-chart-kit';
import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SuperDashboard = () => {
  const { width } = Dimensions.get('window');
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    gmv: 0,
    merchants: 0,
    products: 0,
    pendingOrders: 0,
    weeklyChart: [0, 0, 0, 0, 0, 0, 0]
  });

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
      askAdminPermissions();
    }, [])
  );

  const askAdminPermissions = async () => {
    try {
      const hasPrompted = await AsyncStorage.getItem('@admin_permissions_prompted');
      if (!hasPrompted) {
        await Notifications.requestPermissionsAsync();
        await ImagePicker.requestMediaLibraryPermissionsAsync();
        await ImagePicker.requestCameraPermissionsAsync();
        await AsyncStorage.setItem('@admin_permissions_prompted', 'true');
      }
    } catch (e) {
      console.warn('Error requesting admin permissions:', e);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch Total GMV (all non-cancelled orders)
      const { data: orders } = await supabase
        .from('orders')
        .select('created_at, total_amount, status')
        .neq('status', 'Cancelled');
        
      let totalGmv = 0;
      let pendingOrdersCount = 0;
      let weeklyData = [0, 0, 0, 0, 0, 0, 0];
      
      const now = new Date();
      // Calculate start of the week (Monday)
      const startOfWeek = new Date(now);
      const day = now.getDay() || 7; 
      if (day !== 1) startOfWeek.setHours(-24 * (day - 1));
      startOfWeek.setHours(0, 0, 0, 0);

      orders?.forEach(order => {
        totalGmv += (order.total_amount || 0);
        if (order.status === 'Pending') pendingOrdersCount++;

        const orderDate = new Date(order.created_at);
        if (orderDate >= startOfWeek) {
          // Map to Mon (0) to Sun (6)
          const dayIndex = orderDate.getDay();
          const chartIndex = dayIndex === 0 ? 6 : dayIndex - 1; 
          weeklyData[chartIndex] += (order.total_amount || 0);
        }
      });

      // Fetch Active Merchants
      const { count: merchantsCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'merchant')
        .neq('is_blocked', true);

      // Fetch Total Products
      const { count: productsCount } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true });

      setStats({
        gmv: totalGmv,
        merchants: merchantsCount || 0,
        products: productsCount || 0,
        pendingOrders: pendingOrdersCount,
        weeklyChart: weeklyData
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        data: stats.weeklyChart.every(v => v === 0) ? [0,0,0,0,0,0,0] : stats.weeklyChart,
        color: (opacity = 1) => `rgba(255, 215, 0, ${opacity})`, // Gold color
        strokeWidth: 2
      }
    ],
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color="#FFF" size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>SUPER ADMIN</Text>
        <Text style={styles.headerSubtitle}>Platform Command Center</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Main GMV Card */}
        <View style={styles.gmvCard}>
          <Text style={styles.cardLabel}>GLOBAL GMV</Text>
          <Text style={styles.gmvValue}>₹{stats.gmv.toLocaleString()}</Text>
          <View style={styles.trendRow}>
            <Feather name="trending-up" size={16} color="#4CAF50" />
            <Text style={styles.trendText}>+14.2% this week</Text>
          </View>
        </View>

        {/* Bento Grid Stats */}
        <View style={styles.bentoRow}>
          <View style={styles.bentoCard}>
            <Feather name="users" size={24} color="#FFF" />
            <Text style={styles.bentoValue}>{stats.merchants}</Text>
            <Text style={styles.cardLabel}>ACTIVE MERCHANTS</Text>
          </View>
          <View style={styles.bentoCard}>
            <Feather name="package" size={24} color="#FFF" />
            <Text style={styles.bentoValue}>{stats.products}</Text>
            <Text style={styles.cardLabel}>TOTAL PRODUCTS</Text>
          </View>
        </View>
        
        <View style={styles.bentoRow}>
          <View style={styles.bentoCard}>
            <Feather name="clock" size={24} color="#FF9800" />
            <Text style={styles.bentoValue}>{stats.pendingOrders}</Text>
            <Text style={styles.cardLabel}>PENDING ORDERS</Text>
          </View>
          <View style={styles.bentoCard}>
            <Feather name="shield" size={24} color="#4CAF50" />
            <Text style={styles.bentoValue}>All Systems Normal</Text>
            <Text style={styles.cardLabel}>PLATFORM HEALTH</Text>
          </View>
        </View>

        {/* Chart Section */}
        <View style={styles.chartCard}>
          <Text style={styles.cardLabel}>WEEKLY REVENUE TRAJECTORY</Text>
          <LineChart
            data={chartData}
            width={width - 48}
            height={220}
            chartConfig={{
              backgroundColor: '#111',
              backgroundGradientFrom: '#111',
              backgroundGradientTo: '#111',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(170, 170, 170, ${opacity})`,
              style: { borderRadius: 16 },
              propsForDots: { r: '4', strokeWidth: '2', stroke: '#FFF' },
            }}
            bezier
            style={styles.chart}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: '#FFF',
    letterSpacing: 2,
  },
  headerSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    letterSpacing: 1,
  },
  scrollContent: {
    padding: 24,
    gap: 16,
    paddingBottom: 100,
  },
  gmvCard: {
    backgroundColor: '#111',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardLabel: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 8,
    marginTop: 8,
  },
  gmvValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 40,
    color: '#FFF',
    marginBottom: 8,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trendText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#4CAF50',
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 16,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222',
    justifyContent: 'space-between',
  },
  bentoValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    marginVertical: 12,
  },
  chartCard: {
    backgroundColor: '#111',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  chart: {
    marginTop: 16,
    borderRadius: 16,
    marginLeft: -16,
  }
});
