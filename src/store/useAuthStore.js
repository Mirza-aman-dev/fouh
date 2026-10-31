import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

export const useAuthStore = create((set) => ({
  user: null,
  role: 'guest', // 'guest', 'buyer', 'merchant', 'admin'
  isLoading: true,
  isFirstLaunch: true, // Used for onboarding
  
  setUser: (user, role) => set({ user, role }),
  setLoading: (isLoading) => set({ isLoading }),
  setFirstLaunch: (isFirstLaunch) => set({ isFirstLaunch }),
  
  signOut: async () => {
    await AsyncStorage.removeItem('@foh_admin');
    await supabase.auth.signOut();
    set({ user: null, role: 'guest' });
  },
}));
