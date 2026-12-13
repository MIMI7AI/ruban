// Verrou : Face ID dans l'appli native, code d'accès dans la version web. Recouvre l'appli tant que l'utilisateur ne s'est pas identifié.
import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { checkCode, isCodeHash } from '../lib/code';
import { useSettings } from '../lib/settings';
import { FONT, FONT_BOLD, NIGHT } from '../lib/theme';
import { CodePad } from './CodePad';

const WEB = Platform.OS === 'web';
const MAX_TRIES = 5;
const WAIT_S = 30;

export function LockGate({ children }: { children: ReactNode }) {
  const { settings, ready } = useSettings();
  const code = WEB && isCodeHash(settings.code) ? settings.code : null;
  const enabled = WEB ? !!code : settings.faceId;
  const [unlocked, setUnlocked] = useState(false);
  const busy = useRef(false);

  const unlockFaceId = useCallback(async () => {
    if (WEB || busy.current) return;
    busy.current = true;
    try {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Ouvrir Ruban', cancelLabel: 'Annuler' });
      if (res.success) setUnlocked(true);
    } finally {
      busy.current = false;
    }
  }, []);

  // code faux : après MAX_TRIES essais, attendre WAIT_S secondes
  const [message, setMessage] = useState<string>();
  const [waitUntil, setWaitUntil] = useState(0);
  const tries = useRef(0);
  useEffect(() => {
    if (!waitUntil) return;
    const t = setTimeout(() => { setWaitUntil(0); setMessage(undefined); }, waitUntil - Date.now());
    return () => clearTimeout(t);
  }, [waitUntil]);

  const tryCode = useCallback(async (c: string) => {
    if (!code || waitUntil) return;
    if (await checkCode(c, code)) { tries.current = 0; setMessage(undefined); setUnlocked(true); return; }
    tries.current += 1;
    if (tries.current >= MAX_TRIES) {
      tries.current = 0;
      setWaitUntil(Date.now() + WAIT_S * 1000);
      setMessage(`Trop d’essais. Réessaie dans ${WAIT_S} secondes.`);
    } else setMessage('Ce n’est pas le bon code.');
  }, [code, waitUntil]);

  // reverrouiller en quittant l'appli, redemander en revenant
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') setUnlocked(false);
      if (s === 'active') unlockFaceId();
    });
    return () => sub.remove();
  }, [enabled, unlockFaceId]);

  useEffect(() => {
    if (ready && enabled && !unlocked) unlockFaceId();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, enabled]);

  const locked = !ready || (enabled && !unlocked);
  // web : rien n'est affiché avant la première ouverture ; ensuite l'appli reste en place sous le verrou (lettre en cours gardée)
  const [opened, setOpened] = useState(false);
  if (ready && !locked && !opened) setOpened(true);
  // code tout juste choisi dans les réglages : pas de verrou immédiat
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (enabled && opened) setUnlocked(true);
  }
  const showChildren = !WEB || opened || (ready && !locked);
  return (
    <View style={{ flex: 1 }}>
      {showChildren ? children : null}
      {locked && (
        <View style={styles.cover}>
          {ready && (WEB ? (
            <CodePad title="Ruban est verrouillé" message={message} onDone={tryCode} disabled={!!waitUntil} />
          ) : (
            <>
              <Svg width={54} height={54} viewBox="0 0 54 54">
                <Rect x={12} y={24} width={30} height={22} rx={4} fill={NIGHT.accent} />
                <Path d="M18 24 V17 a9 9 0 0 1 18 0 V24" stroke={NIGHT.accent} strokeWidth={3.5} fill="none" />
              </Svg>
              <Text style={styles.title}>Ruban est verrouillé</Text>
              <Pressable onPress={unlockFaceId} style={styles.btn} accessibilityLabel="Déverrouiller">
                <Text style={styles.btnText}>Déverrouiller</Text>
              </Pressable>
            </>
          ))}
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
