import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Encrypted on Android and iOS. The browser preview uses localStorage. */
export const storage = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw =
        Platform.OS === "web"
          ? (globalThis.localStorage?.getItem(key) ?? null)
          : await SecureStore.getItemAsync(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },

  async set(key: string, value: unknown): Promise<void> {
    const raw = JSON.stringify(value);
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, raw);
    else await SecureStore.setItemAsync(key, raw);
  },

  async remove(key: string): Promise<void> {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
