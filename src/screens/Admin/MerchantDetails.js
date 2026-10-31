import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useAlertStore } from '../../store/useAlertStore';

export const MerchantDetails = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { showAlert } = useAlertStore();
  const [merchant, setMerchant] = useState(route.params?.merchant);
  const [loading, setLoading] = useState(false);

  const bankData = typeof merchant.bank_details === 'string' 
    ? JSON.parse(merchant.bank_details || '{}') 
    : (merchant.bank_details || {});

  const displayPhone = merchant.phone_number || merchant.phone || bankData.contactnumber || bankData.contactNumber || bankData.CONTACTNUMBER || 'N/A';
  const displayEmail = merchant.email || 'No email provided';
  const displayAddress = merchant.address || 'No address provided';

  const toggleBlockStatus = async () => {
    setLoading(true);
    const newStatus = !merchant.is_blocked;
    
    try {
      const { error } = await supabase
        .from('users')
        .update({ is_blocked: newStatus })
        .eq('id', merchant.id);
        
      if (error) throw error;
      
      setMerchant(prev => ({ ...prev, is_blocked: newStatus }));
      showAlert('Success', `Merchant has been ${newStatus ? 'blocked' : 'unblocked'} successfully.`);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to update merchant status.');
    } finally {
      setLoading(false);
    }
  };

  const renderBankDetails = () => {
    if (!merchant.bank_details) {
      return <Text style={styles.emptyText}>No KYC/Bank details provided yet.</Text>;
    }
    
    let parsed;
    try {
      parsed = typeof merchant.bank_details === 'string' 
        ? JSON.parse(merchant.bank_details) 
        : merchant.bank_details;
    } catch (e) {
      return <Text style={styles.emptyText}>Invalid bank details format.</Text>;
    }

    return (
      <View style={styles.bankGrid}>
        {Object.entries(parsed).map(([key, value]) => (
          <View key={key} style={styles.bankItem}>
            <Text style={styles.bankLabel}>{key.replace(/_/g, ' ').toUpperCase()}</Text>
            <Text style={styles.bankValue}>{String(value)}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MERCHANT PROFILE</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {merchant.full_name ? merchant.full_name.charAt(0).toUpperCase() : 'M'}
            </Text>
          </View>
          <Text style={styles.name}>{merchant.full_name || 'Unknown Merchant'}</Text>
          <Text style={styles.email}>{displayEmail}</Text>
          <Text style={styles.email}>ID: {merchant.id}</Text>
          
          <View style={[styles.statusPill, merchant.is_blocked ? styles.pillBlocked : styles.pillActive]}>
            <Text style={[styles.statusText, merchant.is_blocked ? styles.textBlocked : styles.textActive]}>
              {merchant.is_blocked ? 'ACCOUNT BLOCKED' : 'ACCOUNT ACTIVE'}
            </Text>
          </View>
        </View>

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CONTACT INFORMATION</Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <Feather name="phone" size={20} color="#888" />
              <Text style={styles.infoText}>{displayPhone}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Feather name="map-pin" size={20} color="#888" />
              <Text style={styles.infoText}>{displayAddress}</Text>
            </View>
          </View>
        </View>

        {/* Bank & KYC Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>BANKING & KYC</Text>
          <View style={styles.card}>
            {renderBankDetails()}
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: '#F44336' }]}>DANGER ZONE</Text>
          <View style={[styles.card, { borderColor: 'rgba(244, 67, 54, 0.3)' }]}>
            <Text style={styles.dangerDescription}>
              Blocking a merchant will instantly prevent them from accepting new orders, listing products, and accessing the FOH Merchant Engine.
            </Text>
            
            <TouchableOpacity 
              style={[styles.blockBtn, merchant.is_blocked ? styles.unblockBtn : null]}
              onPress={toggleBlockStatus}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.blockBtnText}>
                  {merchant.is_blocked ? 'UNBLOCK MERCHANT' : 'BLOCK MERCHANT'}
                </Text>
              )}
            </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
  },
  backBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#333',
  },
  avatarText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 32,
    color: '#FFF',
  },
  name: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    marginBottom: 4,
  },
  email: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  statusPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderColor: 'rgba(76, 175, 80, 0.3)',
  },
  pillBlocked: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  statusText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    letterSpacing: 1,
  },
  textActive: { color: '#4CAF50' },
  textBlocked: { color: '#F44336' },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginLeft: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 16,
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  bankGrid: {
    gap: 16,
  },
  bankItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    paddingBottom: 8,
  },
  bankLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
  },
  bankValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#FFF',
  },
  dangerDescription: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
    lineHeight: 20,
    marginBottom: 20,
  },
  blockBtn: {
    backgroundColor: '#F44336',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  unblockBtn: {
    backgroundColor: '#4CAF50',
  },
  blockBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#FFF',
    letterSpacing: 2,
  }
});
