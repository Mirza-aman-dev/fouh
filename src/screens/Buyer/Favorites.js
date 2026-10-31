import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { LazyImage } from '../../components/LazyImage';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';

export const Favorites = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const navigation = useNavigation();
  const { favorites, toggleFavorite } = useFavoritesStore();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();

  const fetchFavorites = async (isRefresh = false) => {
    if (favorites.length === 0) {
      setProducts([]);
      return;
    }
    
    if (!isRefresh) setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .in('id', favorites);
        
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
    fetchFavorites(true);
  }, [favorites]);

  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [favorites])
  );

  const moveToBag = async (product) => {
    if (!user) return;
    try {
      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('buyer_id', user.id)
        .eq('product_id', product.id)
        .maybeSingle();

      if (existing) {
        showAlert('Notice', `${product.title} is already in your cart.`);
      } else {
        const { error } = await supabase
          .from('cart_items')
          .insert({ buyer_id: user.id, product_id: product.id, quantity: 1 });
        if (error) throw error;
        showAlert('Success', `${product.title} moved to bag!`);
      }
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to move to bag.');
    }
  };

  const renderProduct = ({ item }) => (
    <View style={styles.productCard}>
      <TouchableOpacity 
        style={styles.imageContainer}
        onPress={() => navigation.navigate('ProductDetails', { product: item })}
        activeOpacity={0.9}
      >
        <LazyImage 
          source={{ uri: item.images?.[0] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80' }} 
          style={styles.productImage} 
        />
      </TouchableOpacity>
      
      <View style={styles.productInfo}>
        <View>
          <Text style={styles.productCategory}>{item.category || 'LUXE ITEM'}</Text>
          <Text style={styles.productName} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.productPrice}>₹{item.price}</Text>
          {item.total_reviews > 0 && (
            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 6}}>
              <Feather name="star" size={12} color="#FFD700" style={{ fill: "#FFD700" }} />
              <Text style={{color: '#FFF', fontSize: 12, marginLeft: 4, fontFamily: 'Outfit_500Medium'}}>
                {item.average_rating} ({item.total_reviews})
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.moveBtn} onPress={() => moveToBag(item)} activeOpacity={0.8}>
          <Text style={styles.moveBtnText}>MOVE TO BAG</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.removeBtn} 
        activeOpacity={0.7}
        onPress={() => toggleFavorite(item.id)}
      >
        <Feather name="x" size={14} color="#FFF" />
      </TouchableOpacity>
    </View>
  );

  const displayedProducts = products.filter(p => 
    !searchQuery || 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (p.category && p.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>SAVED</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.statsContainer}>
        {showSearch ? (
          <View style={styles.searchBox}>
            <Feather name="search" size={20} color="#888" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search saved items..."
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            <TouchableOpacity onPress={() => { setShowSearch(false); setSearchQuery(''); }}>
              <Feather name="x" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.collectionBox}>
              <Text style={styles.collectionLabel}>COLLECTION</Text>
              <Text style={styles.collectionValue}>
                Items <Text style={styles.emeraldGlow}>({products.length})</Text>
              </Text>
            </View>
            <TouchableOpacity style={styles.filterBox} onPress={() => setShowSearch(true)}>
              <Feather name="search" size={24} color="#888" style={{ marginBottom: 4 }} />
              <Text style={styles.filterText}>SEARCH</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {loading ? (
        <View style={styles.content}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.content}>
          <Feather name="bookmark" size={48} color="#222" style={{marginBottom: 16}} />
          <Text style={styles.emptyText}>You haven't saved any items yet.</Text>
          <TouchableOpacity style={styles.exploreBtn} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.exploreBtnText}>Start Exploring</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedProducts}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  collectionBox: {
    flex: 2,
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  collectionLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 4,
  },
  collectionValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
  },
  emeraldGlow: {
    color: '#00E676',
    textShadowColor: 'rgba(0, 230, 118, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  filterBox: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: '#888',
    letterSpacing: 1,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    gap: 12,
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    padding: 0,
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
    marginBottom: 24,
  },
  exploreBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  exploreBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    color: '#000',
    fontSize: 14,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 12,
  },
  productCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    flexDirection: 'row',
    padding: 12,
    alignItems: 'center',
    position: 'relative',
  },
  imageContainer: {
    width: 90,
    height: 110,
    backgroundColor: '#131313',
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
    height: 110,
  },
  productCategory: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: '#888',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  productName: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    color: '#FFF',
    lineHeight: 20,
    marginBottom: 4,
    paddingRight: 24,
  },
  productPrice: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
  },
  moveBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  moveBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    color: '#000',
    letterSpacing: 1,
  },
});
