import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';

export const ProductReviews = ({ route, navigation }) => {
  const { product } = route.params;
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchReviews();
    }, [])
  );

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('product_reviews')
        .select('*, users(full_name)')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false });

      if (data) setReviews(data);
    } catch (e) {
      console.log('Error fetching reviews', e);
    } finally {
      setLoading(false);
    }
  };

  const renderReview = ({ item }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.users?.full_name?.charAt(0) || 'U'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewerName}>{item.users?.full_name || 'Anonymous User'}</Text>
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Feather 
                key={star} 
                name="star" 
                size={12} 
                color={star <= item.rating ? "#FFD700" : "#333"} 
                style={star <= item.rating ? { fill: "#FFD700" } : {}}
              />
            ))}
            <Text style={styles.dateText}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
        </View>
      </View>
      {item.review_text ? (
        <Text style={styles.reviewText}>{item.review_text}</Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PRODUCT REVIEWS</Text>
        <View style={{ width: 40 }} />
      </View>
      
      <View style={styles.productSummary}>
        <Text style={styles.productName}>{product.title}</Text>
        <View style={styles.ratingOverview}>
          <Feather name="star" size={20} color="#FFD700" style={{ fill: "#FFD700" }} />
          <Text style={styles.averageRatingText}>
            {product.average_rating || '0.0'} <Text style={styles.totalReviewsText}>({product.total_reviews || 0} reviews)</Text>
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FFF" />
        </View>
      ) : (
        <FlatList
          data={reviews}
          renderItem={renderReview}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.center}>
              <Feather name="message-square" size={48} color="#333" style={{marginBottom: 16}} />
              <Text style={styles.emptyText}>No reviews for this product yet.</Text>
            </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    color: '#FFF',
    letterSpacing: 2,
  },
  productSummary: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    alignItems: 'center',
  },
  productName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 18,
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  ratingOverview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  averageRatingText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    marginLeft: 8,
  },
  totalReviewsText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#666',
  },
  list: {
    padding: 24,
  },
  reviewCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  dateText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  reviewText: {
    color: '#CCC',
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    lineHeight: 20,
  }
});
