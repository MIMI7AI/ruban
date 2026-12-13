// Verrou Face ID : recouvre l'appli tant que l'utilisateur ne s'est pas identifié.
import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSettings } from '../lib/settings';
import { FONT, FONT_BOLD, NIGHT } from '../lib/theme';

export function LockGate({ children }: { children: ReactNode }) {
  const { settings, ready } = useSettings();
  const enabled = settings.faceId && Platform.OS !== 'web';
  const [unlocked, setUnlocked] = useState(false);
  const busy = useRef(false);

  const unlock = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Ouvrir Ruban', cancelLabel: 'Annuler' });
      if (res.success) setUnlocked(true);
    } finally {
      busy.current = false;
    }
  }, []);

  // reverrouiller en quittant l'appli, redemander en revenant
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') setUnlocked(false);
      if (s === 'active') unlock();
    });
    return () => sub.remove();
  }, [enabled, unlock]);

  useEffect(() => {
    if (ready && enabled && !unlocked) unlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, enabled]);

  const locked = !ready || (enabled && !unlocked);
  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked && (
        <View style={styles.cover}>
          {ready && (
            <>
              <Svg width={54} height={54} viewBox="0 0 54 54">
                <Rect x={12} y={24} width={30} height={22} rx={4} fill={NIGHT.accent} />
                <Path d="M18 24 V17 a9 9 0 0 1 18 0 V24" stroke={NIGHT.accent} strokeWidth={3.5} fill="none" />
              </Svg>
              <Text style={styles.title}>Ruban est verrouillé</Text>
              <Pressable onPress={unlock} style={styles.btn} accessibilityLabel="Déverrouiller">
                <Text style={styles.btnText}>Déverrouiller</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: NIGHT.bg, alignItems: 'center', justifyContent: 'center', gap: 18 },
  title: { fontFamily: FONT_BOLD, fontSize: 18, color: NIGHT.text, letterSpacing: 1 },
  btn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 22, backgroundColor: NIGHT.accent },
  btnText: { fontFamily: FONT, fontSize: 15, color: NIGHT.bg },
});
