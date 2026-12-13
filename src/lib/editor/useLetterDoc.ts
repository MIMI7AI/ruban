// Une lettre ouverte dans l'éditeur : chargement, texte, réglages et sauvegarde automatique.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getLetter, purgeLetter, updateLetter } from '../db';
import { deletePhoto } from '../photo';
import { feedback } from '../sound';
import type { Letter, LetterPatch } from '../types';

export function useLetterDoc(id: string, onLoaded: (l: Letter) => void) {
  const [letter, setLetter] = useState<Letter | null>(null);
  const [text, setTextState] = useState('');
  const [saved, setSaved] = useState(true);
  const letterRef = useRef<Letter | null>(null);
  const textRef = useRef('');
  const persisted = useRef('');
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => { onLoadedRef.current = onLoaded; });

  useEffect(() => {
    let alive = true;
    getLetter(id).then((l) => {
      if (!alive || !l) return;
      letterRef.current = l;
      textRef.current = l.text;
      persisted.current = l.text;
      setLetter(l);
      setTextState(l.text);
      onLoadedRef.current(l);
    });
    return () => { alive = false; };
  }, [id]);

  /** Sauvegarde : 400 ms après la dernière frappe, en quittant, et en arrière-plan. */
  const persist = useCallback(async (leaving = false) => {
    const l = letterRef.current;
    if (!l) return;
    const t = textRef.current;
    if (leaving && t.trim().length === 0) {
      await purgeLetter(l.id);
      return;
    }
    if (t !== persisted.current) {
      persisted.current = t;
      await updateLetter(l.id, { text: t });
    }
    setSaved(textRef.current === persisted.current);
  }, []);

  useEffect(() => {
    const h = setTimeout(() => { persist(); }, 400);
    return () => clearTimeout(h);
  }, [text, persist]);

  useFocusEffect(useCallback(() => () => { persist(true); }, [persist]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') persist(); });
    return () => sub.remove();
  }, [persist]);

  const setText = useCallback((t: string) => {
    textRef.current = t;
    setSaved(false);
    setTextState(t);
  }, []);

  const patch = useCallback((p: LetterPatch) => {
    const l = letterRef.current;
    if (!l) return;
    if ('photo' in p && l.photo && l.photo !== p.photo) deletePhoto(l.photo);
    const next = { ...l, ...p };
    letterRef.current = next;
    setLetter(next);
    updateLetter(l.id, p).catch(() => {});
    feedback.select();
  }, []);

  /** Après la corbeille : plus rien à sauvegarder. */
  const detach = useCallback(() => { letterRef.current = null; }, []);

  return { letter, text, saved, setText, patch, persist, detach, letterRef, textRef };
}
