# Ruban — consignes pour Claude

Ruban est un journal façon machine à écrire, original (rien ne doit être copié de l'appli vue en vidéo : ni nom, ni textes, ni images).
Utilisateur : écrit en français ; PC Windows 4 Go de RAM, pas de Mac. Cible actuelle : la version web (PWA installée depuis Safari), servie par Netlify à l'adresse stellular-bunny-233cf2.netlify.app.

## Publier

Netlify publie le dépôt `MIMI7AI/stellular-bunny-233cf2`, qui ne contient que le site construit. Après les vérifications : `EXPO_OFFLINE=1 CI=1 npm run build:web`, remplacer tout le contenu de ce dépôt (sauf `.git`) par celui de `dist/`, valider avec le message « Version web depuis MIMI7AI/ruban@<commit> », pousser sur `main`. Netlify met le site en ligne tout seul. Ne jamais changer l'adresse : les lettres sont rangées dans Safari, liées à elle.
Son téléphone : iPhone Air (iOS 26, Safari 26, écran ProMotion jusqu'à 120 Hz, 420 × 912 points, densité ×3). C'est l'appareil de référence des tests.
L'appli native viendra plus tard, construite dans le cloud avec EAS, quand il aura un compte Apple Developer.
Réponses : courtes, en français, texte simple sans gras ni listes, pas d'excuses ni de résumé ; ne demander que l'indispensable.

## Décider à trois voix

Avant chaque choix qui compte, faire s'affronter trois points de vue et ne garder que ce qui survit aux trois :
- l'Artisan : l'expérience, le design, la sensation d'écrire à la machine, la détente ;
- l'Ingénieur : la performance mesurée, la simplicité du code, la sécurité ;
- le Sceptique : la réalité (Safari sur iPhone, téléphone modeste, budget nul) ; il exige une mesure et refuse le superflu.

## Vérifier avant de livrer

1. `npm run check` (types, lint, tests du découpage et de la césure).
2. `EXPO_OFFLINE=1 CI=1 npm run build:web` (expo.dev est bloqué par le réseau ici : toujours EXPO_OFFLINE=1 CI=1).
3. `npm run e2e -- <dossier>` (profil iPhone Air en plein écran) : tous les contrôles à « ok » ; frappe sous 16 ms en moyenne sur 60 frappes, page pleine, processeur ralenti 4 fois (soit moins d'une image à 120 Hz avec un processeur 2 fois plus lent) ; regarder les captures.
4. Si le code natif est touché : `EXPO_OFFLINE=1 CI=1 npx expo export --platform ios --output-dir <dossier temporaire>`.
5. Pour la fluidité, mesurer avant et après dans un profil Chrome (Layout, Layerize, raster), jamais à l'intuition.

## Règles de fluidité

- À chaque frappe, seule la nouvelle lettre se dessine : `Glyph` mémoïsé, lignes fenêtrées, actions stables (`useActions`).
- Aucune `opacity` ni `transform` par lettre (chacune devient un nœud de composition) : encre en rgba, décalage en position relative.
- Ce qui bouge à chaque frappe (chariot, lampe, lettre frappée, mode écriture) passe par les transitions et animations CSS de Reanimated 4, pas par une valeur animée relancée à chaque frappe.
- Pas d'`entering`/`exiting` sur un composant redessiné à chaque frappe : sur le web, Reanimated mesure alors la mise en page à chaque mise à jour.
- La zone de saisie cachée ne revient pas à la ligne (`white-space: pre`), sinon tout le texte est remis en page à chaque frappe.
- Écran 120 Hz : tout mouvement passe par le CSS, que le navigateur joue à la fréquence de l'écran ; le JavaScript de Safari est souvent limité à 60 images/s.
- Aucun calcul lourd sur le fil principal : la mise en lignes est incrémentale, les ambiances sont fabriquées par un worker (`public/ambiance-worker.js`).
- Composants de mesure ou de décor mémoïsés : rien ne doit se redessiner à chaque frappe sans raison (vérifier en comptant les rendus).
- La courbure de la feuille est une animation CSS liée au défilement (`animation-timeline: view()`, limitée à la zone courbée par `animation-range`) quand le navigateur la connaît ; sinon, et en natif, Reanimated la calcule.

## Sécurité

- La CSP est écrite par `scripts/build-web.js` dans `_headers` : aucun script en ligne.
- Toute lettre importée passe par `sanitizeLetter` ; tout HTML généré passe par `esc` (`src/lib/letterHtml.ts`).

## À ne pas faire

- Ajouter `"type": "module"` au package.json (les scripts sont en CommonJS).
- Importer `hyphen/fr` sans `/index.js` (Node refuse l'import de dossier).
- Créer ou modifier `ios/` et `android/` à la main (générés).
