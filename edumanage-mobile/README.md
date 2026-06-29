# EduManage CI — Application Mobile React Native

Application mobile Expo pour les enseignants, directeurs et IEPP de Côte d'Ivoire.

---

## Stack technique

| Couche        | Technologie                          |
|---------------|--------------------------------------|
| Framework     | React Native 0.74 + Expo SDK 51      |
| Navigation    | React Navigation 6 (Stack + Tabs)    |
| State global  | Zustand 4 + SecureStore              |
| Offline       | AsyncStorage + store local           |
| Data fetching | TanStack Query v5                    |
| HTTP          | Axios                                |
| Notifications | expo-notifications                   |
| Haptics       | expo-haptics                         |
| Build         | EAS Build (Expo Application Services)|

---

## Installation développement

```bash
cd edumanage-mobile

# Installer les dépendances
npm install

# Installer Expo CLI global
npm install -g expo-cli eas-cli

# Démarrer le serveur de développement
npx expo start

# Android (nécessite Android Studio ou téléphone physique)
npx expo start --android

# iOS (nécessite Xcode sur Mac)
npx expo start --ios
```

### Scanner le QR Code
Ouvrir l'app **Expo Go** sur votre téléphone et scanner le QR code affiché dans le terminal.

---

## Structure du projet

```
src/
├── api/
│   └── client.ts              ← Axios + SecureStore token + intercepteurs
├── components/
│   ├── ui/index.tsx           ← Card, StatCard, Badge, Button, OfflineBanner, Skeleton
│   └── layout/Header.tsx      ← Header avec back, messages, badge non-lus
├── hooks/
│   └── index.ts               ← useNetworkStatus, useAuth, useSync, useUnreadMessages
├── navigation/
│   └── index.tsx              ← Stack + Tabs par rôle (IEPP, Directeur, Enseignant)
├── screens/
│   ├── auth/
│   │   ├── LoginScreen.tsx    ← Connexion téléphone + mot de passe
│   │   ├── RegisterScreen.tsx ← Inscription avec sélection de rôle
│   │   └── VerifyOtpScreen.tsx← Saisie OTP 6 chiffres (inputs individuels)
│   ├── iepp/
│   │   ├── DashboardIEPPScreen.tsx   ← Stats + liste écoles
│   │   ├── EcolesScreen.tsx          ← Recherche écoles full-text
│   │   └── EcoleDetailScreen.tsx     ← Détail école + classes + rapports
│   ├── directeur/
│   │   ├── DashboardDirecteurScreen.tsx ← Stats + validation affectations
│   │   ├── ClassesScreen.tsx            ← Liste des classes
│   │   ├── CantineScreen.tsx            ← Saisie quotidienne + historique
│   │   └── KitsScreen.tsx               ← Inventaire + réception + distribution
│   ├── enseignant/
│   │   ├── DashboardEnseignantScreen.tsx ← Appel rapide + élèves à risque
│   │   ├── AppelScreen.tsx              ← Saisie présences (offline-first + haptics)
│   │   ├── CompositionsScreen.tsx       ← Liste compositions filtrables
│   │   └── NotesScreen.tsx              ← Saisie notes avec appréciation auto
│   └── shared/
│       ├── MessagesScreen.tsx  ← Inbox + composition message
│       ├── ElevesScreen.tsx    ← Liste élèves avec recherche
│       ├── EleveFicheScreen.tsx← Fiche élève : absences + notes
│       ├── RapportsScreen.tsx  ← Téléchargement rapports PDF/Excel
│       └── ProfilScreen.tsx    ← Profil + déconnexion
├── services/
│   └── SyncService.ts         ← Push/pull offline, NetInfo, auto-sync 30s
├── stores/
│   ├── authStore.ts           ← Auth + SecureStore persistence
│   └── offlineStore.ts        ← Données offline + AsyncStorage
└── utils/
    └── theme.ts               ← Colors, Typography, Spacing, Shadows
```

---

## Fonctionnement offline

L'app fonctionne **entièrement sans connexion** pour les fonctions clés :

```
Enseignant sans réseau
  ↓
Ouvre l'app → charge élèves depuis offlineStore (AsyncStorage)
  ↓
Saisit l'appel → ajouté au store (syncStatus: "pending")
  ↓
Retour réseau → SyncService détecte via NetInfo
  ↓
Push automatique vers /sync/push
  ↓
syncStatus: "synced"
```

**Stratégie de résolution des conflits :** serveur prioritaire sur le client.

---

## Navigation par rôle

```
Admin / IEPP        → IeppTabs    (Dashboard, Écoles, Rapports, Messages, Profil)
Directeur           → DirecteurTabs (Dashboard, Classes, Cantine, Messages, Profil)
Enseignant          → EnseignantTabs (Accueil, Appel, Notes, Messages, Profil)
```

Depuis n'importe quel tab, navigation vers :
- `EcoleDetail` — détail d'une école
- `Eleves` — liste élèves d'une classe
- `EleveFiche` — fiche complète d'un élève
- `SaisieNotes` — saisie notes d'une composition
- `Kits` — gestion kits scolaires

---

## Build pour production

```bash
# Configurer EAS (une seule fois)
eas login
eas build:configure

# Build Android APK (preview interne)
eas build --platform android --profile preview

# Build Android AAB (Google Play)
eas build --platform android --profile production

# Build iOS
eas build --platform ios --profile production
```

### Variables d'environnement EAS
Configurer dans le dashboard EAS ou dans `eas.json` :
```
API_URL = https://edumanage.ci/api/v1
```

---

## Tests

```bash
npm test
```

---

## Comptes de test (après seeder backend)

| Rôle       | Téléphone       | Mot de passe |
|------------|-----------------|--------------|
| IEPP       | +2250700000002  | Iepp@1234    |
| Directeur  | +2250700000010  | Dir@1234     |
| Enseignant | +2256000000001  | Ens@1234     |

---

*EduManage CI Mobile — Ministère de l'Éducation Nationale, Côte d'Ivoire*
