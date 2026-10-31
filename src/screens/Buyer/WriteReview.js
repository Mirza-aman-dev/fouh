import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';

export const WriteReview = ({ route, navigation }) => {
  const { product } = route.params;
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      showAlert('Error', 'Please select a star rating.');
      return;
    }
    
    if (!user) {
      showAlert('Error', 'You must be logged in to review.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('product_reviews')
        .insert({
          product_id: product.id,
          buyer_id: user.id,
          rating,
          review_text: reviewText.trim()
        });

      if (error) {
        if (error.code === '23505') {
          // unique violation
          showAlert('Notice', 'You have already reviewed this product.');
        } else {
          throw error;
        }
      } else {
        showAlert('Success', 'Your review has been published!');
        navigation.goBack();
      }
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to submit review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>WRITE A REVIEW</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.productName}>{product.title}</Text>
          
          <View style={styles.ratingSection}>
            <Text style={styles.sectionTitle}>Tap to Rate</Text>
            <View style={styles.starsContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity 
                  key={star} 
                  onPress={() => setRating(star)}
                  style={styles.starBtn}
                >
                  <Feather 
                    name="star" 
                    size={40} 
                    color={star <= rating ? "#FFD700" : "#333"} 
                    style={star <= rating ? { fill: "#FFD700" } : {}}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.ratingLabel}>
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Very Good'}
              {rating === 5 && 'Excellent'}
              {rating === 0 && 'Select a rating'}
            </Text>
          </View>

          <View style={styles.inputSection}>
            <Text style={styles.sectionTitle}>Your Review (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="What did you like or dislike? How is the quality?"
              placeholderTextColor="#666"
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              value={reviewText}
              onChangeText={setReviewText}
            />
          </View>

          <TouchableOpacity 
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]} 
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.submitBtnText}>PUBLISH REVIEW</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  content: {
    flex: 1,
    padding: 24,
  },
  productName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 20,
    color: '#FFF',
    marginBottom: 32,
    textAlign: 'center',
  },
  ratingSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  sectionTitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  starBtn: {
    padding: 8,
  },
  ratingLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFD700',
  },
  inputSection: {
    marginBottom: 32,
  },
  textInput: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#222',
  },
  submitBtn: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#000',
    letterSpacing: 2,
  },
});
