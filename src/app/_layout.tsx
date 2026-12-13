import { CourierPrime_400Regular, CourierPrime_400Regular_Italic, CourierPrime_700Bold, useFonts } from '@expo-google-fonts/courier-prime';
import { SpecialElite_400Regular } from '@expo-google-fonts/special-elite';
import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router/stack';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LockGate } from '../components/LockGate';
import { purgeOldTrash } from '../lib/db';
import { deletePhoto } from '../lib/photo';
import { SettingsProvider } from '../lib/settings';
import { initSounds } from '../lib/sound';
import { NIGHT } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({ SpecialElite_400Regular, CourierPrime_400Regular, CourierPrime_400Regular_Italic, CourierPrime_700Bold });

  useEffect(() => {
    initSounds().catch(() => {});
    purgeOldTrash().then((photos) => photos.forEach(deletePhoto)).catch(() => {});
  }, []);

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <LockGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: NIGHT.bg }, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="boite" options={{ animation: 'fade' }} />
          <Stack.Screen name="lettre/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="reglages" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="corbeille" options={{ animation: 'slide_from_right' }} />
        </Stack>
        </LockGate>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
