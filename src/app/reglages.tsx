// Réglages généraux : nouvelles lettres, frappe, confidentialité, corbeille, sauvegarde.
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CodePad } from '../components/CodePad';
import { ActionRow, Row, Section, Segmented, SwatchRow, ToggleRow } from '../components/ui';
import { useState } from 'react';
import { CAN_BACKUP, readBackup, saveBackup } from '../lib/backup';
import { checkCode, hashCode, isCodeHash } from '../lib/code';
import { exportAll, importAll } from '../lib/db';
import { useSettings } from '../lib/settings';
import { CAN_AMBIANCE } from '../lib/sound';
import { FINISHES, FLOWERS, FONT, FONT_BOLD, INKS, MACHINES, NIGHT, PAPERS, SCALES } from '../lib/theme';
import { TRASH_DAYS, type LetterStyle } from '../lib/types';

export default function Reglages() {
  const insets = useSafeAreaInsets();
  const { settings, set } = useSettings();
  const d = settings.defaults;
  const setDefault = (p: Partial<LetterStyle>) => set('defaults', { ...d, ...p });

  const [backupMsg, setBackupMsg] = useState('');
  const doSave = async () => {
    const all = await exportAll();
    await saveBackup(all);
    setBackupMsg(`${all.length} lettre(s) dans la copie.`);
  };
  const doRestore = async () => {
    const letters = await readBackup();
    if (!letters) { setBackupMsg('Ce fichier n’est pas une copie de Ruban.'); return; }
    await importAll(letters);
    setBackupMsg(`${letters.length} lettre(s) récupérée(s).`);
  };

  // code d'accès (web) : choisir, confirmer, ou vérifier l'ancien avant de changer ou retirer
  type Step = { kind: 'nouveau' } | { kind: 'confirmer'; first: string } | { kind: 'verifier'; then: 'changer' | 'retirer' };
  const [step, setStep] = useState<Step | null>(null);
  const [padMsg, setPadMsg] = useState<string>();
  const [codeMsg, setCodeMsg] = useState('');
  const hasCode = isCodeHash(settings.code);
  const openStep = (s: Step | null, msg?: string) => { setStep(s); setPadMsg(msg); };
  const onPad = async (c: string) => {
    if (!step) return;
    if (step.kind === 'nouveau') return openStep({ kind: 'confirmer', first: c }, 'Tape-le une seconde fois.');
    if (step.kind === 'confirmer') {
      if (c !== step.first) return openStep({ kind: 'nouveau' }, 'Les deux codes diffèrent. Recommence.');
      set('code', await hashCode(c));
      setCodeMsg('Code activé. Il sera demandé à chaque ouverture de Ruban.');
      return openStep(null);
    }
    if (!isCodeHash(settings.code) || !(await checkCode(c, settings.code))) return setPadMsg('Ce n’est pas le bon code.');
    if (step.then === 'changer') return openStep({ kind: 'nouveau' });
    set('code', null);
    setCodeMsg('Code retiré.');
    openStep(null);
  };
  const padTitle = step?.kind === 'nouveau' ? 'Choisis un code à 4 chiffres' : step?.kind === 'confirmer' ? 'Confirme le code' : 'Code actuel';

  const toggleFaceId = async (on: boolean) => {
    if (!on) { set('faceId', false); return; }
    if (Platform.OS === 'web') { set('faceId', true); return; }
    const hw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hw || !enrolled) {
      Alert.alert('Face ID', 'Face ID (ou un code) doit être configuré sur l’iPhone pour verrouiller Ruban.');
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Activer le verrouillage de Ruban', cancelLabel: 'Annuler' });
    if (res.success) set('faceId', true);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 6 }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Retour">
          <Svg width={26} height={26} viewBox="0 0 26 26">
            <Path d="M22 13 H4 M11 6 L4 13 L11 20" stroke={NIGHT.text} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <Text style={styles.title}>Réglages</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <Section title="Nouvelles lettres" note="Chaque lettre garde ensuite ses propres réglages (bouton cadran dans l’éditeur).">
          <SwatchRow items={PAPERS} value={d.paper} onChange={(id) => setDefault({ paper: id as LetterStyle['paper'] })} />
          <Row label="Encre">
            <Segmented options={INKS.map((i) => ({ value: i.id, label: i.label }))} value={d.ink} onChange={(ink) => setDefault({ ink })} />
          </Row>
          <Row label="Finition">
            <Segmented options={FINISHES.map((f) => ({ value: f.id, label: f.label }))} value={d.finish} onChange={(finish) => setDefault({ finish })} />
          </Row>
          <Row label="Taille du ruban">
            <Segmented options={SCALES} value={d.scale} onChange={(scale) => setDefault({ scale })} />
          </Row>
          <Row label="Machine">
            <Segmented
              options={(Object.keys(MACHINES) as LetterStyle['machine'][]).map((k) => ({ value: k, label: MACHINES[k].label }))}
              value={d.machine} onChange={(machine) => setDefault({ machine })}
            />
          </Row>
          <SwatchRow
            items={FLOWERS.map((f) => ({ id: f.id, label: f.label, color: f.id === 'aucune' ? NIGHT.bgSoft : f.petal }))}
            value={d.flower} onChange={(id) => setDefault({ flower: id as LetterStyle['flower'] })}
          />
        </Section>

        <Section title="Frappe et affichage">
          <ToggleRow label="Son de frappe" value={settings.sound} onChange={(v) => set('sound', v)} />
          <ToggleRow label="Cloche de marge" value={settings.bell} onChange={(v) => set('bell', v)} />
          <ToggleRow label="Retours tactiles" value={settings.haptics} onChange={(v) => set('haptics', v)} />
          <Row label="Lumière" last={!CAN_AMBIANCE}>
            <Segmented options={[{ value: 'veilleuse', label: 'Veilleuse' }, { value: 'jour', label: 'Plein jour' }]}
              value={settings.mode} onChange={(mode) => set('mode', mode)} />
          </Row>
          {CAN_AMBIANCE && (
            <Row label="Ambiance" last>
              <Segmented options={[{ value: 'aucune', label: 'Silence' }, { value: 'pluie', label: 'Pluie' }, { value: 'feu', label: 'Feu' }]}
                value={settings.ambiance} onChange={(ambiance) => set('ambiance', ambiance)} />
            </Row>
          )}
        </Section>

        {Platform.OS === 'web' && (
          <Section title="Confidentialité" note={codeMsg || (hasCode
            ? 'Ruban demande le code à chaque ouverture et dès que tu reviens dans l’appli. Un code oublié ne se récupère pas : garde une copie de secours.'
            : 'Un code à 4 chiffres protège tes lettres si quelqu’un prend ton iPhone.')}>
            {hasCode ? (
              <>
                <ActionRow label="Changer le code" onPress={() => openStep({ kind: 'verifier', then: 'changer' })} />
                <ActionRow label="Retirer le code" onPress={() => openStep({ kind: 'verifier', then: 'retirer' })} danger last />
              </>
            ) : (
              <ActionRow label="Protéger Ruban par un code" onPress={() => openStep({ kind: 'nouveau' })} last />
            )}
          </Section>
        )}

        {Platform.OS !== 'web' && (
          <Section title="Confidentialité" note="Ruban se verrouille dès qu’il passe en arrière-plan.">
            <ToggleRow label="Verrouiller avec Face ID" value={settings.faceId} onChange={toggleFaceId} last />
          </Section>
        )}

        <Section title="Corbeille" note={`Les lettres supprimées y restent ${TRASH_DAYS} jours.`}>
          <ActionRow label="Suppressions récentes" onPress={() => router.push('/corbeille')} last />
        </Section>

        {CAN_BACKUP ? (
          <Section title="Copie de secours" note={backupMsg || 'Les lettres vivent dans Safari sur cet iPhone. Si tu supprimes Ruban de l’écran d’accueil, elles partent avec. Fais une copie de temps en temps et range-la dans Fichiers ou iCloud Drive.'}>
            <ActionRow label="Faire une copie de toutes les lettres" onPress={doSave} />
            <ActionRow label="Récupérer une copie" onPress={doRestore} last />
          </Section>
        ) : (
          <Section title="Sauvegarde" note="Les lettres sont enregistrées sur cet iPhone et suivent sa sauvegarde iCloud quand elle est activée. Pour garder une copie à part, exporte une lettre en PDF depuis le bouton cadran.">
            <Row label="Stockage" last><Text style={styles.value}>Sur l’iPhone</Text></Row>
          </Section>
        )}
      </ScrollView>

      {step && (
        <View style={[styles.pad, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <CodePad title={padTitle} message={padMsg} onDone={onPad} onCancel={() => openStep(null)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  title: { fontFamily: FONT_BOLD, fontSize: 20, color: NIGHT.text, letterSpacing: 1 },
  content: { paddingHorizontal: 16 },
  pad: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: NIGHT.bg, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: FONT, fontSize: 14, color: NIGHT.muted },
});
