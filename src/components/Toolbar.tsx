// Barre d'outils flottante (pilule translucide) et ses palettes.
import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { CAN_AMBIANCE } from '../lib/sound';
import { FONT, FLOWERS, INKS, NIGHT, PAPERS, type FlowerId, type InkId, type PaperId } from '../lib/theme';
import type { Ambiance, LightMode } from '../lib/types';
import { FlowerDot } from './Flower';

export type Panel = null | 'fleur' | 'papier' | 'encre' | 'ambiance';

const IC = '#DCD2C0';
const S = 1.4;

const Icons = {
  chevron: (open: boolean) => (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d={open ? 'M15 5 L8 12 L15 19' : 'M9 5 L16 12 L9 19'} stroke={IC} strokeWidth={S} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  ),
  tray: () => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Rect x={7} y={4} width={12} height={8} rx={1} fill={IC} opacity={0.55} />
      <Path d="M9 7 H17 M9 9.5 H15" stroke="#4A4237" strokeWidth={1.1} />
      <Path d="M3 12 H9 L10.5 15 H15.5 L17 12 H23 V21 a1 1 0 0 1 -1 1 H4 a1 1 0 0 1 -1 -1 Z" fill={IC} />
    </Svg>
  ),
  flower: () => (
    <Svg width={24} height={26} viewBox="0 0 24 26">
      <G transform="translate(12 9)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <Path key={a} d="M0 -1.5 C -2.2 -4, -1.6 -7.5, 0 -8.2 C 1.6 -7.5, 2.2 -4, 0 -1.5 Z" fill={IC} transform={`rotate(${a})`} />
        ))}
        <Circle r={2.3} fill="#5A5145" />
      </G>
      <Path d="M12 15 C 12 19, 11 22, 11 25 M11.5 21 C 14 19, 16 19.5, 17 18.5" stroke={IC} strokeWidth={1.4} fill="none" strokeLinecap="round" />
    </Svg>
  ),
  papers: () => (
    <Svg width={24} height={26} viewBox="0 0 24 26">
      <Path d="M8 3 H18 L21 6 V21 H8 Z" fill="none" stroke={IC} strokeWidth={S} strokeLinejoin="round" transform="rotate(6 14 12)" />
      <Path d="M4 5 H14 L17 8 V23 H4 Z" fill="#5A5145" stroke={IC} strokeWidth={S} strokeLinejoin="round" />
    </Svg>
  ),
  reel: () => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Circle cx={12} cy={12} r={9} stroke={IC} strokeWidth={S} fill="none" />
      {[0, 120, 240].map((a) => <Circle key={a} cx={12} cy={7.2} r={2} fill={IC} transform={`rotate(${a} 12 12)`} />)}
      <Circle cx={12} cy={12} r={1.2} fill={IC} />
      <Path d="M17 20.5 C 19 23, 22 23, 24 21" stroke={IC} strokeWidth={S} fill="none" strokeLinecap="round" />
    </Svg>
  ),
  lamp: (on: boolean) => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Path d="M8 23 H16 M12 23 V14 L8 9" stroke={IC} strokeWidth={S} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M6 4 L13 2 L15 8 L9 10 Z" fill={on ? NIGHT.accent : IC} />
      {on && <Path d="M16 10 L19 12 M15 12.5 L17 15 M17.5 7.5 L21 8.5" stroke={NIGHT.accent} strokeWidth={1.3} strokeLinecap="round" />}
    </Svg>
  ),
  dial: () => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Circle cx={13} cy={13} r={8} stroke={IC} strokeWidth={S} fill="none" />
      {[0, 90, 180, 270].map((a) => <Path key={a} d="M13 2 V4.5" stroke={IC} strokeWidth={S} strokeLinecap="round" transform={`rotate(${a} 13 13)`} />)}
      <Path d="M13 13 L17 9" stroke={IC} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={13} cy={13} r={1.6} fill={IC} />
    </Svg>
  ),
  separator: () => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      {[2, 8, 14, 20].map((x) => <Rect key={x} x={x} y={12} width={4} height={2} rx={1} fill={IC} />)}
    </Svg>
  ),
  rain: (c = IC) => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Path d="M7 15 a4.5 4.5 0 0 1 1 -8.9 a6 6 0 0 1 11.3 1.9 a3.6 3.6 0 0 1 -0.3 7 Z" fill="none" stroke={c} strokeWidth={S} strokeLinejoin="round" />
      {[8, 13, 18].map((x) => <Path key={x} d={`M${x} 18 l-1.2 3`} stroke={c} strokeWidth={S} strokeLinecap="round" />)}
    </Svg>
  ),
  fire: (c = IC) => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Path d="M13 3 C 15 8, 20 10, 20 15.5 a7 7 0 0 1 -14 0 C 6 12, 8 10, 9.5 8 C 10 11, 11.5 12, 12.5 12 C 12 9, 12 6, 13 3 Z" fill="none" stroke={c} strokeWidth={S} strokeLinejoin="round" />
    </Svg>
  ),
  silence: (c = IC) => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Path d="M17.5 17.5 A8 8 0 1 1 10 4.5 a6.5 6.5 0 0 0 7.5 13 Z" fill="none" stroke={c} strokeWidth={S} strokeLinejoin="round" />
    </Svg>
  ),
  keyboard: () => (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Rect x={3} y={4} width={20} height={12} rx={2} stroke={IC} strokeWidth={S} fill="none" />
      {[7, 11, 15, 19].map((x) => <Rect key={x} x={x - 1} y={8} width={2} height={2} fill={IC} />)}
      <Path d="M9 20 L13 23 L17 20" stroke={IC} strokeWidth={S} fill="none" strokeLinecap="round" />
    </Svg>
  ),
};

const AMBIANCES: { id: Ambiance; label: string; icon: (c?: string) => React.ReactNode }[] = [
  { id: 'aucune', label: 'Silence', icon: Icons.silence },
  { id: 'pluie', label: 'Pluie', icon: Icons.rain },
  { id: 'feu', label: 'Feu', icon: Icons.fire },
];

function Swatch({ color, active, onPress, label }: { color: string; active: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={styles.swatchWrap}>
      <View style={[styles.swatch, { backgroundColor: color }, active && styles.swatchActive]} />
      <Text style={[styles.swatchLabel, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

type Props = {
  panel: Panel;
  setPanel: (p: Panel) => void;
  more: boolean;
  setMore: (v: boolean) => void;
  paper: PaperId;
  ink: InkId;
  flower: FlowerId;
  mode: LightMode;
  ambiance: Ambiance;
  keyboardOpen: boolean;
  onOpenSettings: () => void;
  onBox: () => void;
  onSeparator: () => void;
  onPaper: (p: PaperId) => void;
  onInk: (i: InkId) => void;
  onFlower: (f: FlowerId) => void;
  onMode: (m: LightMode) => void;
  onAmbiance: (a: Ambiance) => void;
  onHideKeyboard: () => void;
};

export const Toolbar = memo(function Toolbar(p: Props) {
  const toggle = (x: Panel) => p.setPanel(p.panel === x ? null : x);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {p.panel && (
        <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(140)} style={[styles.card, styles.panel]}>
          {p.panel === 'fleur' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.row}>
              {FLOWERS.map((f) => (
                <Pressable key={f.id} onPress={() => p.onFlower(f.id)} style={styles.swatchWrap} accessibilityLabel={`Fleur ${f.label}`}>
                  <View style={[styles.swatch, styles.flowerSwatch, p.flower === f.id && styles.swatchActive]}>
                    {f.id === 'aucune' ? <Text style={styles.none}>∅</Text> : <FlowerDot id={f.id} size={22} />}
                  </View>
                  <Text style={[styles.swatchLabel, p.flower === f.id && { color: '#fff' }]}>{f.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {p.panel === 'papier' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.row}>
              {PAPERS.map((x) => (
                <Swatch key={x.id} color={x.color} label={x.label} active={p.paper === x.id} onPress={() => p.onPaper(x.id)} />
              ))}
            </ScrollView>
          )}
          {p.panel === 'ambiance' && (
            <View style={styles.row}>
              {AMBIANCES.map((a) => (
                <Pressable key={a.id} onPress={() => p.onAmbiance(a.id)} style={styles.swatchWrap} accessibilityLabel={`Ambiance ${a.label}`}>
                  <View style={[styles.swatch, styles.flowerSwatch, p.ambiance === a.id && styles.swatchActive]}>{a.icon('#EFE6D6')}</View>
                  <Text style={[styles.swatchLabel, p.ambiance === a.id && { color: '#fff' }]}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {p.panel === 'encre' && (
            <View style={styles.row}>
              {INKS.map((x) => (
                <Swatch key={x.id} color={x.color} label={x.label} active={p.ink === x.id} onPress={() => p.onInk(x.id)} />
              ))}
            </View>
          )}
        </Animated.View>
      )}

      <View style={[styles.card, styles.bar]}>
        <Btn label={p.more ? 'Moins d’outils' : 'Plus d’outils'} onPress={() => p.setMore(!p.more)}>{Icons.chevron(p.more)}</Btn>
        {p.more ? (
          <>
            <Btn label="Séparateur" onPress={p.onSeparator}>{Icons.separator()}</Btn>
            {CAN_AMBIANCE && (
              <Btn label="Ambiance" active={p.panel === 'ambiance'} onPress={() => toggle('ambiance')}>
                {(AMBIANCES.find((a) => a.id === p.ambiance) ?? AMBIANCES[0]).icon()}
              </Btn>
            )}
            {p.keyboardOpen && <Btn label="Ranger le clavier" onPress={p.onHideKeyboard}>{Icons.keyboard()}</Btn>}
            <View style={{ flex: 1 }} />
          </>
        ) : (
          <>
            <Btn label="Boîte" onPress={p.onBox}>{Icons.tray()}</Btn>
            <Btn label="Fleur" active={p.panel === 'fleur'} onPress={() => toggle('fleur')}>{Icons.flower()}</Btn>
            <Btn label="Papier" active={p.panel === 'papier'} onPress={() => toggle('papier')}>{Icons.papers()}</Btn>
            <Btn label="Encre" active={p.panel === 'encre'} onPress={() => toggle('encre')}>{Icons.reel()}</Btn>
            <Btn label={p.mode === 'veilleuse' ? 'Veilleuse' : 'Plein jour'} onPress={() => p.onMode(p.mode === 'veilleuse' ? 'jour' : 'veilleuse')}>
              {Icons.lamp(p.mode === 'veilleuse')}
            </Btn>
          </>
        )}
        <View style={styles.divider} />
        <Btn label="Réglages de la lettre" onPress={p.onOpenSettings}>{Icons.dial()}</Btn>
      </View>
    </View>
  );
});

function Btn({ children, onPress, active, label }: { children: React.ReactNode; onPress: () => void; active?: boolean; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [styles.btn, active && styles.btnActive, pressed && { opacity: 0.55 }]}>
      {children}
    </Pressable>
  );
}


const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  card: {
    backgroundColor: 'rgba(172,160,140,0.5)', borderRadius: 24,
    borderWidth: 1, borderColor: 'rgba(225,208,178,0.4)',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44, paddingHorizontal: 6 },
  btn: { width: 40, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', transform: [{ scale: 0.8 }] },
  btnActive: { backgroundColor: 'rgba(255,240,210,0.18)' },
  divider: { width: StyleSheet.hairlineWidth, height: 26, backgroundColor: 'rgba(235,215,175,0.5)' },
  none: { color: IC, fontSize: 18 },
  panel: { borderRadius: 22, paddingVertical: 12 },
  row: { flexDirection: 'row', paddingHorizontal: 10, gap: 4 },
  swatchWrap: { alignItems: 'center', width: 56 },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)' },
  swatchActive: { borderColor: NIGHT.accent, borderWidth: 2.5 },
  flowerSwatch: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(40,34,28,0.5)' },
  swatchLabel: { marginTop: 4, fontSize: 11, color: '#E3D6BE', fontFamily: FONT },
});
