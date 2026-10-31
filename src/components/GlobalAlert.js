import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAlertStore } from '../store/useAlertStore';

export const GlobalAlert = () => {
  const { visible, title, message, buttons, hideAlert } = useAlertStore();

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.alertBox}>
          <TouchableOpacity style={styles.closeIcon} onPress={hideAlert}>
            <Feather name="x" size={20} color="#888" />
          </TouchableOpacity>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.buttonContainer}>
            {buttons.map((btn, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.button, btn.style === 'cancel' && styles.buttonCancel]}
                onPress={() => {
                  hideAlert();
                  if (btn.onPress) {
                    setTimeout(() => {
                      btn.onPress();
                    }, 50);
                  }
                }}
              >
                <Text style={[styles.buttonText, btn.style === 'cancel' && styles.buttonTextCancel]}>
                  {btn.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alertBox: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#333',
    position: 'relative',
  },
  closeIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 4,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#FFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#AAA',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#FFF',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  buttonCancel: {
    backgroundColor: '#333',
  },
  buttonText: {
    fontFamily: 'Outfit_500Medium',
    color: '#000',
    fontSize: 14,
  },
  buttonTextCancel: {
    color: '#FFF',
  },
});
