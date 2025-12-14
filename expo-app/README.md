Expo migration starter

What I created:
- expo-app/: minimal Expo managed TypeScript skeleton.
- `App.tsx`: placeholder entry screen.
- `package.json`, `app.json`, `tsconfig.json`.

Next steps (run in project root `/Users/mohib/PINHUR-App/expo-app`):

1) Initialize the project properly (recommended):

```bash
npx create-expo-app expo-app --template expo-template-blank-typescript
# OR if you prefer to use this scaffold, install deps:
cd expo-app
npm install
```

2) Start the dev server:

```bash
npm run start
# or
npx expo start
```

3) Add mobile-native libs and replacements for web-only packages from your current app:
- Routing: `react-navigation` (+ native stack), or `expo-router`.
- Styling: `nativewind` or StyleSheet instead of Tailwind CSS (web).
- Supabase: keep `@supabase/supabase-js` (works) but consider auth flows for RN.
- Filesystem: `expo-file-system`.
- OTA updates: `expo-updates` (managed workflow) or EAS.

4) Migrate gradually: start by moving `contexts/` and plain React logic, then migrate screens under `pages/`.

If you want, I can now:
- Copy and adapt specific files (contexts, simple components) into `expo-app/src/` to kick off migration.
- Or run `npx create-expo-app` here (requires network). Which do you want next?
