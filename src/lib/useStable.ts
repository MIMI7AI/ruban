// Gestionnaires à identité stable qui appellent toujours leur dernière version :
// les composants mémoïsés qui les reçoivent ne se redessinent pas à chaque frappe.
import { useLayoutEffect, useRef, useState } from 'react';

type Fns = Record<string, (...args: never[]) => unknown>;

export function useActions<T extends Fns>(fns: T): T {
  const latest = useRef(fns);
  useLayoutEffect(() => { latest.current = fns; });
  const [stable] = useState(() => {
    const out = {} as Fns;
    for (const k of Object.keys(fns)) out[k] = (...args) => latest.current[k](...args);
    return out as T;
  });
  return stable;
}
