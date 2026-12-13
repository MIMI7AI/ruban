// Réglages d'une lettre (bouton cadran de la barre d'outils).
import { memo } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CAN_EXPORT_IMAGE, PAGE_SIZES, type PageSize } from '../lib/export';
import { pad3 } from '../lib/format';
import { FINISHES, FLOWERS, FONT_BOLD, INKS, MACHINES, NIGHT, PAPERS, SCALES } from '../lib/theme';
import type { Letter, LetterPatch, Settings } from '../lib/types';
import { ActionRow, Row, Section, Segmented, SwatchRow, ToggleRow } from './ui';

type Props = {
  visible: boolean;
  onClose: () => void;
  letter: Letter;
  settings: Settings;
  onPatch: (p: LetterPatch) => void;
  onSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onExportImage: () => void;
  onExportPdf: (size: PageSize) => void;
  onExportMarkdown: () => void;
  onTrash: () => void;
  onSaveAsDefault: () => void;
};

export const LetterSheet = memo(function LetterSheet(p: Props) {
  const insets = useSafeAreaInsets();
  const l = p.letter;
  const web = Platform.OS === 'web';

  const confirmTrash = () => {
    if (web) { p.onTrash(); return; }
    Alert.alert(`Lettre ${pad3(l.number)}`, 'La mettre à la corbeille ? Elle y reste 30 jours.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Corbeille', style: 'destructive', onPress: p.onTrash },
    ]);
  };

  return (
    <Modal visible={p.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={p.onClose} transparent={web}>
      <View style={[styles.root, { paddingBottom: insets.bottom }]}>
        <View style={styles.top}>
          <Text style={styles.title}>Lettre {pad3(l.number)}</Text>
          <Pressable onPress={p.onClose} hitSlop={10} accessibilityLabel="Fermer les réglages">
            <Text style={styles.done}>OK</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Section title="Papier et encre">
            <SwatchRow items={PAPERS} value={l.paper} onChange={(id) => p.onPatch({ paper: id as Letter['paper'] })} />
            <Row label="Encre">
              <Segmented options={INKS.map((i) => ({ value: i.id, label: i.label }))} value={l.ink} onChange={(ink) => p.onPatch({ ink })} />
            </Row>
            <Row label="Finition">
              <Segmented options={FINISHES.map((f) => ({ value: f.id, label: f.label }))} value={l.finish} onChange={(finish) => p.onPatch({ finish })} />
            </Row>
            <Row label="Taille du ruban" last>
              <Segmented options={SCALES} value={l.scale} onChange={(scale) => p.onPatch({ scale })} />
            </Row>
          </Section>

          <Section title="Tampon photo" note="La photo est collée en haut de la lettre, façon timbre oblitéré.">
            <ActionRow label={l.photo ? 'Changer la photo' : 'Ajouter une photo'} onPress={p.onPickPhoto} last={!l.photo} />
            {l.photo && <ActionRow label="Retirer la photo" onPress={p.onRemovePhoto} danger last hint="" />}
          </Section>

          <Section title="Marque-page fleuri">
            <SwatchRow
              items={FLOWERS.map((f) => ({ id: f.id, label: f.label, color: f.id === 'aucune' ? NIGHT.bgSoft : f.petal }))}
              value={l.flower} onChange={(id) => p.onPatch({ flower: id as Letter['flower'] })}
            />
          </Section>

          <Section title="Machine et rail">
            <Row label="Finition" last>
              <Segmented
                options={(Object.keys(MACHINES) as Letter['machine'][]).map((k) => ({ value: k, label: MACHINES[k].label }))}
                value={l.machine} onChange={(machine) => p.onPatch({ machine })}
              />
            </Row>
          </Section>

          <Section title="Frappe" note="Ces réglages valent pour toutes les lettres.">
            <ToggleRow label="Son de frappe" value={p.settings.sound} onChange={(v) => p.onSetting('sound', v)} />
            <ToggleRow label="Cloche de marge" value={p.settings.bell} onChange={(v) => p.onSetting('bell', v)} />
            <ToggleRow label="Retours tactiles" value={p.settings.haptics} onChange={(v) => p.onSetting('haptics', v)} last />
          </Section>

          <Section title="Enregistrer et partager" note={web ? 'Le PDF s’ouvre dans l’impression : touche Partager puis « Enregistrer dans Fichiers » pour le garder. Le fichier Markdown se partage directement.' : 'PDF prêt à imprimer, avec le papier, l’encre, la fleur et la photo.'}>
            {CAN_EXPORT_IMAGE && <ActionRow label="Image de la page" onPress={p.onExportImage} />}
            {(Object.keys(PAGE_SIZES) as PageSize[]).map((s, i, arr) => (
              <ActionRow key={s} label={`PDF ${PAGE_SIZES[s].label}`} onPress={() => p.onExportPdf(s)} />
            ))}
            <ActionRow label="Texte Markdown (.md)" onPress={p.onExportMarkdown} last />
          </Section>

          <Section title="Cette lettre">
            <ActionRow label="Utiliser ces réglages pour les nouvelles lettres" onPress={p.onSaveAsDefault} hint="✓" />
            <ActionRow label="Mettre à la corbeille" onPress={confirmTrash} danger last hint="" />
          </Section>
        </ScrollView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 10 },
  title: { fontFamily: FONT_BOLD, fontSize: 20, color: NIGHT.text, letterSpacing: 1 },
  done: { fontFamily: FONT_BOLD, fontSize: 16, color: NIGHT.accent },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
});
