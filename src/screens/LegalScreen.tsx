import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import Constants from 'expo-constants';
import { LEGAL_UPDATED, privacyPolicy, termsOfUse } from '../content/legal';
import { C } from '../theme';
import { RootStackParamList } from '../types';

export default function LegalScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Legal'>>();
  const email = ((Constants.expoConfig?.extra ?? {}) as { supportEmail?: string }).supportEmail || process.env.EXPO_PUBLIC_SUPPORT_EMAIL || '';
  const contact = email ? `email ${email}` : 'use Help and feedback in the app';
  const sections = params.doc === 'privacy' ? privacyPolicy(contact) : termsOfUse(contact);

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{params.doc === 'privacy' ? 'Privacy policy' : 'Terms of use'}</Text>
      <Text style={styles.updated}>Last updated {LEGAL_UPDATED}</Text>
      {sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <Text style={styles.heading}>{s.heading}</Text>
          {s.body.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  updated: { fontSize: 13, color: C.sub, marginTop: 4 },
  section: { marginTop: 22 },
  heading: { fontSize: 17, fontWeight: '800', color: C.ink, marginBottom: 6 },
  body: { fontSize: 15, lineHeight: 22, color: C.sub, marginTop: 6 },
});
