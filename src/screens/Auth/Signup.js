import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, Dimensions, Keyboard } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { useNavigation } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const SIGNUP_WEBGL_HTML = `<!DOCTYPE html>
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
  // Adjusted FOV for mobile aspect ratios
  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  // Reduced geometry size to prevent clipping
  const geometry = new THREE.TorusGeometry(1.2, 0.35, 32, 100);
  
  const material = new THREE.MeshPhongMaterial({ 
    color: 0x111111, 
    shininess: 120,
    specular: 0x666666
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  // Increased ambient light from 0.5 to 1.2 to reveal the dark geometry
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
  scene.add(ambientLight);

  const silverLight = new THREE.PointLight(0xeeeeee, 2.5);
  silverLight.position.set(5, 5, 5);
  scene.add(silverLight);

  const goldLight = new THREE.PointLight(0xffeeb1, 1.8);
  goldLight.position.set(-5, -5, 2);
  scene.add(goldLight);

  // Pulled camera back from z=5 to z=6.5 to ensure full object is in view
  camera.position.z = 6.5;
  
  // Shifted up slightly to center in the 35% viewport
  mesh.position.y = 1.2;

  function animate() {
    requestAnimationFrame(animate);
    mesh.rotation.x += 0.006;
    mesh.rotation.y += 0.008;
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

export const Signup = () => {
  const navigation = useNavigation();
  const { setUser } = useAuthStore();
  const { showAlert } = useAlertStore();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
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

  const handleSignup = async () => {
    if (!email || !password || !fullName || !dob || !phone) {
      showAlert('Error', 'Please fill in all fields.');
      return;
    }
    
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            dob,
            phone_number: phone
          }
        }
      });
      if (error) throw error;
      
      if (data.user) {
        setUser(data.user, 'buyer');
      }
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const WEBGL_HEIGHT = height * 0.35;

  return (
    <View style={styles.container}>
      {/* Layer 1: Absolute Background WebGL */}
      <View style={styles.webglContainer}>
        <WebView
          source={{ html: SIGNUP_WEBGL_HTML }}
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
              <Text style={styles.subtitle}>Create an account</Text>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor="#666"
              value={fullName}
              onChangeText={setFullName}
            />
            <TextInput
              style={styles.input}
              placeholder="Date of Birth (YYYY-MM-DD)"
              placeholderTextColor="#666"
              value={dob}
              onChangeText={setDob}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor="#666"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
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
              style={styles.button} 
              onPress={handleSignup}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>SIGN UP</Text>
              )}
            </TouchableOpacity>

            <View style={styles.switchContainer}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.switchLink}>Sign In</Text>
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
    minHeight: height * 0.65,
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
  button: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 16,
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