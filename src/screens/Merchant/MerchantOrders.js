import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LazyImage } from '../../components/LazyImage';

export const MerchantOrders = () => {
  const { user } = useAuthStore();
  const navigation = useNavigation();
  const { showAlert } = useAlertStore();
  
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const STATUSES = ['pending', 'preparing', 'packing', 'packed', 'departed', 'delivered'];

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [])
  );

  const fetchOrders = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          products (title, images, price),
          users!buyer_id (full_name, email)
        `)
        .eq('merchant_id', user.id)
        .order('created_at', { ascending: false });

      if (error && error.code !== '42P01') throw error;
      setOrders(data || []);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to fetch orders.');
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(true);
  }, [user]);

  const updateOrderStatus = async (newStatus) => {
    if (!selectedOrder) return;
    
    try {
      // Optimistic update
      setOrders(orders.map(o => o.id === selectedOrder.id ? { ...o, status: newStatus } : o));
      setStatusModalVisible(false);

      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', selectedOrder.id);

      if (error) throw error;
    } catch (e) {
      showAlert('Error', 'Failed to update order status.');
      fetchOrders(); // Revert
    }
  };

  const openStatusModal = (order) => {
    setSelectedOrder(order);
    setStatusModalVisible(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'cancelled': return '#FF4444';
      case 'delivered': return '#44FF44';
      case 'departed': return '#4444FF';
      case 'packed': return '#AAAAFF';
      case 'packing':
      case 'preparing': return '#FFAA00';
      default: return '#888';
    }
  };

  const renderOrder = ({ item }) => {
    const product = item.products || {};
    const buyer = item.users || {};
    const qty = product.price ? Math.round(item.total_amount / product.price) : 1;
    
    return (
      <View style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order #{item.id.substring(0, 8).toUpperCase()}</Text>
          <View style={[styles.statusBadge, { borderColor: getStatusColor(item.status) }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.productRow}>
          <LazyImage 
            source={{ uri: product.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80' }} 
            style={styles.productImage} 
          />
          <View style={styles.productInfo}>
            <Text style={styles.productTitle} numberOfLines={1}>{product.title || 'Unknown Product'}</Text>
            <Text style={styles.productPrice}>Qty: {qty}  •  Total: ₹{item.total_amount}</Text>
            {(item.selected_size || item.custom_measurement) && (
              <View style={styles.measurementBox}>
                {item.selected_size && <Text style={styles.measurementText}>Size: {item.selected_size}</Text>}
                {item.custom_measurement && <Text style={styles.measurementText}>Custom: {item.custom_measurement}</Text>}
              </View>
            )}
          </View>
        </View>

        <View style={styles.buyerDetails}>
          <Text style={styles.buyerLabel}>TRANSACTION ID</Text>
          <Text style={styles.buyerText}>
            <Feather name="hash" size={12} color="#888" /> {item.transaction_id || 'N/A'}
          </Text>
          <Text style={[styles.buyerLabel, { marginTop: 12 }]}>BUYER DETAILS</Text>
          <Text style={styles.buyerText}>
            <Feather name="user" size={12} color="#888" /> {buyer.full_name || buyer.email || 'N/A'}
          </Text>
          {item.phone_number ? (
            <Text style={styles.buyerText}>
              <Feather name="phone" size={12} color="#888" /> {item.phone_number}
            </Text>
          ) : null}
          {item.shipping_address ? (
            <Text style={styles.buyerText}>
              <Feather name="map-pin" size={12} color="#888" /> {item.shipping_address}
            </Text>
          ) : null}
        </View>

        {item.status === 'cancelled' ? (
          <View style={styles.cancelledContainer}>
            <Text style={styles.cancelledText}>CANCELLED</Text>
            <Text style={styles.cancelledDate}>
              {new Date(item.updated_at || item.created_at).toLocaleString(undefined, {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
              })}
            </Text>
          </View>
        ) : item.status !== 'delivered' ? (
          <TouchableOpacity style={styles.updateBtn} onPress={() => openStatusModal(item)}>
            <Text style={styles.updateBtnText}>Update Tracking Status</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>MY ORDERS</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No orders received yet.</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrder}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#FFF"
            />
          }
        />
      )}

      <Modal
        visible={statusModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Status</Text>
              <TouchableOpacity onPress={() => setStatusModalVisible(false)}>
                <Feather name="x" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {STATUSES.map((status) => (
                <TouchableOpacity 
                  key={status} 
                  style={[
                    styles.statusOption, 
                    selectedOrder?.status === status && styles.statusOptionSelected
                  ]}
                  onPress={() => updateOrderStatus(status)}
                >
                  <Text style={[
                    styles.statusOptionText,
                    selectedOrder?.status === status && { color: '#000' }
                  ]}>
                    {status.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
    letterSpacing: 2,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    color: '#666',
    fontSize: 16,
  },
  list: {
    padding: 24,
  },
  orderCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  orderId: {
    fontFamily: 'Outfit_700Bold',
    color: '#FFF',
    fontSize: 16,
  },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    letterSpacing: 1,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#222',
  },
  productInfo: {
    flex: 1,
    marginLeft: 16,
  },
  productTitle: {
    fontFamily: 'Outfit_500Medium',
    color: '#FFF',
    fontSize: 16,
    marginBottom: 4,
  },
  productPrice: {
    fontFamily: 'Outfit_400Regular',
    color: '#AAA',
    fontSize: 14,
  },
  measurementBox: {
    marginTop: 8,
    backgroundColor: '#222',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  measurementText: {
    fontFamily: 'Outfit_500Medium',
    color: '#DDD',
    fontSize: 11,
    marginBottom: 2,
  },
  buyerDetails: {
    backgroundColor: '#000',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  buyerLabel: {
    fontFamily: 'Outfit_700Bold',
    color: '#444',
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 8,
  },
  buyerText: {
    fontFamily: 'Outfit_400Regular',
    color: '#AAA',
    fontSize: 12,
    marginBottom: 4,
  },
  updateBtn: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateBtnText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 1,
  },
  cancelledContainer: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.3)',
  },
  cancelledText: {
    fontFamily: 'Outfit_700Bold',
    color: '#FF4444',
    fontSize: 14,
    letterSpacing: 2,
    marginBottom: 4,
  },
  cancelledDate: {
    fontFamily: 'Outfit_400Regular',
    color: '#FF8888',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    color: '#FFF',
    fontSize: 20,
  },
  statusOption: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
    alignItems: 'center',
  },
  statusOptionSelected: {
    backgroundColor: '#FFF',
    borderColor: '#FFF',
  },
  statusOptionText: {
    fontFamily: 'Outfit_500Medium',
    color: '#FFF',
    fontSize: 14,
    letterSpacing: 1,
  },
});
