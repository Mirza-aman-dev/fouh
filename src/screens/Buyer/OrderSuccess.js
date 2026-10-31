import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Defs, Filter, FeGaussianBlur, FeComposite } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export const OrderSuccess = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  // Extract params passed from CheckoutSummary
  const { transactionId, totalAmount, paymentMethod } = route.params || {};

  // Formatted date
  const today = new Date();
  const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  const formattedDate = today.toLocaleDateString('en-US', dateOptions);

  // Animation values using standard React Native Animated API
  const circleScale = useRef(new Animated.Value(0)).current;
  const circleProgress = useRef(new Animated.Value(315)).current;
  const pathProgress = useRef(new Animated.Value(60)).current;

  useEffect(() => {
    // We do NOT use useNativeDriver for strokeDashoffset because it's not a layout prop
    Animated.sequence([
      Animated.parallel([
        Animated.timing(circleScale, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true, 
        }),
        Animated.timing(circleProgress, {
          toValue: 0,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        })
      ]),
      Animated.timing(pathProgress, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      })
    ]).start();
  }, []);

  const handleContinueShopping = () => {
    navigation.navigate('Home', { screen: 'HomeTab' });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.main}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.svgContainer}>
            <Animated.View style={[styles.svgWrapper, { transform: [{ scale: circleScale }] }]}>
              <Svg fill="none" height="120" viewBox="0 0 120 120" width="120">
                <Defs>
                  <Filter height="140%" id="glow" width="140%" x="-20%" y="-20%">
                    <FeGaussianBlur result="blur" stdDeviation="5" />
                    <FeComposite in="SourceGraphic" in2="blur" operator="over" />
                  </Filter>
                </Defs>
                <AnimatedCircle
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="#00E676"
                  strokeLinecap="round"
                  strokeWidth="4"
                  strokeDasharray="315"
                  strokeDashoffset={circleProgress}
                  filter="url(#glow)"
                />
                <AnimatedPath
                  d="M40 60L55 75L80 45"
                  stroke="#00E676"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="6"
                  strokeDasharray="60"
                  strokeDashoffset={pathProgress}
                  filter="url(#glow)"
                />
              </Svg>
            </Animated.View>
          </View>
          
          <View style={styles.titleContainer}>
            <Text style={styles.successTitle}>PAYMENT SUCCESSFUL</Text>
            <Text style={styles.subtitle}>Your luxury order has been placed and is being prepared.</Text>
          </View>
        </View>

        {/* Details Section */}
        <View style={styles.detailsSection}>
          {/* Card 1: Order Details */}
          <View style={styles.bentoCard}>
            <View style={styles.row}>
              <Text style={styles.label}>Order ID</Text>
              <Text style={styles.value}>#{transactionId || 'FOH-90284'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>{formattedDate}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.label}>Total</Text>
              <Text style={styles.priceValue}>₹{totalAmount ? parseFloat(totalAmount).toFixed(2) : '0.00'}</Text>
            </View>
          </View>

          {/* Card 2: Payment */}
          <View style={styles.bentoCard}>
            <View style={styles.paymentRow}>
              <Text style={styles.label}>Payment Method</Text>
              <View style={styles.paymentInfo}>
                <Text style={styles.value}>{paymentMethod || 'Razorpay'}</Text>
                <Text style={styles.subLabel}>Verified</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.ctaButton} onPress={handleContinueShopping}>
            <Text style={styles.ctaButtonText}>CONTINUE SHOPPING</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  main: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
    width: '100%',
  },
  svgContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  svgWrapper: {
    width: 120,
    height: 120,
  },
  titleContainer: {
    alignItems: 'center',
  },
  successTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    letterSpacing: 4,
    textTransform: 'uppercase',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#AAAAAA',
    textAlign: 'center',
    lineHeight: 24,
  },
  detailsSection: {
    width: '100%',
    marginBottom: 32,
  },
  bentoCard: {
    backgroundColor: '#111111',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222222',
    marginBottom: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentInfo: {
    alignItems: 'flex-end',
  },
  label: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#888888',
  },
  subLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#888888',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  value: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  priceValue: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 28,
    color: '#FFFFFF',
  },
  actions: {
    width: '100%',
    alignItems: 'center',
    marginTop: 16,
  },
  ctaButton: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 9999,
    alignItems: 'center',
    marginBottom: 24,
  },
  ctaButtonText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#000000',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
