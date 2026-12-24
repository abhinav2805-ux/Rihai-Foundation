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

/**
 * For values holding the sign-in token: SecureStore only. The browser has no SecureStore,
 * so the preview keeps nothing and signs in again after a reload.
 */
export const secureStorage = {
  async get<T>(key: string): Promise<T | null> {
    if (Platform.OS === "web") {
      // Earlier versions kept the session in localStorage; drop it.
      await storage.remove(key);
      return null;
    }
    return storage.get<T>(key);
  },

  async set(key: string, value: unknown): Promise<void> {
    if (Platform.OS !== "web") await storage.set(key, value);
  },

  async remove(key: string): Promise<void> {
    if (Platform.OS !== "web") await storage.remove(key);
  },
};
