// Petits éléments d'interface partagés par les feuilles de réglages.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { FONT, FONT_BOLD, NIGHT } from '../lib/theme';

export function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <View style={ui.section}>
      <Text style={ui.sectionTitle}>{title}</Text>
      <View style={ui.card}>{children}</View>
      {note ? <Text style={ui.note}>{note}</Text> : null}
    </View>
  );
}

export function Row({ label, children, last }: { label: string; children?: ReactNode; last?: boolean }) {
  return (
    <View style={[ui.row, !last && ui.rowBorder]}>
      <Text style={ui.label}>{label}</Text>
      {children}
    </View>
  );
}

export function ToggleRow({ label, value, onChange, last }: { label: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <Row label={label} last={last}>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: NIGHT.accent, false: NIGHT.line }} />
    </Row>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={ui.seg}>
      {options.map((o) => (
        <Pressable key={String(o.value)} onPress={() => onChange(o.value)} accessibilityLabel={o.label}
          style={[ui.segItem, o.value === value && ui.segActive]}>
          <Text style={[ui.segText, o.value === value && ui.segTextActive]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ActionRow({ label, onPress, danger, last, hint }: { label: string; onPress: () => void; danger?: boolean; last?: boolean; hint?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [ui.row, !last && ui.rowBorder, pressed && { opacity: 0.6 }]}>
      <Text style={[ui.label, danger && { color: '#E2765F' }]}>{label}</Text>
      <Text style={ui.hint}>{hint ?? '›'}</Text>
    </Pressable>
  );
}

export function SwatchRow({ items, value, onChange }: {
  items: { id: string; label: string; color: string }[]; value: string; onChange: (id: string) => void;
}) {
  return (
    <View style={ui.swatches}>
      {items.map((it) => (
        <Pressable key={it.id} onPress={() => onChange(it.id)} accessibilityLabel={it.label} style={ui.swWrap}>
          <View style={[ui.sw, { backgroundColor: it.color }, it.id === value && ui.swActive]} />
          <Text style={[ui.swLabel, it.id === value && { color: NIGHT.text }]} numberOfLines={1}>{it.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const ui = StyleSheet.create({
  section: { marginBottom: 28 },
  sectionTitle: { fontFamily: FONT, fontSize: 11, letterSpacing: 2.4, color: NIGHT.accent, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4 },
  card: {
    backgroundColor: NIGHT.card, borderRadius: 16, paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,240,215,0.07)',
  },
  note: { fontFamily: FONT, fontSize: 12, color: NIGHT.muted, marginTop: 8, marginHorizontal: 4, lineHeight: 18 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: NIGHT.line },
  label: { fontFamily: FONT, fontSize: 15, color: NIGHT.text, flexShrink: 1 },
  hint: { fontFamily: FONT, fontSize: 15, color: NIGHT.muted },
  seg: { flexDirection: 'row', backgroundColor: NIGHT.bgSoft, borderRadius: 10, padding: 3 },
  segItem: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 8 },
  segActive: { backgroundColor: NIGHT.accent },
  segText: { fontFamily: FONT, fontSize: 13, color: NIGHT.muted },
  segTextActive: { color: NIGHT.bg, fontFamily: FONT_BOLD },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 12, gap: 2 },
  swWrap: { width: 50, alignItems: 'center' },
  sw: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,255,255,0.12)' },
  swActive: { borderColor: NIGHT.accent, borderWidth: 2.5 },
  swLabel: { fontFamily: FONT, fontSize: 10.5, color: NIGHT.muted, marginTop: 4 },
});
