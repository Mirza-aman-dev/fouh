import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useAlertStore } from '../../store/useAlertStore';

export const MerchantsDirectory = () => {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const { showAlert } = useAlertStore();

  useEffect(() => {
    fetchMerchants();
  }, []);

  const fetchMerchants = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'merchant')
        .order('created_at', { ascending: false });
        
      if (error && error.code !== '42P01') throw error;
      setMerchants(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleBlock = async (merchant) => {
    const isBlocked = merchant.status === 'blocked';
    const newStatus = isBlocked ? 'active' : 'blocked';
    
    // Optimistic update
    setMerchants(merchants.map(m => m.id === merchant.id ? { ...m, status: newStatus } : m));
    
    try {
      const { error } = await supabase
        .from('users')
        .update({ status: newStatus })
        .eq('id', merchant.id);
        
      if (error) throw error;
    } catch (e) {
      showAlert('Error', 'Failed to update merchant status.');
      fetchMerchants(); // revert
    }
  };

  const renderMerchant = ({ item }) => {
    const isExpanded = expandedId === item.id;
    const kyc = item.bank_details;

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.info}>
            <Text style={styles.name}>{item.business_name || item.email}</Text>
            <Text style={styles.email}>{item.email}</Text>
            <Text style={styles.stats}>Revenue: ₹0.00</Text>
          </View>
          <View style={styles.actions}>
            <Text style={styles.blockLabel}>{item.status === 'blocked' ? 'BLOCKED' : 'ACTIVE'}</Text>
            <Switch
              value={item.status === 'blocked'}
              onValueChange={() => toggleBlock(item)}
              trackColor={{ false: '#333', true: '#FF4444' }}
              thumbColor={item.status === 'blocked' ? '#FFF' : '#888'}
            />
          </View>
        </View>

        {kyc && (
          <View style={styles.kycSection}>
            <TouchableOpacity onPress={() => setExpandedId(isExpanded ? null : item.id)}>
              <Text style={styles.kycToggle}>{isExpanded ? 'Hide KYC Details' : 'View KYC Details'}</Text>
            </TouchableOpacity>
            
            {isExpanded && (
              <View style={styles.kycData}>
                <Text style={styles.kycText}>Aadhar: {kyc.aadhar || 'N/A'}</Text>
                <Text style={styles.kycText}>PAN: {kyc.pan || 'N/A'}</Text>
                <Text style={styles.kycText}>Contact: {kyc.contactNumber || 'N/A'}</Text>
                <Text style={styles.kycText}>Bank: {kyc.bankName || 'N/A'}</Text>
                <Text style={styles.kycText}>Account: {kyc.accNumber || 'N/A'} ({kyc.accType || 'N/A'})</Text>
                <Text style={styles.kycText}>IFSC: {kyc.ifsc || 'N/A'}</Text>
                <Text style={styles.kycText}>Branch: {kyc.branch || 'N/A'}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DIRECTORY</Text>
        <Text style={styles.subtitle}>Manage Merchants</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : merchants.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No merchants found.</Text>
        </View>
      ) : (
        <FlatList
          data={merchants}
          renderItem={renderMerchant}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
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
  card: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 4,
  },
  email: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
    marginBottom: 8,
  },
  stats: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#FFD700',
  },
  actions: {
    alignItems: 'flex-end',
  },
  blockLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10,
    color: '#666',
    marginBottom: 8,
    letterSpacing: 1,
  },
  kycSection: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 16,
  },
  kycToggle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#FFF',
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
  kycData: {
    marginTop: 12,
    backgroundColor: '#000',
    padding: 12,
    borderRadius: 8,
  },
  kycText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#AAA',
    marginBottom: 4,
  },
});
