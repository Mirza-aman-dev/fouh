import React, { useState, useRef, useEffect } from 'react';
import { View, Image, StyleSheet, Animated } from 'react-native';

export const LazyImage = ({ source, style, ...props }) => {
  const [loading, setLoading] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current; // Opacity of the image
  const pulseAnim = useRef(new Animated.Value(0.3)).current; // Opacity of the placeholder

  useEffect(() => {
    let pulse;
    if (loading) {
      pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.7,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.3,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }

    return () => {
      if (pulse) pulse.stop();
    };
  }, [loading, fadeAnim, pulseAnim]);

  return (
    <View style={[styles.container, style]}>
      {loading && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.placeholder,
            { opacity: pulseAnim },
          ]}
        />
      )}
      <Animated.Image
        source={source}
        style={[style, { opacity: fadeAnim, width: '100%', height: '100%' }]}
        onLoad={() => setLoading(false)}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  placeholder: {
    backgroundColor: '#333',
  },
});
