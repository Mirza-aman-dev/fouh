import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, TextInput } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { supabase } from '../../lib/supabase';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

async function registerForPushNotificationsAsync() {
  try {
    let token;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) return null;
    
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    return token;
  } catch (e) {
    if (e && e.message && (e.message.includes('Firebase Messaging') || e.message.includes('googleServicesFile'))) {
      console.warn('Bypassing Firebase missing error in Expo Go. Returning mock token.');
      return 'ExponentPushToken[mock_token_for_expo_go]';
    }
    throw e;
  }
}

export const AccountSettings = () => {
  const navigation = useNavigation();
  const { user, role } = useAuthStore();
  const { showAlert } = useAlertStore();

  const [notifications, setNotifications] = useState(false);
  const [pushToken, setPushToken] = useState(null);
  const [name, setName] = useState(user?.user_metadata?.full_name || user?.user_metadata?.displayName || '');
  const [phone, setPhone] = useState(user?.user_metadata?.phone_number || '');
  const [dob, setDob] = useState(user?.user_metadata?.dob || '');
  const [address, setAddress] = useState(user?.user_metadata?.address || '');
  const [pincode, setPincode] = useState(user?.user_metadata?.pincode || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      if (role === 'admin') return;
      
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();
          
        if (error) {
          console.error('Error fetching user profile:', error);
          return;
        }
        
        if (data) {
          if (data.full_name) setName(data.full_name);
          
          const dbPhone = data.phone_number || data.phone || (data.bank_details && (data.bank_details.contactnumber || data.bank_details.contactNumber));
          if (dbPhone) setPhone(dbPhone);
          
          if (data.expo_push_token) {
            setPushToken(data.expo_push_token);
            setNotifications(true);
          } else {
            setNotifications(false);
          }
          
          if (data.dob) setDob(data.dob);
          if (data.address) setAddress(data.address);
          if (data.pincode) setPincode(data.pincode);
        }
      } catch (e) {
        console.error('Exception fetching user profile:', e);
      }
    };
    fetchProfile();
  }, [user.id]);

  const handleSave = async () => {
    if (role === 'admin') {
      showAlert('Success', 'Your account settings have been updated.');
      navigation.goBack();
      return;
    }

    if (!name || !phone || !address || !pincode) {
      showAlert('Error', 'Please fill in all mandatory fields including Pincode.');
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { full_name: name, displayName: name, phone_number: phone, address: address, pincode: pincode, dob: dob }
      });
      if (error) throw error;
      
      let currentPushToken = pushToken;
      
      if (notifications && !pushToken) {
        // Attempt to get token
        const token = await registerForPushNotificationsAsync();
        if (token) {
          currentPushToken = token;
          setPushToken(token);
        } else {
          // Revert visually if permission denied
          setNotifications(false);
          showAlert('Permission Required', 'Please enable notifications in your phone settings.');
        }
      } else if (!notifications) {
        currentPushToken = null;
        setPushToken(null);
      }

      // Update public.users as well
      const { error: dbError } = await supabase
        .from('users')
        .update({ 
          full_name: name, 
          phone_number: phone, 
          address: address, 
          dob: dob,
          expo_push_token: currentPushToken 
        })
        .eq('id', user.id);
        
      if (dbError) throw dbError;

      // Update local zustand store
      useAuthStore.getState().setUser(data.user, useAuthStore.getState().role);
      
      showAlert('Success', 'Your account settings have been updated.');
      navigation.goBack();
    } catch (e) {
      showAlert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>SETTINGS</Text>
        <View style={styles.placeholder} />
      </View>
      
      <KeyboardAwareScrollView 
        contentContainerStyle={[styles.content, { flexGrow: 1 }]}
        enableOnAndroid={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PERSONAL DETAILS</Text>
          
          <Text style={styles.label}>Email Address</Text>
          <TextInput 
            style={[styles.input, styles.inputDisabled]} 
            value={user?.email}
            editable={false}
          />

          {role !== 'admin' && (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput 
                style={styles.input} 
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor="#666"
              />

              <Text style={styles.label}>Phone Number</Text>
              <TextInput 
                style={styles.input} 
                value={phone}
                onChangeText={setPhone}
                placeholder="Enter your contact number"
                placeholderTextColor="#666"
                keyboardType="phone-pad"
              />

              <Text style={styles.label}>Date of Birth</Text>
              <TextInput 
                style={styles.input} 
                value={dob}
                onChangeText={setDob}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#666"
              />

              <Text style={styles.label}>Delivery Address</Text>
              <Text style={styles.hintText}>Products will be delivered to this location.</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                value={address}
                onChangeText={setAddress}
                placeholder="Enter your full delivery address"
                placeholderTextColor="#666"
                multiline
                numberOfLines={3}
              />

              <Text style={styles.label}>Pincode <Text style={{color: '#E53E3E'}}>*</Text></Text>
              <TextInput 
                style={styles.input} 
                value={pincode}
                onChangeText={setPincode}
                placeholder="Enter your 6-digit Pincode"
                placeholderTextColor="#666"
                keyboardType="number-pad"
                maxLength={6}
              />
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PREFERENCES</Text>
          
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Push Notifications</Text>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#333', true: '#FFF' }}
              thumbColor={notifications ? '#000' : '#888'}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'SAVING...' : 'SAVE CHANGES'}</Text>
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
  section: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: '#888',
    letterSpacing: 2,
    marginBottom: 20,
  },
  label: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: '#CCC', marginBottom: 8 },
  input: {
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    marginBottom: 20,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  hintText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
    marginTop: -4,
  },
  inputDisabled: {
    backgroundColor: '#111',
    color: '#666',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  toggleLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: '#FFF',
  },
  saveBtn: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    fontFamily: 'Outfit_700Bold',
    color: '#000',
    fontSize: 14,
    letterSpacing: 2,
  },
});
