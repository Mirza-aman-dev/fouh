import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Switch, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAlertStore } from '../../store/useAlertStore';
import { LazyImage } from '../../components/LazyImage';

export const Products = () => {
  const { user } = useAuthStore();
  const navigation = useNavigation();
  const { showAlert } = useAlertStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchProducts();
    }, [])
  );

  const fetchProducts = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('merchant_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error && error.code !== '42P01') throw error; // Ignore table doesn't exist error for now
      setProducts(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProducts(true);
  }, [user]);

  const toggleStock = async (product) => {
    try {
      const newStatus = !product.in_stock;
      
      // Optimistic update
      setProducts(products.map(p => p.id === product.id ? { ...p, in_stock: newStatus } : p));
      
      const { error } = await supabase
        .from('products')
        .update({ in_stock: newStatus })
        .eq('id', product.id);
        
      if (error) throw error;
    } catch (e) {
      showAlert('Error', 'Failed to update stock status.');
      // Revert
      fetchProducts();
    }
  };

  const renderProduct = ({ item }) => (
    <View style={styles.productCard}>
      <TouchableOpacity 
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }} 
        onPress={() => navigation.navigate('ProductReviews', { product: item })}
        activeOpacity={0.8}
      >
        <LazyImage source={{ uri: item.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80' }} style={styles.productImage} />
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.productPrice}>₹{item.price.toFixed(2)}</Text>
          {item.total_reviews > 0 && (
            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 4}}>
              <Feather name="star" size={10} color="#FFD700" style={{ fill: "#FFD700" }} />
              <Text style={{color: '#888', fontSize: 10, marginLeft: 4, fontFamily: 'Outfit_400Regular'}}>
                {item.average_rating} ({item.total_reviews} reviews)
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
      <View style={styles.productActions}>
        <Switch
          value={item.in_stock}
          onValueChange={() => toggleStock(item)}
          trackColor={{ false: '#333', true: '#FFF' }}
          thumbColor={item.in_stock ? '#000' : '#888'}
        />
        <TouchableOpacity 
          style={styles.editBtn}
          onPress={() => navigation.navigate('EditProduct', { product: item })}
        >
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PRODUCTS</Text>
        <TouchableOpacity 
          style={styles.addBtn}
          onPress={() => navigation.navigate('EditProduct')}
        >
          <Text style={styles.addBtnText}>+ ADD</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>You have no products listed.</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProduct}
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
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 2,
  },
  addBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#000',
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
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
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
  productName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 4,
  },
  productPrice: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
  },
  productActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 60,
  },
  editBtn: {
    marginTop: 8,
  },
  editBtnText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#888',
  },
});
