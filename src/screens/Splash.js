import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, Easing } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { useAuthStore } from '../store/useAuthStore';
import { supabase } from '../lib/supabase';

const { width, height } = Dimensions.get('window');

const SHADER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width,initial-scale=1.0,user-scalable=no" name="viewport"/>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      background: #000000;
      overflow: hidden;
      width: 100vw;
      height: 100vh;
    }
    #shader-canvas {
      display: block;
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
    }
  </style>
</head>
<body>
<canvas id="shader-canvas"></canvas>
<script>
(function() {
  const canvas = document.getElementById('shader-canvas');

  function syncSize() {
    const w = canvas.clientWidth  || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width  = w;
      canvas.height = h;
    }
  }
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncSize).observe(canvas);
  }
  syncSize();

  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return;
  const vs = \`attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
  v_texCoord = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}\`;
  const fs = \`precision highp float;
uniform float u_time;
uniform vec2 u_resolution;
varying vec2 v_texCoord;

void main() {
    vec2 uv = v_texCoord;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 p = (uv - 0.5);
    p.x *= aspect;
    
    float dist = length(p);
    float time = mod(u_time, 6.0); 
    vec3 color = vec3(0.0);
    
    float dotProgress = smoothstep(0.0, 1.0, time / 1.5);
    float squircleSize = 0.15 * dotProgress;
    
    float n = mix(2.0, 4.0, smoothstep(0.5, 1.5, time));
    float d_sq = pow(pow(abs(p.x), n) + pow(abs(p.y), n), 1.0/n);
    
    float outline = smoothstep(squircleSize, squircleSize - 0.002, d_sq) - 
                  smoothstep(squircleSize - 0.002, squircleSize - 0.004, d_sq);
    
    if (time < 1.5) {
        color += vec3(outline);
    }
    
    float revealProgress = smoothstep(1.5, 2.5, time);
    
    if (time >= 1.5 && time < 4.0) {
        color += vec3(outline);
        float liquid = sin(p.x * 20.0 + u_time * 2.0) * cos(p.y * 20.0 + u_time * 2.0) * 0.02;
        color += vec3(0.1, 0.1, 0.1) * smoothstep(squircleSize, squircleSize - 0.02, d_sq + liquid) * revealProgress;
    }
    
    float expandProgress = smoothstep(3.5, 5.0, time);
    if (time >= 3.5) {
        float expandRadius = expandProgress * 2.5;
        float mask = smoothstep(expandRadius, expandRadius - 0.1, dist);
        
        vec3 metallic = vec3(0.9, 0.9, 0.95) + 0.1 * sin(dist * 10.0 - u_time * 5.0);
        color = mix(color, metallic, mask * (1.0 - smoothstep(5.0, 6.0, time)));
        
        float dissolve = smoothstep(5.0, 6.0, time);
        color *= (1.0 - dissolve);
    }
    
    gl_FragColor = vec4(color, 1.0);
}\`;
  function cs(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, cs(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, cs(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes = gl.getUniformLocation(prog, 'u_resolution');

  function render(t) {
    if (typeof ResizeObserver === 'undefined') syncSize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    
    if (uTime) gl.uniform1f(uTime, t * 0.0023);
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(render);
  }
  render(0);
})();
</script>
</body>
</html>`;

export const Splash = () => {
  const { setLoading, setUser, setFirstLaunch } = useAuthStore();

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textScale = useRef(new Animated.Value(0.92)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const textRevealDelay = 650;

    Animated.parallel([
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 700,
        delay: textRevealDelay,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
      }),
      Animated.timing(textScale, {
        toValue: 1,
        duration: 800,
        delay: textRevealDelay,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 600,
        delay: textRevealDelay + 200,
        useNativeDriver: true,
      }),
    ]).start();

    const animationPromise = new Promise(resolve => setTimeout(resolve, 2800));

    const checkSession = async () => {
      try {
        const isAdmin = await AsyncStorage.getItem('@foh_admin');
        if (isAdmin === 'true') {
          setUser({ id: '00000000-0000-0000-0000-000000000000', email: 'admin@gmail.com' }, 'admin');
          setFirstLaunch(false);
          await animationPromise;
          setLoading(false);
          return;
        }

        const [authResponse] = await Promise.all([
          supabase.auth.getSession(),
          animationPromise 
        ]);

        const { data: { session } } = authResponse;
        
        if (session) {
          const { data } = await supabase
            .from('users')
            .select('role')
            .eq('id', session.user.id)
            .single();
            
          setUser(session.user, data?.role || 'buyer');
          setFirstLaunch(false);
        }
      } catch (e) {
        console.error('Session Check Error:', e);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  return (
    <View style={styles.container}>
      {/* Background WebGL Shader */}
      <View style={styles.shaderContainer} pointerEvents="none">
        <WebView
          source={{ html: SHADER_HTML }}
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

      {/* Explicitly sized and positioned Text Overlay to guarantee centering */}
      <View style={styles.textOverlay} pointerEvents="none">
        <Animated.View
          style={{
            opacity: textOpacity,
            transform: [{ scale: textScale }],
            alignItems: 'center',
          }}
        >
          <Text style={styles.logo}>FOH</Text>
          <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
            ELEVATE YOUR STYLE
          </Animated.Text>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: width,
    height: height,
    backgroundColor: '#000000',
  },
  shaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: height,
    zIndex: 0,
  },
  webview: {
    width: width,
    height: height,
    backgroundColor: 'transparent',
    opacity: 0.99,
  },
  textOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: height,
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 48,
    color: '#FFFFFF',
    letterSpacing: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11, // Reduced for a cleaner fit
    color: '#A0A0A0',
    marginTop: 8, // Pulled slightly closer to the logo
    letterSpacing: 6, // Managed entirely by CSS, no manual spaces
    textAlign: 'center',
  },
});