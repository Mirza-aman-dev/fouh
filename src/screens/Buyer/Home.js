import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Animated, useWindowDimensions, ScrollView, Modal, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { Feather } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { LazyImage } from '../../components/LazyImage';
import { Skeleton } from '../../components/Skeleton';
import { WebView } from 'react-native-webview';

const SHOPPING_BAG_WEBGL_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width,initial-scale=1.0" name="viewport"/>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent;
    }
</style>
</head>
<body>
<div style="display:block; width:100%; height:100%;">
<script src="https://ajax.googleapis.com/ajax/libs/threejs/r125/three.min.js"></script>
<div id="threejs-container" style="width:100%;height:100%"></div>
<script>
(function() {
  const container = document.getElementById('threejs-container');
  const width = window.innerWidth;
  const height = window.innerHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.z = 6;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Luxury Shopping Bag Group
  const shoppingBag = new THREE.Group();

  // Materials
  const bagMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.15,
    metalness: 0.8
  });

  // Bag Body
  const bodyGeometry = new THREE.BoxGeometry(1.2, 1.5, 0.6);
  const body = new THREE.Mesh(bodyGeometry, bagMaterial);
  shoppingBag.add(body);

  // Bag Handles
  const handleGeometry = new THREE.TorusGeometry(0.4, 0.05, 16, 50, Math.PI);
  const handle1 = new THREE.Mesh(handleGeometry, bagMaterial);
  handle1.position.set(0, 0.75, 0.1);
  handle1.rotation.x = Math.PI;
  shoppingBag.add(handle1);

  const handle2 = new THREE.Mesh(handleGeometry, bagMaterial);
  handle2.position.set(0, 0.75, -0.1);
  handle2.rotation.x = Math.PI;
  shoppingBag.add(handle2);

  scene.add(shoppingBag);

  // Cinematic Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const mainLight = new THREE.DirectionalLight(0xffffff, 2.0);
  mainLight.position.set(5, 10, 5);
  scene.add(mainLight);

  const rimLight = new THREE.PointLight(0x00E676, 3.0);
  rimLight.position.set(-5, -5, 2);
  scene.add(rimLight);

  // Animation Loop
  function animate() {
    requestAnimationFrame(animate);
    const time = Date.now();
    shoppingBag.position.y = Math.sin(time * 0.002) * 0.1;
    shoppingBag.rotation.y += 0.005;
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  animate();
})();
</script>
</div>
</body>
</html>
`;

const FALLBACK_HERO_SLIDES = [
  {
    id: '1',
    title: 'Precision Optics',
    tag: 'NEW ARRIVAL',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: '2',
    title: 'Titanium Chronograph',
    tag: 'LIMITED EDITION',
    image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  }
];

export const Home = () => {
  const { width } = useWindowDimensions();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const insets = useSafeAreaInsets();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [ads, setAds] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { favorites, toggleFavorite } = useFavoritesStore();
  const slideAnim = useRef(new Animated.Value(width)).current;
  
  const scrollY = useRef(new Animated.Value(0)).current;
  const slideRef = useRef(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const openNotifications = () => {
    setShowNotifications(true);
    fetchNotifications();
  };

  const startEntranceAnimation = () => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeNotifications = () => {
    Animated.timing(slideAnim, {
      toValue: width,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowNotifications(false);
    });
  };

  const fetchNotifications = async () => {
    setLoadingNotifications(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });
      
      if (data) {
        setNotifications(data);
      }
    } catch (e) {
      console.log('Error fetching notifications:', e);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const address = user?.user_metadata?.address || 'SELECT LOCATION';
  
  const activeSlides = ads.length > 0 ? ads : FALLBACK_HERO_SLIDES;

  useEffect(() => {
    const interval = setInterval(() => {
      let nextIndex = currentSlideIndex + 1;
      if (nextIndex >= activeSlides.length) {
        nextIndex = 0;
      }
      slideRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentSlideIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [currentSlideIndex, activeSlides.length]);

  useFocusEffect(
    useCallback(() => {
      fetchProducts();
      fetchAds();
    }, [])
  );

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('in_stock', true)
        .order('created_at', { ascending: false })
        .limit(10);
        
      if (error) throw error;
      setProducts(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAds = async () => {
    try {
      const { data, error } = await supabase
        .from('ads_banners')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false });
        
      if (!error && data && data.length > 0) {
        setAds(data.map(ad => ({
          id: ad.id,
          title: ad.title || '',
          tag: ad.subtitle || '',
          image: ad.image_url
        })));
      } else {
        setAds([]);
      }
    } catch (e) {
      console.log('Ads fetch error', e);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    await fetchAds();
    setRefreshing(false);
  }, []);

  const addToCart = async (product) => {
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
        showAlert('Success', `${product.title} added to cart!`);
      }
    } catch (e) {
      console.error(e);
      showAlert('Error', 'Failed to add to cart.');
    }
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [1, 0.85],
    extrapolate: 'clamp'
  });

  const BentoGradient = () => (
    <View style={styles.bentoGradient} pointerEvents="none">
      <Svg height="100%" width="100%">
        <Defs>
          <LinearGradient id="bento-grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="transparent" stopOpacity="0" />
            <Stop offset="0.5" stopColor="rgba(17,17,17,0.8)" stopOpacity="1" />
            <Stop offset="1" stopColor="#111111" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bento-grad)" />
      </Svg>
    </View>
  );

  const renderCardContent = (item, isLarge) => (
    <>
      <LazyImage source={{ uri: item.images?.[0] }} style={StyleSheet.absoluteFillObject} />
      <BentoGradient />
      <TouchableOpacity 
        style={styles.favoriteBtn} 
        activeOpacity={0.7}
        onPress={() => toggleFavorite(item.id)}
      >
        <Feather 
          name="heart" 
          size={16} 
          color={favorites.includes(item.id) ? "#FF4444" : "#FFF"} 
          style={favorites.includes(item.id) ? { fill: "#FF4444" } : {}}
        />
      </TouchableOpacity>
      
      <View style={styles.bentoContent}>
        <View style={styles.bentoInfoRow}>
          <View style={styles.bentoTextCol}>
            <Text style={[styles.bentoTitle, isLarge && styles.bentoTitleLarge]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 2}}>
              <Text style={styles.bentoSubtitle} numberOfLines={1}>
                {item.category ? item.category.toUpperCase() : 'LUXE ITEM'}
              </Text>
              {item.total_reviews > 0 && (
                <View style={{flexDirection: 'row', alignItems: 'center', marginLeft: 8}}>
                  <Feather name="star" size={10} color="#FFD700" style={{ fill: "#FFD700" }} />
                  <Text style={{color: '#FFF', fontSize: 10, marginLeft: 4, fontFamily: 'Outfit_500Medium'}}>
                    {item.average_rating} ({item.total_reviews})
                  </Text>
                </View>
              )}
            </View>
          </View>
          <Text style={[styles.bentoPrice, isLarge && styles.bentoPriceLarge]}>
            ₹{item.price}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.cartBtnFullWidth} 
          onPress={() => addToCart(item)}
          activeOpacity={0.8}
        >
          <Text style={styles.cartBtnText}>ADD TO BAG</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderCuratedList = () => {
    if (loading) {
      return (
        <View style={styles.listContainer}>
          <Skeleton style={styles.bentoCardSkeleton} borderRadius={16} />
          <Skeleton style={styles.bentoCardSkeleton} borderRadius={16} />
        </View>
      );
    }
    if (products.length === 0) return <Text style={styles.emptyText}>No curated items available.</Text>;

    return (
      <View style={styles.listContainer}>
        {products.map((item, index) => (
          <TouchableOpacity 
            key={item.id}
            style={styles.bentoCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('ProductDetails', { product: item })}
          >
            {renderCardContent(item, index === 0)}
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Layer 1: WebGL Background */}
      <View style={styles.backgroundLayer}>
        <WebView
          source={{ html: SHOPPING_BAG_WEBGL_HTML }}
          style={styles.webview}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          pointerEvents="none"
        />
        <View style={styles.webglOverlay} pointerEvents="none" />
      </View>

      {/* Layer 2: Foreground Content */}
      <SafeAreaView style={styles.foregroundLayer} edges={['top']}>
        {/* Top Floating Header */}
        <Animated.View style={[styles.appBar, { opacity: headerOpacity }]}>
          <View style={styles.headerLeft}>
            <Feather name="map-pin" size={16} color="#888" />
            <TouchableOpacity 
              style={styles.locationContainer}
              onPress={() => navigation.navigate('AccountSettings')}
              activeOpacity={0.7}
            >
              <Text style={styles.locationLabel}>DELIVER TO</Text>
              <Text style={styles.locationValue} numberOfLines={1}>
                {address.length > 5 ? address.substring(0, 5) + '..' : address}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.absoluteCenter} pointerEvents="none">
            <Text style={styles.logoText}>FOH</Text>
          </View>

          <TouchableOpacity style={styles.bellButton} onPress={openNotifications}>
            <Feather name="bell" size={18} color="#FFF" />
          </TouchableOpacity>
        </Animated.View>

        <Animated.ScrollView
          contentContainerStyle={styles.scrollContent}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" colors={['#FFF']} />
          }
        >
          {/* Hero Carousel */}
          <View style={styles.heroSection}>
            <FlatList
              ref={slideRef}
              data={activeSlides}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <View style={[styles.heroSlide, { width: width - 40 }]}>
                  <LazyImage source={{ uri: item.image }} style={styles.heroImage} />
                  
                  {(!!item.title || !!item.tag) && (
                    <>
                      <View style={StyleSheet.absoluteFill} pointerEvents="none">
                        <Svg height="100%" width="100%">
                          <Defs>
                            <LinearGradient id={`hero-grad-${item.id}`} x1="0" y1="0" x2="0" y2="1">
                              <Stop offset="0" stopColor="#000" stopOpacity="0" />
                              <Stop offset="0.3" stopColor="#000" stopOpacity="0" />
                              <Stop offset="1" stopColor="#000" stopOpacity="0.85" />
                            </LinearGradient>
                          </Defs>
                          <Rect width="100%" height="100%" fill={`url(#hero-grad-${item.id})`} />
                        </Svg>
                      </View>
                      
                      <View style={styles.heroContent}>
                        {!!item.title && <Text style={styles.heroTitle}>{item.title}</Text>}
                        {!!item.tag && <Text style={styles.heroTag}>{item.tag}</Text>}
                        <TouchableOpacity style={styles.shopBtn} onPress={() => navigation.navigate('ExploreTab')}>
                          <Text style={styles.shopBtnText}>Discover More</Text>
                          <Feather name="chevron-right" size={14} color="#FFF" style={{marginLeft: 4}} />
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </View>
              )}
              onMomentumScrollEnd={(e) => {
                const newIndex = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
                setCurrentSlideIndex(newIndex);
              }}
            />
          </View>

          {/* Bento Categories 2x2 */}
          <View style={styles.categoriesGrid}>
            <TouchableOpacity style={[styles.catBox, styles.catBoxBlue]} onPress={() => navigation.navigate('ExploreTab')}>
              <Text style={styles.catText}>TECH</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.catBox} onPress={() => navigation.navigate('ExploreTab')}>
              <Text style={styles.catText}>FASHION</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.catBox} onPress={() => navigation.navigate('ExploreTab')}>
              <Text style={styles.catText}>LIVING</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.catBox, styles.catBoxGold]} onPress={() => navigation.navigate('ExploreTab')}>
              <Text style={[styles.catText, { color: '#FFD700' }]}>LUXE</Text>
            </TouchableOpacity>
          </View>

          {/* Curated Section */}
          <View style={styles.curatedSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Curated For You</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ExploreTab')}>
                <Text style={styles.viewAllText}>VIEW ALL</Text>
              </TouchableOpacity>
            </View>
            {renderCuratedList()}
          </View>

        </Animated.ScrollView>
      </SafeAreaView>

      {/* Notifications Slider */}
      <Modal 
        visible={showNotifications} 
        transparent={true} 
        animationType="none"
        onShow={startEntranceAnimation}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalDismissArea} onPress={closeNotifications} activeOpacity={1} />
          <Animated.View style={[styles.sliderContainer, { transform: [{ translateX: slideAnim }] }]}>
            <View style={[styles.sliderSafeArea, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
              <View style={styles.sliderHeader}>
                <Text style={styles.sliderTitle}>Notifications</Text>
                <TouchableOpacity style={styles.closeButton} onPress={closeNotifications}>
                  <Feather name="x" size={20} color="#FFF" />
                </TouchableOpacity>
              </View>
              
              {loadingNotifications ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#FFF" size="large" />
                </View>
              ) : notifications.length > 0 ? (
                <FlatList
                  data={notifications}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.notificationList}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <View style={styles.notificationItem}>
                      <View style={styles.notificationIconBox}>
                        <Feather name="bell" size={16} color="#FFF" />
                      </View>
                      <View style={styles.notificationContent}>
                        <Text style={styles.notificationTitle}>{item.title}</Text>
                        <Text style={styles.notificationMessage}>{item.message}</Text>
                        <Text style={styles.notificationTime}>
                          {new Date(item.created_at).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                  )}
                />
              ) : (
                <View style={styles.noDataContainer}>
                  <Feather name="bell-off" size={32} color="#666" style={{marginBottom: 16}}/>
                  <Text style={styles.noDataTitle}>All Caught Up!</Text>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webglOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)', 
  },
  foregroundLayer: {
    flex: 1,
    zIndex: 1,
  },
  appBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(10,10,10,0.85)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationContainer: {
    marginLeft: 8,
  },
  locationLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: '#888',
    letterSpacing: 1,
  },
  locationValue: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    color: '#FFF',
  },
  absoluteCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 4,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 100, // Room for bottom nav
  },
  heroSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  heroSlide: {
    height: 220,
    borderRadius: 24,
    backgroundColor: '#111',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#FFF',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 10,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    zIndex: 10,
  },
  heroTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
    color: '#FFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroTag: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#CCC',
    marginBottom: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  shopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.3)',
    alignSelf: 'flex-start',
    paddingBottom: 2,
  },
  shopBtnText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#FFF',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 32,
  },
  catBox: {
    width: '48%',
    height: 80,
    borderRadius: 16,
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  catBoxBlue: {
    shadowColor: '#0066FF',
    shadowOpacity: 0.2,
    shadowRadius: 15,
  },
  catBoxGold: {
    shadowColor: '#FFD700',
    shadowOpacity: 0.15,
    shadowRadius: 15,
  },
  catText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#FFF',
    letterSpacing: 2,
  },
  curatedSection: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: -0.5,
  },
  viewAllText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#888',
    letterSpacing: 1,
  },
  listContainer: {
    gap: 16,
  },
  bentoCardSkeleton: {
    height: 320,
    backgroundColor: '#111',
  },
  bentoCard: {
    height: 320,
    borderRadius: 16,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    position: 'relative',
  },
  favoriteBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bentoGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  bentoContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  bentoInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  bentoTextCol: {
    flex: 1,
    marginRight: 16,
  },
  bentoTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 18,
    color: '#FFF',
  },
  bentoTitleLarge: {
    fontSize: 20,
  },
  bentoSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  bentoPrice: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 22,
    color: '#FFF',
  },
  bentoPriceLarge: {
    fontSize: 24,
  },
  cartBtnFullWidth: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cartBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#FFF',
    letterSpacing: 2,
  },
  // Modal Styles
  modalOverlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalDismissArea: { flex: 1 },
  sliderContainer: { width: '85%', backgroundColor: '#0A0A0A', borderLeftWidth: 1, borderLeftColor: '#1A1A1A' },
  sliderSafeArea: { flex: 1 },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#1A1A1A' },
  sliderTitle: { fontFamily: 'Outfit_700Bold', fontSize: 22, color: '#FFF' },
  closeButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center' },
  notificationList: { padding: 24 },
  notificationItem: { flexDirection: 'row', marginBottom: 24 },
  notificationIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  notificationContent: { flex: 1 },
  notificationTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, color: '#FFF', marginBottom: 4 },
  notificationMessage: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: '#888', marginBottom: 8 },
  notificationTime: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: '#555' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noDataContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noDataTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, color: '#FFF' }
});
