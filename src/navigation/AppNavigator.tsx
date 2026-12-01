import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';
import ScanScreen from '../screens/ScanScreen';
import ResultScreen from '../screens/ResultScreen';
import AskScreen from '../screens/AskScreen';
import TypeQuestionScreen from '../screens/TypeQuestionScreen';
import StudySetupScreen from '../screens/StudySetupScreen';
import FlashcardsScreen from '../screens/FlashcardsScreen';
import CalculatorScreen from '../screens/CalculatorScreen';
import WritingScreen from '../screens/WritingScreen';
import WritingResultScreen from '../screens/WritingResultScreen';
import SummarizeScreen from '../screens/SummarizeScreen';
import SummaryResultScreen from '../screens/SummaryResultScreen';
import QuizScreen from '../screens/QuizScreen';
import TutorScreen from '../screens/TutorScreen';
import LiveTutorScreen from '../screens/LiveTutorScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PlusScreen from '../screens/PlusScreen';
import HelpScreen from '../screens/HelpScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import AuthScreen from '../screens/AuthScreen';
import AccountScreen from '../screens/AccountScreen';
import LegalScreen from '../screens/LegalScreen';
import { startCloudSync } from '../services/cloud';
import { listenForAuthLinks, onPasswordRecovery, welcomeSeen } from '../services/auth';
import { RootStackParamList, BottomTabParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const navRef = createNavigationContainerRef<RootStackParamList>();
const Tab = createBottomTabNavigator<BottomTabParamList>();

const HEADER = {
  headerShown: true,
  headerBackTitle: 'Back',
  headerStyle: { backgroundColor: '#FFF8F5' },
  headerTintColor: '#6A4CFF',
  headerShadowVisible: false,
  headerTitleStyle: { fontWeight: '700' as const, fontSize: 17, color: '#1D1A33' },
};

const NAV_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFF8F5',
    card: '#FFFFFF',
    border: 'rgba(106,76,255,0.10)',
    text: '#1D1A33',
    primary: '#6A4CFF',
    notification: '#FF3B30',
  },
};

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, size }) => {
          const map: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
            Home:    ['home',  'home-outline'],
            Tutor:   ['chatbubbles', 'chatbubbles-outline'],
            History: ['time',  'time-outline'],
            Profile: ['person-circle', 'person-circle-outline'],
          };
          const [active, inactive] = map[route.name] ?? ['home', 'home-outline'];
          return (
            <Ionicons
              name={focused ? active : inactive}
              size={size}
              color={focused ? '#6A4CFF' : '#ADA7C2'}
            />
          );
        },
        tabBarActiveTintColor: '#6A4CFF',
        tabBarInactiveTintColor: '#ADA7C2',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Tutor" component={TutorScreen} options={{ title: 'Tutor' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ title: 'History' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const [first, setFirst] = useState<'Welcome' | 'Main' | null>(null);

  useEffect(() => {
    welcomeSeen().then((seen) => setFirst(seen ? 'Main' : 'Welcome'));
    // Opening a password-reset link lands here: ask for the new password.
    const askForPassword = () => {
      if (navRef.isReady()) navRef.navigate('Auth', { mode: 'reset' });
    };
    const stopRecovery = onPasswordRecovery(askForPassword);
    const stopLinks = listenForAuthLinks(askForPassword);
    const stopSync = startCloudSync();
    return () => {
      stopRecovery();
      stopLinks();
      stopSync();
    };
  }, []);

  if (!first) return null;

  return (
    <NavigationContainer theme={NAV_THEME} ref={navRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={first}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Main" component={TabNavigator} />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ ...HEADER, title: 'Account' }} />
        <Stack.Screen name="Legal" component={LegalScreen} options={{ ...HEADER, title: '' }} />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="Result"
          component={ResultScreen}
          options={{
            headerShown: true,
            title: 'Solution',
            headerBackTitle: 'Back',
            headerStyle: { backgroundColor: '#FFF8F5' },
            headerTintColor: '#6A4CFF',
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: '700', fontSize: 17, color: '#1D1A33' },
          }}
        />
        <Stack.Screen
          name="Ask"
          component={AskScreen}
          options={{
            headerShown: true,
            title: 'Ask your tutor',
            headerBackTitle: 'Back',
            headerStyle: { backgroundColor: '#FFF8F5' },
            headerTintColor: '#6A4CFF',
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: '700', fontSize: 17, color: '#1D1A33' },
          }}
        />
        <Stack.Screen name="TypeQuestion" component={TypeQuestionScreen} options={{ ...HEADER, title: 'Type a question' }} />
        <Stack.Screen name="StudySetup" component={StudySetupScreen} options={{ ...HEADER, title: '' }} />
        <Stack.Screen name="Quiz" component={QuizScreen} options={{ ...HEADER, title: 'Quiz' }} />
        <Stack.Screen name="Calculator" component={CalculatorScreen} />
        <Stack.Screen name="LiveTutor" component={LiveTutorScreen} options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="Summarize" component={SummarizeScreen} options={{ ...HEADER, title: 'Summarize' }} />
        <Stack.Screen name="SummaryResult" component={SummaryResultScreen} options={{ ...HEADER, title: 'Summary' }} />
        <Stack.Screen name="Writing" component={WritingScreen} />
        <Stack.Screen name="WritingResult" component={WritingResultScreen} options={{ ...HEADER, title: 'Your writing' }} />
        <Stack.Screen name="Flashcards" component={FlashcardsScreen} options={{ ...HEADER, title: 'Flashcards' }} />
        <Stack.Screen name="Plus" component={PlusScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Help" component={HelpScreen} options={{ ...HEADER, title: 'Help and feedback' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    shadowColor: '#6A4CFF',
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
    paddingBottom: 4,
    height: 60,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
