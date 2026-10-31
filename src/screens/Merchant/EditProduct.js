import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, Platform, ActivityIndicator, Switch, FlatList } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';

export const EditProduct = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const product = route.params?.product;

  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(product?.title || '');
  const [description, setDescription] = useState(product?.description || '');
  const [price, setPrice] = useState(product?.price?.toString() || '');
  const [inStock, setInStock] = useState(product ? product.in_stock : true);
  const [images, setImages] = useState(product?.images || []);

  const [hasMeasurements, setHasMeasurements] = useState(product?.has_measurements || false);
  const [sizes, setSizes] = useState(product?.sizes || []);
  const [measurementType, setMeasurementType] = useState(product?.measurement_type || 'Shirt');
  const [allowsCustom, setAllowsCustom] = useState(product?.allows_custom_measurements || false);

  const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const MEASUREMENT_TYPES = ['Shirt', 'Pant', 'Dress', 'Bottoms'];

  const toggleSize = (size) => {
    if (sizes.includes(size)) {
      setSizes(sizes.filter(s => s !== size));
    } else {
      setSizes([...sizes, size]);
    }
  };

  const pickImages = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const newUris = result.assets.map(asset => asset.uri);
      setImages([...images, ...newUris]);
    }
  };

  const removeImage = (indexToRemove) => {
    setImages(images.filter((_, index) => index !== indexToRemove));
  };

  const uploadImage = async (uri) => {
    // If it's already a supabase URL, skip upload
    if (uri.startsWith('http')) return uri;
    
    try {
      const ext = uri.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const response = await fetch(uri);
      const blob = await response.blob();
      
      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(fileName, blob, { contentType: `image/${ext}` });
        
      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName);
        
      return publicUrl;
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  };

  const handleSave = async () => {
    if (!title || !price || images.length === 0) {
      showAlert('Error', 'Please provide a title, price, and at least one image.');
      return;
    }
    
    setLoading(true);
    try {
      // Upload all new images
      const uploadedImageUrls = await Promise.all(images.map(uri => uploadImage(uri)));

      const productData = {
        title,
        description,
        price: parseFloat(price),
        images: uploadedImageUrls,
        merchant_id: user.id,
        in_stock: inStock,
        has_measurements: hasMeasurements,
        sizes: hasMeasurements ? sizes : [],
        measurement_type: hasMeasurements ? measurementType : null,
        allows_custom_measurements: hasMeasurements ? allowsCustom : false,
      };

      if (product) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', product.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('products')
          .insert([productData]);
        if (error) throw error;
      }
      
      showAlert('Success', 'Product saved successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      showAlert('Error', 'Failed to save product: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAwareScrollView 
        contentContainerStyle={{ flexGrow: 1 }}
        enableOnAndroid={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{product ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</Text>
          <TouchableOpacity onPress={handleSave} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>Save</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.scroll}>
          <Text style={styles.label}>PRODUCT IMAGES</Text>
          <View style={styles.imagesWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imagesScroll}>
              {images.map((uri, index) => (
                <View key={index.toString()} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.image} />
                  <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                    <Feather name="x" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addImageBtn} onPress={pickImages}>
                <Feather name="plus" size={24} color="#888" />
                <Text style={styles.addImageText}>Add</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>PRODUCT NAME</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Silk Midnight Dress"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>DESCRIPTION</Text>
            <TextInput
              style={[styles.input, { height: 100 }]}
              placeholder="Describe the product..."
              placeholderTextColor="#666"
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />
            
            <Text style={styles.label}>PRICE (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor="#666"
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
            />

            <View style={styles.stockRow}>
              <View>
                <Text style={styles.stockTitle}>In Stock</Text>
                <Text style={styles.stockSubtitle}>Is this product currently available?</Text>
              </View>
              <Switch
                value={inStock}
                onValueChange={setInStock}
                trackColor={{ false: '#333', true: '#FFF' }}
                thumbColor={inStock ? '#000' : '#888'}
              />
            </View>

            <View style={styles.stockRow}>
              <View style={{ flex: 1, paddingRight: 16 }}>
                <Text style={styles.stockTitle}>Add Measurements</Text>
                <Text style={styles.stockSubtitle}>Enable size selection and custom measurements</Text>
              </View>
              <Switch
                value={hasMeasurements}
                onValueChange={setHasMeasurements}
                trackColor={{ false: '#333', true: '#FFF' }}
                thumbColor={hasMeasurements ? '#000' : '#888'}
              />
            </View>

            {hasMeasurements && (
              <View style={styles.measurementsContainer}>
                <Text style={styles.label}>STANDARD SIZES</Text>
                <View style={styles.sizesGrid}>
                  {STANDARD_SIZES.map(size => (
                    <TouchableOpacity 
                      key={size}
                      style={[styles.sizePill, sizes.includes(size) && styles.sizePillActive]}
                      onPress={() => toggleSize(size)}
                    >
                      <Text style={[styles.sizePillText, sizes.includes(size) && styles.sizePillTextActive]}>{size}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.label, { marginTop: 24 }]}>MEASUREMENT TYPE</Text>
                <View style={styles.sizesGrid}>
                  {MEASUREMENT_TYPES.map(type => (
                    <TouchableOpacity 
                      key={type}
                      style={[styles.typePill, measurementType === type && styles.sizePillActive]}
                      onPress={() => setMeasurementType(type)}
                    >
                      <Text style={[styles.typePillText, measurementType === type && styles.sizePillTextActive]}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={[styles.stockRow, { padding: 0, marginTop: 24, backgroundColor: 'transparent', borderWidth: 0 }]}>
                  <View style={{ flex: 1, paddingRight: 16 }}>
                    <Text style={styles.stockTitle}>Allow Custom Input</Text>
                    <Text style={styles.stockSubtitle}>Let buyers enter exact {measurementType.toLowerCase()} measurements</Text>
                  </View>
                  <Switch
                    value={allowsCustom}
                    onValueChange={setAllowsCustom}
                    trackColor={{ false: '#333', true: '#FFF' }}
                    thumbColor={allowsCustom ? '#000' : '#888'}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </KeyboardAwareScrollView>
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
  headerTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
  },
  backText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#888',
  },
  saveText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
  },
  scroll: {
    padding: 24,
  },
  imagesWrapper: {
    marginBottom: 32,
  },
  imagesScroll: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  imageContainer: {
    width: 120,
    height: 160,
    borderRadius: 12,
    marginRight: 16,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  addImageBtn: {
    width: 120,
    height: 160,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#050505',
  },
  addImageText: {
    fontFamily: 'Outfit_500Medium',
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
  form: {
    flex: 1,
  },
  label: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#888',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    marginBottom: 24,
    fontSize: 16,
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    marginTop: 8,
  },
  stockTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 4,
  },
  stockSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
  },
  measurementsContainer: {
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    padding: 20,
    marginTop: 16,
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
  typePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
  },
  typePillText: {
    fontFamily: 'Outfit_400Regular',
    color: '#888',
    fontSize: 14,
  },
});
