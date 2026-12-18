# HexaSelect

## Aperçu

[Démo INSKIP sans clé](https://hexaselect-hexavia.vercel.app/demo/) · [Application avec IA en ligne](https://hexaselect-hexavia.vercel.app/)

HexaSelect aide Camille à relire les 40 idées d’Hexavia, à appliquer la même grille à chacune et à préparer un dossier court pour le jury. Les données sont enregistrées dans le navigateur.

![HexaSelect sur ordinateur](docs/accueil.png)

<img src="docs/mobile.png" alt="HexaSelect sur téléphone" width="250" />

## Lancer l’outil

Node.js 22 et npm sont nécessaires. Depuis ce dossier, lancer `npm ci`, puis `npm run dev`. L’application de démonstration fonctionne sans clé. `npm run portable` produit aussi `HexaSelect.html`, utilisable sans serveur.

## 1. Cadrage

Camille veut filtrer les idées par direction, thème ou site, les évaluer sur quatre critères de 1 à 5, examiner les rapprochements entre idées et exporter une shortlist d’environ huit projets. L’utilisatrice principale est la consultante qui prépare la réunion.

Le brief ne précise ni pondération ni seuil de sélection. Les quatre notes ont donc le même poids. Huit est une cible, avec un maximum de huit propositions. Une idée ne rejoint le jury qu’après validation de ses quatre notes et justifications. Le choix manuel et l’aide de l’IA partagent cette règle. Une idée rouverte ou modifiée par import doit être validée à nouveau. Camille décide des doublons. Une sauvegarde partagée et plusieurs utilisatrices attendront une suite.

## 2. Conception

React et TypeScript portent l’interface. Papa Parse importe les fichiers CSV, Zod vérifie les notes et les données, et le navigateur conserve les campagnes et décisions. Les règles de classement et de sélection sont déterministes et testées. Une campagne contient des idées identifiées par leur ID, des évaluations, des décisions sur les doublons et une liste ordonnée pour le jury. « Non validée » est une décision explicite. « À évaluer » regroupe les fiches sans décision.

La grille démarre vide. Au clic, la démo affiche un avis simulé pour les 40 fiches fournies. Les nouvelles idées importées se notent manuellement dans cette démo. La version connectée permet aussi de demander un avis sur les nouvelles idées. La sélection qu’elle propose utilise uniquement les fiches validées. Camille peut modifier la proposition avant de l’adopter. L’export PDF à imprimer et le CSV reprennent les raisons des notes. Les fiches originales ne sont jamais supprimées lorsqu’une paire est rapprochée.

Les axes stratégiques du client ne figurent pas dans le brief. L’application ne prétend donc pas appliquer une stratégie officielle. Le classement automatique favorise le total des quatre notes, puis départage les égalités de façon stable.

<details>
<summary>Organisation du projet</summary>

| Dossier ou fichier | Rôle |
| --- | --- |
| [src/App.tsx](src/App.tsx) et [src/domain.ts](src/domain.ts) | Parcours de Camille et règles communes de notation, de détection des doublons et de validation. |
| [src/campaign/](src/campaign/) | Import CSV, mise à jour et sauvegarde des campagnes. |
| [src/evaluation/](src/evaluation/) | Grille de notation et avis IA modifiable. |
| [src/jury/](src/jury/) | Sélection, classement, dossier imprimable et export CSV. |
| [src/data/](src/data/) | 40 idées anonymisées et avis simulés. |
| [src/components/](src/components/), [src/styles/](src/styles/) et [src/assets/](src/assets/) | Composants partagés, styles globaux et logo. |
| [server/](server/) et [api/](api/) | Service IA commun au développement local et à Vercel, puis point d’entrée de production. |
| [tests/](tests/) et [.github/workflows/](.github/workflows/) | Tests Vitest et intégration continue. |
| [scripts/](scripts/) et [docs/](docs/) | Génération de la version autonome et captures de l’application. |

</details>

## 3. Construction avec l’IA

J’ai utilisé Codex pour construire puis vérifier le parcours. Trois demandes utiles, reformulées pour la lecture, ont guidé les itérations.

- Comparer un seul modèle associé à des règles déterministes à une architecture multi-agents.
- Conserver les évaluations lors d’un nouvel import et rouvrir les fiches modifiées.
- Placer « Non validée » dans la fenêtre de notation et distinguer ce choix des idées encore à examiner.

Une première proposition de conception utilisait plusieurs agents. Une seule évaluation comporte quatre notes et se teste directement. La V1 garde une aide IA pour les avis et des règles classiques pour le tri. La comparaison de la simulation avec la grille a aussi révélé une note mal recopiée, corrigée ensuite.

## 4. Fiabilisation

Les **32 tests Vitest** couvrent l’import, les budgets, les doublons, les modifications après validation, les conditions d’export et le parcours d’utilisation. Un test vérifie la persistance du refus, son filtre et la réouverture de la fiche. Un autre importe 125 idées. `npm run portable` vérifie aussi le fichier autonome et les 40 fiches fournies.

À chaque push et pull request, [GitHub Actions](.github/workflows/ci.yml) installe les dépendances, lance `npm test` puis `npm run portable`. Cette dernière commande vérifie les types, compile le site et contrôle la version autonome.

## 5. Livraison

La publication directe sur Vercel produit deux versions avec des sauvegardes locales séparées. La démo sous `/demo/` simule les réponses. À la racine, la fonction `api/groq/[action].ts` utilise le secret de production `GROQ_API_KEY`. En local, copier `.env.example` dans `.env`, renseigner `AI_PROVIDER=groq` et `GROQ_API_KEY`, puis redémarrer.

Les noms sont retirés. La version connectée transmet au service IA les champs nécessaires à la demande, qui peuvent inclure du texte libre. Avant un usage client, valider le traitement de ce texte et protéger l’accès. Le quota est partagé et les compteurs en mémoire peuvent se réinitialiser. La saisie manuelle reste disponible.

L’import accepte les CSV avec séparateur point-virgule, virgule ou tabulation. Une mise à jour conserve les idées absentes du nouveau fichier. Les identifiants stables permettent de repérer une fiche modifiée et de demander une nouvelle validation.

## 6. Journal

Heure de Tunis, d’après les commits locaux du 17 décembre.

- 19 h 52 — initialisation, CI et anonymisation des 40 fiches.
- 19 h 54 à 19 h 59 — import, simulation, parcours, tests et correction d’une note.
- 20 h à 20 h 01 — export CSV et démo autonome.
- 22 h 07 — préparation de la mise en ligne.

Le 18 décembre, séparation de la grille et du rapport, publication Vercel et contrôle des réponses en ligne.

## 7. Suite et questions pour Camille

Une journée supplémentaire permettrait d’essayer la grille sur un second challenge, de faire valider les critères stratégiques avec Hexavia et d’évaluer une sauvegarde d’équipe. Quelles priorités stratégiques faut-il appliquer ? Un doublon sur deux sites doit-il être présenté comme une idée commune ou comme deux pilotes ?
