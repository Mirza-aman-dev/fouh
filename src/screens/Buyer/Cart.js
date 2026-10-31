import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { supabase } from '../../lib/supabase';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LazyImage } from '../../components/LazyImage';

export const Cart = () => {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [userProfile, setUserProfile] = useState(null);

  useFocusEffect(
    useCallback(() => {
      fetchCart();
      fetchUserProfile();
    }, [])
  );

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from('users').select('*').eq('id', user.id).single();
    setUserProfile(data);
  };

  const fetchCart = async (isRefresh = false) => {
    if (!user) return;
    try {
      if (!isRefresh) setLoading(true);
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          quantity,
          selected_size,
          custom_measurement,
          products (
            id,
            title,
            price,
            images,
            merchant_id
          )
        `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setCartItems(data || []);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to load cart.');
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCart(true);
    fetchUserProfile();
  }, [user]);

  const updateQuantity = async (cartItemId, newQty) => {
    if (newQty < 1) {
      setCartItems(cartItems.filter(ci => ci.id !== cartItemId));
      await supabase.from('cart_items').delete().eq('id', cartItemId);
      return;
    }
    setCartItems(cartItems.map(ci => ci.id === cartItemId ? { ...ci, quantity: newQty } : ci));
    await supabase.from('cart_items').update({ quantity: newQty }).eq('id', cartItemId);
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.products.price * item.quantity), 0);

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      showAlert('Notice', 'Your cart is empty.');
      return;
    }
    navigation.navigate('CheckoutSummary', { cartItems, totalAmount });
  };

  const renderItem = ({ item }) => {
    const product = item.products || {};
    return (
      <View style={styles.cartItem}>
        <LazyImage 
          source={{ uri: product.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80' }} 
          style={styles.itemImage} 
        />
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={1}>{product.title}</Text>
          <Text style={styles.itemPrice}>₹{product.price}</Text>
          {(item.selected_size || item.custom_measurement) && (
            <Text style={styles.itemMeasurement}>
              {item.selected_size ? `Size: ${item.selected_size}` : ''}
              {item.selected_size && item.custom_measurement ? ' | ' : ''}
              {item.custom_measurement ? `Custom: ${item.custom_measurement}` : ''}
            </Text>
          )}
        </View>
        <View style={styles.qtyContainer}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, item.quantity - 1)}>
            <Feather name="minus" size={16} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.itemQuantity}>{item.quantity}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, item.quantity + 1)}>
            <Feather name="plus" size={16} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>CART</Text>
      </View>
      
      {loading && cartItems.length === 0 ? (
        <View style={styles.content}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : cartItems.length === 0 ? (
        <View style={styles.content}>
          <Text style={styles.emptyText}>Your cart is empty.</Text>
        </View>
      ) : (
        <FlatList
          data={cartItems}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 24 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#FFF"
            />
          }
        />
      )}

      {cartItems.length > 0 && (
        <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TOTAL</Text>
          <Text style={styles.totalValue}>₹{totalAmount.toFixed(2)}</Text>
        </View>
        
        <View style={styles.legalContainer}>
          <Text style={styles.legalText}>
            By proceeding, you agree to our{' '}
            <Text 
              style={styles.legalLink} 
              onPress={() => showAlert('Terms', 'Terms & Conditions will be displayed here.')}
            >
              Terms & Conditions
            </Text>
            {' '}and{' '}
            <Text 
              style={styles.legalLink} 
              onPress={() => showAlert('Policy', 'Refund Policy will be displayed here.')}
            >
              Refund Policy
            </Text>.
            {'\n'}Orders can be cancelled prior to dispatch.
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.checkoutButton}
          onPress={handleCheckout}
          disabled={loading || cartItems.length === 0}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.checkoutText}>SECURE CHECKOUT</Text>
          )}
        </TouchableOpacity>
      </View>
      )}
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
    textAlign: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    color: '#666',
    fontSize: 16,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 16,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 4,
  },
  itemPrice: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
  },
  itemMeasurement: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  qtyBtn: {
    padding: 8,
  },
  itemQuantity: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#FFF',
    marginHorizontal: 8,
  },
  footer: {
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 110 : 100, // Account for absolute tab bar
    borderTopWidth: 1,
    borderTopColor: '#111',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  totalLabel: {
    fontFamily: 'Outfit_400Regular',
    color: '#888',
    fontSize: 14,
    letterSpacing: 2,
  },
  totalValue: {
    fontFamily: 'Outfit_700Bold',
    color: '#FFF',
    fontSize: 24,
  },
  checkoutButton: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  checkoutText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 2,
  },
  legalContainer: {
    marginTop: 12,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  legalText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: '#777777',
    textAlign: 'center',
    lineHeight: 18,
  },
  legalLink: {
    fontFamily: 'Outfit_500Medium',
    color: '#CCCCCC',
  },
});