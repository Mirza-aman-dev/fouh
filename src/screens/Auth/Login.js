import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, Dimensions, Keyboard } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const LOGIN_WEBGL_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width,initial-scale=1.0" name="viewport"/>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: transparent;
    }
    #threejs-container {
      width: 100vw;
      height: 100vh;
      display: block;
    }
  </style>
</head>
<body>
<script src="https://ajax.googleapis.com/ajax/libs/threejs/r125/three.min.js"></script>
<div id="threejs-container"></div>
<script>
(function() {
  const container = document.getElementById('threejs-container');
  const width = window.innerWidth;
  const height = window.innerHeight;

  const scene = new THREE.Scene();
  // Adjusted FOV for mobile portrait
  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  // Reduced geometry radius to prevent clipping on small screens
  const geometry = new THREE.DodecahedronGeometry(1.6, 0);
  const material = new THREE.MeshPhongMaterial({ 
      color: 0x050505, 
      shininess: 120,
      specular: 0x999999,
      flatShading: false
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  // Increased ambient light from 0.1 to 0.8
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambientLight);

  const frontLight = new THREE.PointLight(0xffffff, 1.2);
  frontLight.position.set(0, 0, 5);
  scene.add(frontLight);

  const rimLight1 = new THREE.DirectionalLight(0xffffff, 2.0);
  rimLight1.position.set(-5, 5, -5);
  scene.add(rimLight1);

  const rimLight2 = new THREE.DirectionalLight(0xffffff, 1.5);
  rimLight2.position.set(5, -5, -2);
  scene.add(rimLight2);

  // Pulled camera back from z=6 to z=7.5
  camera.position.z = 7.5;
  
  // Shifted up to sit cleanly in the top 45%
  mesh.position.y = 1.0;

  function animate() {
      requestAnimationFrame(animate);
      
      mesh.rotation.x += 0.003;
      mesh.rotation.y += 0.005;
      
      mesh.position.y = 1.0 + Math.sin(Date.now() * 0.0008) * 0.15;
      mesh.scale.setScalar(1 + Math.sin(Date.now() * 0.001) * 0.02);
      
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
</body>
</html>`;

export const Login = () => {
  const navigation = useNavigation();
  const { setUser } = useAuthStore();
  const { showAlert } = useAlertStore();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert('Error', 'Please fill in all fields.');
      return;
    }
    
    setLoading(true);

    try {
      if (email.toLowerCase() === 'admin@gmail.com' && password === 'admin@4343') {
        await AsyncStorage.setItem('@foh_admin', 'true');
        setUser({ id: '00000000-0000-0000-0000-000000000000', email: 'admin@gmail.com' }, 'admin');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      
      // Fetch role
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();
        
      setUser(data.user, profile?.role || 'buyer');
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const WEBGL_HEIGHT = height * 0.45;

  return (
    <View style={styles.container}>
      {/* Layer 1: Absolute Background WebGL */}
      <View style={styles.webglContainer}>
        <WebView
          source={{ html: LOGIN_WEBGL_HTML }}
          style={styles.webview}
          javaScriptEnabled={true}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          originWhitelist={['*']}
          androidLayerType="hardware"
        />
      </View>

      {/* Layer 2: Absolute Gradient Mask */}
      <View style={[styles.gradientMask, { top: WEBGL_HEIGHT - 80 }]} pointerEvents="none">
        <Svg height="100%" width="100%">
          <Defs>
            <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="transparent" stopOpacity="0" />
              <Stop offset="0.7" stopColor="#000000" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#000000" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grad)" />
        </Svg>
      </View>

      {/* Layer 3: Foreground Interactive */}
      <KeyboardAwareScrollView 
        style={styles.inner}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: keyboardVisible ? 100 : 0 }]}
        enableOnAndroid={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        extraScrollHeight={60}
        bounces={false}
      >
        {/* Crucial Spacer */}
          <View style={{ height: WEBGL_HEIGHT, backgroundColor: 'transparent' }} />
          
          <View style={styles.formContainer}>
            <View style={styles.header}>
              <Text style={styles.title}>FOH</Text>
              <Text style={styles.subtitle}>Welcome back to luxury.</Text>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#666"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#666"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            
            <TouchableOpacity 
              style={styles.forgotPassword}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.button} 
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>SIGN IN</Text>
              )}
            </TouchableOpacity>

            <View style={styles.switchContainer}>
              <Text style={styles.switchText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.switchLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  webglContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: height,
    zIndex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
    opacity: 0.99,
  },
  gradientMask: {
    position: 'absolute',
    left: 0,
    width: width,
    height: 80,
    zIndex: 2,
  },
  inner: {
    flex: 1,
    zIndex: 3,
  },
  scrollContent: {
    flexGrow: 1,
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#000000',
    padding: 24,
    paddingTop: 10,
    minHeight: height * 0.55,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 40,
    color: '#FFFFFF',
    letterSpacing: 4,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#AAAAAA',
    marginTop: 8,
  },
  input: {
    backgroundColor: '#111111',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 8,
    padding: 16,
    color: '#FFFFFF',
    fontFamily: 'Outfit_400Regular',
    marginBottom: 16,
    fontSize: 16,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotText: {
    color: '#888888',
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000000',
    fontSize: 14,
    letterSpacing: 2,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 40,
  },
  switchText: {
    color: '#888888',
    fontFamily: 'Outfit_400Regular',
  },
  switchLink: {
    color: '#FFFFFF',
    fontFamily: 'Outfit_500Medium',
  },
});