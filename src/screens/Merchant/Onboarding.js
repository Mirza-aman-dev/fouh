import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';

export const MerchantOnboarding = () => {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { showAlert } = useAlertStore();
  const [loading, setLoading] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const handleSubmit = async () => {
    if (!businessName || !panNumber || !bankAccount || !ifscCode) {
      showAlert('Error', 'Please fill in all KYC and Bank details.');
      return;
    }
    
    setLoading(true);
    try {
      // In a real app, you would save this to a 'merchants' table or update 'users' table
      const { error } = await supabase
        .from('users')
        .update({ 
          kyc_status: 'approved',
          business_name: businessName
        })
        .eq('id', user.id);
        
      if (error) throw error;
      
      showAlert('Success', 'Your merchant account is now active!', [
        { text: 'Continue', onPress: () => navigation.replace('Dashboard') }
      ]);
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAwareScrollView 
        contentContainerStyle={[styles.scroll, { flexGrow: 1 }]}
        enableOnAndroid={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
          <View style={styles.header}>
            <Text style={styles.title}>BECOME A MERCHANT</Text>
            <Text style={styles.subtitle}>Complete your KYC to start selling</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Business Details</Text>
            <TextInput
              style={styles.input}
              placeholder="Business Name"
              placeholderTextColor="#666"
              value={businessName}
              onChangeText={setBusinessName}
            />
            <TextInput
              style={styles.input}
              placeholder="PAN Number"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              value={panNumber}
              onChangeText={setPanNumber}
            />

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Bank Information</Text>
            <TextInput
              style={styles.input}
              placeholder="Account Number"
              placeholderTextColor="#666"
              keyboardType="number-pad"
              value={bankAccount}
              onChangeText={setBankAccount}
            />
            <TextInput
              style={styles.input}
              placeholder="IFSC Code"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              value={ifscCode}
              onChangeText={setIfscCode}
            />

            <TouchableOpacity 
              style={styles.button} 
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>SUBMIT KYC</Text>
              )}
            </TouchableOpacity>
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
  scroll: {
    padding: 24,
    flexGrow: 1,
  },
  header: {
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: '#FFF',
    letterSpacing: 2,
  },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
    marginTop: 8,
  },
  form: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 16,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 32,
  },
  buttonText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 2,
  },
});
