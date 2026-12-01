import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MIN_PASSWORD, authMessage, deleteAccount, logOut, setNewPassword, updateName, useAccount } from '../services/auth';
import { showAlert } from '../utils/alert';
import { C, glow } from '../theme';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function AccountScreen() {
  const navigation = useNavigation<Nav>();
  const { account, ready } = useAccount();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (account) setName(account.name);
  }, [account?.name]);

  useEffect(() => {
    // Signed out (or deleted) elsewhere: nothing to show here.
    if (ready && !account) navigation.goBack();
  }, [ready, account, navigation]);

  if (!account) return <View style={styles.safe} />;

  const run = async (key: string, fn: () => Promise<void>, ok?: string) => {
    setBusy(key);
    try {
      await fn();
      if (ok) showAlert(ok);
    } catch (err) {
      showAlert('Something went wrong', authMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const saveName = () => name.trim() && name.trim() !== account.name && run('name', () => updateName(name), 'Name saved');

  const savePassword = () => {
    if (password.length < MIN_PASSWORD) return showAlert('Password too short', `Use at least ${MIN_PASSWORD} characters.`);
    run('password', async () => {
      await setNewPassword(password);
      setPassword('');
    }, 'Password updated');
  };

  const confirmLogOut = () =>
    showAlert('Log out?', 'Your study history stays on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', onPress: () => run('logout', logOut) },
    ]);

  const confirmDelete = () =>
    showAlert(
      'Delete your account?',
      'This permanently deletes your Tutorly account and its data on our servers. It cannot be undone. If you pay for Plus, cancel it in your app store settings too.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: () => run('delete', deleteAccount, 'Your account was deleted') },
      ],
    );

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.section}>Profile</Text>
      <View style={[styles.card, glow(C.neon, 14, 0.08)]}>
        <Text style={styles.label}>Name</Text>
        <View style={styles.row}>
          <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Your name" placeholderTextColor={C.faint} onSubmitEditing={saveName} />
          <SmallButton label="Save" busy={busy === 'name'} onPress={saveName} disabled={!name.trim() || name.trim() === account.name} />
        </View>
        <View style={styles.line} />
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{account.email}</Text>
      </View>

      <Text style={styles.section}>Password</Text>
      <View style={[styles.card, glow(C.neon, 14, 0.08)]}>
        <Text style={styles.label}>New password</Text>
        <View style={styles.row}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            placeholder={`${MIN_PASSWORD}+ characters`}
            placeholderTextColor={C.faint}
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
          />
          <SmallButton label="Update" busy={busy === 'password'} onPress={savePassword} disabled={!password} />
        </View>
      </View>

      <View style={[styles.card, { marginTop: 22 }, glow(C.neon, 14, 0.08)]}>
        <TouchableOpacity style={styles.action} onPress={confirmLogOut} disabled={!!busy}>
          <Ionicons name="log-out-outline" size={20} color={C.ink} />
          <Text style={styles.actionText}>Log out</Text>
          {busy === 'logout' ? <ActivityIndicator color={C.neon} /> : null}
        </TouchableOpacity>
        <View style={styles.line} />
        <TouchableOpacity style={styles.action} onPress={confirmDelete} disabled={!!busy}>
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          <Text style={[styles.actionText, { color: '#FF3B30' }]}>Delete account</Text>
          {busy === 'delete' ? <ActivityIndicator color="#FF3B30" /> : null}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function SmallButton({ label, busy, onPress, disabled }: { label: string; busy: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled || busy} style={[styles.small, (disabled || busy) && { opacity: 0.45 }]}>
      {busy ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.smallText}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' },
  section: { fontSize: 13, fontWeight: '700', color: C.sub, marginTop: 18, marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16 },
  label: { fontSize: 12, fontWeight: '700', color: C.sub },
  value: { fontSize: 16, color: C.ink, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  input: { flex: 1, fontSize: 16, color: C.ink, paddingVertical: 8, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  line: { height: 1, backgroundColor: C.line, marginVertical: 12 },
  small: { backgroundColor: C.neon, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, minWidth: 70, alignItems: 'center' },
  smallText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  actionText: { flex: 1, fontSize: 16, fontWeight: '600', color: C.ink },
});
