import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LazyImage } from '../../components/LazyImage';

export const Explore = () => {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation();

  // Basic category filters if needed in the future, for now 'All'
  const categories = ['All', 'Clothing', 'Shoes', 'Accessories', 'Watches', 'Bags'];
  const [activeCategory, setActiveCategory] = useState('All');

  const fetchProducts = async (searchTerm = '', isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      let query = supabase
        .from('products')
        .select('*')
        .eq('in_stock', true);
        
      if (searchTerm) {
        query = query.ilike('title', `%${searchTerm}%`);
      }
      
      // If categories are implemented, add eq('category', activeCategory)
      
      const { data, error } = await query.order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      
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
    fetchProducts(search, true);
  }, [search]);

  // Debounce search
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchProducts(search);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      if (!search) fetchProducts('');
    }, [])
  );

  const renderProduct = ({ item }) => (
    <TouchableOpacity 
      style={styles.productCard}
      onPress={() => navigation.navigate('ProductDetails', { product: item })}
    >
      <LazyImage 
        source={{ uri: item.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80' }} 
        style={styles.productImage} 
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.productPrice}>₹{item.price}</Text>
        {item.total_reviews > 0 && (
          <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 4}}>
            <Feather name="star" size={10} color="#FFD700" style={{ fill: "#FFD700" }} />
            <Text style={{color: '#FFF', fontSize: 10, marginLeft: 4, fontFamily: 'Outfit_500Medium'}}>
              {item.average_rating} ({item.total_reviews})
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>EXPLORE</Text>
        <View style={styles.searchContainer}>
          <Feather name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search collections..."
            placeholderTextColor="#666"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <View style={styles.categories}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[
                styles.categoryChip, 
                activeCategory === item && styles.categoryChipActive
              ]}
              onPress={() => {
                setActiveCategory(item);
                // fetchProducts based on category logic could go here
              }}
            >
              <Text style={[
                styles.categoryText,
                activeCategory === item && styles.categoryTextActive
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingHorizontal: 24 }}
        />
      </View>

      {loading ? (
        <View style={styles.content}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.content}>
          <Text style={styles.emptyText}>No products found.</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContainer}
          columnWrapperStyle={styles.columnWrapper}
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
    paddingBottom: 16,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 32,
    color: '#FFF',
    letterSpacing: 2,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
  },
  categories: {
    marginBottom: 24,
  },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 12,
  },
  categoryChipActive: {
    backgroundColor: '#FFF',
    borderColor: '#FFF',
  },
  categoryText: {
    fontFamily: 'Outfit_500Medium',
    color: '#888',
  },
  categoryTextActive: {
    color: '#000',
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
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 110 : 100, // Account for absolute tab bar
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  productCard: {
    width: '48%',
    backgroundColor: '#111',
    borderRadius: 12,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    aspectRatio: 0.8,
    resizeMode: 'cover',
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: '#FFF',
    marginBottom: 4,
  },
  productPrice: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
  },
});
