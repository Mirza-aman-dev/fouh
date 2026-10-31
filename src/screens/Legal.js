import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

const LEGAL_CONTENT = {
  'Contact Us': 'For any inquiries, please reach out to support@foh.com or call us at +1-800-LXR-FOH.',
  'About Us': 'FOH is an ultra-luxury platform connecting you with the finest products curated globally.',
  'Privacy Policy': 'Your data is secured with enterprise-grade encryption. We do not sell your personal data.',
  'Terms & Conditions': 'By using FOH, you agree to our strict terms of service ensuring a premium experience for all members.',
  'Refund Policy': 'We offer a 14-day return window for unopened items in pristine condition. Contact support to initiate a return.',
};

export const Legal = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { title } = route.params || { title: 'Legal Information' };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.bodyText}>
          {LEGAL_CONTENT[title] || 'Content not available.'}
        </Text>
      </ScrollView>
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
  backBtn: {
    width: 50,
  },
  backText: {
    color: '#FFF',
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
    flex: 1,
    textAlign: 'center',
  },
  content: {
    padding: 24,
  },
  bodyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#CCC',
    lineHeight: 24,
  },
});
