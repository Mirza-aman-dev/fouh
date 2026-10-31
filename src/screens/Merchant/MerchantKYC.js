import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { supabase } from '../../lib/supabase';

export const MerchantKYC = () => {
  const navigation = useNavigation();
  const { user, setUser, setLoading } = useAuthStore();
  const { showAlert } = useAlertStore();

  const [aadhar, setAadhar] = useState('');
  const [pan, setPan] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [accType, setAccType] = useState('');
  const [branch, setBranch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!aadhar || !pan || !contactNumber || !accNumber || !ifsc || !bankName || !accType || !branch) {
      showAlert('Error', 'Please fill in all the required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ 
          role: 'merchant',
          bank_details: { 
            aadhar,
            pan,
            contactNumber,
            accNumber,
            ifsc,
            bankName,
            accType,
            branch
          }
        })
        .eq('id', user.id);
        
      if (error) throw error;
      
      showAlert('Success', 'Your merchant account is ready!', [
        { 
          text: 'OK', 
          onPress: () => {
            // Trigger splash screen restart
            setLoading(true);
            setTimeout(() => {
              setUser(user, 'merchant');
              setLoading(false);
            }, 1500);
          }
        }
      ]);
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} disabled={submitting}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>BECOME A MERCHANT</Text>
        <View style={styles.placeholder} />
      </View>
      
      <KeyboardAwareScrollView 
        contentContainerStyle={[styles.content, { flexGrow: 1 }]}
        enableOnAndroid={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Text style={styles.subtitle}>Complete your KYC to start selling luxury items on FOH.</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>KYC Details</Text>
          <Text style={styles.label}>Aadhar Card Number</Text>
          <TextInput style={styles.input} value={aadhar} onChangeText={setAadhar} placeholder="0000 0000 0000" placeholderTextColor="#666" editable={!submitting} />

          <Text style={styles.label}>PAN Card Number</Text>
          <TextInput style={styles.input} value={pan} onChangeText={setPan} placeholder="ABCDE1234F" placeholderTextColor="#666" autoCapitalize="characters" editable={!submitting} />

          <Text style={styles.label}>Contact Number</Text>
          <TextInput style={styles.input} value={contactNumber} onChangeText={setContactNumber} placeholder="+91 0000000000" placeholderTextColor="#666" keyboardType="phone-pad" editable={!submitting} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bank Details</Text>
          <Text style={styles.label}>Bank Account Number</Text>
          <TextInput style={styles.input} value={accNumber} onChangeText={setAccNumber} placeholder="Enter account number" placeholderTextColor="#666" keyboardType="number-pad" editable={!submitting} />

          <Text style={styles.label}>IFSC Code</Text>
          <TextInput style={styles.input} value={ifsc} onChangeText={setIfsc} placeholder="SBIN0000000" placeholderTextColor="#666" autoCapitalize="characters" editable={!submitting} />

          <Text style={styles.label}>Bank Name</Text>
          <TextInput style={styles.input} value={bankName} onChangeText={setBankName} placeholder="State Bank of India" placeholderTextColor="#666" editable={!submitting} />

          <Text style={styles.label}>Account Type</Text>
          <TextInput style={styles.input} value={accType} onChangeText={setAccType} placeholder="Savings / Current" placeholderTextColor="#666" editable={!submitting} />

          <Text style={styles.label}>Branch</Text>
          <TextInput style={styles.input} value={branch} onChangeText={setBranch} placeholder="City Branch" placeholderTextColor="#666" editable={!submitting} />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.submitBtnText}>SUBMIT APPLICATION</Text>
          )}
        </TouchableOpacity>

      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: { padding: 8, marginLeft: -8 },
  title: { fontFamily: 'Outfit_700Bold', fontSize: 18, color: '#FFF', letterSpacing: 2 },
  placeholder: { width: 40 },
  content: { padding: 24 },
  subtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#AAA',
    marginBottom: 32,
    lineHeight: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 16,
    letterSpacing: 1,
  },
  label: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: '#CCC', marginBottom: 8 },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    marginBottom: 24,
  },
  submitBtn: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 2,
  },
});
