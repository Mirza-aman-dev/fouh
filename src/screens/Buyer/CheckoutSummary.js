import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RazorpayCheckout from 'react-native-razorpay';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { supabase } from '../../lib/supabase';
import { LazyImage } from '../../components/LazyImage';

const RAZORPAY_KEY_ID = 'rzp_test_TUP7iU8Z8nhAC1';

export const CheckoutSummary = ({ route, navigation }) => {
  const { cartItems, totalAmount } = route.params || { cartItems: [], totalAmount: 0 };
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchUserProfile();
    }, [])
  );

  const fetchUserProfile = async () => {
    if (!user) return;
    try {
      const { data } = await supabase.from('users').select('*').eq('id', user.id).single();
      setUserProfile(data);
    } catch (e) {
      console.log('Error fetching user profile in checkout', e);
    } finally {
      setProfileLoading(false);
    }
  };

  const deliveryAddress = userProfile?.address || user?.user_metadata?.address;
  const pincode = userProfile?.pincode || user?.user_metadata?.pincode;
  const phoneNumber = userProfile?.phone_number || user?.user_metadata?.phone_number;

  const processPayment = () => {
    if (!deliveryAddress || !pincode || !phoneNumber) {
      showAlert(
        'Details Required',
        'Please add your delivery address, pincode, and phone number in Account Settings before proceeding.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go to Settings', onPress: () => navigation.navigate('AccountSettings') }
        ]
      );
      return;
    }

    setLoading(true);
    const amountInPaise = Math.round(totalAmount * 100);
    const cleanPhone = phoneNumber ? phoneNumber.replace(/\s+/g, '') : '';

    const options = {
      description: 'FOH Luxury Checkout',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff',
      currency: 'INR',
      key: RAZORPAY_KEY_ID,
      amount: amountInPaise,
      name: 'FOH',
      prefill: {
        email: user?.email || 'test@example.com',
        contact: cleanPhone,
        name: userProfile?.full_name || user?.user_metadata?.full_name || 'FOH Customer',
      },
      theme: { color: '#000000' }
    };

    try {
      if (!RazorpayCheckout || !RazorpayCheckout.open) {
        // Fallback for Expo Go or missing native module
        setTimeout(async () => {
          try {
            const transactionId = 'mock_txn_' + Date.now();
            const orderInserts = cartItems.map(item => ({
              buyer_id: user.id,
              merchant_id: item.products.merchant_id,
              product_id: item.products.id,
              total_amount: item.products.price * item.quantity,
              status: 'paid',
              phone_number: phoneNumber,
              shipping_address: `${deliveryAddress} (Pincode: ${pincode})`,
              transaction_id: transactionId,
              selected_size: item.selected_size,
              custom_measurement: item.custom_measurement
            }));

            const { error: orderError } = await supabase.from('orders').insert(orderInserts);
            if (orderError) throw orderError;
            
            await supabase.from('cart_items').delete().eq('buyer_id', user.id);
            navigation.navigate('OrderSuccess', {
              transactionId: transactionId,
              totalAmount: totalAmount,
              paymentMethod: 'Mock Payment'
            });
          } catch (e) {
            console.error(e);
            showAlert('Warning', 'Mock payment succeeded but order recording failed.');
          } finally {
            setLoading(false);
          }
        }, 1500);
        return;
      }

      RazorpayCheckout.open(options).then(async (data) => {
        try {
          const transactionId = data.razorpay_payment_id;
          const orderInserts = cartItems.map(item => ({
            buyer_id: user.id,
            merchant_id: item.products.merchant_id,
            product_id: item.products.id,
            total_amount: item.products.price * item.quantity,
            status: 'paid',
            phone_number: phoneNumber,
            shipping_address: `${deliveryAddress} (Pincode: ${pincode})`,
            transaction_id: transactionId,
            selected_size: item.selected_size,
            custom_measurement: item.custom_measurement
          }));

          // Retry logic for Supabase operations
          const executeWithRetry = async (operation, retries = 3) => {
            for (let i = 0; i < retries; i++) {
              try {
                const { error } = await operation();
                if (error) throw error;
                return;
              } catch (err) {
                if (i === retries - 1) throw err;
                await new Promise(res => setTimeout(res, 1000 * (i + 1))); // exponential backoff
              }
            }
          };

          await executeWithRetry(() => supabase.from('orders').insert(orderInserts));
          await executeWithRetry(() => supabase.from('cart_items').delete().eq('buyer_id', user.id));
          
          navigation.navigate('OrderSuccess', {
            transactionId: transactionId,
            totalAmount: totalAmount,
            paymentMethod: 'Razorpay'
          });
        } catch (e) {
          console.error('Order Recording Error:', e);
          showAlert('Warning', 'Payment succeeded but order recording failed. Please contact support with Transaction ID: ' + data.razorpay_payment_id);
        } finally {
          setLoading(false);
        }
      }).catch((error) => {
        setLoading(false);
        showAlert('Payment Failed', error?.description || error?.message || 'Transaction cancelled.');
      });
    } catch (err) {
      setLoading(false);
      console.error("Razorpay Error:", err);
      showAlert('Error', err?.message || 'Failed to initialize payment gateway.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>CHECKOUT</Text>
        <View style={{ width: 24 }} />
      </View>

      {profileLoading ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" color="#FFF" />
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 60 }}>
          <Text style={styles.sectionTitle}>YOUR ITEMS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbnailContainer}>
            {cartItems.map((item, index) => (
              <View key={index} style={styles.thumbnailWrapper}>
                <LazyImage 
                  source={{ uri: item.products?.images?.[0] || 'https://via.placeholder.com/60' }} 
                  style={styles.thumbnail}
                />
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.quantity}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>DELIVERY DETAILS</Text>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="map-pin" size={16} color="#888" />
              <TouchableOpacity onPress={() => navigation.navigate('AccountSettings')}>
                <Text style={styles.editBtn}>EDIT</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.cardText}>{deliveryAddress || 'No address provided'}</Text>
            <Text style={styles.cardText}>Pincode: {pincode || 'N/A'}</Text>
            <Text style={styles.cardText}>Phone: {phoneNumber || 'N/A'}</Text>
          </View>

          <Text style={styles.sectionTitle}>BILLING BREAKDOWN</Text>
          <View style={styles.card}>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Subtotal</Text>
              <Text style={styles.billValue}>₹{totalAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Tax</Text>
              <Text style={styles.billValue}>Inclusive</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Shipping</Text>
              <Text style={styles.billValue}>Free</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.billRow}>
              <Text style={styles.grandTotalLabel}>GRAND TOTAL</Text>
              <Text style={styles.grandTotalValue}>₹{totalAmount.toFixed(2)}</Text>
            </View>
          </View>
        </ScrollView>
      )}

      <View style={styles.footer}>
        <TouchableOpacity style={styles.payBtn} onPress={processPayment} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.payBtnText}>PAY NOW - ₹{totalAmount.toFixed(2)}</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: {
    padding: 4,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
    letterSpacing: 2,
  },
  loadingWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 16,
    marginTop: 8,
  },
  thumbnailContainer: {
    flexDirection: 'row',
    marginBottom: 32,
  },
  thumbnailWrapper: {
    marginRight: 16,
    position: 'relative',
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#111',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#FFF',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    color: '#000',
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  editBtn: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#FFF',
    textDecorationLine: 'underline',
  },
  cardText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#CCC',
    marginBottom: 8,
    lineHeight: 20,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  billLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
  },
  billValue: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#FFF',
  },
  divider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 12,
  },
  grandTotalLabel: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
  },
  grandTotalValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#111',
  },
  payBtn: {
    backgroundColor: '#FFF',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  payBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#000',
    letterSpacing: 1,
  },
});
