# HexaSelect

## Aperçu

**[Essayer la démo INSKIP sans clé](https://hexaselect-hexavia.vercel.app/demo/)** · [Ouvrir la version avec IA en ligne](https://hexaselect-hexavia.vercel.app/)

HexaSelect aide Camille à comparer les 40 idées du challenge Hexavia et à préparer une sélection argumentée pour le jury.

<p>
  <img src="docs/accueil.png" alt="Sur ordinateur, tableau des idées et filtres de la campagne Hexavia" width="73%" />
  <img src="docs/mobile.png" alt="Sur téléphone, consultation des idées de la campagne" width="22%" />
</p>

**Pour essayer le parcours**, ouvrez une idée, cliquez sur **Générer une évaluation IA**, puis sur **Appliquer cet avis**. Corrigez une note, validez la fiche et ouvrez **Sélection du jury**. Vous pouvez déjà préparer un dossier avec cette seule idée.

## Lancer l’outil

Avec Node.js 22 et npm, exécutez ces commandes à la racine du projet.

```sh
npm ci
npm run dev
```

Ouvrez l’adresse affichée par Vite. La démo fonctionne sans clé API ni fichier `.env`. Pour une version hors ligne, lancez `npm run portable` et ouvrez `HexaSelect.html`.

## 1. Cadrage

Camille, consultante chez INSKIP, prépare le jury d’Hexavia dans dix jours. Elle veut remplacer son tri manuel dans Excel par une grille commune et retenir environ huit idées.

Elle peut filtrer les idées par direction, thème ou site, comparer les doublons et exporter sa sélection en CSV ou en PDF. Elle peut aussi importer un autre fichier CSV.

**Hypothèse retenue.** L’impact, la faisabilité, l’alignement stratégique et l’innovation ont le même poids. Chaque critère reçoit une note de 1 à 5 et une justification. Camille décide quelles idées valider, quel que soit leur total sur 20.

## 2. Conception

J’ai choisi React et TypeScript pour réutiliser les composants de l’interface. Papa Parse lit les CSV et Zod vérifie les données et les notes.

Chaque campagne conserve dans le navigateur les idées, leurs évaluations et la liste du jury. À l’import, l’identifiant permet de retrouver une fiche. Si son contenu change, Camille doit la valider à nouveau.

| Statut | Signification |
| --- | --- |
| À évaluer | Camille n’a pas encore pris de décision. |
| Validée | L’idée peut être proposée au jury. |
| Non validée | Camille a choisi de ne pas retenir l’idée. |
| Doublon | La fiche est conservée et écartée de la sélection. |

L’IA intervient sur demande. Elle propose une évaluation ou une liste pour le jury. Le code calcule le total et limite la sélection aux idées validées. Camille peut corriger chaque proposition ou travailler entièrement à la main.

## 3. Construction avec l’IA

J’ai utilisé Codex avec les [consignes du projet](AGENTS.md). Trois demandes ont guidé le développement, reformulées ici.

- Comparer un modèle unique à plusieurs agents pour cette grille de notation.
- Conserver les évaluations des idées inchangées lors d’un nouvel import.
- Appliquer les mêmes règles de sélection au choix manuel et à la proposition IA.

**Erreur corrigée.** Sur une campagne neuve, le filtre « Non validée » affichait les 40 idées. J’ai séparé les refus des fiches en attente et ajouté un [test](tests/ui.test.tsx) qui vérifie cette distinction après rechargement.

## 4. Fiabilisation

Les [37 tests automatisés](tests/) vérifient notamment l’import de 125 idées, les notes, les doublons et l’exclusion des idées non validées du jury. Ils contrôlent aussi qu’une suggestion ne remplace pas une saisie sans accord.

À chaque push et pull request, [GitHub Actions](.github/workflows/ci.yml) lance les tests avec `npm test`, puis compile et vérifie la démo autonome avec `npm run portable`.

## 5. Livraison

**La démo INSKIP fonctionne sans clé.** Elle simule les avis sur les 40 idées anonymisées. Les nouvelles idées importées se notent manuellement dans cette version.

La version connectée utilise Groq côté serveur. Pour l’activer en local, copiez [.env.example](.env.example) dans `.env`, indiquez `AI_PROVIDER=groq` et renseignez `GROQ_API_KEY`. Redémarrez ensuite le serveur.

Avant un usage client, il reste à protéger l’accès et à vérifier quelles informations peuvent être envoyées au service d’IA. Les évaluations ne sont pas partagées entre appareils.

## 6. Journal

**17 décembre 2026 · heure de Tunis**

| Heure | Travail réalisé |
| --- | --- |
| 19 h 52 | J’ai initialisé HexaSelect, configuré l’intégration continue et anonymisé les 40 fiches. |
| 19 h 54 | J’ai uniformisé les données importées et préparé les propositions de notes simulées. |
| 19 h 57 | J’ai construit le parcours de notation et la sélection imprimable pour le jury. |
| 19 h 59 | J’ai testé le parcours sur les 40 fiches et corrigé la note simulée de la première idée. |
| 20 h 00 – 20 h 01 | J’ai ajouté l’export CSV, testé les règles de validation et généré une démo autonome sans clé. |
| 22 h 07 – 22 h 10 | J’ai préparé la mise en ligne et relu le README. |

## 7. Suite et questions pour Camille

Avec une journée de plus, j’ajouterais une option pour comparer deux idées côte à côte. L’IA résumerait les points forts et les limites de chacune pour aider Camille à choisir laquelle présenter au jury.

- Quand vous hésitez entre deux idées, que souhaitez-vous comparer en premier ?
- Faut-il toujours retenir huit idées pour le jury ?
- Préférez-vous recevoir la sélection en PDF ou en Excel ?

## Saturday Update

Nouveautés disponibles sur les versions en ligne.

- **Doublons** — Sur demande, l’IA compare les 40 idées en une requête et explique chaque rapprochement avec un pourcentage de similarité estimé. La démo simule ces avis. Les paires traitées disparaissent de la liste et restent masquées quand vous relancez la détection.
- **Réinitialiser la campagne** — Après confirmation, les notes, les avis IA, les décisions et la sélection du jury sont effacés. Les idées importées et les autres campagnes sont conservées.
