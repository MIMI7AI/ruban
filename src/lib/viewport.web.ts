// Dans Safari, le clavier réduit la « zone visible » sans changer la page : on suit visualViewport.
import { useEffect, useState } from 'react';

export function useVisualViewport(): { height: number; top: number } | null {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const [s, setS] = useState(() => (vv ? { height: vv.height, top: vv.offsetTop } : null));
  useEffect(() => {
    if (!vv) return;
    const on = () => {
      setS({ height: vv.height, top: vv.offsetTop });
      if (window.scrollY) window.scrollTo(0, 0);
    };
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); };
  }, [vv]);
  return s;
}
