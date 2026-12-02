# PC Builder

## Firebase setup

1. In the Firebase console, enable the Authentication providers used by the app and create a Cloud Firestore database.
2. Copy `.env.example` to `.env.local` and fill in the web app configuration from Firebase Project settings.
3. Select your Firebase project in the Firebase CLI (`firebase use --add`) and deploy `firestore.rules` (`firebase deploy --only firestore:rules`), or copy the rules into the Firestore Rules tab in the console.

Builds and custom hardware are stored under the signed-in user's UID in Firestore. Existing build and custom hardware values in local storage are imported once when that user's Firestore data is first initialized. Signed-out builds are saved locally in the browser and are not synced to Firebase.

Start the app with `npm run dev`.

## Redux Toolkit architecture

The app uses Redux Toolkit with a single `configureStore` instance, provided at the React root. Firebase authentication remains in `AuthContext`; short-lived form and navigation state stays inside the relevant components.

- `catalog` stores catalog lists by user scope and component details. `fetchCatalog` and `fetchItemDetails` are `createAsyncThunk` operations; request IDs prevent stale responses from replacing newer state.
- `customHardware` owns the custom-hardware mutation status and errors. `addCustomHardware` saves through the API service and updates the catalog immediately; the affected catalog is then refetched.
- `build` stores each user's build and its load/save/sync statuses. `loadBuild`, `changeBuild`, and `syncBuildToAccount` use the existing Firestore and local-storage service so offline edits still synchronize when connectivity returns.
- Build edits support Undo/Redo for up to 20 changes per user during the current session. Undoing or redoing updates the saved build and follows the same offline-sync flow; the history itself is session-only.
- `store/selectors.js` exports reusable selectors. Memoized selectors derive filtered/paginated catalog results and dashboard statistics instead of storing duplicate derived data.
- Pages and custom hooks use `useSelector` and `useDispatch`; API/Firestore and local-storage access remains in `services/`.

The search query remains in the URL, while applying the search filter is debounced. Category, sort, and pagination are also kept in URL/local UI state and derived with Redux selectors.

## Catalog query parameters

The catalog supports URL-synchronized search and filtering:

- `search`
- `category`
- `brand`
- `socket`
- `ramType`
- `maxPrice`
- `sort`
- `page`
- `pageSize`

The Vite development server and generated static API implement the same Promise-based catalog operations. The static deployment applies query parameters to the catalog data and exposes separate list/detail JSON resources.

## Custom hardware CRUD

Authenticated users can create, view, update, and delete custom hardware through `/custom-hardware`. Records are stored in Firestore under `users/{uid}/customComponents`, persist across sessions, and are isolated by Firebase Security Rules.

Each catalog card has a "Where to buy" menu with searches for used listings on OLX Kazakhstan and new products on DNS. These links open the marketplace search in a new tab; checkout and listing availability are handled by the marketplace.

## PWA support

The production build is an installable PWA. Its manifest and square 192px/512px icons are in `public/`; the service worker precaches the built app shell and all route chunks. Static assets use cache-first behavior. The generated public catalog list/detail endpoints use network-first caching, limited to 50 entries with a seven-day expiry. Firebase authentication, custom hardware, and other private user data are never added to the shared service-worker cache.

The app exposes `/offline` and a connection indicator. Previously fetched public catalog data remains available offline, and catalog/dashboard/detail views identify when they are showing cached data. A waiting service-worker update is announced in the app and only activated after the user selects **Update now**.

The current PC build is also saved locally in a per-user browser record. Signed-in users can keep editing it offline; pending changes are sent to Firestore when the connection returns or the app is opened online. Guest builds stay on the current device and are not synced to an account.

Test a production-like build (service workers are disabled in Vite development):

1. Run `npm run build`, then `npm run preview`.
2. Open `http://localhost:4173/PC-Builder/` and visit the catalog and at least one component detail while online.
3. In DevTools → Application, verify the manifest and active service worker. In Network, switch to Offline and reload; the app shell and visited public data should remain available. Change a component in the build and confirm the banner says it is saved locally; restore the network and confirm the build syncs to the signed-in account.
4. Visit `/PC-Builder/offline` to test the dedicated offline screen. Restore the network and verify the status changes and retry works.
5. To test updates, publish/build a changed version, reload the current app until the “new version” notice appears, and select **Update now**.

Use the configured GitHub Pages deployment (`npm run deploy`) after a production build. Firebase-backed operations still require a connection.

## Submission links

- Deployed application: https://johnuryskali.github.io/PC-Builder/
- GitHub repository: https://github.com/JohnuRyskali/PC-Builder