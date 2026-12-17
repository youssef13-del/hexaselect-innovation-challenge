# HexaSelect

## Aperçu

**Application** · [Ouvrir la démonstration](https://youssef13-del.github.io/hexaselect-innovation-challenge/)
**Dépôt** · [GitHub](https://github.com/youssef13-del/hexaselect-innovation-challenge)

HexaSelect aide Camille à relire les 40 idées d’Hexavia, à appliquer la même grille à chacune et à préparer un dossier court pour le jury. Les données sont enregistrées dans le navigateur.

![HexaSelect sur ordinateur](docs/accueil.png)

![La liste d’idées sur téléphone](docs/mobile.png)

## Lancer l’outil

Node.js 22 et npm sont nécessaires. Depuis ce dossier, lancer `npm ci`, puis `npm run dev`. L’application de démonstration fonctionne sans clé. `npm run portable` produit aussi `HexaSelect.html`, utilisable sans serveur.

## 1. Cadrage

Camille veut filtrer les idées par direction, thème ou site, les évaluer sur quatre critères de 1 à 5, examiner les rapprochements entre idées et exporter une shortlist d’environ huit projets. L’utilisatrice principale est la consultante qui prépare la réunion.

Le brief ne précise ni pondération ni seuil de sélection. Les quatre notes ont donc le même poids. Huit est une cible, avec un maximum de huit propositions. Une idée ne rejoint le jury qu’après validation de ses quatre notes et justifications. Le choix manuel et l’aide de l’IA partagent cette règle. Une idée rouverte ou modifiée par import doit être validée à nouveau. Camille décide des doublons. Une sauvegarde partagée et plusieurs utilisatrices attendront une suite.

## 2. Conception

React et TypeScript portent l’interface. Papa Parse importe les fichiers CSV, Zod vérifie les notes et les données, et le navigateur conserve les campagnes et décisions. Les règles de classement et de sélection sont déterministes et testées. Le statut « Non validées » donne un accès direct aux évaluations à finir.

L’IA fournit un avis simulé dans la version publiée. La sélection qu’elle propose utilise uniquement les fiches validées. Camille peut modifier la proposition avant de l’adopter. L’export PDF à imprimer et le CSV reprennent les raisons des notes. Les fiches originales ne sont jamais supprimées lorsqu’une paire est rapprochée.

Les axes stratégiques du client ne figurent pas dans le brief. L’application ne prétend donc pas appliquer une stratégie officielle. Le classement automatique favorise le total des quatre notes, puis départage les égalités de façon stable.

## 3. Construction avec l’IA

Codex a aidé à confronter le PDF et le CSV, à établir le parcours et à tester les règles. Les demandes les plus utiles portaient sur le modèle de données, les doublons et l’accès du jury aux seules idées validées.

Une première proposition de conception utilisait plusieurs agents. Une seule évaluation comporte quatre notes et se teste directement. La V1 garde une aide IA pour les avis et des règles classiques pour le tri. La comparaison de la simulation avec la grille a aussi révélé une note mal recopiée, corrigée ensuite.

## 4. Fiabilisation

Les **32 tests Vitest** couvrent l’import, les budgets, les doublons, les modifications après validation, les conditions d’export et le parcours d’utilisation. Un test vérifie le bouton « Non validées ». Un autre importe 125 idées. `npm run portable` vérifie aussi le fichier autonome et les 40 fiches fournies.

Le workflow GitHub Actions lance les tests et la compilation avant chaque publication depuis `main`. Le contrôle local final passe avec `npm test` et `npm run portable`.

## 5. Livraison

**En ligne** · [Ouvrir HexaSelect](https://youssef13-del.github.io/hexaselect-innovation-challenge/)
**Code** · [Dépôt public](https://github.com/youssef13-del/hexaselect-innovation-challenge)

Le site publié ne contient pas de clé et utilise la simulation. Pour les essais locaux avec Groq, créer `.env` à partir de `.env.example`, renseigner `AI_PROVIDER=groq` et `GROQ_API_KEY`, puis relancer le serveur. La clé reste côté serveur et le fichier `.env` n’est pas publié. Les suggestions IA ne remplacent pas la validation de Camille.

L’import accepte les CSV avec séparateur point-virgule, virgule ou tabulation. Une mise à jour conserve les idées absentes du nouveau fichier. Les identifiants stables permettent de repérer une fiche modifiée et de demander une nouvelle validation.

## 6. Journal

Le 17 décembre, heure de Tunis. Initialisation et anonymisation des données, règles de notation et d’import, interface React, vérification de la grille, du parcours et des exports, puis publication. La démarche a privilégié une version utilisable et ses règles principales dans le temps du cas.

## 7. Suite et questions pour Camille

Une journée supplémentaire permettrait d’essayer la grille sur un second challenge, de faire valider les critères stratégiques avec Hexavia et d’évaluer une sauvegarde d’équipe. Quelles priorités stratégiques faut-il appliquer ? Un doublon sur deux sites doit-il être présenté comme une idée commune ou comme deux pilotes ?
