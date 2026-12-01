import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import GlowBackdrop from '../components/GlowBackdrop';
import { markWelcomeSeen } from '../services/auth';
import { C, NEON, glow } from '../theme';
import { AuthMode, RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const POINTS: { icon: keyof typeof Ionicons.glyphMap; color: string; text: string }[] = [
  { icon: 'camera', color: C.blue, text: 'Snap a question, see every step' },
  { icon: 'mic', color: C.pink, text: 'Talk it through with Tia, your live tutor' },
  { icon: 'albums', color: C.violet, text: 'Quizzes, flashcards and summaries in seconds' },
];

/** First screen on a new install: create an account, log in, or look around first. */
export default function WelcomeScreen() {
  const navigation = useNavigation<Nav>();

  const go = async (mode?: AuthMode) => {
    await markWelcomeSeen();
    navigation.replace('Main');
    if (mode) navigation.navigate('Auth', { mode });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <GlowBackdrop height={460} />
      <View style={styles.body}>
        <LinearGradient colors={[...NEON]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.logo, glow(C.violet, 30, 0.5)]}>
          <Ionicons name="school" size={40} color="#FFFFFF" />
        </LinearGradient>
        <Text style={styles.brand}>
          Tutorly<Text style={{ color: C.pink }}>.</Text>
        </Text>
        <Text style={styles.tag}>Homework help that actually teaches you.</Text>
        <View style={styles.points}>
          {POINTS.map((p) => (
            <View key={p.text} style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: `${p.color}1A` }]}>
                <Ionicons name={p.icon} size={18} color={p.color} />
              </View>
              <Text style={styles.pointText}>{p.text}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={() => go('signup')} activeOpacity={0.85} style={[{ borderRadius: 18 }, glow(C.violet, 18, 0.4)]}>
          <LinearGradient colors={[...NEON]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
            <Text style={styles.ctaText}>Create free account</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => go('login')} style={styles.secondary} activeOpacity={0.8}>
          <Text style={styles.secondaryText}>I already have an account</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => go()} style={styles.skip}>
          <Text style={styles.skipText}>Look around first</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  logo: { width: 88, height: 88, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 40, fontWeight: '900', color: C.ink, letterSpacing: -1, marginTop: 22 },
  tag: { fontSize: 17, color: C.sub, textAlign: 'center', marginTop: 6 },
  points: { marginTop: 30, gap: 14, alignSelf: 'stretch', maxWidth: 380, width: '100%', marginHorizontal: 'auto' },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, fontSize: 15, fontWeight: '600', color: C.ink },
  actions: { paddingHorizontal: 24, paddingBottom: 20, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  cta: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  secondary: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', backgroundColor: C.card, borderWidth: 1.5, borderColor: 'rgba(106,76,255,0.2)' },
  secondaryText: { color: C.ink, fontSize: 16, fontWeight: '700' },
  skip: { alignItems: 'center', paddingVertical: 8 },
  skipText: { color: C.sub, fontSize: 15, fontWeight: '600' },
});
