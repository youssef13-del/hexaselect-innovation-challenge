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

Camille, consultante chez INSKIP, prépare le jury dans dix jours. Elle veut appliquer une grille cohérente à toutes les idées, repérer les doublons et expliquer ses choix au client.

| Étape | Ce que Camille peut faire |
| --- | --- |
| Examiner | Filtrer par direction, thème, site ou statut. Comparer les doublons possibles sans supprimer les fiches. |
| Évaluer | Noter de 1 à 5 l’impact, la faisabilité, l’alignement stratégique et l’innovation. Justifier chaque note manuellement ou corriger une proposition de l’IA. |
| Sélectionner | Choisir les idées validées à la main ou demander une proposition. Ajuster l’ordre et exporter le dossier en CSV ou en PDF via l’impression. |

**Hypothèses de la V1.** Les quatre critères ont le même poids, pour un total sur 20. Aucun seuil ne décide de la validation. La cible est d’environ huit idées. Les priorités stratégiques restent à confirmer avec Hexavia. Le travail à plusieurs est prévu pour une version ultérieure.

## 2. Conception

React et TypeScript structurent l’interface. Papa Parse lit les CSV et Zod vérifie les données importées et les réponses de l’IA. Un seul modèle suffit pour proposer des avis. Les règles de validation, de classement et d’accès au jury restent explicites dans le code.

Chaque campagne associe les idées à leurs évaluations par identifiant et conserve les décisions sur les doublons ainsi que la liste ordonnée du jury. Les données restent dans le navigateur.

- **À évaluer** indique qu’aucune décision n’a été prise. **Non validée** correspond à un refus explicite.
- **Validée** rend la fiche éligible au jury. **Doublon** l’écarte tout en conservant son contenu.
- Un nouvel import conserve les décisions sur les fiches identiques. Une fiche modifiée ou rouverte doit être validée à nouveau.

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

J’ai utilisé Codex avec les [consignes du projet](AGENTS.md). Voici trois demandes qui ont guidé le développement, reformulées pour la lecture.

1. Comparer une architecture à plusieurs agents avec un modèle unique associé à des règles métier.
2. Conserver les évaluations lors d’un nouvel import et rouvrir uniquement les fiches modifiées.
3. Réserver la sélection du jury aux idées validées, en mode manuel comme en mode assisté.

**Erreur repérée pendant la revue.** Le premier filtre « Non validées » incluait les idées jamais examinées. Une campagne neuve affichait donc 40 refus apparents. J’ai séparé la décision de refus du statut initial et ajouté un [test de réouverture après sauvegarde](tests/ui.test.tsx).

## 4. Fiabilisation

Les [32 tests Vitest](tests/) couvrent notamment l’import de 125 idées, les budgets inconnus, la notation, les doublons et les conditions d’export. Ils vérifient aussi qu’une suggestion ne remplace pas les notes de Camille sans son accord.

À chaque push et pull request, [GitHub Actions](.github/workflows/ci.yml) lance `npm ci`, `npm test` puis `npm run portable`. Cette dernière commande vérifie les types, compile l’application et contrôle la présence des 40 fiches dans le fichier autonome.

## 5. Livraison

| Version sur Vercel | Fonctionnement |
| --- | --- |
| [Démo INSKIP](https://hexaselect-hexavia.vercel.app/demo/) | Avis simulés pour les 40 idées fournies. Les nouvelles idées importées se notent manuellement. |
| [Version connectée](https://hexaselect-hexavia.vercel.app/) | Avis à la demande, y compris sur les idées importées. La saisie manuelle reste disponible si le quota partagé est atteint. |

Les deux versions utilisent des sauvegardes séparées. Pour activer Groq en local, copiez [.env.example](.env.example) dans `.env`, définissez `AI_PROVIDER=groq` et `GROQ_API_KEY`, puis redémarrez Vite. En production, la clé est un secret Vercel accessible côté serveur.

**Avant un usage client**, il faudra protéger l’accès et valider quels textes peuvent être transmis au service d’IA. Le CSV fourni est anonymisé, mais les champs libres des futurs imports peuvent contenir des données personnelles.

## 6. Journal

| Heure de Tunis | Étape |
| --- | --- |
| 19 h 52 | Initialisation, intégration continue et anonymisation des 40 fiches. |
| 19 h 54 – 19 h 59 | Import, simulation, parcours de notation et premiers tests. |
| 20 h – 20 h 01 | Export CSV et génération de la version autonome. |
| 22 h 07 | Préparation de la mise en ligne. |

La finalisation a porté sur la séparation de la grille et du rapport, le déploiement Vercel et la vérification des réponses en ligne.

## 7. Suite et questions pour Camille

Avec une journée de plus, je testerais la grille sur un second challenge et j’évaluerais une sauvegarde partagée avec l’équipe.

- Quelles priorités d’Hexavia doivent guider la note d’alignement stratégique ?
- Deux sites proposent la même idée. Faut-il présenter un projet commun ou deux pilotes distincts ?
