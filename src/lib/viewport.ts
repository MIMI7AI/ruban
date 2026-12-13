// Sur iPhone natif, rien à faire : le clavier est géré par KeyboardAvoidingView.
export function useVisualViewport(): { height: number; top: number } | null {
  return null;
}
