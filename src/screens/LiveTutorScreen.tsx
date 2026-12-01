import React, { useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LimitReachedError, friendlyError, startVoiceSession } from '../services/claudeService';
import { showErrorOrPaywall } from '../utils/limit';
import VoiceOrb from '../components/VoiceOrb';

// The live voice tutor, Tia, runs on ElevenLabs Agents. ElevenLabs handles listening, the tutor's
// replies and its voice; our backend only hands out a short-lived token for each session.
// The SDK is loaded lazily so a build without its native modules shows a message instead of crashing.
type Sdk = typeof import('@elevenlabs/react-native');
let sdk: Sdk | null | undefined;
function loadSdk(): Sdk | null {
  if (sdk === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      sdk = require('@elevenlabs/react-native') as Sdk;
    } catch {
      sdk = null;
    }
  }
  return sdk;
}

type Line = { role: 'user' | 'agent'; text: string };

/** Longest live call, in seconds, unless the server says otherwise. Guests get a shorter call. */
const DEFAULT_CALL_SECONDS = 600;

/** Browsers only expose the microphone on https pages (or localhost). */
function webMicMissing(): boolean {
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && !navigator.mediaDevices?.getUserMedia;
}

async function micAllowed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true; // iOS and browsers ask when the call starts
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** Removes voice-direction tags such as "[warmly]" that the agent's voice model reads as cues, not words. */
function cleanCaption(text: string): string {
  return text.replace(/\[[^\]]{1,30}\]\s*/g, '').replace(/\s{2,}/g, ' ').trim();
}

/** "1 minute", "10 minutes", "90 seconds". */
function clockWords(seconds: number): string {
  if (seconds % 60 === 0) return `${seconds / 60} minute${seconds === 60 ? '' : 's'}`;
  return `${seconds} seconds`;
}

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function LiveTutorScreen() {
  const lib = loadSdk();
  if (!lib) return <Unavailable />;
  const { ConversationProvider } = lib;
  return (
    <ConversationProvider>
      <LiveCall lib={lib} />
    </ConversationProvider>
  );
}

function Unavailable() {
  const navigation = useNavigation();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Ionicons name="headset-outline" size={44} color="#FFFFFF" />
        <Text style={styles.title}>Live tutor needs the latest app</Text>
        <Text style={styles.lead}>Update Tutorly to talk with Tia out loud.</Text>
        <TouchableOpacity style={styles.secondary} onPress={() => navigation.goBack()}>
          <Text style={styles.secondaryText}>Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function LiveCall({ lib }: { lib: Sdk }) {
  const navigation = useNavigation();
  const [lines, setLines] = useState<Line[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [maxSeconds, setMaxSeconds] = useState(DEFAULT_CALL_SECONDS);
  const [guest, setGuest] = useState(false);
  const [needsAccount, setNeedsAccount] = useState(false);
  const closing = useRef(false);

  const conversation = lib.useConversation({
    onMessage: (m) => {
      const text = cleanCaption(m.message ?? '');
      if (!text) return;
      const role = m.role === 'user' || m.source === 'user' ? 'user' : 'agent';
      setLines((prev) => [...prev, { role, text }]);
    },
    onError: (message) => {
      if (!closing.current) setProblem(message || 'The call dropped.');
    },
    onDisconnect: (details) => {
      if (closing.current) return;
      if (details.reason === 'error') setProblem('The call dropped. Check your connection and try again.');
      else if (details.reason === 'agent') setProblem('Tia ended the call.');
    },
  });
  const { status, isSpeaking, isMuted, setMuted } = conversation;
  const connected = status === 'connected';

  const start = async () => {
    closing.current = false;
    setSeconds(0);
    setLines([]);
    setProblem(null);
    setNeedsAccount(false);
    setStarting(true);
    try {
      if (webMicMissing()) {
        setProblem('Your browser blocks the microphone on this page. Open Tutorly from a secure (https) link or in the Tutorly app to talk with Tia.');
        return;
      }
      if (!(await micAllowed())) {
        setProblem('Allow microphone access in Settings to talk with Tia.');
        return;
      }
      const session = await startVoiceSession();
      setMaxSeconds(session.maxSeconds);
      setGuest(session.guest);
      conversation.startSession({ conversationToken: session.conversationToken, connectionType: 'webrtc' });
    } catch (err) {
      if (err instanceof LimitReachedError) {
        showErrorOrPaywall('Live tutor', err, () => start());
        setProblem(err.message);
      } else {
        if (err instanceof Error && err.message.includes('guest_voice_limit')) setNeedsAccount(true);
        setProblem(friendlyError(err));
      }
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    start();
    return () => {
      closing.current = true;
      conversation.endSession();
    };
    // Start once when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Call timer.
  useEffect(() => {
    if (!connected) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [connected]);

  useEffect(() => {
    if (seconds < maxSeconds || closing.current) return;
    closing.current = true;
    conversation.endSession();
    if (guest) {
      setNeedsAccount(true);
      setProblem(`That's the end of your free ${clockWords(maxSeconds)} guest call. Create a free account to keep talking with Tia.`);
    } else {
      setProblem(`That was a great session! Calls last up to ${clockWords(maxSeconds)}. Start a new one any time.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  // Keep the newest line in view.
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  }, [lines.length]);

  const hangUp = () => {
    closing.current = true;
    conversation.endSession();
    navigation.goBack();
  };

  const label = problem
    ? 'Call ended'
    : starting || status === 'connecting'
      ? 'Connecting...'
      : !connected
        ? 'Getting ready...'
        : isMuted
          ? 'You are muted'
          : isSpeaking
            ? 'Tia is speaking'
            : 'Listening... go ahead';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <TouchableOpacity style={styles.close} onPress={hangUp} accessibilityLabel="Close">
          <Ionicons name="chevron-down" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Tia · Live tutor</Text>
        <Text style={styles.timer}>{connected ? (guest ? `${clock(Math.max(0, maxSeconds - seconds))} left` : clock(seconds)) : ''}</Text>
      </View>

      <View style={styles.hero}>
        <VoiceOrb size={130} active={connected} speaking={connected && isSpeaking} />
        <Text style={styles.status}>{label}</Text>
      </View>

      <ScrollView ref={scroll} style={styles.transcript} contentContainerStyle={styles.transcriptContent}>
        {lines.length === 0 && connected && !problem ? (
          <Text style={styles.hint}>Say hi to Tia, or tell her what you are working on.</Text>
        ) : null}
        {lines.map((l, i) => (
          <View key={i} style={[styles.bubble, l.role === 'user' ? styles.userBubble : styles.tutorBubble]}>
            <Text style={[styles.bubbleText, l.role === 'user' && styles.userText]}>{l.text}</Text>
          </View>
        ))}
        {problem ? (
          <View style={styles.problem}>
            <Text style={styles.lead}>{problem}</Text>
            {needsAccount ? (
              <TouchableOpacity style={styles.primary} onPress={() => (navigation as any).navigate('Auth', { mode: 'signup' })}>
                <Ionicons name="person-add-outline" size={16} color="#1C1C1E" />
                <Text style={styles.primaryText}>Create free account</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.primary} onPress={start}>
                <Ionicons name="refresh" size={16} color="#1C1C1E" />
                <Text style={styles.primaryText}>{lines.length ? 'Start a new call' : 'Try again'}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.control, isMuted && styles.controlOn]}
          onPress={() => setMuted(!isMuted)}
          disabled={!connected}
          accessibilityLabel={isMuted ? 'Unmute' : 'Mute'}
        >
          <Ionicons name={isMuted ? 'mic-off' : 'mic-outline'} size={24} color={isMuted ? '#1C1C1E' : '#FFFFFF'} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.control, styles.hangUp]} onPress={hangUp} accessibilityLabel="End call">
          <Ionicons name="call" size={24} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#111114' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 6 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  timer: { width: 44, color: '#AEAEB2', fontSize: 14, textAlign: 'right', fontVariant: ['tabular-nums'] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  hero: { alignItems: 'center', paddingTop: 0, paddingBottom: 10 },
  status: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', marginTop: 16, textAlign: 'center' },
  transcript: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  transcriptContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, flexGrow: 1 },
  hint: { color: '#8E8E93', fontSize: 15, textAlign: 'center', marginTop: 12 },
  bubble: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10 },
  tutorBubble: { alignSelf: 'flex-start', backgroundColor: '#24242A', borderBottomLeftRadius: 6 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#5B4BE0', borderBottomRightRadius: 6 },
  bubbleText: { color: '#F2F2F7', fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF' },
  problem: { alignItems: 'center', marginTop: 12 },
  lead: { color: '#AEAEB2', fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  primary: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, backgroundColor: '#FFFFFF', borderRadius: 22,
    paddingHorizontal: 20, paddingVertical: 12,
  },
  primaryText: { color: '#1C1C1E', fontSize: 15, fontWeight: '700' },
  secondary: { marginTop: 22, borderRadius: 22, borderWidth: 1, borderColor: '#3A3A3C', paddingHorizontal: 24, paddingVertical: 11 },
  secondaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 36, paddingBottom: 20, paddingTop: 10 },
  control: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  controlOn: { backgroundColor: '#FFFFFF' },
  hangUp: { backgroundColor: '#FF3B30' },
});
