import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';

export const MerchantDirectory = () => {
  const [merchants, setMerchants] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      fetchMerchants();
    }, [])
  );

  const fetchMerchants = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'merchant')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setMerchants(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredMerchants = merchants.filter(m => 
    (m.full_name?.toLowerCase() || '').includes(search.toLowerCase()) ||
    (m.phone_number?.toLowerCase() || '').includes(search.toLowerCase())
  );

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('MerchantDetails', { merchant: item })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.full_name ? item.full_name.charAt(0).toUpperCase() : 'M'}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.name}>{item.full_name || 'Unknown Merchant'}</Text>
          <Text style={styles.phone}>{item.phone_number || 'No Phone'}</Text>
        </View>
        <View style={[styles.statusPill, item.is_blocked ? styles.pillBlocked : styles.pillActive]}>
          <Text style={[styles.statusText, item.is_blocked ? styles.textBlocked : styles.textActive]}>
            {item.is_blocked ? 'BLOCKED' : 'ACTIVE'}
          </Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <Text style={styles.joinedText}>Joined: {new Date(item.created_at).toLocaleDateString()}</Text>
        <Feather name="chevron-right" size={20} color="#666" />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>MERCHANT DIRECTORY</Text>
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color="#888" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or phone..."
          placeholderTextColor="#666"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <ActivityIndicator color="#FFF" style={styles.loader} />
      ) : (
        <FlatList
          data={filteredMerchants}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No merchants found.</Text>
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
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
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
    padding: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
  },
  cardInfo: {
    flex: 1,
  },
  name: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    marginBottom: 4,
  },
  phone: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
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
    fontSize: 10,
    letterSpacing: 1,
  },
  textActive: {
    color: '#4CAF50',
  },
  textBlocked: {
    color: '#F44336',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 12,
  },
  joinedText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#666',
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
  }
});
