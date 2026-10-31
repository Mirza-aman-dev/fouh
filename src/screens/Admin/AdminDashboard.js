import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

export const AdminDashboard = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PLATFORM</Text>
        <Text style={styles.subtitle}>Global Analytics</Text>
      </View>
      
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.bentoGrid}>
          {/* Top Row: Revenue & Users */}
          <View style={styles.bentoRow}>
            <View style={[styles.bentoBox, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.bentoLabel}>TOTAL GMV</Text>
              <Text style={styles.bentoValue}>₹1.2M</Text>
              <Text style={styles.bentoTrend}>+24% YoY</Text>
            </View>
            <View style={[styles.bentoBox, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.bentoLabel}>USERS</Text>
              <Text style={styles.bentoValue}>45.2k</Text>
              <Text style={styles.bentoTrend}>+12% YoY</Text>
            </View>
          </View>
          
          {/* Full Width Row: Chart */}
          <View style={[styles.bentoBox, { marginTop: 16 }]}>
            <Text style={styles.bentoLabel}>PLATFORM REVENUE</Text>
            <View style={styles.chartContainer}>
              <LineChart
                data={{
                  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                  datasets: [{ data: [120, 150, 180, 220, 300, 400] }]
                }}
                width={width - 80}
                height={180}
                withDots={true}
                withInnerLines={false}
                withOuterLines={false}
                chartConfig={{
                  backgroundColor: '#111',
                  backgroundGradientFrom: '#111',
                  backgroundGradientTo: '#111',
                  color: (opacity = 1) => `rgba(255, 215, 0, ${opacity})`, // Gold color for luxury feel
                  labelColor: (opacity = 1) => `rgba(150, 150, 150, ${opacity})`,
                  strokeWidth: 2,
                  propsForLabels: { fontFamily: 'Outfit_400Regular' }
                }}
                bezier
                style={{ marginVertical: 8, borderRadius: 8, transform: [{ translateX: -10 }] }}
              />
            </View>
          </View>
          
          {/* Bottom Row */}
          <View style={[styles.bentoRow, { marginTop: 16 }]}>
            <View style={[styles.bentoBox, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.bentoLabel}>MERCHANTS</Text>
              <Text style={styles.bentoValue}>1,204</Text>
              <Text style={styles.bentoTrend}>Active</Text>
            </View>
            <View style={[styles.bentoBox, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.bentoLabel}>FEE REVENUE</Text>
              <Text style={styles.bentoValue}>₹180k</Text>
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
    color: '#FFD700', // Gold
    marginTop: 4,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
