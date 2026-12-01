import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import GlowBackdrop from '../components/GlowBackdrop';
import {
  MIN_PASSWORD, SocialProvider, authMessage, logIn, sendPasswordReset, setNewPassword, signInWithProvider, signUp, validEmail,
} from '../services/auth';
import { C, NEON, glow } from '../theme';
import { AuthMode, RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const COPY: Record<AuthMode, { title: string; sub: string; cta: string }> = {
  signup: { title: 'Create your account', sub: 'Save your progress and pick up on any device.', cta: 'Create account' },
  login: { title: 'Welcome back', sub: 'Log in to keep learning where you left off.', cta: 'Log in' },
  forgot: { title: 'Reset your password', sub: "Enter your email and we'll send you a reset link.", cta: 'Send reset link' },
  reset: { title: 'Choose a new password', sub: `Use at least ${MIN_PASSWORD} characters.`, cta: 'Save password' },
};

export default function AuthScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'Auth'>>();
  const [mode, setMode] = useState<AuthMode>(route.params?.mode ?? 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copy = COPY[mode];
  const needsEmail = mode !== 'reset';
  const needsPassword = mode !== 'forgot';

  const switchTo = (m: AuthMode) => {
    setMode(m);
    setError(null);
    setNotice(null);
  };

  const done = () => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main'));

  const social = async (provider: SocialProvider) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if ((await signInWithProvider(provider)) && Platform.OS !== 'web') done();
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (mode === 'signup' && !name.trim()) return setError('Please enter your name.');
    if (needsEmail && !validEmail(email)) return setError('Please enter a valid email address.');
    if (needsPassword && password.length < MIN_PASSWORD) return setError(`Your password needs at least ${MIN_PASSWORD} characters.`);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const result = await signUp(name, email, password);
        if (result === 'signed_in') return done();
        setNotice(`We sent a confirmation link to ${email.trim()}. Open it, then come back and log in.`);
        setMode('login');
        setPassword('');
      } else if (mode === 'login') {
        await logIn(email, password);
        done();
      } else if (mode === 'forgot') {
        await sendPasswordReset(email);
        setNotice(`If ${email.trim()} has an account, a reset link is on its way. Check your inbox.`);
      } else {
        await setNewPassword(password);
        setNotice('Your password is updated.');
        setTimeout(done, 900);
      }
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <GlowBackdrop height={300} />
      <View style={styles.top}>
        <TouchableOpacity onPress={done} style={styles.close} accessibilityLabel="Close">
          <Ionicons name="close" size={24} color={C.ink} />
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={[...NEON]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.logo, glow(C.violet, 22, 0.45)]}>
            <Ionicons name={mode === 'forgot' || mode === 'reset' ? 'key' : 'school'} size={28} color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.sub}>{copy.sub}</Text>

          {mode === 'signup' || mode === 'login' ? (
            <>
              <TouchableOpacity style={[styles.social, styles.apple]} onPress={() => social('apple')} disabled={busy} activeOpacity={0.85}>
                <Ionicons name="logo-apple" size={20} color="#FFFFFF" />
                <Text style={[styles.socialText, { color: '#FFFFFF' }]}>Continue with Apple</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.social, styles.google]} onPress={() => social('google')} disabled={busy} activeOpacity={0.85}>
                <Ionicons name="logo-google" size={18} color="#4285F4" />
                <Text style={styles.socialText}>Continue with Google</Text>
              </TouchableOpacity>
              <View style={styles.or}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>or use email</Text>
                <View style={styles.orLine} />
              </View>
            </>
          ) : null}

          {mode === 'signup' ? (
            <Field icon="person-outline" placeholder="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
          ) : null}
          {needsEmail ? (
            <Field
              icon="mail-outline"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
          ) : null}
          {needsPassword ? (
            <Field
              icon="lock-closed-outline"
              placeholder={mode === 'login' ? 'Password' : `Password (${MIN_PASSWORD}+ characters)`}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              textContentType={mode === 'login' ? 'password' : 'newPassword'}
              onSubmitEditing={submit}
              right={
                <TouchableOpacity onPress={() => setShow((s) => !s)} accessibilityLabel={show ? 'Hide password' : 'Show password'}>
                  <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.faint} />
                </TouchableOpacity>
              }
            />
          ) : null}

          {mode === 'login' ? (
            <TouchableOpacity onPress={() => switchTo('forgot')} style={styles.forgot}>
              <Text style={styles.link}>Forgot password?</Text>
            </TouchableOpacity>
          ) : null}

          {error ? (
            <View style={[styles.banner, styles.bannerError]}>
              <Ionicons name="alert-circle" size={18} color="#E5484D" />
              <Text style={[styles.bannerText, { color: '#B4232A' }]}>{error}</Text>
            </View>
          ) : null}
          {notice ? (
            <View style={styles.banner}>
              <Ionicons name="checkmark-circle" size={18} color={C.neon} />
              <Text style={styles.bannerText}>{notice}</Text>
            </View>
          ) : null}

          <TouchableOpacity onPress={submit} disabled={busy} activeOpacity={0.85} style={[{ marginTop: 18, borderRadius: 18 }, glow(C.violet, 18, 0.4)]}>
            <LinearGradient colors={[...NEON]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
              {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.ctaText}>{copy.cta}</Text>}
            </LinearGradient>
          </TouchableOpacity>

          {mode === 'signup' ? (
            <>
              <TouchableOpacity onPress={() => switchTo('login')} style={styles.switch}>
                <Text style={styles.switchText}>
                  Already have an account? <Text style={styles.link}>Log in</Text>
                </Text>
              </TouchableOpacity>
              <Text style={styles.fine}>
                By continuing you confirm you are 13 or older and agree to Tutorly's{' '}
                <Text style={styles.fineLink} onPress={() => navigation.navigate('Legal', { doc: 'terms' })}>Terms of use</Text> and{' '}
                <Text style={styles.fineLink} onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}>Privacy policy</Text>.
              </Text>
            </>
          ) : mode === 'login' ? (
            <TouchableOpacity onPress={() => switchTo('signup')} style={styles.switch}>
              <Text style={styles.switchText}>
                New to Tutorly? <Text style={styles.link}>Create an account</Text>
              </Text>
            </TouchableOpacity>
          ) : mode === 'forgot' ? (
            <TouchableOpacity onPress={() => switchTo('login')} style={styles.switch}>
              <Text style={styles.switchText}>
                Remembered it? <Text style={styles.link}>Back to log in</Text>
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field(
  props: React.ComponentProps<typeof TextInput> & { icon: keyof typeof Ionicons.glyphMap; right?: React.ReactNode },
) {
  const { icon, right, style, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, focused && styles.fieldOn]}>
      <Ionicons name={icon} size={19} color={focused ? C.neon : C.faint} />
      <TextInput
        {...rest}
        placeholderTextColor={C.faint}
        style={[styles.input, style]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 40, maxWidth: 480, width: '100%', alignSelf: 'center' },
  logo: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 4 },
  title: { textAlign: 'center', color: C.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 18 },
  sub: { textAlign: 'center', color: C.sub, fontSize: 15, lineHeight: 21, marginTop: 6, marginBottom: 22 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 14, height: 54,
    marginTop: 12, borderWidth: 1.5, borderColor: 'rgba(106,76,255,0.12)',
  },
  fieldOn: { borderColor: C.neon },
  input: { flex: 1, fontSize: 16, color: C.ink, height: '100%', ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  social: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, height: 52, marginTop: 10,
  },
  apple: { backgroundColor: '#000000' },
  google: { backgroundColor: C.card, borderWidth: 1.5, borderColor: 'rgba(29,26,51,0.12)' },
  socialText: { fontSize: 16, fontWeight: '700', color: C.ink },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, marginBottom: 2 },
  orLine: { flex: 1, height: 1, backgroundColor: 'rgba(106,76,255,0.15)' },
  orText: { color: C.faint, fontSize: 13, fontWeight: '600' },
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  link: { color: C.neon, fontWeight: '700' },
  banner: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: C.chip, borderRadius: 14, padding: 12, marginTop: 14 },
  bannerError: { backgroundColor: '#FFF0F0' },
  bannerText: { flex: 1, color: C.ink, fontSize: 14, lineHeight: 20 },
  cta: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  switch: { alignItems: 'center', marginTop: 18 },
  switchText: { color: C.sub, fontSize: 15 },
  fineLink: { color: C.neon, fontWeight: '700' },
  fine: { color: C.faint, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 16 },
});
