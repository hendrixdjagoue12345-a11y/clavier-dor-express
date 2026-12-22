# Clavier d'Or — application mobile

Application mobile (Expo / React Native) du jeu Clavier d'Or. Elle utilise l'API du dossier `backend`.

Version actuelle : inscription, connexion, jeu complet (nouvelle partie, reprise, questions, jokers 50/50, Passer et Seconde chance, boss, catégorie à recommencer), historique des scores, classement et détail d'une partie.

Pas encore sur mobile : la sauvegarde et la fin volontaire d'une partie. Elles restent disponibles sur le site.

## Lancer l'application

1. Démarrer le backend (dossier `backend`) : `npm start` (port 3000 par défaut).
2. Dans ce dossier : `npm install`, puis `npm start`.
3. Scanner le QR code avec **Expo Go** sur le téléphone.

Le téléphone et l'ordinateur doivent être sur le **même Wi-Fi**. L'application trouve toute seule l'adresse de l'ordinateur grâce à Expo.

Si la connexion au serveur échoue :

- vérifier que le pare-feu Windows autorise Node.js sur le réseau privé (port 3000) ;
- ou indiquer l'adresse à la main : copier `.env.example` en `.env` et renseigner `EXPO_PUBLIC_API_URL` (par exemple `http://192.168.1.20:3000`), puis relancer avec `npx expo start -c`.

## Organisation

- `src/app/` : les écrans (Expo Router). `(auth)` = connexion et inscription, `(app)` = écrans réservés aux joueurs connectés.
- `src/lib/api.ts` : appels à l'API, avec renouvellement automatique de la session.
- `src/lib/session.ts` : stockage sécurisé des jetons sur le téléphone.
- `src/context/auth.tsx` : état de connexion de l'application.

## Vérifications

```bash
npx tsc --noEmit   # typage
npx expo lint      # lint
```
