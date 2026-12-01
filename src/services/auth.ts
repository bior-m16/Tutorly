import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Accounts. Everyone starts with an anonymous session so the app works before sign-up.
// Signing up or logging in replaces it with a real account; signing out goes back to a guest.

const WELCOME_KEY = 'tutorly_welcome_seen';

export interface Account {
  id: string;
  email: string;
  name: string;
}

function toAccount(user: User | null | undefined): Account | null {
  if (!user || user.is_anonymous || !user.email) return null;
  const meta = (user.user_metadata ?? {}) as { name?: string };
  return { id: user.id, email: user.email, name: meta.name?.trim() || user.email.split('@')[0] };
}

/** The signed-in account, or null for a guest. Updates live as people sign in and out. */
export function useAccount(): { account: Account | null; ready: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return { account: toAccount(session?.user), ready };
}

/** Calls back when someone opens a password-reset link, so the app can ask for a new password. */
export function onPasswordRecovery(cb: () => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') cb();
  });
  return () => data.subscription.unsubscribe();
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export const MIN_PASSWORD = 8;

/** Where links in account emails send people back to. */
function redirectUrl(): string | undefined {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return 'tutorly://auth';
}

/** Creates an account. Resolves 'signed_in', or 'confirm_email' when the project asks people to confirm first. */
export async function signUp(name: string, email: string, password: string): Promise<'signed_in' | 'confirm_email'> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { name: name.trim() }, emailRedirectTo: redirectUrl() },
  });
  if (error) throw error;
  // With email confirmation on, Supabase returns a user with no identities when the email is already taken.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Try logging in.');
  }
  return data.session ? 'signed_in' : 'confirm_email';
}

export type SocialProvider = 'google' | 'apple';

/**
 * Signs in with Google or Apple. On web the page goes to the provider and comes back signed in.
 * On phones it opens a secure browser sheet and returns here. Resolves false if the person cancels.
 */
export async function signInWithProvider(provider: SocialProvider): Promise<boolean> {
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectUrl() } });
    if (error) throw error;
    return true; // the browser is leaving for the provider's page
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: 'tutorly://auth', skipBrowserRedirect: true },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, 'tutorly://auth');
  if (result.type !== 'success') return false;
  await handleAuthLink(result.url);
  const { data: s } = await supabase.auth.getSession();
  if (!s.session || s.session.user.is_anonymous) throw new Error(`Could not sign in with ${provider === 'google' ? 'Google' : 'Apple'}. Please try again.`);
  return true;
}

export async function logIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() });
  if (error) throw error;
}

export async function setNewPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function updateName(name: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { name: name.trim() } });
  if (error) throw error;
}

/** Signs out. The app carries on as a guest; a new guest session starts on the next request. */
export async function logOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Permanently deletes the account on the server, then signs out. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('tutor', { body: { action: 'delete_account' } });
  if (error) throw new Error('We could not delete your account. Please try again.');
  await supabase.auth.signOut();
}

/** Turns Supabase auth errors into sentences people understand. */
export function authMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/invalid login credentials/i.test(msg)) return 'That email and password do not match. Try again or reset your password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first. Check your inbox for the link we sent.';
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists. Try logging in.';
  if (/password should be|weak password/i.test(msg)) return `Choose a stronger password: at least ${MIN_PASSWORD} characters.`;
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Please wait a minute and try again.';
  if (/provider is not enabled|unsupported provider/i.test(msg)) return 'This sign-in option is not switched on yet. Please use email for now.';
  if (/network|fetch/i.test(msg)) return 'Could not connect. Check your internet and try again.';
  return msg.length > 160 ? 'Something went wrong. Please try again.' : msg;
}

export async function welcomeSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(WELCOME_KEY)) === '1';
  } catch {
    return true;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  await AsyncStorage.setItem(WELCOME_KEY, '1').catch(() => undefined);
}

/**
 * On phones, links in account emails open tutorly://auth#access_token=...; sign in with them.
 * (On web the Supabase client reads the link itself.) Returns true for a password-reset link.
 */
async function handleAuthLink(url: string | null): Promise<boolean> {
  if (!url || !url.startsWith('tutorly://auth')) return false;
  const params = new URLSearchParams((url.split('#')[1] ?? url.split('?')[1] ?? ''));
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) return false;
  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  return !error && params.get('type') === 'recovery';
}

/** Listens for account-email links on phones. Calls onRecovery for a password-reset link. */
export function listenForAuthLinks(onRecovery: () => void): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const handle = (url: string | null) => handleAuthLink(url).then((recovery) => recovery && onRecovery()).catch(() => undefined);
  Linking.getInitialURL().then(handle);
  const sub = Linking.addEventListener('url', ({ url }) => handle(url));
  return () => sub.remove();
}
