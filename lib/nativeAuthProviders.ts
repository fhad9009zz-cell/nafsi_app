import type { Session, User } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform, TurboModuleRegistry } from 'react-native';
import { GOOGLE_OAUTH_CONFIG } from '@/constants/config';
import { getDeviceManufacturerRaw } from '@/lib/deviceCapability';
import { supabase } from '@/lib/supabase';

type NitroGoogleModule = typeof import('react-native-nitro-google-signin');

const IS_EXPO_GO =
  Constants.appOwnership === 'expo' ||
  String(Constants.executionEnvironment) === 'storeClient' ||
  Boolean(Constants.expoVersion) ||
  Boolean((Constants as unknown as { expoGoConfig?: unknown }).expoGoConfig);

function loadNitroGoogle(): NitroGoogleModule | null {
  if (Platform.OS === 'web' || IS_EXPO_GO) return null;
  try {
    if (!TurboModuleRegistry.get('NitroModules')) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-nitro-google-signin') as NitroGoogleModule;
  } catch {
    return null;
  }
}

export type NativeGoogleResult =
  | { status: 'success'; session: Session | null }
  | { status: 'unavailable' }
  | { status: 'error'; error: string };

export async function tryNativeGoogleSignIn(): Promise<NativeGoogleResult> {
  const mod = loadNitroGoogle();
  if (!mod) return { status: 'unavailable' };

  try {
    const { GoogleOneTapSignIn, isNoSavedCredentialFoundResponse, isSuccessResponse } = mod;
    GoogleOneTapSignIn.configure({ webClientId: GOOGLE_OAUTH_CONFIG.webClientId });
    if (Platform.OS === 'android') {
      await GoogleOneTapSignIn.checkPlayServices();
    }
    let response = await GoogleOneTapSignIn.signIn();
    if (isNoSavedCredentialFoundResponse(response)) {
      response = await GoogleOneTapSignIn.presentExplicitSignIn();
    }
    if (!isSuccessResponse(response) || !response.data?.idToken) {
      return { status: 'error', error: 'تم إلغاء تسجيل الدخول بحساب جوجل.' };
    }
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: response.data.idToken,
    });
    if (error) return { status: 'error', error: error.message };
    return { status: 'success', session: data.session };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const isUserCancel = /cancel|dismiss|aborted|user_canceled/i.test(msg);
    if (isUserCancel) return { status: 'error', error: 'تم إلغاء تسجيل الدخول بحساب جوجل.' };
    return { status: 'unavailable' };
  }
}

export async function signInWithAppleNative(): Promise<{
  session: Session | null;
  user: User | null;
  appleAuthorizationCode?: string;
  error: string | null;
}> {
  if (Platform.OS !== 'ios') {
    return { session: null, user: null, error: 'دخول Apple الأصلي متاح على أجهزة آيفون وآيباد.' };
  }
  try {
    const available = await AppleAuthentication.isAvailableAsync();
    if (!available) return { session: null, user: null, error: 'تسجيل الدخول بحساب Apple غير مفعل على هذا الجهاز.' };
    const rawBytes = Crypto.getRandomValues(new Uint8Array(32));
    const rawNonce = Array.from(rawBytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) return { session: null, user: null, error: 'لم يصل رمز التوثيق من Apple.' };
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });
    if (error) return { session: null, user: null, error: error.message };
    return {
      session: data.session,
      user: data.user,
      appleAuthorizationCode: credential.authorizationCode ?? undefined,
      error: null,
    };
  } catch (err) {
    return { session: null, user: null, error: err instanceof Error ? err.message : 'أُلغي تسجيل الدخول بحساب Apple.' };
  }
}

export async function signOutNativeProviders(): Promise<void> {
  const mod = loadNitroGoogle();
  if (mod) {
    try {
      await mod.GoogleOneTapSignIn.signOut();
    } catch {
      // تجاهل آمن
    }
  }
}

export async function isGoogleAuthAvailableOnDevice(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const mod = loadNitroGoogle();
  const mfg = getDeviceManufacturerRaw().toLowerCase();
  if (!mod) return !(mfg.includes('huawei') || mfg.includes('honor'));
  try { await mod.GoogleOneTapSignIn.checkPlayServices(); return true; }
  catch { return !(mfg.includes('huawei') || mfg.includes('honor')); }
}
