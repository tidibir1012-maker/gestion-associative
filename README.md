# Assolia — gestion associative

Application React pour suivre les membres, les cotisations, les activités et les finances d’une association. Elle peut fonctionner en mode démonstration local ou avec un compte responsable et une synchronisation en ligne via Supabase.

## Lancer l’application

```bash
npm install
cp .env.example .env
# Renseignez les paramètres Supabase décrits ci-dessous dans .env
npm run dev
```

Utilisez Node.js 22 ou une version plus récente.

Sans paramètres Supabase, l’application reste en mode démonstration : les données fictives viennent de `public/data/seed.json` et les modifications restent dans le stockage local du navigateur (`gestion-associative-data`). Ce mode ne synchronise pas les appareils.

## Activer les comptes et la synchronisation en ligne

1. Créez un projet Supabase et activez le fournisseur d’authentification par e-mail.
2. Dans le **SQL Editor** Supabase, exécutez le script [`supabase/migrations/20261207000000_create_association_data.sql`](./supabase/migrations/20261207000000_create_association_data.sql). Il crée la table de données avec des règles RLS qui isolent les données de chaque compte.
3. Dans les paramètres d’authentification Supabase, configurez l’URL du site et autorisez ces redirections :
   - `http://localhost:5173/**`
   - `https://tidibir1012-maker.github.io/gestion-associative/**`
4. Récupérez l’URL du projet et sa clé publique **publishable** (ou la clé `anon` historique) dans les paramètres API du projet. Ne prenez jamais la clé `service_role`.
5. Pour le développement local, renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans `.env`.
6. Pour GitHub Pages, ouvrez le dépôt, puis **Settings → Secrets and variables → Actions → Variables**. Créez les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, puis relancez le workflow **Deploy to GitHub Pages** depuis l’onglet **Actions**.

L’application permet de créer un compte responsable, se connecter, demander un lien de réinitialisation de mot de passe et changer son mot de passe. Le même compte retrouve ses données sur plusieurs appareils. Chaque compte a son propre espace ; le partage entre plusieurs comptes responsables n’est pas activé. Si le même compte modifie des données simultanément sur plusieurs appareils, la dernière sauvegarde remplace l’état précédent.

Toutes les informations fournies sont fictives. Ne saisissez pas de données sensibles ou personnelles réelles dans cette démonstration.

## Écrans

- **Vue d’ensemble** (`/`) : indicateurs, recettes et dépenses mensuelles, activités à venir et cotisations à relancer.
- **Membres** (`/membres`) : rechercher, ajouter, modifier, supprimer et exporter les adhérents.
- **Cotisations** (`/cotisations`) : créer une cotisation par membre et exercice, enregistrer un paiement et exporter le suivi.
- **Activités** (`/activites`) : planifier, modifier, supprimer et exporter les événements.
- **Finances** (`/finances`) : saisir les recettes et dépenses, consulter le solde et exporter le journal.

## Modèle métier et règles

L’utilisateur principal est le responsable de l’association, qui gère les inscriptions, les paiements, les événements et les opérations financières. Les adhérents sont les enregistrements métier suivis par ce responsable. Avec Supabase configuré, chaque responsable est authentifié et seul son compte peut lire ou modifier son espace.

Chaque enregistrement possède un `id` unique. Une cotisation contient un `memberId` qui référence un membre ; l’application interdit les cotisations orphelines et les doublons pour un même membre et un même exercice. Un membre associé à des cotisations ne peut pas être supprimé afin de préserver cette relation. Les autres suppressions demandent confirmation.

Les tableaux de bord calculent les sommes et les indicateurs à partir des enregistrements courants (`filter` et `reduce`). Les modifications d’état React créent de nouvelles collections plutôt que de modifier les tableaux existants. Les montants sont en euros.

## Organisation du code

- `src/components/` : composants JSX réutilisables, dont les icônes.
- `src/pages/` : application et écrans associés.
- `src/services/` : authentification, stockage Supabase et persistance locale de démonstration.
- `supabase/migrations/` : schéma de base de données et politiques de sécurité RLS.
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
5. Consulter le solde dans **Finances**, exporter les listes en CSV, puis recharger la page pour vérifier la sauvegarde.

## Livrables scolaires

- [Archive du code source sans `node_modules`](./docs/assolia-livrable-source.zip).
- [Rapport de projet (PDF, 13 pages)](./docs/rapport.pdf) — version éditable source : [rapport.html](./docs/rapport.html).
- [Présentation (PDF, 9 diapositives)](./docs/presentation.pdf) — version interactive source : [presentation.html](./docs/presentation.html). Ouvrir le fichier HTML dans un navigateur et utiliser les flèches du clavier ou les boutons précédent/suivant.

## Choix et limites

L’interface est responsive et utilise React Router pour la navigation sans rechargement. Les composants de formulaire, de tableau, d’indicateur et d’action sont réutilisés entre les écrans. En cas d’échec réseau au chargement initial, les données déjà enregistrées localement restent accessibles ; sans données locales, un message d’erreur et une action de nouvelle tentative sont affichés.

Le mode démonstration est propre au navigateur et ne synchronise pas les appareils. Le mode en ligne utilise Supabase Auth, PostgreSQL, Row Level Security et Realtime. Configurez la base et les variables publiques avant de collecter des données réelles ; la clé `service_role` ne doit jamais être exposée dans l’application.
