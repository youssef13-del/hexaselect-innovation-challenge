# HexaSelect

## Aperçu

**Challenge innovation Hexavia 2026** · [Démo locale](http://127.0.0.1:5173/) · 40 propositions, une grille et une sélection pour le jury.

Dans **Idées**, filtrer par direction, puis ouvrir une fiche via son titre. Modifier une note et sa justification. **Doublons** permet de comparer deux fiches avant d'en écarter une du classement. Dans **Sélection jury**, proposer huit idées, ajuster leur ordre et valider les fiches retenues. Pour produire le PDF, sélectionner « Enregistrer au format PDF » dans la boîte d'impression. Un CSV est également disponible.

## Lancer l'outil

Avec Node.js 22.12+ et npm, depuis la racine du projet, exécuter `npm ci` puis `npm run dev -- --host 127.0.0.1`. Aucune clé nécessaire. La commande `npm run portable` produit aussi un fichier autonome `HexaSelect.html` à ouvrir directement. Les sauvegardes dépendent du navigateur et de l'adresse utilisée.

## 1. Cadrage

Camille prépare le jury d'innovation et souhaite limiter les écarts de notation entre les dossiers.
Elle doit parcourir les idées par direction, thème ou site et expliquer ses choix.
Les notes proposées sont modifiables et la décision lui appartient.
Huit idées constituent une cible indicative.
La V1 privilégie une seule consultante, avec sauvegarde locale. La collaboration et l'import interactif d'autres challenges attendront.

## 2. Conception

React et TypeScript affichent la liste et les décisions. Papa Parse lit le CSV anonymisé. Zod contrôle les champs, les notes entières de 1 à 5 et les justifications. Une fiche conserve le budget brut et sa valeur normalisée. Une évaluation distingue proposition et correction. L'état local associe les arbitrages aux paires et conserve les identifiants du jury dans l'ordre choisi.

La stratégie n'est pas fournie. Les axes supposés sont la performance industrielle, la sécurité, l'environnement, le numérique, le client et le bien-être. Les quatre critères ont le même poids. Le classement additionne les notes sur 20 puis départage par impact, faisabilité et identifiant. Un budget inconnu reste distinct d'un zéro.

Sur les 780 paires, on compare les textes normalisés. Une paire non identique doit partager trois termes dont deux présents dans trois fiches au plus, après suppression de mots courants et regroupement de synonymes. Ce réglage peut manquer des paraphrases. Seule Camille écarte une fiche. Elle peut réexaminer sa décision.

## 3. Construction avec l'IA

Codex a accompagné la lecture du brief, l'écriture et les tests. Trois demandes qui ont orienté le travail, résumées en français, ont été de confronter le PDF au CSV, de vérifier si les agents étaient nécessaires, puis de construire la version à un seul modèle avec des règles déterministes.

Codex avait suggéré une architecture multi-agents. Les quatre critères tiennent dans une réponse et les calculs peuvent être testés directement. La V1 sépare donc la notation du calcul. Le test de la première fiche a aussi révélé une erreur de transcription dans la simulation, 16 au lieu de 17. La note d'alignement a été corrigée après comparaison avec la grille prévue.

## 4. Fiabilisation

`npm test` vérifie les formats de budget, les identifiants, les dates, les quatre paires, les corrections, le classement, les conditions d'export et la neutralisation des formules CSV. Un test React simule la reprise du travail et la préparation de huit fiches. Le dialogue d'impression et le stockage y sont simulés. `npm run build` vérifie les types et génère le site statique. GitHub Actions lance tests et compilation à chaque push et pull request.

## 5. Livraison

Activer GitHub Pages avec la source GitHub Actions. Le workflow publie le dossier `dist` après succès sur `main`. Le site utilise des suggestions fictives préparées pour le CSV. Pour changer de campagne, remplacer les données anonymisées et les simulations, puis revoir les priorités et la détection de doublons. Les fiches sans simulation peuvent être notées à la main.

En local seulement, copier `.env.example` vers `.env.local`, définir `AI_PROVIDER=groq` et renseigner `GROQ_API_KEY` avec une clé du compte gratuit. Redémarrer le serveur. « Demander un avis Groq » envoie après confirmation le titre, la description, les bénéfices, le budget et le thème au modèle configuré. Ne pas utiliser de données réelles sans autorisation. Avant un usage client, prévoir des accès individuels, des sauvegardes partagées et des règles de conservation.

## 6. Journal

Le 17 décembre, heure de Tunis. 19 h 51, initialisation et anonymisation. 19 h 54, simulation et règles métier. 19 h 57, première compilation de l'interface. 19 h 59, correction des tests de notation et de stockage. 20 h 00, contrôle des exports et du paquet de production.

## 7. Suite et questions pour Camille

Avec une journée de plus, tester la grille sur un autre challenge et ajouter un import guidé avec aperçu des anomalies. Quelles priorités stratégiques retenir ? Faut-il pondérer l'impact ? Deux sites proposant la même solution doivent-ils être regroupés ou présentés comme deux pilotes ?