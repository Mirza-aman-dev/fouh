import React, { useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Animated } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'DISCOVER',
    subtitle: 'Curated luxury at your fingertips.',
  },
  {
    id: '2',
    title: 'ELEVATE',
    subtitle: 'Sophisticated tech for the modern era.',
  },
  {
    id: '3',
    title: 'EXPERIENCE',
    subtitle: 'Architectural precision in every detail.',
  }
];

const WEBGL_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100vw; height: 100vh; overflow: hidden; background: transparent; margin: 0; padding: 0; }
    #shader-bg { position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 1; display: block; }
    #scene-3d { position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 2; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    canvas { display: block; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
  <canvas id="shader-bg"></canvas>
  <div id="scene-3d"></div>

  <script>
    var scrollProgress = 0;
    function handleMsg(e) {
      try {
        var parsed = parseFloat(e.data);
        if (!isNaN(parsed)) scrollProgress = parsed;
      } catch(x) {}
    }
    document.addEventListener('message', handleMsg);
    window.addEventListener('message', handleMsg);

    (function initShader() {
      var c = document.getElementById('shader-bg');
      function resize() {
        c.width = window.innerWidth || ${width};
        c.height = window.innerHeight || ${height};
      }
      resize();
      window.addEventListener('resize', resize);

      var gl = c.getContext('webgl');
      if (!gl) return;

      var vs = 'attribute vec4 aVertexPosition;varying vec2 v_texCoord;void main(){gl_Position=aVertexPosition;v_texCoord=aVertexPosition.xy*0.5+0.5;}';
      var fs = 'precision highp float;uniform float u_time;uniform float u_scroll;uniform vec2 u_resolution;varying vec2 v_texCoord;void main(){vec2 uv=v_texCoord;float t=u_time*0.5+u_scroll*3.1415;float noise=sin(uv.x*6.0+t)*cos(uv.y*6.0+t)*0.08;vec3 color=vec3(0.0,0.0,0.0);float sheen=smoothstep(0.35,0.65,uv.y+noise);color+=vec3(0.04,0.04,0.04)*sheen;float vignette=1.0-smoothstep(0.4,1.4,length(uv-vec2(0.5,0.4)));color*=vignette;gl_FragColor=vec4(color,0.7);}';

      function ls(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      }

      var prog = gl.createProgram();
      gl.attachShader(prog, ls(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, ls(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1,1,-1,1,1,-1,-1,-1]), gl.STATIC_DRAW);

      var pos = gl.getAttribLocation(prog, 'aVertexPosition');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

      var uT = gl.getUniformLocation(prog, 'u_time');
      var uS = gl.getUniformLocation(prog, 'u_scroll');
      var uR = gl.getUniformLocation(prog, 'u_resolution');
      var startTime = Date.now();

      function draw() {
        gl.viewport(0, 0, c.width, c.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(pos);

        if (uT) gl.uniform1f(uT, (Date.now() - startTime) * 0.001);
        if (uS) gl.uniform1f(uS, scrollProgress);
        if (uR) gl.uniform2f(uR, c.width, c.height);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        requestAnimationFrame(draw);
      }
      draw();
    })();

    (function init3D() {
      var container = document.getElementById('scene-3d');
      var w = window.innerWidth || ${width};
      var h = window.innerHeight || ${height}; 

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
      camera.position.z = 4.8;

      var renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      container.appendChild(renderer.domElement);

      var geometry = new THREE.TorusKnotGeometry(1.2, 0.38, 150, 36, 2, 3);
      var material = new THREE.MeshStandardMaterial({
        color: 0xEAEAEA,
        roughness: 0.18,
        metalness: 0.85,
        transparent: true,
        opacity: 0.98
      });
      var mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = 0.6; 
      scene.add(mesh);

      var ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
      scene.add(ambientLight);

      var mainLight = new THREE.DirectionalLight(0xffffff, 2.2);
      mainLight.position.set(5, 8, 5);
      scene.add(mainLight);

      var rimLight = new THREE.PointLight(0xffffff, 3.5, 20);
      rimLight.position.set(-5, -4, 3);
      scene.add(rimLight);

      var colSilver = new THREE.Color(0xEAEAEA);
      var colGold = new THREE.Color(0xD4AF37);
      var colTitanium = new THREE.Color(0x8B8C91);

      function animate() {
        requestAnimationFrame(animate);
        var p = scrollProgress * 2.0; 
        if (p <= 1.0) {
          material.color.lerpColors(colSilver, colGold, p);
        } else {
          material.color.lerpColors(colGold, colTitanium, p - 1.0);
        }
        material.roughness = 0.18 + Math.sin(scrollProgress * Math.PI) * 0.1;

        var targetRotY = scrollProgress * Math.PI * 2;
        mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.08 + 0.003;
        mesh.rotation.x = Math.sin(Date.now() * 0.001) * 0.2 + (scrollProgress * 0.5);
        mesh.position.y = 0.6 + Math.sin(Date.now() * 0.0015) * 0.12;
        renderer.render(scene, camera);
      }
      animate();

      window.addEventListener('resize', function() {
        var nw = window.innerWidth || ${width};
        var nh = window.innerHeight || ${height};
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });
    })();
  </script>
</body>
</html>`;

export const Onboarding = () => {
  const { setFirstLaunch } = useAuthStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const webViewRef = useRef(null);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems && viewableItems[0]) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      setFirstLaunch(false);
    }
  };

  const handleSkip = () => {
    setFirstLaunch(false);
  };

  const onScroll = useCallback((event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const progress = offsetX / (width * (SLIDES.length - 1));
    if (webViewRef.current) {
      webViewRef.current.postMessage(String(Math.max(0, Math.min(1, progress))));
    }
  }, []);

  const renderItem = () => {
    return <View style={styles.slide} />;
  };

  // --- DYNAMIC BLENDING INTERPOLATIONS (Shades of Black) ---

  // Main Container Background Color (Pure Black -> Obsidian -> Matte Charcoal)
  const containerBg = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: ['#000000', '#080808', '#111111'], 
  });

  // Cross-fading Opacities for the Shadow Gradients
  const shadowOpacity1 = scrollX.interpolate({
    inputRange: [0, width],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const shadowOpacity2 = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: [0, 1, 0],
    extrapolate: 'clamp',
  });
  const shadowOpacity3 = scrollX.interpolate({
    inputRange: [width, width * 2],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // Button Morphing Interpolations
  const buttonWidth = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: [56, 56, 190],
    extrapolate: 'clamp',
  });
  const buttonRadius = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: [28, 28, 30],
    extrapolate: 'clamp',
  });
  const buttonBg = scrollX.interpolate({
    inputRange: [0, width, width * 1.9, width * 2],
    outputRange: ['#141414', '#1C1C1C', '#FFFFFF', '#FFFFFF'], 
    extrapolate: 'clamp',
  });
  const buttonBorder = scrollX.interpolate({
    inputRange: [0, width, width * 1.9, width * 2],
    outputRange: ['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.25)', 'rgba(255,255,255,1)', 'transparent'],
    extrapolate: 'clamp',
  });

  const iconOpacity = scrollX.interpolate({
    inputRange: [0, width * 1.5, width * 1.8],
    outputRange: [1, 0.4, 0],
    extrapolate: 'clamp',
  });
  const textOpacity = scrollX.interpolate({
    inputRange: [width * 1.5, width * 1.9, width * 2],
    outputRange: [0, 0.5, 1],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor: containerBg }]}>
      {/* Interactive 3D WebGL Background Layer */}
      <View style={styles.webglContainer} pointerEvents="none">
        <WebView
          ref={webViewRef}
          source={{ html: WEBGL_HTML }}
          style={styles.webview}
          containerStyle={styles.webviewContainer}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          androidLayerType="hardware"
          androidHardwareAccelerationDisabled={false}
          scalesPageToFit={false}
        />
      </View>

      {/* Swipeable FlatList Gesture Layer */}
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { 
            useNativeDriver: false,
            listener: onScroll,
          }
        )}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        keyExtractor={(item) => item.id}
        style={styles.gestureFlatList}
      />
      
      {/* Top Right Skip Button */}
      {currentIndex < SLIDES.length - 1 && (
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      )}

      {/* --- DYNAMIC SHADOW BLENDING (Cross-fading 3 SVG Gradients) --- */}
      
      {/* Slide 1 Shadow (Pure Black) */}
      <Animated.View style={[styles.bottomGradient, { opacity: shadowOpacity1 }]} pointerEvents="none">
        <Svg height="100%" width="100%">
          <Defs>
            <LinearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="transparent" stopOpacity="0" />
              <Stop offset="0.45" stopColor="rgba(0,0,0,0.9)" stopOpacity="1" />
              <Stop offset="1" stopColor="#000000" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grad1)" />
        </Svg>
      </Animated.View>

      {/* Slide 2 Shadow (Obsidian) */}
      <Animated.View style={[styles.bottomGradient, { opacity: shadowOpacity2 }]} pointerEvents="none">
        <Svg height="100%" width="100%">
          <Defs>
            <LinearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="transparent" stopOpacity="0" />
              <Stop offset="0.45" stopColor="rgba(8,8,8,0.95)" stopOpacity="1" />
              <Stop offset="1" stopColor="#080808" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grad2)" />
        </Svg>
      </Animated.View>

      {/* Slide 3 Shadow (Matte Charcoal) */}
      <Animated.View style={[styles.bottomGradient, { opacity: shadowOpacity3 }]} pointerEvents="none">
        <Svg height="100%" width="100%">
          <Defs>
            <LinearGradient id="grad3" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="transparent" stopOpacity="0" />
              <Stop offset="0.45" stopColor="rgba(17,17,17,0.95)" stopOpacity="1" />
              <Stop offset="1" stopColor="#111111" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grad3)" />
        </Svg>
      </Animated.View>

      {/* Dynamic Animated Text Content */}
      <View style={styles.textContentArea} pointerEvents="none">
        {SLIDES.map((slide, index) => {
          const opacity = scrollX.interpolate({
            inputRange: [
              (index - 0.5) * width, 
              index * width, 
              (index + 0.5) * width
            ],
            outputRange: [0, 1, 0],
            extrapolate: 'clamp',
          });
          const translateY = scrollX.interpolate({
            inputRange: [
              (index - 0.5) * width, 
              index * width, 
              (index + 0.5) * width
            ],
            outputRange: [20, 0, -20],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View 
              key={slide.id} 
              style={[styles.absoluteTextContainer, { opacity, transform: [{ translateY }] }]}
            >
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.subtitle}>{slide.subtitle}</Text>
            </Animated.View>
          );
        })}
      </View>

      {/* Footer Navigation Controls */}
      <View style={styles.footer}>
        <View style={styles.pagination}>
          {SLIDES.map((_, index) => {
            const dotWidth = scrollX.interpolate({
              inputRange: [(index - 1) * width, index * width, (index + 1) * width],
              outputRange: [8, 26, 8],
              extrapolate: 'clamp',
            });
            const dotColor = scrollX.interpolate({
              inputRange: [(index - 1) * width, index * width, (index + 1) * width],
              outputRange: ['rgba(255,255,255,0.2)', '#FFFFFF', 'rgba(255,255,255,0.2)'],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  { width: dotWidth, backgroundColor: dotColor }
                ]}
              />
            );
          })}
        </View>

        {/* Morphing Dynamic Button */}
        <TouchableOpacity onPress={handleNext} activeOpacity={0.85}>
          <Animated.View style={[
            styles.fabButton,
            {
              width: buttonWidth,
              borderRadius: buttonRadius,
              backgroundColor: buttonBg,
              borderColor: buttonBorder,
            }
          ]}>
            <Animated.View style={[styles.fabIconContainer, { opacity: iconOpacity }]}>
              <Feather name="chevron-right" size={22} color="#FFF" />
            </Animated.View>
            <Animated.View style={[styles.fabTextContainer, { opacity: textOpacity }]}>
              <Text style={styles.fabText}>ENTER FOH</Text>
            </Animated.View>
          </Animated.View>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webglContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width,
    height,
    zIndex: 1,
    elevation: 1,
  },
  webviewContainer: {
    backgroundColor: 'transparent',
  },
  webview: {
    width,
    height,
    backgroundColor: 'transparent',
  },
  gestureFlatList: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    elevation: 5,
  },
  slide: {
    width,
    height,
    backgroundColor: 'transparent',
  },
  skipBtn: {
    position: 'absolute',
    top: 56,
    right: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    zIndex: 20,
    elevation: 20,
  },
  skipText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    color: '#D1D1D1',
    letterSpacing: 0.5,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.45,
    zIndex: 8,
    elevation: 8,
  },
  textContentArea: {
    position: 'absolute',
    bottom: height * 0.16,
    left: 0,
    right: 0,
    height: 120,
    justifyContent: 'center',
    paddingHorizontal: 32,
    zIndex: 12,
    elevation: 12,
  },
  absoluteTextContainer: {
    position: 'absolute',
    left: 32,
    right: 32,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 44,
    lineHeight: 48,
    color: '#FFFFFF',
    letterSpacing: -1,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    lineHeight: 24,
    color: '#A0A0A0',
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    left: 32,
    right: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
    elevation: 20,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    height: 7,
    borderRadius: 4,
    marginRight: 8,
  },
  fabButton: {
    height: 56,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  fabIconContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabTextContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  fabText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000000',
    fontSize: 13,
    letterSpacing: 2,
  },
});