# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type aware lint rules:

- Configure the top-level `parserOptions` property like this:

```js
export default {
  // other rules...
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['./tsconfig.json', './tsconfig.node.json'],
    tsconfigRootDir: __dirname,
  },
}
```

- Replace `plugin:@typescript-eslint/recommended` to `plugin:@typescript-eslint/recommended-type-checked` or `plugin:@typescript-eslint/strict-type-checked`
- Optionally add `plugin:@typescript-eslint/stylistic-type-checked`
- Install [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react) and add `plugin:react/recommended` & `plugin:react/jsx-runtime` to the `extends` list

## Contact Form Backend (`/api/contact`)

The contact endpoint is a **Firebase Cloud Function (2nd gen, HTTPS)** in `functions/` exposed at `/api/contact` via the rewrite in `firebase.json`.

### Required Firebase Secrets

Set these in Firebase Secret Manager before deploying (never commit them):

```bash
firebase functions:secrets:set TURNSTILE_SECRET
firebase functions:secrets:set RESEND_API_KEY
firebase functions:secrets:set CONTACT_TO
firebase functions:secrets:set CONTACT_FROM
```

- `TURNSTILE_SECRET`: Cloudflare Turnstile secret key (server-side verification)
- `RESEND_API_KEY`: Resend API key for delivering triage emails
- `CONTACT_TO`: Plain private recipient inbox email address (e.g. `you@example.com`) — never exposed in client code or responses
- `CONTACT_FROM`: Verified sender address in Resend (e.g. `Aamir Husain <contact@aamirhusain.me>`). Do not swap with `CONTACT_TO`; Resend rejects unverified `from` domains with `403`.

### Firestore Rate-Limit TTL Cleanup

The function enforces 5 submissions per hashed IP per 10 minutes in the `contactRateLimits` collection (default-denied to clients). Enable a Firestore TTL policy on collection group `contactRateLimits`, field `expiresAt`, so expired entries are pruned automatically.

### Public Frontend Variable

Set `VITE_TURNSTILE_SITE_KEY` in `.env.local` (and in your production build environment).

### Local Testing

Copy `functions/.secret.local.example` to `functions/.secret.local` (gitignored), build the function, and run unit tests or emulators:

```bash
npm --prefix functions install
npm --prefix functions run build
npm --prefix functions test
```
