import { create } from 'zustand';

export const useAlertStore = create((set) => ({
  visible: false,
  title: '',
  message: '',
  buttons: [],
  
  showAlert: (title, message, buttons = [{ text: 'OK', onPress: () => {} }]) => 
    set({ visible: true, title, message, buttons }),
    
  hideAlert: () => set({ visible: false }),
}));
