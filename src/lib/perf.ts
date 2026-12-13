// Mesure de fluidité de l'éditeur (écran caché : appui long sur le compteur).
export const perf = {
  enabled: false,
  start: 0,
  samples: [] as number[],
  /** à appeler au moment de la frappe */
  begin() { if (this.enabled) this.start = performance.now(); },
  /** à appeler une fois l'écran mis à jour */
  end() {
    if (!this.enabled || !this.start) return;
    this.samples.push(performance.now() - this.start);
    if (this.samples.length > 60) this.samples.shift();
    this.start = 0;
  },
};
