import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useAlertStore } from '../../store/useAlertStore';

export const GlobalLedger = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showAlert } = useAlertStore();

  useFocusEffect(
    useCallback(() => {
      fetchLedger();
    }, [])
  );

  const fetchLedger = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          buyer:users!orders_buyer_id_fkey (
            full_name
          )
        `)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setOrders(data || []);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to load ledger.');
    } finally {
      setLoading(false);
    }
  };

  const overrideStatus = async (orderId, currentStatus) => {
    // Cycle through statuses for admin override
    const statuses = ['Pending', 'Processing', 'Departed', 'Delivered', 'Cancelled'];
    const currentIndex = statuses.indexOf(currentStatus);
    const nextStatus = statuses[(currentIndex + 1) % statuses.length];

    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: nextStatus })
        .eq('id', orderId);
        
      if (error) throw error;
      showAlert('Success', `Order status forced to ${nextStatus}`);
      fetchLedger();
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to override status.');
    }
  };

  const triggerRefund = (order) => {
    // Edge function trigger stub
    showAlert('Refund Initiated', `Manual Razorpay refund sequence initiated for Order #${order.id.slice(0, 8)}.\n\nTransaction ID: ${order.transaction_id || 'N/A'}`);
  };

  const getStatusStyle = (status) => {
    switch(status) {
      case 'Pending': return styles.statusPending;
      case 'Departed': return styles.statusShipped;
      case 'Delivered': return styles.statusPaid;
      case 'Cancelled': return styles.statusCancelled;
      default: return styles.statusPending;
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.orderId}>ORDER #{item.id.slice(0, 8).toUpperCase()}</Text>
          <Text style={styles.buyerName}>{item.buyer?.full_name || 'Unknown Buyer'}</Text>
        </View>
        <Text style={styles.amount}>₹{item.total_amount}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.detailsRow}>
        <Text style={styles.dateText}>{new Date(item.created_at).toLocaleString()}</Text>
        <View style={[styles.statusPill, getStatusStyle(item.status)]}>
          <Text style={styles.statusText}>{item.status ? item.status.toUpperCase() : 'UNKNOWN'}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={() => overrideStatus(item.id, item.status)}
        >
          <Feather name="refresh-cw" size={14} color="#FFF" />
          <Text style={styles.btnText}>OVERRIDE STATUS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionBtn, styles.refundBtn]}
          onPress={() => triggerRefund(item)}
        >
          <Feather name="corner-up-left" size={14} color="#FFF" />
          <Text style={styles.btnText}>FORCE REFUND</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>GLOBAL LEDGER</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#FFF" style={styles.loader} size="large" />
      ) : (
        <FlatList
          data={orders}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No transactions found.</Text>
          }
        />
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
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    marginBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 2,
  },
  loader: {
    marginTop: 40,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderId: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 4,
  },
  buyerName: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
  },
  amount: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
  },
  divider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#666',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    color: '#FFF',
  },
  statusPending: {
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderColor: 'rgba(255, 152, 0, 0.3)',
  },
  statusShipped: {
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    borderColor: 'rgba(33, 150, 243, 0.3)',
  },
  statusPaid: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderColor: 'rgba(76, 175, 80, 0.3)',
  },
  statusCancelled: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#222',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  refundBtn: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  btnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    color: '#FFF',
    letterSpacing: 1,
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
  }
});
