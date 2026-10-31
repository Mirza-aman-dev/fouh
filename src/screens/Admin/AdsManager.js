import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { LazyImage } from '../../components/LazyImage';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';

export const AdsManager = () => {
  const navigation = useNavigation();
  const { role } = useAuthStore();
  const { showAlert } = useAlertStore();
  
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);

  useEffect(() => {
    if (role !== 'admin') {
      showAlert('Error', 'Unauthorized Access');
      navigation.goBack();
    }
  }, [role]);

  useFocusEffect(
    useCallback(() => {
      fetchAds();
    }, [])
  );

  const fetchAds = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ads_banners')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAds(data || []);
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to fetch ads.');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9], // Typical banner ratio
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64);
    }
  };

  const uploadImageToStorage = async (uri, base64) => {
    const ext = uri.split('.').pop() || 'jpg';
    const fileName = `ad_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
    
    // Using base64-arraybuffer is much more reliable in React Native for Supabase
    const { error } = await supabase.storage
      .from('ads-banners')
      .upload(fileName, decode(base64), { contentType: `image/${ext}` });
      
    if (error) throw error;
    
    const { data: { publicUrl } } = supabase.storage
      .from('ads-banners')
      .getPublicUrl(fileName);
      
    return publicUrl;
  };

  const handleUploadAd = async () => {
    if (!imageUri || !imageBase64) {
      showAlert('Error', 'Please select an image for the ad banner.');
      return;
    }
    
    setUploading(true);
    try {
      const publicUrl = await uploadImageToStorage(imageUri, imageBase64);
      
      const { error } = await supabase.from('ads_banners').insert({
        image_url: publicUrl,
        title: title || null,
        subtitle: subtitle || null,
        active: true
      });
      
      if (error) throw error;
      
      showAlert('Success', 'Ad banner uploaded successfully!');
      
      // Reset form
      setTitle('');
      setSubtitle('');
      setImageUri(null);
      setImageBase64(null);
      
      fetchAds();
    } catch (e) {
      console.error('Ad Upload Error:', e);
      showAlert('Error', 'Something went wrong. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const deleteAd = (id) => {
    Alert.alert(
      'Delete Ad',
      'Are you sure you want to delete this ad banner?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              setAds(ads.filter(ad => ad.id !== id));
              const { error } = await supabase.from('ads_banners').delete().eq('id', id);
              if (error) throw error;
            } catch (e) {
              console.error(e);
              showAlert('Error', 'Failed to delete ad.');
              fetchAds(); // Revert
            }
          }
        }
      ]
    );
  };

  const renderAdItem = ({ item }) => (
    <View style={styles.adCard}>
      <LazyImage source={{ uri: item.image_url }} style={styles.adImage} />
      <View style={styles.adContent}>
        {item.title && <Text style={styles.adTitle} numberOfLines={1}>{item.title}</Text>}
        {item.subtitle && <Text style={styles.adSubtitle} numberOfLines={1}>{item.subtitle}</Text>}
        {!item.title && !item.subtitle && <Text style={styles.adTitle}>[No Text]</Text>}
      </View>
      <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteAd(item.id)}>
        <Feather name="trash-2" size={20} color="#F44336" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>ADS MANAGEMENT</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={ads}
        keyExtractor={item => item.id}
        renderItem={renderAdItem}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>UPLOAD NEW BANNER</Text>
            
            <TouchableOpacity style={styles.imageSelector} onPress={pickImage}>
              {imageUri ? (
                <LazyImage source={{ uri: imageUri }} style={styles.selectedImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Feather name="image" size={32} color="#444" />
                  <Text style={styles.placeholderText}>Tap to select 16:9 Banner</Text>
                </View>
              )}
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="Title (Optional)"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Subtitle / Tag (Optional)"
              placeholderTextColor="#666"
              value={subtitle}
              onChangeText={setSubtitle}
            />

            <TouchableOpacity 
              style={[styles.uploadBtn, (!imageUri || uploading) && { opacity: 0.5 }]} 
              onPress={handleUploadAd}
              disabled={!imageUri || uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <>
                  <Feather name="upload-cloud" size={20} color="#000" style={{ marginRight: 8 }} />
                  <Text style={styles.uploadBtnText}>Upload Ad</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, { marginTop: 40 }]}>ACTIVE BANNERS</Text>
          </View>
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No banners uploaded yet. App will use dummy slides.</Text>
            </View>
          )
        }
      />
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
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: {
    padding: 4,
    marginLeft: -8,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
  },
  listContainer: {
    padding: 24,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 16,
  },
  uploadSection: {
    marginBottom: 16,
  },
  imageSelector: {
    width: '100%',
    height: 180,
    backgroundColor: '#111',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
    borderStyle: 'dashed',
    marginBottom: 16,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontFamily: 'Outfit_500Medium',
    color: '#666',
    marginTop: 8,
    fontSize: 14,
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    marginBottom: 12,
  },
  uploadBtn: {
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 30,
    marginTop: 8,
  },
  uploadBtnText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 1,
  },
  adCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#222',
  },
  adImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
    opacity: 0.7,
  },
  adContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  adTitle: {
    fontFamily: 'Outfit_700Bold',
    color: '#FFF',
    fontSize: 16,
  },
  adSubtitle: {
    fontFamily: 'Outfit_400Regular',
    color: '#CCC',
    fontSize: 12,
    marginTop: 4,
  },
  deleteBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Outfit_400Regular',
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});
