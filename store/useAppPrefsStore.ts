import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type MuezzinChoice =
  | 'makkah'
  | 'madinah'
  | 'dosari'
  | 'zahrani'
  | 'raad'
  | 'marwan'
  | 'chime';

export interface AppPrefsState {
  preferredSoundEnabled: boolean;
  adhanEnabled: boolean;
  preReminderEnabled: boolean;
  muezzin: MuezzinChoice;
  togglePreferredSound: () => void;
  setAdhanEnabled: (val: boolean) => void;
  setPreReminderEnabled: (val: boolean) => void;
  setMuezzin: (val: MuezzinChoice) => void;
}

export const useAppPrefsStore = create<AppPrefsState>()(
  persist(
    (set) => ({
      preferredSoundEnabled: true,
      adhanEnabled: false,
      preReminderEnabled: true,
      muezzin: 'makkah',
      togglePreferredSound: () =>
        set((state) => ({
          preferredSoundEnabled: !state.preferredSoundEnabled,
        })),
      setAdhanEnabled: (val) => set({ adhanEnabled: val }),
      setPreReminderEnabled: (val) => set({ preReminderEnabled: val }),
      setMuezzin: (val) => set({ muezzin: val }),
    }),
    {
      name: 'nafsi-app-prefs-v3',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
