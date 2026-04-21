import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const TOKEN_KEY = 'babybites_token';

// Storage that works on web + native
const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === 'web') return AsyncStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
  },
  async remove(key: string) {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};

export const tokenStore = {
  get: () => storage.get(TOKEN_KEY),
  set: (t: string) => storage.set(TOKEN_KEY, t),
  clear: () => storage.remove(TOKEN_KEY),
};

export const api: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await tokenStore.get();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatApiError(e: any): string {
  const detail = e?.response?.data?.detail;
  if (detail == null) return e?.message || 'Something went wrong. Please try again.';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((x: any) => (x && typeof x.msg === 'string' ? x.msg : JSON.stringify(x)))
      .join(' ');
  }
  if (detail && typeof detail.msg === 'string') return detail.msg;
  return String(detail);
}

// Typed helpers
export type User = {
  id: string;
  email: string;
  baby_name: string;
  baby_age_months: number;
  role: string;
  parent_email?: string;
  parent_phone?: string;
  known_allergens?: string[];
  onboarded?: boolean;
  nutrition_targets?: {
    calories?: number; protein_g?: number; carbs_g?: number; fat_g?: number; iron_mg?: number;
  } | null;
  nutrition_mode?: 'who' | 'pediatrician';
};

export type Food = {
  id: string;
  name: string;
  emoji: string;
  category: string;
  nutritional_info: Record<string, any>;
  serving_tips: string[];
  is_common_allergen: boolean;
  age_ready_months: number;
};

export type MealLog = {
  id: string;
  user_id: string;
  timestamp: string;
  portion_size: string;
  texture: string;
  notes: string;
  reaction_type: string;
  food_ids: string[];
  foods: Food[];
};

export type AllergenEntry = {
  id: string;
  user_id: string;
  food_id: string;
  food: Food | null;
  first_introduced_date: string;
  times_introduced: number;
  reaction_severity: string;
};

export type MealPlan = {
  id: string;
  user_id: string;
  scheduled_date: string;
  meal_type: string;
  notes: string;
  food_ids: string[];
  foods: Food[];
};

export type ShoppingItem = {
  food: Food;
  count: number;
  plan_ids: string[];
};
