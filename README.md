# Ruban — journal machine à écrire

Appli iPhone (Expo + React Native + TypeScript), installée comme appli web depuis Safari, gratuitement. Ruban est un nom provisoire : on le change dans `app.json`.

## Ce que fait la phase 1

- **Ouverture** : la machine tape un petit mot selon l'heure, le chariot glisse, la cloche sonne. Touchez l'écran pour passer.
- **Boîte** : lettres numérotées (001, 002…), groupées par mois, avec date, aperçu et fleur. Recherche par mot ou numéro, bouton + pour une nouvelle lettre. Un appui long met une lettre de côté.
- **Éditeur** :
  - le papier occupe tout l'écran, avec une texture parsemée de petites impuretés ;
  - en mode Veilleuse, la pièce est sombre et une lumière de lampe chaude suit le chariot ;
  - un rail noir traverse l'écran ; le chariot porte un guide de frappe en T et trois témoins :
    vert = lettre enregistrée, orange = son actif, rouge = proche de la marge ;
  - chaque lettre est frappée dans sa case, avec sa propre pression d'encre, un léger décalage et une légère inclinaison ;
  - colonne étroite, interligne serré, le papier remonte ligne par ligne et fait un petit à-coup à chaque frappe ;
  - retour à la ligne automatique sur les mots, cloche à 6 caractères de la marge ;
  - compteur « 70 / 3 000 » et bouton de partage du texte en haut ;
  - touchez le papier pour placer le curseur.
- **Barre d'outils flottante** :
  - › : plus d'outils (séparateur, ranger le clavier) ;
  - Boîte, fleur, papiers, ruban d'encre, lampe (Veilleuse / Plein jour) ;
  - réglages : son et vibrations.
- **Sauvegarde locale** (SQLite) : à chaque pause dans la frappe, en quittant la lettre et quand l'appli passe en arrière-plan. Une lettre laissée vide n'est pas gardée.
- **Assets originaux** : la texture et les sons sont générés par `scripts/generate-assets.js`. Polices libres : Special Elite pour l'encre (Apache 2.0), Courier Prime pour l'interface (OFL).

## Ce qu'ajoute la phase 2

- **Réglages de la lettre** (bouton cadran de la barre d'outils) :
  - papier, encre, finition Original / Patiné (papier vieilli, bords roussis, encre passée), taille du ruban 100 / 112 / 125 % ;
  - tampon photo : une photo de la galerie collée en haut de la lettre, façon timbre dentelé avec cachet daté ;
  - marque-page fleuri, machine et rail Anthracite ou Chalk ;
  - son de frappe, cloche de marge, retours tactiles ;
  - export : image de la page (PNG) ou fichier Markdown (.md), PDF imprimable A4, Letter ou A5, avec la police machine, le papier, la fleur et la photo ;
  - « utiliser ces réglages pour les nouvelles lettres » et « mettre à la corbeille ».
- **Réglages généraux** (bouton cadran de la Boîte) : réglages par défaut des nouvelles lettres, frappe, lumière, verrouillage Face ID, corbeille, état de la sauvegarde.
- **Corbeille** : restaurer ou effacer ; les lettres y restent 30 jours puis sont effacées automatiquement.
- **Face ID** : quand il est activé, Ruban se verrouille dès qu'il passe en arrière-plan.

## Écriture et détente

- **Césure** : en bout de ligne, le mot est coupé à la syllabe avec un tiret (« gar- / der »), selon les règles du français. Au moins deux lettres avant la coupe et trois après ; un mot déjà composé (« peut-être ») est coupé à son tiret.
- **Ambiances** (barre d'outils → plus → Ambiance, ou Réglages) : silence, pluie ou feu de cheminée, générés en direct, sans fichier ni boucle audible. Le son joue même iPhone en mode silencieux.
- **Sons de machine** : six frappes différentes (doigt, barre, cylindre, échappement), placées à gauche ou à droite selon la colonne ; retour chariot complet (levier, interligne, glissé, butée) ; cloche de marge.
- **Mode écriture** : dès qu'on tape, l'en-tête et la barre d'outils s'estompent ; ils reviennent à la moindre pause.

## Animations et fluidité

- La feuille s'enroule vers l'arrière en haut de l'écran : les lignes déjà tapées se courbent, rapetissent et passent dans l'ombre. En faisant défiler la feuille vers le bas, elles se redéroulent.
- Chaque lettre frappée claque sur le papier ; la fleur tombe en tournant ; le tampon s'écrase sur la feuille.
- Le chariot, la lampe, la lettre frappée, le mode écriture, l'écran d'ouverture et la courbure de la feuille sont des animations CSS : le navigateur les joue à la fréquence de l'écran (jusqu'à 120 Hz sur iPhone Air), sans JavaScript à chaque image.
- À chaque frappe, seule la nouvelle lettre est dessinée ; seules les lignes visibles existent à l'écran ; aucune lettre ne crée de calque.
- **Mesure cachée** : appui long sur le compteur de caractères. Elle affiche les images par seconde et le temps entre une frappe et l'écran ; « Remplir la page » met 3 000 caractères pour tester le pire cas.

## Sécurité

- Le site n'exécute que ses propres scripts (en-têtes `_headers` : CSP stricte, pas d'iframe, pas de référent, HTTPS forcé). Netlify et Cloudflare lisent ce fichier.
- Une copie de secours importée est vérifiée champ par champ (identifiants, couleurs, dates, photo) : un fichier piégé ne peut rien injecter.
- Rien ne quitte l'iPhone : pas de serveur, pas de compte, pas de mesure d'audience.

## Vérifier

- `npm run check` : types, lint, tests du découpage et de la césure.
- `npm run build:web` puis `npm run e2e` : ouvre le site comme un iPhone Air en plein écran, avec un processeur 4 fois plus lent, tape, mesure, teste la césure, les ambiances, un import piégé, le hors-ligne, et échoue à la moindre erreur ou violation de sécurité.

## Installer Ruban sur l'iPhone (gratuit, version web)

Ruban s'installe depuis Safari comme une appli : icône sur l'écran d'accueil, plein écran, marche sans internet.
Les lettres restent dans l'iPhone (rien n'est envoyé sur internet).

### 1. Mettre le site en ligne (une seule fois, depuis le PC)

1. Dézipper `ruban-site.zip` : on obtient les fichiers du site (le contenu du dossier `dist`).
2. Aller sur https://app.netlify.com/drop et créer un compte gratuit.
3. Glisser le dossier `dist` dans la page. Netlify donne une adresse du genre `https://quelque-chose.netlify.app`.
   Dans les réglages du site, on peut la renommer (par exemple `ruban-matys.netlify.app`).
   Avec Cloudflare : Workers et Pages → Créer → Pages → Téléverser des fichiers, puis glisser le dossier `dist` depuis le PC.

### 2. Installer sur l'iPhone

1. Ouvrir l'adresse dans **Safari** (pas Chrome).
2. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
3. Ouvrir Ruban depuis son icône (et non depuis Safari, sinon les lettres seraient rangées à part).

### Mettre à jour

Quand Claude livre une nouvelle version : `npm install`, `npm run build:web`, puis glisser le nouveau dossier `dist`
dans la page **Deploys** du site sur Netlify. Sur l'iPhone, la nouvelle version s'installe au lancement suivant
(fermer et rouvrir Ruban une ou deux fois). Les lettres ne bougent pas.

### Copie de secours

Les lettres vivent dans Safari sur l'iPhone : si on supprime l'icône Ruban, elles partent avec.
Dans **Réglages → Copie de secours**, faire régulièrement une copie et la ranger dans Fichiers ou iCloud Drive.
« Récupérer une copie » remet les lettres.

### Différences avec une appli de l'App Store

- Pas de Face ID (Safari ne le permet pas pour verrouiller une page) ni d'écran verrouillé ou de widget.
- Export : le PDF passe par l'impression d'iOS (Partager → Enregistrer dans Fichiers) ; pas d'export en image.
- Les vibrations ne sont pas disponibles dans Safari.

## Essayer pendant le développement (Expo Go)

1. Installer **Node.js LTS** sur le PC : https://nodejs.org et **Expo Go** sur l'iPhone.
2. Dans le dossier `ruban` : `npm install` puis `npx expo start`, et scanner le QR code (même Wi-Fi).

## Réglages rapides

- Limite par lettre : `PAGE_LIMIT` dans `src/lib/theme.ts`. Mettre `null` pour ne pas avoir de limite.
- Couleurs des papiers, encres et fleurs : même fichier.

## Structure

```
src/app/_layout.tsx      polices, sons, navigation
src/app/index.tsx        écran d'ouverture
src/app/boite.tsx        la Boîte
src/app/lettre/[id].tsx  l'éditeur machine à écrire
src/lib/editor/          chargement et sauvegarde d'une lettre (useLetterDoc)
src/app/reglages.tsx     réglages généraux
src/app/corbeille.tsx    corbeille
src/components/          Paper, Curl (feuille enroulée), Machine (rail, chariot, lampe), Toolbar,
                         EditorHeader, PerfMeter, Flower, Typewriter
src/lib/                 db (SQLite), wrap, sound, theme, export (PDF, image), photo, finish
```

## Phases suivantes

- **Phase 3 (mise de côté)** : comptes et partage avec Jason. On la reprendra plus tard ; l'appli fonctionne entièrement sans compte.
- **Phase 4 (quand le compte Apple Developer sera pris)** : build EAS dans le cloud (pas besoin de Mac), TestFlight, Live Activity, widget.
