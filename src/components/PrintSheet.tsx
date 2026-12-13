// Version « page » d'une lettre, rendue hors écran pour l'export en image.
import { forwardRef, useMemo } from 'react';
import { StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { hexToRgba } from '../lib/color';
import { finishColors } from '../lib/finish';
import { longDate, pad3 } from '../lib/format';
import { paperMetrics } from '../lib/metrics';
import { FONT } from '../lib/theme';
import type { Letter } from '../lib/types';
import { lineText, wrap } from '../lib/wrap';
import { Flower } from './Flower';
import { Grain, InkLine, Patina } from './Paper';
import { Stamp } from './Stamp';

export const SHEET_W = 600;

export const PrintSheet = forwardRef<ViewInstance, { letter: Letter; text: string }>(function PrintSheet({ letter, text }, ref) {
  const m = useMemo(() => {
    const base = paperMetrics(420, letter.scale);
    const cols = Math.floor((SHEET_W - 2 * 70) / base.charW);
    return { ...base, width: SHEET_W, cols, marginX: (SHEET_W - cols * base.charW) / 2 };
  }, [letter.scale]);
  const lines = useMemo(() => wrap(text, m.cols), [text, m.cols]);
  const c = finishColors(letter.paper, letter.ink, letter.finish);
  const top = letter.photo ? 230 : 120;
  const height = Math.max(SHEET_W * 1.414, top + lines.length * m.lineH + 120);

  return (
    <View ref={ref} collapsable={false} style={{ width: SHEET_W, height, backgroundColor: c.paper }}>
      <Grain />
      {letter.finish === 'patine' && <Patina width={SHEET_W} height={height} />}
      <View style={styles.head}>
        <Text style={[styles.headText, { color: hexToRgba(c.ink, 0.55) }]}>LETTRE {pad3(letter.number)}</Text>
        <Text style={[styles.headText, { color: hexToRgba(c.ink, 0.55) }]}>{longDate(letter.createdAt)}</Text>
      </View>
      {letter.photo && (
        <View style={{ position: 'absolute', left: m.marginX - 8, top: 80 }}>
          <Stamp uri={letter.photo} date={letter.createdAt} bg={c.paper} width={96} />
        </View>
      )}
      {letter.flower !== 'aucune' && (
        <View style={{ position: 'absolute', right: 40, top: 36, transform: [{ rotate: '16deg' }] }}>
          <Flower id={letter.flower} size={48} />
        </View>
      )}
      <View style={{ position: 'absolute', left: m.marginX, top }}>
        {lines.map((l, i) => <InkLine key={i} row={i} s={lineText(text, l)} ink={c.ink} inkOpacity={c.inkOpacity} m={m} />)}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  head: { position: 'absolute', left: 70, right: 70, top: 44, flexDirection: 'row', justifyContent: 'space-between' },
  headText: { fontFamily: FONT, fontSize: 11, letterSpacing: 1.6 },
});
