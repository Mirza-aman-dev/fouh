import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { LazyImage } from '../../components/LazyImage';

export const OrderHistory = () => {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Cancellation States
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [])
  );

  const fetchOrders = async (isRefresh = false) => {
    if (!user) return;
    try {
      if (!isRefresh) setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          created_at,
          shipping_address,
          transaction_id,
          products (
            title,
            images,
            merchant_id
          )
        `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to fetch order history.');
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(true);
  }, []);

  const openDetails = (order) => {
    setSelectedOrder(order);
    setModalVisible(true);
  };

  const handleCancelPress = () => {
    setCancelModalVisible(true);
  };

  const confirmCancellation = async () => {
    if (!selectedOrder) return;
    setIsCancelling(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', selectedOrder.id);

      if (error) throw error;
      
      // Update local state
      setOrders(orders.map(o => o.id === selectedOrder.id ? { ...o, status: 'cancelled' } : o));
      setSelectedOrder({ ...selectedOrder, status: 'cancelled' });
      
      setCancelModalVisible(false);
      setTimeout(() => {
        showAlert('Order Cancelled', 'Your order has been cancelled and a full refund has been initiated.');
      }, 500);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to cancel the order. Please try again.');
    } finally {
      setIsCancelling(false);
    }
  };

  const renderItem = ({ item }) => {
    const date = new Date(item.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const productTitle = item.products?.title || 'Unknown Product';
    
    return (
      <View style={[styles.orderCard, item.status === 'delivered' && styles.deliveredCard]}>
        <View style={styles.orderHeader}>
          <Text style={[styles.orderId, item.status === 'delivered' && styles.deliveredTextWhite]} numberOfLines={1}>ORD-{item.id.substring(0, 8).toUpperCase()}</Text>
          <Text style={[styles.orderDate, item.status === 'delivered' && styles.deliveredTextWhite]}>{date}</Text>
        </View>
        <View style={styles.orderDetails}>
          <Text style={[styles.orderTotal, item.status === 'delivered' && styles.deliveredTextWhite]}>₹{item.total_amount}</Text>
          <Text style={[styles.orderItems, item.status === 'delivered' && styles.deliveredTextWhite]} numberOfLines={1}>{productTitle}</Text>
        </View>
        <View style={[styles.orderFooter, item.status === 'delivered' && { borderTopColor: 'rgba(255,255,255,0.1)' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {item.status === 'delivered' && (
              <Feather name="check-circle" size={12} color="#FFF" style={{ marginRight: 4 }} />
            )}
            <Text style={[
              styles.status,
              item.status === 'delivered' ? styles.deliveredTextWhite : null,
              (item.status === 'pending' || item.status === 'paid' || item.status === 'preparing' || item.status === 'packing') && styles.statusPending,
              item.status === 'cancelled' && styles.statusError,
              (item.status === 'packed' || item.status === 'departed' || item.status === 'shipped') && styles.statusInfo,
            ]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
          <TouchableOpacity style={[styles.viewDetailsBtn, item.status === 'delivered' && styles.deliveredBtn]} onPress={() => openDetails(item)}>
            <Text style={[styles.viewDetailsText, item.status === 'delivered' && styles.deliveredTextWhite]}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>ORDER HISTORY</Text>
        <View style={styles.placeholder} />
      </View>
      
      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="package" size={48} color="#333" />
          <Text style={styles.emptyText}>You haven't placed any orders yet.</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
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
        visible={modalVisible || cancelModalVisible}
        animationType={cancelModalVisible ? "fade" : "slide"}
        transparent={true}
        onRequestClose={() => {
          if (isCancelling) return;
          if (cancelModalVisible) {
            setCancelModalVisible(false);
          } else {
            setModalVisible(false);
          }
        }}
      >
        {cancelModalVisible ? (
          <View style={styles.cancelOverlay}>
            <View style={styles.cancelModalBox}>
              <View style={styles.cancelIconContainer}>
                <Feather name="alert-triangle" size={32} color="#FF9800" />
              </View>
              <Text style={styles.cancelTitle}>Cancel Order?</Text>
              <Text style={styles.cancelMessage}>
                Are you sure you want to cancel this order? This action cannot be undone.
              </Text>
              
              <View style={styles.refundInfoBox}>
                <Feather name="refresh-cw" size={16} color="#4CAF50" style={{ marginTop: 2, marginRight: 8 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.refundInfoTitle}>Refund Information</Text>
                  <Text style={styles.refundInfoText}>
                    A full refund of ₹{selectedOrder?.total_amount} will be automatically initiated to your original payment method. It may take 3-5 business days to reflect in your account.
                  </Text>
                </View>
              </View>

              <View style={styles.cancelActionRow}>
                <TouchableOpacity 
                  style={styles.keepOrderBtn} 
                  onPress={() => setCancelModalVisible(false)}
                  disabled={isCancelling}
                >
                  <Text style={styles.keepOrderText}>No, Keep It</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.confirmCancelBtn} 
                  onPress={confirmCancellation}
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.confirmCancelText}>Yes, Cancel</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Order Details</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Feather name="x" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              {selectedOrder && (
                <View style={styles.modalBody}>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Order ID</Text>
                    <Text style={styles.modalValue}>{selectedOrder.id}</Text>
                  </View>
                  
                  <View style={styles.modalProductCard}>
                    <LazyImage 
                      source={{ uri: selectedOrder.products?.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3' }} 
                      style={styles.modalProductImg} 
                    />
                    <View style={styles.modalProductInfo}>
                      <Text style={styles.modalProductTitle} numberOfLines={2}>{selectedOrder.products?.title}</Text>
                      <Text style={styles.modalProductPrice}>₹{selectedOrder.total_amount}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Status</Text>
                    <View style={styles.trackingContainer}>
                      <Feather name="truck" size={16} color="#4CAF50" style={{ marginRight: 8 }} />
                      <Text style={[styles.modalValue, { color: '#4CAF50', fontFamily: 'Outfit_700Bold' }]}>
                        {selectedOrder.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Shipping Address</Text>
                    <Text style={styles.modalValue}>{selectedOrder.shipping_address || 'N/A'}</Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Date Placed</Text>
                    <Text style={styles.modalValue}>
                      {new Date(selectedOrder.created_at).toLocaleString()}
                    </Text>
                  </View>

                  {/* Invoice Button */}
                  <TouchableOpacity 
                    style={styles.invoiceBtn} 
                    onPress={() => {
                      setModalVisible(false);
                      navigation.navigate('InvoiceScreen', { order: selectedOrder });
                    }}
                  >
                    <Feather name="file-text" size={18} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.invoiceBtnText}>View Invoice</Text>
                  </TouchableOpacity>

                  {/* Cancel Button */}
                  {!['departed', 'shipped', 'delivered', 'cancelled'].includes(selectedOrder.status.toLowerCase()) && (
                    <TouchableOpacity 
                      style={styles.cancelBtn} 
                      onPress={handleCancelPress}
                    >
                      <Feather name="x-circle" size={18} color="#F44336" style={{ marginRight: 8 }} />
                      <Text style={styles.cancelBtnText}>Cancel Order</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: { padding: 8, marginLeft: -8 },
  title: { fontFamily: 'Outfit_700Bold', fontSize: 18, color: '#FFF', letterSpacing: 2 },
  placeholder: { width: 40 },
  listContainer: { padding: 24 },
  orderCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  orderId: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: '#FFF', flex: 1, marginRight: 16 },
  orderDate: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: '#888' },
  orderDetails: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  orderTotal: { fontFamily: 'Outfit_500Medium', fontSize: 20, color: '#FFF' },
  orderItems: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: '#AAA', alignSelf: 'center', flex: 1, textAlign: 'right', marginLeft: 16 },
  orderFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#222', paddingTop: 16 },
  status: { fontFamily: 'Outfit_700Bold', fontSize: 12, letterSpacing: 1 },
  statusSuccess: { color: '#4CAF50' },
  statusPending: { color: '#FFC107' },
  statusError: { color: '#F44336' },
  statusInfo: { color: '#2196F3' },
  viewDetailsBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#222', borderRadius: 20 },
  viewDetailsText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: '#FFF' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 16, color: '#666', marginTop: 16 },
  deliveredCard: {
    backgroundColor: '#0A1C11',
    borderColor: '#183825',
  },
  deliveredTextWhite: {
    color: '#FFF',
  },
  deliveredBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
    letterSpacing: 1,
  },
  modalBody: {
    paddingBottom: 24,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  modalValue: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
  },
  modalProductCard: {
    flexDirection: 'row',
    backgroundColor: '#222',
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  modalProductImg: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  modalProductInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  modalProductTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#FFF',
    marginBottom: 4,
  },
  modalProductPrice: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
  },
  trackingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#331111',
    backgroundColor: '#1a0505',
    marginTop: 12,
  },
  cancelBtnText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#F44336',
  },
  invoiceBtn: {
    backgroundColor: '#222',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  invoiceBtnText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
  },
  
  // Cancel Modal Styles
  cancelOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cancelModalBox: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  cancelIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cancelTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    marginBottom: 12,
  },
  cancelMessage: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 15,
    color: '#AAA',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  refundInfoBox: {
    flexDirection: 'row',
    backgroundColor: '#1a221a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a3a2a',
    marginBottom: 24,
    width: '100%',
  },
  refundInfoTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#4CAF50',
    marginBottom: 4,
  },
  refundInfoText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: '#888',
    lineHeight: 18,
  },
  cancelActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  keepOrderBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: '#333',
    alignItems: 'center',
  },
  keepOrderText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
    color: '#FFF',
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: '#F44336',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 15,
    color: '#FFF',
  }
});
