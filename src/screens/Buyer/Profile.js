import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, ActivityIndicator, Platform } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { useAlertStore } from '../../store/useAlertStore';

import { useNavigation } from '@react-navigation/native';

export const Profile = () => {
  const navigation = useNavigation();
  const { user, role, signOut } = useAuthStore();
  const { showAlert } = useAlertStore();

  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleBecomeMerchant = () => {
    navigation.navigate('MerchantKYC');
  };

  const handleDeleteAccount = () => {
    setIsDeleteModalVisible(true);
  };

  const confirmDeletion = async () => {
    if (!deletePassword) {
      showAlert('Error', 'Please enter your password to confirm deletion.');
      return;
    }

    try {
      setIsDeleting(true);

      // 1. Verify Password
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: deletePassword,
      });

      if (signInError) {
        setIsDeleting(false);
        setDeletePassword('');
        setIsDeleteModalVisible(false);
        showAlert('Incorrect Password', 'The password you entered is wrong. Please try again.');
        return;
      }

      // 2. Check for active orders
      const { data: activeOrders, error: ordersError } = await supabase
        .from('orders')
        .select('id')
        .eq('buyer_id', user.id)
        .in('status', ['pending', 'paid', 'preparing', 'packed', 'shipped', 'departed']);

      if (ordersError) throw ordersError;

      if (activeOrders && activeOrders.length > 0) {
        setIsDeleting(false);
        setDeletePassword('');
        setIsDeleteModalVisible(false);
        showAlert(
          'Active Orders Found',
          `You have ${activeOrders.length} active order(s). Your account cannot be deleted until all orders are delivered or cancelled.`
        );
        return;
      }

      // 3. Delete Public Data (Fallback in case cascade fails)
      await supabase.from('cart_items').delete().eq('buyer_id', user.id);
      await supabase.from('orders').delete().eq('buyer_id', user.id);
      await supabase.from('users').delete().eq('id', user.id);

      // 4. Delete Auth Record via secure RPC
      const { error: rpcError } = await supabase.rpc('delete_own_account');
      if (rpcError) throw rpcError;

      // 5. Sign Out and Restart
      setIsDeleteModalVisible(false);
      showAlert('Account Deleted', 'Your account and all associated data have been permanently removed.');
      signOut();
      
    } catch (error) {
      setIsDeleteModalVisible(false);
      showAlert('Deletion Failed', error.message || 'Something went wrong. Please try again later.');
    } finally {
      setIsDeleting(false);
      setDeletePassword('');
    }
  };

  const navToLegal = (title) => {
    navigation.navigate('Legal', { title });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PROFILE</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user?.user_metadata?.full_name || 'No Name Provided'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {(user?.user_metadata?.phone_number || user?.user_metadata?.dob) && (
            <Text style={styles.metaLabel}>
              {[user?.user_metadata?.phone_number, user?.user_metadata?.dob].filter(Boolean).join(' • ')}
            </Text>
          )}
          <Text style={styles.roleLabel}>
            {role === 'admin' ? 'SUPER ADMIN ACCOUNT' : role === 'merchant' ? 'MERCHANT ACCOUNT' : 'BUYER ACCOUNT'}
          </Text>
        </View>

        <View style={styles.section}>
          {(role === 'merchant' || role === 'admin') ? (
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('MerchantOrders')}>
              <Text style={styles.menuText}>{role === 'admin' ? 'Admin Orders' : 'My Orders'}</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('OrderHistory')}>
              <Text style={styles.menuText}>Order History</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
          )}

          {role === 'admin' && (
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AdsManager')}>
              <Text style={styles.menuText}>Ads Banner Management</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
          )}
          
          {role !== 'merchant' && role !== 'admin' && (
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Favorites')}>
              <Text style={styles.menuText}>Saved Items</Text>
              <Text style={styles.menuArrow}>→</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => navigation.navigate('AccountSettings')}>
            <Text style={styles.menuText}>Account Settings</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.menuItem} onPress={() => navToLegal('About Us')}>
            <Text style={styles.menuText}>About Us</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => navToLegal('Contact Us')}>
            <Text style={styles.menuText}>Contact Us</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => navToLegal('Privacy Policy')}>
            <Text style={styles.menuText}>Privacy Policy</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => navToLegal('Terms & Conditions')}>
            <Text style={styles.menuText}>Terms & Conditions</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => navToLegal('Refund Policy')}>
            <Text style={styles.menuText}>Refund Policy</Text>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={[styles.menuItem, role !== 'admin' ? {} : { borderBottomWidth: 0 }]} onPress={signOut}>
            <Text style={styles.menuText}>Sign Out</Text>
          </TouchableOpacity>
          {role !== 'admin' && (
            <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={handleDeleteAccount}>
              <Text style={[styles.menuText, { color: '#FF4444' }]}>Delete Account</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Delete Account Modal */}
      <Modal
        visible={isDeleteModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => !isDeleting && setIsDeleteModalVisible(false)}
      >
        <KeyboardAwareScrollView 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          style={styles.modalOverlay}
          enableOnAndroid={true}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Deletion</Text>
              <Text style={styles.modalSubtitle}>
                This action is permanent and cannot be undone. Enter your password to proceed.
              </Text>
            </View>

            <TextInput
              style={styles.passwordInput}
              placeholder="Enter your password"
              placeholderTextColor="#666"
              secureTextEntry
              value={deletePassword}
              onChangeText={setDeletePassword}
              editable={!isDeleting}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelBtn} 
                onPress={() => {
                  setIsDeleteModalVisible(false);
                  setDeletePassword('');
                }}
                disabled={isDeleting}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.confirmDeleteBtn, isDeleting && { opacity: 0.7 }]} 
                onPress={confirmDeletion}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.confirmDeleteBtnText}>Delete Account</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAwareScrollView>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 2,
    textAlign: 'center',
  },
  content: {
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 110 : 100, // Account for absolute tab bar
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 48,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 32,
    color: '#000',
  },
  email: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#AAA',
    marginBottom: 4,
  },
  name: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 20,
    color: '#FFF',
    marginBottom: 4,
  },
  metaLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  roleLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: '#888',
    letterSpacing: 2,
  },
  section: {
    backgroundColor: '#111',
    borderRadius: 16,
    marginBottom: 24,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  menuText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: '#CCC',
  },
  menuArrow: {
    color: '#666',
    fontFamily: 'Outfit_400Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#333',
  },
  modalHeader: {
    marginBottom: 24,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 20,
    color: '#F44336',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
    lineHeight: 20,
  },
  passwordInput: {
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  cancelBtnText: {
    fontFamily: 'Outfit_500Medium',
    color: '#888',
    fontSize: 16,
  },
  confirmDeleteBtn: {
    backgroundColor: '#F44336',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 140,
  },
  confirmDeleteBtnText: {
    fontFamily: 'Outfit_700Bold',
    color: '#FFF',
    fontSize: 16,
  },
});
