import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { LazyImage } from '../../components/LazyImage';

const { width } = Dimensions.get('window');

export const ProductDetails = ({ route, navigation }) => {
  const { product } = route.params;
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);
  const [customMeasurement, setCustomMeasurement] = useState('');
  
  const [updatedProduct, setUpdatedProduct] = useState(product);
  const [reviews, setReviews] = useState([]);
  const [canReview, setCanReview] = useState(false);
  
  const images = updatedProduct.images && updatedProduct.images.length > 0 ? updatedProduct.images : ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'];

  useFocusEffect(
    useCallback(() => {
      fetchProductData();
    }, [product.id, user?.id])
  );

  const fetchProductData = async () => {
    try {
      // 1. Fetch updated product info
      const { data: prodData } = await supabase
        .from('products')
        .select('*')
        .eq('id', product.id)
        .single();
        
      if (prodData) {
        setUpdatedProduct(prodData);
      }

      // 2. Fetch reviews
      const { data: reviewsData } = await supabase
        .from('product_reviews')
        .select('*, users(full_name)')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false });

      if (reviewsData) {
        setReviews(reviewsData);
      }

      // 3. Check if user can review
      if (user) {
        const { data: orderData } = await supabase
          .from('orders')
          .select('id')
          .eq('product_id', product.id)
          .eq('buyer_id', user.id)
          .limit(1);
          
        setCanReview(orderData && orderData.length > 0);
      }
    } catch (e) {
      console.log('Error fetching product data', e);
    }
  };

  const addToCart = async () => {
    if (!user) {
      showAlert('Error', 'Please sign in to add to cart.');
      return;
    }
    if (product.has_measurements) {
      const hasStandardSizes = product.sizes && product.sizes.length > 0;
      const isCustomAllowed = product.allows_custom_measurements;
      
      if (hasStandardSizes && !selectedSize && !customMeasurement) {
        showAlert('Error', 'Please select a size or provide custom measurements.');
        return;
      }
      
      if (isCustomAllowed && !customMeasurement && !selectedSize && !hasStandardSizes) {
        showAlert('Error', 'Please provide your custom measurements.');
        return;
      }
    }

    setLoading(true);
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
          .insert({ 
            buyer_id: user.id, 
            product_id: product.id, 
            quantity: 1,
            selected_size: selectedSize,
            custom_measurement: customMeasurement
          });
        if (error) throw error;
        showAlert('Success', `${product.title} added to cart!`);
      }
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to add to cart.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>DETAILS</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
          <Feather name="shopping-bag" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {images.map((img, index) => (
              <LazyImage key={index} source={{ uri: img }} style={styles.image} />
            ))}
          </ScrollView>
          <View style={styles.pagination}>
            {images.length > 1 && images.map((_, i) => (
              <View key={i} style={styles.dot} />
            ))}
          </View>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{product.title}</Text>
          
          {updatedProduct.total_reviews > 0 && (
            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 8}}>
              <Feather name="star" size={16} color="#FFD700" style={{ fill: "#FFD700" }} />
              <Text style={{color: '#FFF', fontSize: 16, marginLeft: 6, fontFamily: 'Outfit_500Medium'}}>
                {updatedProduct.average_rating} ({updatedProduct.total_reviews} reviews)
              </Text>
            </View>
          )}

          <Text style={styles.price}>₹{product.price}</Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{product.description || 'No description available for this luxury item.'}</Text>

          {product.has_measurements && (
            <View style={styles.measurementsSection}>
              {product.sizes && product.sizes.length > 0 && (
                <>
                  <Text style={styles.sectionTitle}>Select Size</Text>
                  <View style={styles.sizesGrid}>
                    {product.sizes.map(size => (
                      <TouchableOpacity 
                        key={size}
                        style={[styles.sizePill, selectedSize === size && styles.sizePillActive]}
                        onPress={() => {
                          setSelectedSize(size);
                          setCustomMeasurement(''); // Clear custom if standard is selected
                        }}
                      >
                        <Text style={[styles.sizePillText, selectedSize === size && styles.sizePillTextActive]}>{size}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
              
              {product.allows_custom_measurements && (
                <View style={{ marginTop: product.sizes?.length > 0 ? 24 : 0 }}>
                  <Text style={styles.sectionTitle}>Custom {product.measurement_type || ''} Measurement</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Length 40in, Waist 32in"
                    placeholderTextColor="#666"
                    value={customMeasurement}
                    onChangeText={(val) => {
                      setCustomMeasurement(val);
                      setSelectedSize(null); // Clear standard size if custom is entered
                    }}
                  />
                  <Text style={styles.helperText}>Enter exact measurements if standard sizes don't fit.</Text>
                </View>
              )}
            </View>
          )}
          
          <View style={styles.divider} />
          <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            <Text style={styles.sectionTitle}>Customer Reviews</Text>
            {canReview && (
              <TouchableOpacity onPress={() => navigation.navigate('WriteReview', { product })}>
                <Text style={{color: '#888', fontFamily: 'Outfit_500Medium'}}>Write a Review</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {reviews.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 16, marginHorizontal: -24}} contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 20}}>
              {reviews.map(review => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{review.users?.full_name?.charAt(0) || 'U'}</Text>
                    </View>
                    <View>
                      <Text style={styles.reviewerName}>{review.users?.full_name || 'Anonymous'}</Text>
                      <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 2}}>
                        {[1,2,3,4,5].map(star => (
                          <Feather 
                            key={star} 
                            name="star" 
                            size={10} 
                            color={star <= review.rating ? "#FFD700" : "#333"} 
                            style={star <= review.rating ? { fill: "#FFD700" } : {}}
                          />
                        ))}
                      </View>
                    </View>
                  </View>
                  <Text style={styles.reviewText}>{review.review_text}</Text>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No reviews yet.</Text>
          )}
          
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.addToCartBtn} onPress={addToCart} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <>
              <Feather name="shopping-bag" size={20} color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.addToCartText}>ADD TO CART</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
    paddingBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
    letterSpacing: 2,
  },
  imageContainer: {
    width: width,
    height: width * 1.2,
    backgroundColor: '#111',
  },
  image: {
    width: width,
    height: width * 1.2,
    resizeMode: 'cover',
  },
  pagination: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFF',
    marginHorizontal: 4,
    opacity: 0.8,
  },
  content: {
    padding: 24,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: '#FFF',
    marginBottom: 8,
  },
  price: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 24,
    color: '#AAA',
  },
  divider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 24,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 12,
  },
  description: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#888',
    lineHeight: 24,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#111',
  },
  addToCartBtn: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addToCartText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#000',
    letterSpacing: 2,
  },
  measurementsSection: {
    marginTop: 32,
    paddingTop: 32,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  sizesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sizePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
  },
  sizePillActive: {
    borderColor: '#FFF',
    backgroundColor: '#FFF',
  },
  sizePillText: {
    fontFamily: 'Outfit_500Medium',
    color: '#888',
    fontSize: 14,
  },
  sizePillTextActive: {
    color: '#000',
    fontFamily: 'Outfit_700Bold',
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    marginTop: 8,
  },
  helperText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
    marginTop: 8,
  },
  reviewCard: {
    width: width * 0.75,
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 16,
    marginRight: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFF',
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
  },
  reviewerName: {
    color: '#FFF',
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
  },
  reviewText: {
    color: '#CCC',
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    lineHeight: 20,
  }
});
