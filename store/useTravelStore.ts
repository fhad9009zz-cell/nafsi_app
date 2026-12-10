import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { calcDistanceKm, evaluateTravelStatus, type TravelEvaluation, type TravelStayIntent } from '@/lib/travelFiqh';

interface HomeCoords {
  latitude: number;
  longitude: number;
  labelAr: string;
}

interface TravelState {
  homeCoords: HomeCoords | null;
  lastDistanceKm: number;
  stayIntent: TravelStayIntent;
  setHomeCoords: (coords: HomeCoords) => void;
  syncCoordinates: (lat: number, lon: number, labelAr: string) => void;
  setStayIntent: (intent: TravelStayIntent) => void;
  getTravelEvaluation: () => TravelEvaluation;
}

export const useTravelStore = create<TravelState>()(
  persist(
    (set, get) => ({
      homeCoords: null,
      lastDistanceKm: 0,
      stayIntent: 'unknown',
      setHomeCoords: (coords) => set({ homeCoords: coords, lastDistanceKm: 0, stayIntent: 'unknown' }),
      syncCoordinates: (lat, lon, labelAr) => {
        const home = get().homeCoords;
        if (!home) {
          set({ homeCoords: { latitude: lat, longitude: lon, labelAr }, lastDistanceKm: 0 });
          return;
        }
        const km = calcDistanceKm(home.latitude, home.longitude, lat, lon);
        set({ lastDistanceKm: km, ...(km < 40 ? { stayIntent: 'unknown' } : {}) });
      },
      setStayIntent: (stayIntent) => set({ stayIntent }),
      getTravelEvaluation: () => evaluateTravelStatus(get().lastDistanceKm, get().stayIntent),
    }),
    { name: 'nafsi-travel-store-v1', storage: createJSONStorage(() => AsyncStorage) }
  )
);
