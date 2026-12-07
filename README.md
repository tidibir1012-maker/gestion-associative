# Assolia — gestion associative

Application React monopage de démonstration pour suivre les membres, les cotisations, les activités et les finances d’une association.

## Lancer l’application

```bash
npm install
npm run dev
```

Les données de démonstration sont servies en JSON depuis `public/data/seed.json`. L’application les charge avec Fetch puis conserve les modifications dans le stockage local du navigateur (`gestion-associative-data`). Réinitialisez la démonstration en supprimant cette clé dans les outils de développement du navigateur.

Toutes les informations fournies sont fictives. Ne saisissez pas de données sensibles ou personnelles réelles dans cette démonstration.

## Écrans

- **Vue d’ensemble** (`/`) : indicateurs, recettes et dépenses mensuelles, activités à venir et cotisations à relancer.
- **Membres** (`/membres`) : rechercher, ajouter, modifier, supprimer et exporter les adhérents.
- **Cotisations** (`/cotisations`) : créer une cotisation par membre et exercice, enregistrer un paiement et exporter le suivi.
- **Activités** (`/activites`) : planifier, modifier, supprimer et exporter les événements.
- **Finances** (`/finances`) : saisir les recettes et dépenses, consulter le solde et exporter le journal.

## Modèle métier et règles

L’utilisateur principal est le responsable de l’association, qui gère les inscriptions, les paiements, les événements et les opérations financières. Les adhérents sont les enregistrements métier suivis par ce responsable ; l’application de démonstration ne possède pas de compte ni d’authentification.

Chaque enregistrement possède un `id` unique. Une cotisation contient un `memberId` qui référence un membre ; l’application interdit les cotisations orphelines et les doublons pour un même membre et un même exercice. Un membre associé à des cotisations ne peut pas être supprimé afin de préserver cette relation. Les autres suppressions demandent confirmation.

Les tableaux de bord calculent les sommes et les indicateurs à partir des enregistrements courants (`filter` et `reduce`). Les modifications d’état React créent de nouvelles collections plutôt que de modifier les tableaux existants. Les montants sont en euros.

## Organisation du code

- `src/components/` : composants JSX réutilisables, dont les icônes.
- `src/pages/` : application et écrans associés.
- `src/services/` : chargement Fetch et persistance locale.
- `src/hooks/` et `src/context/` : hook d’accès à l’état associatif partagé.
- `src/models/` : classe métier `Member`.
- `src/utils/` : formatage des dates, montants et identifiants.
- `src/styles/` : styles globaux et styles de l’application.

La recherche peut recevoir le focus avec `Ctrl+K` ou `⌘K` ; le focus est géré avec `useRef`.

## Parcours de démonstration

1. Depuis la vue d’ensemble, repérer les cotisations en attente et les prochaines activités.
2. Ajouter un membre, puis le retrouver avec la recherche.
3. Créer une cotisation pour ce membre et enregistrer son paiement.
4. Planifier une activité et modifier une opération financière.
5. Consulter le solde dans **Finances**, exporter les listes en CSV, puis recharger la page pour vérifier la sauvegarde locale.

## Livrables scolaires

- [Archive du code source sans `node_modules`](./docs/assolia-livrable-source.zip).
- [Rapport de projet (PDF, 13 pages)](./docs/rapport.pdf) — version éditable source : [rapport.html](./docs/rapport.html).
- [Présentation (PDF, 9 diapositives)](./docs/presentation.pdf) — version interactive source : [presentation.html](./docs/presentation.html). Ouvrir le fichier HTML dans un navigateur et utiliser les flèches du clavier ou les boutons précédent/suivant.

## Choix et limites

L’interface est responsive et utilise React Router pour la navigation sans rechargement. Les composants de formulaire, de tableau, d’indicateur et d’action sont réutilisés entre les écrans. En cas d’échec réseau au chargement initial, les données déjà enregistrées localement restent accessibles ; sans données locales, un message d’erreur et une action de nouvelle tentative sont affichés.

Cette version est une démonstration front-end : le stockage local est propre au navigateur et ne synchronise pas les données entre utilisateurs. Un déploiement réel nécessiterait une API, une authentification, un contrôle d’accès et une persistance serveur.
