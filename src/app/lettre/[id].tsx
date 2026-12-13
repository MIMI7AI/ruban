// L'éditeur machine à écrire : papier plein écran, rail, chariot et lumière de lampe.
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, Share, StyleSheet, TextInput, View,
  useWindowDimensions, type ScrollViewInstance, type ViewInstance, type TextInputInstance, type TextInputSelectionChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CurlShade, type CurlParams } from '../../components/Curl';
import { EditorHeader, HEADER_H } from '../../components/EditorHeader';
import { Carriage, LampLight, Rail } from '../../components/Machine';
import { LetterSheet } from '../../components/LetterSheet';
import { Paper } from '../../components/Paper';
import { PerfMeter } from '../../components/PerfMeter';
import { PrintSheet, SHEET_W } from '../../components/PrintSheet';
import { Toolbar, type Panel } from '../../components/Toolbar';
import { trashLetter } from '../../lib/db';
import { useLetterDoc } from '../../lib/editor/useLetterDoc';
import { CAN_EXPORT_IMAGE, exportImage, exportMarkdown, exportPdf, type PageSize } from '../../lib/export';
import { finishColors } from '../../lib/finish';
import { paperMetrics } from '../../lib/metrics';
import { perf } from '../../lib/perf';
import { pickStampPhoto } from '../../lib/photo';
import { useSettings } from '../../lib/settings';
import { feedback, setAmbiance } from '../../lib/sound';
import { PAGE_LIMIT, SEPARATOR, type FlowerId, type InkId, type PaperId } from '../../lib/theme';
import type { Ambiance, LightMode } from '../../lib/types';
import { useActions } from '../../lib/useStable';
import { useVisualViewport } from '../../lib/viewport';
import { locate, offsetAt, wrap } from '../../lib/wrap';

const PLACEHOLDERS = ['Une première ligne ?', 'Commence par la météo.', 'Un sourire, aujourd’hui ?'];
const BELL_FROM_END = 5;
const SAMPLE = 'Il pleuvait doucement sur la ville et la machine tapait au rythme des gouttes. ';
const WEB = Platform.OS === 'web';
// à-coup du papier : appli native seulement ; sur le web, une vue simple (aucun calcul d'animation)
const Kick = (WEB ? View : Animated.View) as typeof Animated.View;

export default function LetterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width, height: winH } = useWindowDimensions();
  const vv = useVisualViewport(); // web : zone visible quand le clavier est ouvert
  const insets = useSafeAreaInsets();
  const { settings, set } = useSettings();
  const night = settings.mode === 'veilleuse';

  const inputRef = useRef<TextInputInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const printRef = useRef<ViewInstance>(null);

  const [sel, setSel] = useState(0);
  const [freshAt, setFreshAt] = useState(-1);
  const doc = useLetterDoc(String(id), (l) => {
    setSel(l.text.length);
    setTimeout(() => inputRef.current?.focus(), 380);
  });
  const { letter, text, saved, setText, patch, persist, letterRef, textRef } = doc;

  const [panel, setPanel] = useState<Panel>(null);
  const [more, setMore] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stageH, setStageH] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showPerf, setShowPerf] = useState(false);
  const [placeholder] = useState(() => PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)]);

  // fond sonore pendant l'écriture
  useEffect(() => {
    setAmbiance(settings.ambiance);
    return () => setAmbiance('aucune');
  }, [settings.ambiance]);

  // ---- mise en page
  const m = useMemo(() => paperMetrics(width, letter?.scale ?? 1), [width, letter?.scale]);
  const lines = useMemo(() => wrap(text, m.cols), [text, m.cols]);
  const cursor = useMemo(() => locate(lines, sel), [lines, sel]);
  const live = useRef({ cursor, lines, sel });
  useLayoutEffect(() => { live.current = { cursor, lines, sel }; perf.end(); });

  // Le rail reste à la même hauteur à l'écran, clavier ouvert ou non, tant qu'il y a la place.
  const railY = Math.round(Math.max(insets.top + HEADER_H + 90, Math.min(winH * 0.47, stageH - 150)));

  // La feuille s'enroule vers l'arrière au-dessus de y0, jusqu'au haut de l'écran.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scrollY.value = e.contentOffset.y; });
  const curlY0 = Math.round(insets.top + HEADER_H + (railY - insets.top - HEADER_H) * 0.5);
  const curlR = Math.max(40, curlY0 - insets.top - 6);
  const curl = useMemo<CurlParams>(() => ({ scrollY, y0: curlY0, r: curlR, H: stageH }), [scrollY, curlY0, curlR, stageH]);

  // le papier remonte ligne par ligne
  useLayoutEffect(() => {
    if (stageH) scrollRef.current?.scrollTo({ y: (cursor.line + 1) * m.lineH + 26, animated: true });
  }, [cursor.line, stageH, railY, m.lineH, letter?.id]);

  // le chariot (et la lampe) suivent le curseur, par transition CSS
  const carriageX = m.marginX + cursor.col * m.charW;

  // petit à-coup du papier à chaque frappe (appli native seulement : dans Safari il ferait recomposer toute la feuille)
  const kick = useSharedValue(0);
  const kickStyle = useAnimatedStyle(() => ({ transform: [{ translateY: kick.value }] }));
  // en écrivant, l'interface s'efface pour ne laisser que la feuille ; elle revient à la moindre pause
  const [calm, setCalm] = useState(false);
  const calmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(calmTimer.current), []);
  const settle = (on: boolean) => {
    clearTimeout(calmTimer.current);
    setCalm(on);
    if (on) calmTimer.current = setTimeout(() => setCalm(false), 2300);
  };
  const chromeStyle = { opacity: calm ? 0.18 : 1, transitionProperty: 'opacity', transitionDuration: calm ? 700 : 450 } as const;

  // ---- frappe
  const onChangeText = (next: string) => {
    perf.begin();
    const prev = textRef.current;
    const delta = next.length - prev.length;
    let i = 0;
    while (i < prev.length && i < next.length && prev[i] === next[i]) i++;
    const newSel = delta > 0 ? i + delta : i;
    const before = live.current.cursor;
    const after = locate(wrap(next, m.cols), newSel);

    let fresh = -1;
    if (delta > 0) {
      if (after.line > before.line) feedback.carriageReturn();
      else if (next[i] === ' ') feedback.space();
      else {
        feedback.key((after.col / m.cols) * 2 - 1);
        if (!WEB) kick.set(withSequence(withTiming(0.8, { duration: 30 }), withTiming(0, { duration: 70 })));
        if (delta === 1 && next[i] !== '\n') fresh = i;
      }
      const bellCol = m.cols - BELL_FROM_END;
      if (after.line === before.line && before.col < bellCol && after.col >= bellCol) feedback.bell();
      if (!panel) settle(true);
    } else if (delta < 0) {
      feedback.back();
    }

    setText(next);
    setSel(newSel);
    setFreshAt(fresh);
  };

  const onSelectionChange = (e: TextInputSelectionChangeEvent) => setSel(e.nativeEvent.selection.end);

  const placeCaret = (off: number) => {
    setSel(off);
    setFreshAt(-1);
    inputRef.current?.focus();
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (input && typeof input.setSelection === 'function') input.setSelection(off, off);
    });
  };

  // ---- actions (identité stable : barre d'outils, en-tête et réglages ne se redessinent pas à chaque frappe)
  const act = useActions({
    tapPaper(line: number, col: number) {
      const ls = live.current.lines;
      setPanel(null);
      settle(false);
      if (!Number.isFinite(line) || !Number.isFinite(col) || line >= ls.length) placeCaret(textRef.current.length);
      else placeCaret(line < 0 ? 0 : offsetAt(ls, line, col));
    },
    separator() {
      const t = textRef.current;
      const s = Math.min(live.current.sel, t.length);
      const before = t.slice(0, s), after = t.slice(s);
      const ins = (before.length && !before.endsWith('\n') ? '\n' : '') + SEPARATOR + (after.startsWith('\n') ? '' : '\n');
      if (PAGE_LIMIT && t.length + ins.length > PAGE_LIMIT) return;
      setText(before + ins + after);
      feedback.carriageReturn();
      placeCaret(s + ins.length + (after.startsWith('\n') ? 1 : 0));
    },
    async pickPhoto() {
      try {
        const uri = await pickStampPhoto();
        if (uri) patch({ photo: uri });
      } catch {
        Alert.alert('Photo', 'Impossible d’ouvrir les photos. Vérifie l’accès dans Réglages > Confidentialité.');
      }
    },
    async exportImage() {
      const l = letterRef.current;
      if (!l || !CAN_EXPORT_IMAGE) return;
      setExporting(true);
      await new Promise((r) => setTimeout(r, 350)); // laisse la page hors écran se dessiner
      try { await exportImage(printRef, l); } catch { Alert.alert('Export', 'L’image n’a pas pu être créée.'); }
      setExporting(false);
    },
    async exportMarkdown() {
      const l = letterRef.current;
      if (!l) return;
      await persist();
      try { await exportMarkdown({ ...l, text: textRef.current }); } catch { Alert.alert('Export', 'Le fichier Markdown n’a pas pu être créé.'); }
    },
    async exportPdf(size: PageSize) {
      const l = letterRef.current;
      if (!l) return;
      await persist();
      try { await exportPdf({ ...l, text: textRef.current }, size); } catch { if (!WEB) Alert.alert('Export', 'Le PDF n’a pas pu être créé.'); }
    },
    async trash() {
      const l = letterRef.current;
      if (!l) return;
      await persist();
      await trashLetter(l.id);
      doc.detach();
      setSheet(false);
      router.back();
    },
    saveAsDefault() {
      const l = letterRef.current;
      if (!l) return;
      set('defaults', { paper: l.paper, ink: l.ink, flower: l.flower, finish: l.finish, machine: l.machine, scale: l.scale });
      feedback.select();
      if (!WEB) Alert.alert('Nouvelles lettres', 'Les prochaines lettres commenceront avec ces réglages.');
    },
    share() {
      if (textRef.current.trim()) Share.share({ message: textRef.current }).catch(() => {});
    },
    fillPage() {
      const t = textRef.current;
      const room = (PAGE_LIMIT || 3000) - t.length;
      if (room <= 0) return;
      const next = t + SAMPLE.repeat(Math.ceil(room / SAMPLE.length)).slice(0, room);
      setText(next);
      placeCaret(next.length);
    },
    openSettings() { setPanel(null); inputRef.current?.blur(); setSheet(true); },
    back() { router.back(); },
    paper(paper: PaperId) { patch({ paper }); },
    ink(ink: InkId) { patch({ ink }); },
    flower(flower: FlowerId) { patch({ flower }); },
    mode(v: LightMode) { set('mode', v); feedback.select(); },
    ambiance(v: Ambiance) { set('ambiance', v); feedback.select(); },
    hideKeyboard() { inputRef.current?.blur(); },
    closeSheet() { setSheet(false); },
    removePhoto() { patch({ photo: null }); },
    togglePerf() { feedback.select(); setShowPerf((v) => !v); },
    closePerf() { setShowPerf(false); },
  });

  // ---- rendu
  const colors = finishColors(letter?.paper ?? 'creme', letter?.ink ?? 'noir', letter?.finish ?? 'original');
  const machine = letter?.machine ?? 'anthracite';

  return (
    <View style={[styles.root, { backgroundColor: colors.paper },
      vv && { position: 'absolute', left: 0, right: 0, top: vv.top, height: vv.height, flex: undefined }]}>
      <StatusBar style={night ? 'light' : 'dark'} />

      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.root} onLayout={(e) => setStageH(e.nativeEvent.layout.height)}>
          {stageH > 0 && letter && (
            <Kick style={[StyleSheet.absoluteFill, WEB ? null : kickStyle]}>
              <Animated.ScrollView ref={scrollRef} onScroll={onScroll} scrollEventThrottle={16}
                showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
                <Paper
                  m={m} padTop={railY} padBottom={stageH} text={text} lines={lines} letter={letter} freshAt={freshAt} curl={curl}
                  placeholder={WEB && !focused ? 'Touche le papier pour écrire.' : placeholder} onTap={act.tapPaper}
                />
              </Animated.ScrollView>
            </Kick>
          )}

          {stageH > 0 && <CurlShade width={width} y0={curlY0} r={curlR} night={night} />}
          {stageH > 0 && <LampLight on={night} x={carriageX} charW={m.charW} width={width} height={stageH} railY={railY} />}
          {stageH > 0 && <Rail width={width} y={railY + 6} machine={machine} />}
          {stageH > 0 && (
            <Carriage x={carriageX} y={railY + 6} charW={m.charW} saved={saved} sound={settings.sound}
              nearMargin={cursor.col >= m.cols - BELL_FROM_END} machine={machine} />
          )}

          <TextInput
            ref={inputRef} value={text} onChangeText={onChangeText} onSelectionChange={onSelectionChange}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            multiline autoCorrect={false} spellCheck={false} autoCapitalize="sentences"
            keyboardAppearance={night ? 'dark' : 'light'} maxLength={PAGE_LIMIT ?? undefined}
            caretHidden scrollEnabled={false} style={styles.hiddenInput}
          />

          <Animated.View style={[styles.toolbar, { paddingBottom: focused ? 0 : insets.bottom }, chromeStyle]} pointerEvents="box-none">
            <Toolbar
              panel={panel} setPanel={setPanel} more={more} setMore={setMore}
              paper={letter?.paper ?? 'creme'} ink={letter?.ink ?? 'noir'} flower={letter?.flower ?? 'aucune'}
              mode={settings.mode} ambiance={settings.ambiance} keyboardOpen={focused}
              onOpenSettings={act.openSettings} onBox={act.back} onSeparator={act.separator}
              onPaper={act.paper} onInk={act.ink} onFlower={act.flower} onMode={act.mode} onAmbiance={act.ambiance}
              onHideKeyboard={act.hideKeyboard}
            />
          </Animated.View>
        </View>
      </KeyboardAvoidingView>

      {letter && (
        <LetterSheet
          visible={sheet} onClose={act.closeSheet} letter={letter} settings={settings}
          onPatch={patch} onSetting={set} onPickPhoto={act.pickPhoto} onRemovePhoto={act.removePhoto}
          onExportImage={act.exportImage} onExportPdf={act.exportPdf} onExportMarkdown={act.exportMarkdown} onTrash={act.trash} onSaveAsDefault={act.saveAsDefault}
        />
      )}

      {/* page hors écran, dessinée seulement pendant l'export en image */}
      {exporting && letter && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: width + 40, width: SHEET_W }}>
          <PrintSheet ref={printRef} letter={letter} text={text} />
        </View>
      )}

      <Animated.View style={[styles.header, chromeStyle]} pointerEvents="box-none">
        <EditorHeader top={insets.top} color={night ? '#CFC5B4' : colors.ink} count={text.length}
          onBack={act.back} onShare={act.share} onPerf={act.togglePerf} />
      </Animated.View>
      {showPerf && <PerfMeter top={insets.top + HEADER_H} onFill={act.fillPage} onClose={act.closePerf} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { position: 'absolute', left: 0, right: 0, top: 0 },
  toolbar: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // fontSize 16 : en dessous, Safari zoome sur le champ au moment de la frappe
  // sans retour à la ligne : 1 px de large, le texte entier se recalculait en milliers de lignes à chaque frappe
  hiddenInput: { position: 'absolute', top: 0, left: 0, width: 1, height: 1, opacity: 0, color: 'transparent', fontSize: 16, ...(WEB ? ({ whiteSpace: 'pre' } as object) : null) },
});
