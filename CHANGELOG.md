# Changelog

All notable changes to this project will be documented in this file.

## [10.7.3] - 2026-12-29 10:59:07

### Changed
- Updated `"full"`-size article images (`ArticleBlockRenderer.tsx`) to scale proportionally (up or down) to `min(100%, 500px * naturalAspectRatio)` using `object-contain` so images fill full container width or hit the `500px` max height—whichever comes first—without cropping or wide letterbox borders.
- Extended `useResolvedArticleImage` (`src/lib/hooks/useResolvedArticleImage.ts`) so `markLoaded` optionally captures `naturalWidth`/`naturalHeight` and returns `naturalAspectRatio` (with positive, finite guards, automatically cleared on URL changes).
- Made `FULL_IMAGE_MAX_HEIGHT_PX` (`500`) the single source of truth via inline `maxHeight` on `"full"` `<img>` elements and extracted `getImageWidthClass` to replace a nested ternary.


## [10.7.2] - 2026-12-28 16:58:38

### Added
- Added a `"full"` size option (`{ value: "full", label: "Full" }`) to `ImageBlockType` (`src/data/datatypes.tsx`) and `ImageEditor.tsx` so article images can span the full container width (`max-w-full`), capped at `max-h-[500px]`, preserving aspect ratio via `object-cover object-center`.

### Changed
- Matched `ImageSkeleton.tsx`'s `full` preset to `max-h-[500px]` to eliminate layout shift when full-width article or hero images finish loading.
- Extracted `fitClass` in `ArticleBlockRenderer.tsx` (`ArticleImageBlock`) to deduplicate `object-fit` class selection across loading and loaded states.


## [10.7.1] - 2026-12-28 16:31:59

### Added
- Added `InlineBlockInserter` (`src/components/molecules/editor-fields/InlineBlockInserter.tsx`) between every pair of adjacent blocks in the Admin Article Creator, displaying a centered `+` button with contextual `aria-label` (`"Insert block between N and N+1"`) that expands the shared `BlockToolbar` inline and closes on `X`, `Escape`, clicking outside (via stable `onCloseRef` + `useCallback`), or block selection. Restores focus to `+` on `X`/`Escape` without stealing focus on outside clicks.
- Added a dedicated dashed **Add Hero Image** button at the very top of `ArticleBlocksBuilder.tsx` that hides once a Hero block is added and reappears if the Hero is deleted.

### Changed
- Removed the Hero button from `BlockToolbar.tsx` so both bottom and inline toolbars contain only the 7 content block actions; added optional `onClose` (with divider + `X` button participating in roving tabindex and `Escape` close) and `autoFocusFirst` props.
- Updated `ArticleEditor.tsx`'s `handleAddBlock(type, insertIndex?)` to splice blocks at the exact slot (clamped after `#1 HERO`) and immediately re-stamp sequential `order` values across all blocks.
- Simplified `onToggleHero`/`handleToggleHero` to add-only `onAddHero`/`handleAddHero` (guarded with `if (hasHero) return;`).


## [10.7.0] - 2026-12-28 16:17:46

### Added
- Added a **Hero** toggle button (`PanelTop`, `aria-pressed`) to the Admin Article Creator block toolbar (`BlockToolbar.tsx`) that enforces at most one `hero` block (`HeroBlockType`) per article, always pinned to position `#1` (`order: 0`).
- Created `ArticleHeroImage.tsx` (`src/components/molecules/ArticleHeroImage.tsx`) to render a containerless, full-width article hero image (`max-h-[500px]`, `object-cover object-center`, `--ds-radius-sm`, bottom margin `mb-4`, semantic `<figure>`/`<figcaption>` with trimmed optional caption, skeleton placeholder, and mobile lightbox support).
- Created `HeroImageEditor.tsx` (`src/components/molecules/editor-fields/HeroImageEditor.tsx`) reusing the shared filename, validation, staged upload, Storage picker, and caption structure from `ImageEditor.tsx` without the size selector.
- Added smooth, reduced-motion-aware scroll-to-hero in `ArticleBlocksBuilder.tsx` when toggling the Hero button on from the toolbar.

### Changed
- Extracted `useResolvedArticleImage` (`src/lib/hooks/useResolvedArticleImage.ts`), `isImageLikeBlock` / `ensureHeroFirst` (`src/lib/articleBlocks.ts`), and `ArticleImageFields` (`ImageEditor.tsx`) to share logic across `ArticleImageBlock`, `ArticleHeroImage`, `ImageEditor`, `HeroImageEditor`, `ArticleEditor`, and `ProjectArticleSheet`.
- Hid Border and Move Up/Down controls on the `hero` block in `BlockHeaderControls.tsx` and disabled Move Up on the block immediately below it.

### Fixed
- Fixed `CustomCursor` disappearing behind the **Discard unsaved changes?** modal and all other native `<dialog>` modals across `/admin` and the site by promoting `.ds-cursor` into the browser top layer via `popover="manual"`, re-promoting it when modal dialogs open (`target.matches(":modal")`), resetting UA `[popover]` styles in `base.css`, and adding a native cursor fallback for browsers lacking `:popover-open`.


## [10.6.1] - 2026-12-28 10:13:43

### Changed
- Fluidly scaled `--ds-max-width` (`clamp(1320px, 86vw, 1800px)`) in `src/design/styles/tokens.css` so ultrawide desktops expand smoothly up to `1800px`, hitting `1320px` right at `2xl:` (`~1535px`).
- Anchored the `2xl+` masthead column (`--ds-masthead-col: 30rem`, `--ds-split-gap: 3.5rem`) in `HomeSplitLayout.tsx`, aligned the closed project list rail (`/` and `/projects`) to the right column, and capped the open project list rail on `/projects/:projectId` (`--ds-article-rail-max: 25rem`) in `ProjectsPage.tsx` so extra width goes to content.
- Extracted `.ds-article-width` (`width: 100%; max-width: 64rem; margin-inline: auto;`) in `src/design/styles/base.css` and applied it across `ProjectArticleSheet.tsx` and `ArticleSheetSkeleton.tsx` while keeping the top `ARTICLE` dateline strip and post-Keywords **Previous / Next** navigation bar full width of `PaperSheet`.
- Updated `ArticleSheetSkeleton.tsx`'s bottom skeleton row to mirror the two-column **Previous / Next** navigation layout.
- Added `2xl:px-14 2xl:pt-12` (`56px` horizontal, `48px` top) padding to `AboutPage.tsx` and `ExperiencePage.tsx`.
- Removed `max-w-xl` from `ContactForm.tsx` so the form adapts fluidly to its `PaperSheet` container width across all viewports.


## [10.6.0] - 2026-12-27 16:57:12

### Added
- Added a minimalist, grain-free, mobile-only (`< lg`) `MobileFooter` molecule (`src/components/molecules/MobileFooter.tsx`) mounted in `RootLayout` after `<main>` on all non-`/admin` routes (`contentinfo` landmark), displaying two left-aligned `ActionLink` columns: internal navigation links (`Home`, `About`, `Experience`, `Projects`, `Contact`) and external links (`LinkedIn`, `GitHub`) on the flat `--ds-bg-canvas` background with a `1px` top border and wide safe-area padding (`.ds-safe-footer`).
- Added deterministic post-commit route focus shifting (`h2[tabindex='-1']` on sheet routes, skipping the closed `MobileNavModal` `<dialog>` heading, or `#main-content` on `/` and `/projects`) and reduced-motion-aware same-route scroll-to-top to `MobileFooter`.

### Changed
- Shared `MOBILE_INTERNAL_LINKS`, `normalizePath`, and `isSheetRoute` from `src/lib/siteNavigation.ts`, deduplicating them across `MobileNavModal`, `RootLayout`, `HomeSplitLayout`, and `viewTransitions.ts`.
- Increased `.ds-safe-bottom` padding on mobile/tablet (`6rem` / `sm: 7rem`, restoring `2rem` on `lg+`) so `/` and `/projects` get extra canvas breathing room above the footer while `PaperSheet` card routes meet the footer flush with zero canvas gap. Removed redundant `env(safe-area-inset-bottom)` from `.ds-safe-bottom` and `.ds-safe-sheet-*`.
- Hardened `TurnstileWidget` (`src/design/components/molecules/TurnstileWidget.tsx`) by removing `overflow-hidden`, adding `min-w-0 shrink-0 leading-none overflow-visible`, and using a `ResizeObserver` to switch between `flexible` (`>= 300px`, `min-h-[65px]`) and `compact` (`< 300px`, `min-h-[140px]`) with stale token invalidation on size changes.


## [10.5.0] - 2026-12-25 12:16:02

### Added
- Added a 2nd gen HTTPS Firebase Cloud Function (`functions/`) exposed at `/api/contact` via a Firebase Hosting rewrite (`firebase.json`), delivering private triage emails via Resend using Firebase Secret Manager (`TURNSTILE_SECRET`, `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`) with zero auto-replies and zero email addresses exposed client-side.
- Added server-side anti-spam and abuse controls: Cloudflare Turnstile `siteverify`, hidden `company_website` honeypot and `started_at` timing checks (silent fake `200`), strict field validation (including `<= 2` URLs), `POST`-only enforcement, and a Firestore sliding-window per-IP rate limiter (`contactRateLimits`, 5 requests per 10 minutes, SHA-256 hashed IPs with `expiresAt` for TTL cleanup).
- Added `TurnstileWidget`, `ContactForm`, `contactValidation`, and Storybook prototype **09 Contact** (`ContactSpecimen`), plus 13 unit tests in `functions/src/contact.test.ts` (0 vulnerabilities on `firebase-admin@^14.7.0` / `firebase-functions@^7.4.1`).
- Integrated `/contact` (`ContactPage.tsx`) into the live site: added `Contact` to `INTERNAL_LINKS` (under **Projects** as an arrow link on desktop and inside `MobileNavModal` on mobile) with document title, full-bleed mobile `PaperSheet`, post-transition heading focus, and directional View Transitions.

### Changed
- Added an explicit `textSizeClassName` prop (default `"text-sm"`) to `formControlClasses`, `Input`, and `Textarea` to prevent Tailwind v4 rule-order collisions so `ContactForm` inputs render at `16px` (`text-base`) on mobile.
- Made `Callout` `children` optional for single-line status confirmations.
- Updated `firebase.json` CSP to allow `https://challenges.cloudflare.com` (`script-src`, `frame-src`, `connect-src`), added `functions` emulator port `5005`, proxied `/api/contact` in `vite.config.ts`, updated `eslint.config.js`/`.gitignore`/`.env.example`, and documented secret setup and TTL cleanup in `README.md`.

### Fixed
- Hardened `extractClientIp` in `functions/src/contactHandler.ts` to prefer `fastly-client-ip` and rightmost `x-forwarded-for` entries instead of spoofable leftmost values, added CR/LF and format validation for `CONTACT_TO`/`CONTACT_FROM`, removed failed Turnstile `<script>` tags on error so retries recover, and deferred Turnstile rendering until theme resolution completes so dark-mode loads mount once.


## [10.4.2] - 2026-12-22 22:19:25

### Changed
- Hid scrollbars globally (`scrollbar-width: none`, `-ms-overflow-style: none`, `::-webkit-scrollbar { display: none; width: 0; height: 0; }`) in `src/design/styles/base.css` while preserving native scroll behavior (documented as an intentional accessibility override requested by the site owner).
- Adjusted desktop project article top padding in `src/components/pages/ProjectsPage.tsx` from `lg:pt-[calc(1.5rem+4vh)]` to `lg:pt-[14vh]` to align with the **About** and **Experience** sheets.
- Updated `.ds-project-highlight` (`src/design/styles/base.css` and `ProjectHighlightItem.tsx`) so project titles stay raised and subtitles are always visible at rest across desktop and mobile (`opacity: 0.92`, brightening to `1` on hover/focus/active).
- Lowered `"Aamir"` in `src/components/organisms/SiteMasthead.tsx` from `z-20` to `z-0` so the portrait/`LogoCircleMark` group (`z-10`) layers above `"Aamir"` and below `"Husain"` (`z-20`).


## [10.4.1] - 2026-12-22 21:48:09

### Added
- Added a mobile tap-to-enlarge `ImageLightbox` molecule (`src/components/molecules/ImageLightbox.tsx`) using native `<dialog>` (`showModal()`, `closedby="any"`, `overscroll-behavior: contain`, safe-area padding, floating `44×44px` close button, bottom caption, and painted-pixel hit-testing via `isPointInsideRenderedImage` so letterbox taps dismiss). Wired into `ArticleImageBlock` below `lg` while keeping desktop images non-interactive.
- Added **Previous** and **Next** navigation links with `ChevronLeft` / `ChevronRight` carets below the article footer (`ProjectArticleSheet`, `ProjectArticlePanel`, `ProjectsPage`), top-aligned (`items-start`) with horizontally level carets (`mt-3.5`) and `line-clamp-2` serif titles ordered by the project's owning category bucket.

### Changed
- Removed the duplicate current-article title colophon line (and extra hairline divider) from the `ProjectArticleSheet` keywords footer.
- Shared `isModifiedClick` in `src/lib/siteNavigation.ts`, extracted `getProjectBucket` (`ProjectsPage`) and `getCategoryLabel` (`CollectionManager`), replaced per-image `matchMedia` listeners in `ArticleBlockRenderer` with a shared `useIsMobile` hook (`useSyncExternalStore`), removed the redundant coarse-pointer override on `Dialog`'s close button, and documented the fixed caret offset.

### Fixed
- Guarded the desktop `ThemeToggle` capture-phase scroll listener in `HomeSplitLayout` against non-vertical scroll containers (`scrollHeight <= clientHeight`) so scrolling nested horizontal elements (e.g. code blocks or tables) cannot reset `z-index` on top of scrolled content.


## [10.4.0] - 2026-12-22 20:38:36

### Added
- Added a `ThemeToggle` segmented control molecule (`src/design/components/molecules/ThemeToggle.tsx`) and `useColorScheme` hook (`src/lib/hooks/useColorScheme.ts`) backed by `useSyncExternalStore`, supporting **Light**, **Dark**, and **System** (default) with `localStorage("ds-color-scheme")` persistence, `<meta name="color-scheme">` updates, and cross-tab sync.
- Mounted a subtle desktop top-right `ThemeToggle` in `HomeSplitLayout` aligned with the right content panel (`lg:top-5 lg:right-2`), staying clickable at `z-30` while resting and dropping to `z-0` via a passive capture-phase scroll listener when an overlapping panel scrolls (with `relative z-10` on the `isSheetRoute` wrapper).
- Added optional `headerActions` prop to `Dialog` and rendered the icon-only `ThemeToggle` vertically centered to the left of the close button inside `MobileNavModal` (`44×44px` hit targets on coarse pointers).

### Changed
- Softened the persistent upper-right `MobileNavModal` menu trigger button with a translucent backdrop-blur surface, lower resting opacity (full on hover/focus), and lighter `Menu` stroke while preserving its `44×44px` touch target.
- Lowered the directional View Transitions breakpoint in `src/lib/viewTransitions.ts` from `1024px` to `640px` so transitions remain active on tablets and narrow desktop/split-screen windows while staying skipped on portrait phones.
- Enforced `44px` minimum touch targets on coarse pointers (`@media (pointer: coarse)`) for `IconButton` (`sm` and `md`, covering `CodeBlock` copy buttons), `Tabs`, and `PatentRecordCard`'s `USPTO Patent Document` link (switched from `variant="inline"` to `variant="cta"` with `↗` icon, raising desktop height from `16px` to `32px` and mobile touch height to `44px`).

### Fixed
- Fixed `LogoCircleMark` rendering as a blank white circle on physical iOS/WebKit mobile devices by replacing the fragment-ID SVG `<mask>` on an HTML `<span>` with a self-contained inline `<svg>` using a single `fillRule="evenodd"` path combining the outer circle and `AH` mark cutout (removing `.ds-paper-grain-red` since `::before` does not render on `<svg>`).


## [10.3.1] - 2026-12-22 17:32:50

### Changed
- Lowered `MAX_SPOTLIGHT_PROJECTS` from `6` to `5` (`src/lib/portfolioQueries.ts`) so **Selected Work** on `/` and `/projects` displays only the first `5` retrieved spotlight projects when more than `5` are marked.
- Updated the home page loading skeleton count (`src/components/pages/ProjectsPage.tsx`) from `4` to `MAX_SPOTLIGHT_PROJECTS` (`5`).
- Added generic `maxItems` category cap enforcement in the Admin Portal (`useCollectionBuckets`, `CategoryMenuButton`, `CollectionManager`, `AdminDashboard`) capping **Selected Work** at `5`: disables the **Move to → Selected Work** option (`Full (5/5)`) with arrow-key skipping, guards Move/Create/Edit saves (while allowing in-place edits of existing selected items), defaults **Add New** to the first non-full category when **Selected Work** is full, and notes `(max 5)` on the `Spotlight` field hint.


## [10.3.0] - 2026-12-22 01:51:15

### Added
- Added a persistent upper-right mobile/tablet (`< lg`) navigation trigger and editorial `MobileNavModal` (`src/components/molecules/MobileNavModal.tsx`) reusing `Dialog` (with new optional `hideHeader` prop) and backed by shared `src/lib/siteNavigation.ts` (`INTERNAL_LINKS`, `EXTERNAL_LINKS`, `isNavLinkActive`). Auto-closes on link click, browser Back/Forward navigation, and resizing to `lg+`.
- Added opt-in `fullBleedMobile` prop on `PaperSheet` (applied to About, Experience, Project Article, and Article skeleton views) so cards span edge-to-edge below `lg` while keeping Storybook specimens and `/admin` previews framed.
- Added `viewport-fit=cover` in `index.html` and `@layer components` safe-area inset helpers in `src/design/styles/base.css` covering the layout shell, fixed mobile menu trigger, `BrandWordmark`, `PaperSheet`, `ProjectsPage` rail, `AdminLayout`, `ErrorBoundary`, `RootLayout` skip link, and `Dialog`.

### Changed
- Enlarged the mobile `SiteMasthead` display heading (`clamp(3.35rem, 2.2rem + 6.5vw, 6.25rem)`), hid the inline `<nav>` below `lg`, kept the `/about` portrait at resting scale behind the AH mark on mobile (preserving the `lg+` zoom-forward effect), and increased spacing above project lists on `/` and `/projects` (`mb-24 sm:mb-28 lg:mb-0`).
- Removed the fixed-height inner scroll box from the `ProjectsPage` list rail below `lg` so the list scrolls naturally with the page, and scoped horizontal-slide View Transitions and delayed article entry (`ds-sheet-enter-delayed`) to `lg+`.
- Wrapped `.ds-project-highlight:hover` inside `@media (hover: hover)`, displayed project subtitles at rest under `@media (hover: none)`, and enlarged coarse-pointer touch targets (`min-h-11` on `ActionLink` and `CareerTimelineItem` `"Show details"` button).
- Removed the `"Current"` status badge from `CareerTimelineItem` while retaining the `— Present` label and highlighted active timeline node.
- Extracted optional `sizeClassName` on `ActionLink` (eliminating Tailwind rule-order collisions with `min-h-11`/`text-sm` in `MobileNavModal`), deduplicated `closeButton` in `Dialog`, and switched `Dialog`'s scrollable body to `flex-1 min-h-0 overflow-y-auto` for landscape safe-area fit.

### Fixed
- Fixed overlapping small and large `BrandWordmark` instances on mobile `/projects/:projectId` by extracting `displayClassName` and collapsing both instances in `HomeSplitLayout` into one responsive component.
- Removed `m-0` from `BrandWordmark` (preventing Tailwind utility override of `.ds-safe-wordmark` left safe-area margin) and added `whitespace-nowrap` with `1.625rem` mobile text sizing so the wordmark stays on a single line at `320px`.
- Removed `-mb-px` from `Tabs` buttons (replacing the bottom hairline with an inset shadow and adding `showBorder={false}` on `/projects`), eliminating the `1px` vertical scrollbar on the project category tab bar.


## [10.2.0] - 2026-12-19 23:21:38

### Added
- Implemented Firebase Analytics (`src/lib/analytics.ts`) using dynamic `import("firebase/analytics")` (code-split into its own chunk), gated to production builds with `VITE_FIREBASE_MEASUREMENT_ID` and `isSupported()`, and initialized with `send_page_view: false` to avoid double-counting the initial load.
- Added `AnalyticsTracker` (`src/components/atoms/AnalyticsTracker.tsx`) inside `<BrowserRouter>` in `src/App.tsx` to log explicit GA4 `page_view` events on SPA route changes while excluding `/admin` routes.

### Security
- Updated the enforced `Content-Security-Policy` in `firebase.json` to allow `https://www.googletagmanager.com` in `script-src` and `https://*.google-analytics.com`, `https://*.analytics.google.com`, and `https://www.googletagmanager.com` in `connect-src`.


## [10.1.2] - 2026-12-19 23:10:38

### Changed
- Made `/projects` category tabs mutually exclusive to match the Admin Portal: excluded spotlighted projects (`!p.archived && !p.spotlight`) from the **Projects** tab, and updated deep links (`/projects/:projectId`) to default to the project's actual tab (`archive`, `selected`, or `projects`).


## [10.1.1] - 2026-12-19 23:06:24

### Fixed
- Portaled `CustomCursor` directly to `document.body` so `z-index: 10000` stays visible above portaled menus, dialogs, and drag overlays (resolving the disappearing cursor inside the Admin **Move to** category menu).
- Added `[role="menuitemradio"]` to `CustomCursor`'s `CLICKABLE_SELECTOR` and `data-cursor-surface="paper"` to the portaled `CategoryMenuButton` menu and `CollectionManager` drag overlay to preserve high-contrast paper cursor polarity.


## [10.1.0] - 2026-12-19 22:56:47

### Added
- Added optional `projects.order` support end-to-end (`ProjectType`, shared `compareProjectOrder` helper used by `/`, `/projects`, `/admin?tab=projects`, and `/admin?tab=articles`), gracefully placing projects without an `order` after ordered ones sorted by `publishDate` descending.
- Added pointer-based drag-and-drop project reordering (`useDragReorder`) with a floating cursor overlay, dashed landing placeholder, `rAF` edge auto-scroll, `scroll`/`blur`/`Escape` handling, keyboard `ArrowUp`/`ArrowDown` reordering with live status announcements, and a staged **Discard** / **Save Order** inline toolbar flow persisted atomically via `batchUpdateDocuments`.
- Grouped the Admin **Projects** tab into mutually exclusive **Selected Work**, **Projects**, and **Archive** tabs (no `"All"` tab) with an accessible portaled `CategoryMenuButton` dropdown menu replacing the spotlight chip/star toggle.
- Extracted `CollectionToolbar`, `useCollectionBuckets`, and `useStatusNotice` (shared with `ArticleManager`) to modularize `CollectionManager.tsx` (`1,133` → `775` lines).

### Changed
- Rearranged the categorized Projects toolbar with category tabs on the left (no bottom divider rule), compact Add/Refresh/Expand/Collapse icon buttons to the right of the search bar, and inline **Discard** / **Save Order** buttons to the left of the search bar when reorders are staged.
- Moved `#N` order badges immediately to the right of each row's drag handle (`tabular-nums`).
- Removed the visible **Admin Portal** heading, subtitle, and collection/studio label from `AdminDashboard.tsx` (keeping a `.visually-hidden` `<h1>` for accessibility), removed unused `AdminTabConfig.description`, and trimmed the stale header skeleton in `AdminPage.tsx`.
- Fixed React 19 state-updater purity in `ArticleEditor.tsx` (moving `pruneUnreferencedStaged` and `URL.revokeObjectURL` outside `setEntries`/`setStagedImages`), pruned deleted/moved IDs from staged bucket orders (preventing phantom unsaved reorders), added a `ConfirmDialog` guard on Refresh when order changes are unsaved, cross-guarded `isSavingOrder` against concurrent mutations, and aligned `selectSpotlightProjects` to exclude `archived` projects.
- Improved `CategoryMenuButton` accessibility (`role="presentation"` on the menu header, closing on `Tab`).

### Security
- Added Firestore's 500-write atomic batch limit guard to `batchUpdateDocuments` and a `proj_img/` + `..` traversal check to `deleteArticleImage` in `src/lib/adminLib.ts`.


## [10.0.0] - 2026-12-19 17:47:50

### Added
- Redesigned the portfolio with the v10 Archival Newsprint & Carbon E-Ink + Vermilion design system (`src/design/`), including semantic light/dark tokens, dual-theme Storybook gallery (`/storybook.html`), editorial `PaperSheet`, and design system primitives (`IconButton`, `Tabs`, `ConfirmDialog`, `FormField`, `InlineCode`, `BrandWordmark`, `ErrorBoundary`, `SearchInput`).
- Built the unified split-layout shell (`HomeSplitLayout`, `SiteMasthead` with animated portrait scale on `/about` and eyebrow/tagline, shared home/projects list rail) and cold-load query pre-warming with staggered skeleton transitions.
- Added the `ProjectArticleSheet` editorial viewer with article and image loading skeletons, active list-item highlighting, Projects category tabs, and lazy-loaded syntax highlighting (`CodeBlock`).
- Added the Experience page with `ExperienceDossier`, career timeline, patent records (renamed `Submitted` to `Pending`), education credentials, and simplified telemetry strip (`Years` and `Patents`).
- Added a lazy-loaded, hidden-URL Admin Portal (`/admin`) styled in the v10 design language with `?tab=` URL sync, draft article preview banner, `ConfirmDialog` flows (replacing `window.confirm`), staged in-editor article image uploads to `proj_img/{projectId}/article/`, v10 schema alignment (`projects.archived`, `jobs.order`), and dual-theme Storybook specimens.

### Changed
- Consolidated shared components and styling: reused `Tabs` on `ProjectsPage`, extracted `formControlClasses.ts` and `FormField` (with `hideLabel` support), unified `PaperSheet`, and updated `src/design/tokens/metadata.ts` to match calibrated tokens.
- Improved WCAG contrast and accessibility: darkened `--ds-accent-solid` (`#C7382E` light / `#C93A30` dark) for AA compliance on white text, restored thin theme-aware scrollbars (replacing the global hidden-scrollbar rule, with `.ds-scroll-accent` on accent surfaces), fixed heading hierarchy (`Dialog` `<h2>`, `ExperienceDossier` `<h3>`), added `inert` on the hidden desktop masthead, and updated `CustomCursor` with dynamic `paper`/`accent` switching, `transform: scale`, `pointercancel` handling, and native I-beam/`not-allowed` preservation.
- Split and trimmed the production bundle: moved KaTeX CSS into `ArticleBlockRenderer`, lazy-loaded `CodeBlock` (`PrismLight`), and dynamically gated Firebase emulator wiring behind `import.meta.env.DEV` (main JS `854.15 kB` down from `1,014.27 kB`; main CSS `118.23 kB` down from `149.46 kB`).
- Fixed `useCachedQuery` error/timeout recovery and bumped `tsconfig.json` `target`/`lib` to `ES2022`.

### Security
- Resolved `scripts/` `semver` vulnerability via `npm --prefix scripts audit fix` (0 vulnerabilities in root and `scripts/`).
- Removed inline script from `storybook.html` in favor of `<script src="/theme-init.js"></script>` and pruned unused `connect-src` hosts in `firebase.json`.
- Ensured Firebase emulator connection code and local endpoint strings are excluded from production bundles.

### Removed
- Removed the GitHub contribution tracker from the projects list, dead code/configs (`src/lib/hooks/useIsMobile.tsx`, `src/design/storybook/index.ts`, `tailwind.config.js`, unused `SkillType`/`FirestoreQueryProps`, stale `v9_reference` ESLint ignore), `vite-plugin-svgr`, and unused static assets (`src/assets/*.svg`, `public/placeholder.gif`, `public/sprites/sprites.png`).


## [9.15.4] - 2026-12-06 11:24:58

### Security
- Resolved all 44 npm vulnerabilities down to 0 across the root workspace (26 → 0) and `scripts/` (18 → 0) by updating direct dependencies (`firebase` `13.4.0`, `katex` `0.19.1`, `react-router` `8.5.3`, `vite` `8.4.1`, `react`/`react-dom` `19.3.1`, `tailwindcss` `4.3.5`, `eslint` `10.16.0`, `typescript-eslint` `8.74.0`, `firebase-admin` `14.5.1`) and adding targeted npm `overrides` for `katex` and `@grpc/grpc-js`.
- Hardened `firestore.rules` to protect unpublished draft articles (`public == true || isAdmin()`, with null-safe `get` lookups), narrow top-level collection matches to single-segment `{docId}`, and validate `articles` document schemas on create/update; updated public `articles` queries in `HomePage.tsx`, `ProjectsPage.tsx`, and `FeaturedWorkCarousel.tsx` to filter with `where("public", "==", true)`.
- Tightened `storage.rules` on `proj_img/{allPaths=**}` to separate `create, update` from `delete`, restricting uploads to raster image MIME types (`image/(jpeg|png|webp|gif|avif|tiff)`) under 10 MB to block SVG XSS and oversized payloads.
- Added enforced `Content-Security-Policy` and companion HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Strict-Transport-Security`) to `firebase.json`.
- Added `openSafeExternalUrl` (`src/lib/urlUtils.ts`) enforcing `http:`/`https:` scheme validation and `noopener,noreferrer` in `ArrowBtn.tsx` and `ProjectLink.tsx`, enforced raster MIME/size/ID validation in `adminLib.ts` and `ProjectPreviewsEditor.tsx`, and guarded prototype pollution keys (`__proto__`, `constructor`, `prototype`) in `fieldUtils.ts`.

### Added
- Introduced Home page featured project grid and card components (`ProjectGrid.tsx`, `ProjectGridCard.tsx`, `ProjectCardCarouselBg.tsx`) with hero/preview image preloading helpers in `firestoreLib.tsx`.
- Explicitly declared `typescript` (`^6.0.3`) in `devDependencies`.

### Changed
- Deduplicated KaTeX to a single `0.19.1` copy across root and markdown plugins, fixing a CSS/HTML class mismatch and reducing the production JS bundle size from `2,367.39 kB` to `2,144.91 kB`.
- Refined `ProjectItem.tsx`, `ProjectGrid.tsx`, `ProjectGridCard.tsx`, `ProjectCardCarouselBg.tsx`, `Chip.tsx`, `ChipGroup.tsx`, `WhatIDoItem.tsx`, and `ParallaxWrapper.tsx` layout, styling, and code quality.


## [9.15.3] - 2026-10-02 11:05:49

### Added
- Synchronized initial data fetching for `intro` and `projects` in parallel using `Promise.all` behind an `isReady` gate on `HomePage.tsx`, ensuring all sections mount in finalized layout positions and eliminating layout hop jitter on refresh.
- Orchestrated top-to-bottom sequential `fadeInUp` entrance animations across Home page sections:
  - Hero Photo: `0.05s` delay with smooth fade up.
  - Hero Words: Staggered word-by-word fade up from `0.00s`.
  - What I Do Section: Fade up entering at `0.35s`.
  - Featured Work Section: Fade up entering at `0.55s`.
  - GitHub Contributions & Socials: Fade up entering at `0.75s`.
- Gated `<Sprites />` mounting behind `showSprites` state with `SPRITES_MOUNT_DELAY_MS = 1250`, allowing all entrance animations to settle completely before mounting the canvas, drawing the ground line, and spawning sprites.
- Added subtle parallax hover wrappers (`ParallaxWrapper`) and enlarged clickable tap targets to >= 44x44px across navigation buttons and logo in `Navbar.tsx`.
- Refactored `SocialsBar.tsx` to use a data-driven link mapping pattern with explicit `aria-label`, standard `duration-300` transitions, and `rel="noopener noreferrer"` reverse-tabnabbing protection.

### Changed
- Updated `HeroPhoto.tsx` to forward `style` directly to its outer container for direct animation control.
- Reduced top margin on `AboutPage.tsx` from `mt-20` to `mt-5` for tighter vertical spacing.
- Confined GitHub contribution link platform in `GithubContributionTracker.tsx` to `w-fit`.


## [9.15.2] - 2026-10-02 00:00:50

### Changed
- Aligned "What I do" section title design pattern with "Featured work" on `HomePage.tsx`, removing explicit `--txt-title-color` override for consistent typography and theme inheritance.
- Gated dynamic sprite platform tracking behind scroll delta checks (`hasScrolled`) in `Sprites.tsx`, eliminating continuous `getBoundingClientRect()` layout calculations on idle animation frames.
- Introduced `fleeVerticalChance` configuration parameter (default: 0.15) to `Sprites.tsx`, enabling sprites to flee laterally along walkable platforms while reserving vertical hops and drops for platform ledges and corners.
- Increased default `platformJumpReachX` to 120 in `Sprites.tsx` for smoother lateral gap navigation.


## [9.15.1] - 2026-10-01 23:44:42

### Added
- Introduced "What I do" section on the Home page (`WhatIDoSection.tsx`), featuring:
  - Mobile layout: Fixed-width staggered cards (`WhatIDoItem.tsx`) anchored flush against the left viewport edge.
  - Desktop layout: Descending staircase 4-column grid mirroring the About page skills aesthetic with title dividers and scroll parallax.
- Added high-performance vertical scroll parallax atom (`ScrollParallax.tsx`) using `requestAnimationFrame`, direct DOM style mutations, and `IntersectionObserver` gating to eliminate scroll frame layout recalculations.
- Introduced `HeroPhoto` molecule (`src/components/molecules/HeroPhoto.tsx`) featuring a square-cropped portrait with subtle parallax float, responsive positioning, and forwarded HTML attributes.
- Added live platform tracking for parallax elements in `Sprites.tsx`, enabling procedural sprites to accurately stand, walk, and land on elements contained within active `ScrollParallax` containers at 60fps.
- Configured sprite platform support (`data-sprite-platform`) across `HeroPhoto`, `WhatIDoSection`, `WhatIDoItem`, `Featured work`, `GithubContributionTracker`, and `SocialsBar`.

### Changed
- Centered `GithubContributionTracker` component across desktop and mobile layouts on `HomePage.tsx`.
- Removed parallax scrolling from mobile "What I do" items to maintain stable, non-disorienting touch scrolling.


## [9.15.0] - 2026-10-01 16:42:28

### Added
- Added project popup preview image management in the Admin Portal, enabling viewing, staging, uploading, and deleting of up to 6 preview images directly in the project edit form.
- Introduced `ProjectPreviewsEditor` molecule (`src/components/molecules/collection-manager/ProjectPreviewsEditor.tsx`) with 4:3 aspect-ratio thumbnails matching `ProjectPopup`, a dashed add box with file picker trigger, and hover delete buttons.
- Added Firebase Storage helper functions (`fetchProjectPreviewImages`, `uploadProjectPreviewImage`, and `deleteProjectPreviewImage`) to `src/lib/adminLib.ts`.
- Updated `storage.rules` to permit authenticated admins (`firestore.exists(/databases/(default)/documents/admins/$(request.auth.uid))`) write and delete access for `proj_img/{allPaths=**}`.

### Changed
- Configured `CollectionForm` and `CollectionManager` to position preview image management directly beneath the `skills` field for projects.
- Enforced a delayed commit contract where image uploads and deletions to Firebase Cloud Storage are executed only when the user clicks Save, ensuring canceled changes discard cleanly without mutating storage.
- Parallelized Firebase Storage upload and deletion requests concurrently using `Promise.all`.


## [9.14.2] - 2026-10-01 16:09:11

### Fixed
- Resolved bug on the project and job edit pages in the Admin Portal where multiple skills could not be typed due to commas and spaces being swallowed on keystroke.
- Introduced `ArrayInputField` component (`src/components/molecules/collection-manager/ArrayInputField.tsx`) with local string state, enabling smooth typing of commas, spaces, and multi-word skills (e.g., `"Tailwind CSS"`), with automatic whitespace and trailing comma cleanup on blur.
- Updated `CollectionManager` to safely parse and synchronize both pre-parsed string arrays and raw comma-separated inputs.


## [9.14.1] - 2026-09-30 20:05:04

### Fixed
- Resolved mobile baseline offset bug where sprites and platform surfaces were displayed 5–10px lower on physical mobile devices by removing `w-screen`/`h-screen` viewport scaling distortion and enforcing 1:1 CSS-to-bitmap canvas pixel mapping in `Sprites.tsx`.
- Added `window.visualViewport` resize listener to dynamically synchronize canvas dimensions when mobile browser address bars and toolbars collapse or expand.
- Constrained `[role=button] > .title` in `ProjectHighlight.tsx` to `w-fit` so mobile sprite platforms hug the text rather than spanning the full width of the screen.

### Changed
- Updated the deployment script in `package.json` to automatically compile a fresh build directly before Firebase deployment.
- Adjusted spawn delay timing for `HomePage` sprites.


## [9.14.0] - 2026-09-30 15:42:45

### Added
- Created interactive `Sprites` component (`src/components/organisms/wallpapers/Sprites.tsx`) featuring autonomous animated pixel art cats with procedural walking, physics-based hopping, cursor avoidance, and ledge edge handling.
- Implemented DOM platform navigation allowing sprites to detect, hop onto, and traverse custom page elements via `data-sprite-platform` and CSS selectors.
- Added multi-page sprite support with bespoke configurations across the Home, Projects, About, and Resume pages.
- Added configurable `spawnType` options (`"fall"`, `"fade"`, `"appear"`) and non-repeating random breed selection (`randomizeSprites`).
- Added boundary confinement controls (`enableGroundPlatform`, `enableLedgeDrop`) for constraining sprites to specific elements.

### Changed
- Refactored platform detection to use a 40ms debounced scanner with `MutationObserver` and `ResizeObserver` to eliminate layout thrashing.
- Replaced biased array sorting with uniform Fisher-Yates shuffling for slot assignment and sprite type distribution.
- Enhanced asynchronous platform recovery to handle dynamic Firestore data loads seamlessly.


## [9.13.0] - 2026-09-27 16:05:50

### Upgraded
- Upgraded `react-router` to `v8.4.0` (pure ESM baseline with React 19.3.0 and Vite 8.3.1 compatibility).
- Upgraded `eslint` and `@eslint/js` to `v10.11.0` / `v10.0.1`, resolving deprecation notices and streamlining Flat Config linting.

### Changed
- Updated project dependencies to latest stable in-major versions (`react`/`react-dom` 19.3.0, `tailwindcss` 4.3.3, `lucide-react` 1.48.0, `firebase` 12.19.0, `concurrently` 10.0.5, `katex` 0.18.9, `typescript-eslint` 8.70.1).
- Resolved all 10 security audit vulnerabilities.

## [9.12.3] - 2026-09-27 15:48:30

### Fixed
- Updated the GitHub contribution tracker API endpoint to `https://github-contributions-api.kawarimidoll.deno.net` following the deprecation of Deno Deploy Classic.

### Changed
- Updated `package.json` development startup script command to `start`.

## [9.12.2] - 2026-06-29 00:19:00

### Added
- Added a dynamic search bar to the Collection Manager in the admin portal to filter documents in real-time.
- Configured the Skills and Projects admin tabs to display the new search bar.

### Changed
- Improved `CollectionManager` performance by memoizing the search filtering logic.

## [9.12.1] - 2026-06-29 00:07:00

### Changed
- Renamed the "code" category label to "code + frameworks" on the About page.

## [9.12.0] - 2026-06-28 21:21:00

### Added
- Implemented `select` field type support within `CollectionManager` and `CollectionForm` to render dropdown menus in the admin portal.
- Configured the "Type" field in the Skills admin dashboard to display as a categorized dropdown menu (`tools`, `code`, `concepts`).

### Changed
- Replaced the native `<select>` dropdown arrow with a custom `ChevronDown` from `lucide-react` for improved aesthetic alignment and spacing.

### Fixed
- Corrected the logout button in both the desktop `Navbar` and mobile `NavMenu` to appropriately redirect to `/admin` instead of the home page.
- Fixed a cascading render React Hook lint error (`react-hooks/set-state-in-effect`) in `ArticleManager` by refactoring the data-fetching architecture to use a declarative trigger state.

## [9.11.2] - 2026-06-28 21:01:00

### Changed
- Refactored `useIsMobile` to use `useSyncExternalStore` for a singleton resize listener, eliminating redundant event listeners.
- Deduplicated identical Firestore fetch logic in `ArticleManager` into a single `useCallback` hook.
- Optimized autoplay interval creation in `FeaturedWorkCarousel` by removing `currentIndex` from `useEffect` dependencies.
- Removed expensive mock data generation on error in `GithubContributionTracker`; now gracefully renders a simple fallback message.

## [9.11.1] - 2026-06-28 20:38:00

### Added
- Extracted a reusable `ParallaxWrapper` component to encapsulate requestAnimationFrame-based mouse tracking and coordinate translations.
- Applied universal parallax mouse-tracking to interactive elements across the application, including project link buttons, socials bar icons, carousel navigation arrows, and About page skill chips.
- Added smooth scale-on-hover effects to project link buttons.

### Changed
- Refactored `ProjectItem` tile by removing internal tracking refs, stripping inner padding, and removing redundant background/border classes for a clean, minimal layout.
- Styled article viewer navigation arrows to match the carousel design and wrapped them in `ParallaxWrapper`.
- Simplified the month label rendering logic in `GithubContributionTracker` by replacing complex colSpan math with a straightforward 1:1 week mapping to ensure labels strictly align with column transitions.
- Increased spacing gap for desktop project list in `ProjectsPage`.

### Fixed
- Fixed overlapping month label fragments in `GithubContributionTracker` by explicitly omitting labels for the first week to prevent layout clipping.
- Fixed a bug on the mobile `ProjectItem` where Code and Video links lacked the `newTab` prop, causing internal router conflicts.
- Cleaned up unused `ANIMATION_DURATION_MS` import from `ProjectViewer.tsx`.

## [9.11.0] - 2026-06-16 23:41:00

### Changed
- Refactored `ProjectItem` mouse-tracking parallax to use cached bounding rects and `requestAnimationFrame`, eliminating layout thrashing and improving scroll smoothness.
- Adjusted parallax coordinates to invert the translation direction.
- Updated `ProjectItem` layout to use transparent borders by default, fading in on hover, and aligned the tile background color with the main canvas.
- Updated `AnimateInView` to accept custom CSS class props, allowing `ProjectsPage` to dynamically elevate the stacking context (`hover:z-50`) of active tiles to prevent clipping beneath adjacent siblings.
- Replaced the `Asterisk` spotlight icon with the `Star` icon from `lucide-react` across both desktop and mobile views.
- Repositioned the spotlight indicator from floating relative to the title to being inline as the left-most item within the article link flex row.
- Consolidated mobile links row rendering logic to ensure visibility if a project is spotlighted, even if it lacks external links.

### Removed
- Removed the publication date and hero image from the client article layout (`ArticleHeader.tsx`).

## [9.10.0] - 2026-06-16 21:46:00

### Changed
- Removed legacy local `src/data/articles` JSON and markdown fallback files, standardizing article resolution entirely on the production Firestore `articles` collection to reduce Javascript bundle size and enforce single-source-of-truth reliability.
- Cleaned up `import.meta.glob` dynamic imports and fallback states from `ProjectArticle`, `FeaturedWorkCarousel`, `ProjectItem`, `ArticleManager`, and `ArticleEditor`.
- Removed legacy "local-fallback" badge UI logic from the Articles admin dashboard table.

## [9.9.0] - 2026-06-15 20:41:00

### Added
- Added architectural documentation to `TableBlockType` and `TableEditor` state mappings to explicitly document Firestore schema constraints regarding nested arrays and prevent accidental regressions.

### Fixed
- Injected `projectId` into all local JSON article blocks to prevent `undefined` image storage path errors when rendering imported fallback articles.
- Refactored `TableBlockType.content` schema from nested arrays (`string[][]`) to an array of objects (`{ cells: string[] }[]`) to comply with Firestore restrictions.
- Migrated legacy `day-zero.json` table data to match the newly enforced schema format.

## [9.8.1] - 2026-06-15 19:23:00

### Changed
- Updated `ArticleImage` to resolve image paths dynamically from the project-specific storage location (`/proj_img/[projectId]/article/`).
- Updated `ImageEditor` component to clarify that users should input the image filename instead of a full path.

## [9.8.0] - 2026-06-13 15:09:49

### Changed
- Refactored `ArticleEditor` by decomposing the monolithic editor into highly modular sub-components (`ParagraphEditor`, `TitleEditor`, `ImageEditor`, `CodeEditor`, `ListEditor`, `FormulaEditor`, and `TableEditor`).
- Simplified the nested field state logic in `CollectionManager` by introducing pure helper functions (`getFieldValue` and `setFieldValue`) in a new `fieldUtils.ts` utility.
- Streamlined `CollectionManager` and `ArticleEditor` by extracting form logic, list item rendering, and live preview rendering into separate atomic components (`CollectionForm`, `CollectionListItem`, `ArticleBlocksBuilder`, `ArticlePreview`).
- Enhanced Admin Portal UX by minimizing the `BlockToolbar` to an icon-only row with hover tooltips and centering it within the editor.
- Refined global action buttons (Save, Delete, Cancel) in the article editor to icon-only controls.
- Unified the first-column width (`w-36 min-w-[9rem]`) across all document viewers in the collection tabs to ensure consistent layouts.
- Re-architected `ArticleManager` table status badges into an isolated `ArticleStatusBadge` component.
## [9.7.0] - 2026-06-12 15:24:00

### Added
- Integrated a responsive, level-colored skills directory on the About page, displaying skills with level 3 and above, grouped by categories (code, tools, and concepts).
- Added `sm`, `md`, and `lg` sizing support in the `Chip` component, mapping sizes to exact classes (`px-2 text-xs`, `px-3 py-1 text-md`, and `px-4 py-2 text-lg`).
- Enforced strict TypeScript typing (`'sm' | 'md' | 'lg'`) on the `size` prop of `Chip` and `ChipGroup` components.

### Changed
- Configured About page skill sections to render chips with the medium (`md`) size.
- Refactored biography `useEffect` data loading to check if the component is active, preventing memory leaks on unmount.
- Memoized filtered and sorted skill lists using `useMemo` to optimize rendering.
- Simplified rendering structure on the About page, utilizing loop configs to map over columns dynamically (DRY cleanup).
- Removed the redundant "skills." heading title on the About page.

## [9.6.0] - 2026-06-12 13:40:00

### Added
- Declared global and viewport-wide `color-scheme: light dark` support in `index.html` and `src/root.css` to allow proper native styling and media query evaluation of dark mode.
- Introduced a custom static dark token set (`--static-dark-bg`, `--static-dark-text`, and `--static-dark-border`) to encapsulate color values for components with fixed dark overlays.

### Changed
- Shifted light and dark mode variables to a cohesive, sophisticated custom **Forest Sage & Midnight Pine** theme, replacing previous cyan/teal accents.
- Improved light-mode contrast and readability by darkening body text (`#2b3832`), subtitles (`#4b5d55`), solid accents (`#226449`), and link text (`#1d5f44`) to meet WCAG AA standards.
- Refactored `FeaturedWorkCarousel` overlay styles and tag chips to use new `--static-dark-*` tokens instead of hardcoded stone colors.
- Refactored `GithubContributionTracker` scrollbars to utilize the semantic `--border-color` variable and restructured contribution levels for natural light-to-dark progression.

## [9.5.1] - 2026-06-12 12:43:00

### Fixed
- Resolved a bug where refreshing or reloading the page caused the active navigation state indicator to reset to "home" instead of preserving the active route.
- Aligned all uncolored borders to explicitly use the semantic `--border-color` token across `ExpPatentItem` status tags, `currentWork` section dividers, and `ProjectPopup` containers.

### Changed
- Configured the navigation context state setter (`handleSetNav`) in `Main.tsx` to persist active route targets to `sessionStorage` and fallback-synchronize them on mount.

## [9.5.0] - 2026-06-12 11:54:00

### Added
- Declared comprehensive Tier 2 semantic variables (e.g. `--bg-card`, `--bg-interactive-hover`, `--txt-link-hover`, `--border-focus`, `--feedback-error`, `--feedback-warning`, and a brand `--color-accent-*` scale) in `src/root.css` to enable unified styling for light and dark modes.

### Changed
- Refactored `Chip` component to set default adaptive border, background, and text styling tokens when custom classes are not provided.
- Refactored Logout buttons in `Navbar` and `NavMenu` to use the `--feedback-error` status token.
- Updated delete button in `CollectionManager` to use `--feedback-error` for hover background.
- Updated `FeaturedWorkCarousel` component to utilize theme-adaptive skeleton loaders, container backdrops, focus outline rings (`focus-visible:ring-(--border-focus)`), and navigation controls.
- Updated `GithubContributionTracker` to bind contribution cell levels to the `--color-accent-bg-*` brand scale, skeleton trackers to secondary backgrounds, and offline tags to warning tokens.
- Replaced the non-existent `--bg-layer-color` variable on tables in `ArticleTable` with the correct `--bg-secondary-color` semantic property.

## [9.4.1] - 2026-06-11 21:38:00

### Changed
- Configured specific Admin Portal form fields (e.g. `detail`, `end`, `subtitle`, `url`, `video`) to no longer be required, permitting more flexible document creation and updates.
- Refactored `firebase-admin` dependency out of the root project scope by isolating it to a dedicated `package.json` inside the `scripts/` directory.
- Updated the `uploadFilesToStorage.cjs` script to use modern Firebase Admin SDK v12+ modular imports.
- Updated the email placeholder text on the `AdminPage` login form.


## [9.4.0] - 2026-06-11 20:40:00

### Added
- Implemented a secure `AdminDashboard` and `CollectionManager` allowing dynamic CRUD operations for Firestore collections with a styled table view for expanded document data.
- Integrated Google Sign-in to the `AdminPage` alongside existing Email/Password authentication.
- Added strict frontend route guarding to the `AdminPage` using `checkIsAdmin()`, logging out unauthorized users attempting to access the portal.

### Changed
- Refactored `firestore.rules` to apply strict write restrictions, ensuring only users with an ID registered in the `admins` collection can modify database content.
- Updated `NavMenu` and `Navbar` to conditionally render a right-aligned Logout button specifically on the `/admin` route.
- Applied JSDoc annotations to `adminLib` functions and `CollectionManager` component props for improved maintainability.

## [9.3.0] - 2026-06-11 14:39:00

### Added
- Implemented a premium Featured Work Spotlight Carousel component (`FeaturedWorkCarousel`) on the Projects page that cycles spotlighted projects with smooth cross-fading, mobile touch gestures, and keyboard accessibility.
- Implemented responsive, theme-adaptive `GithubContributionTracker` component showing GitHub contributions calendar grid with relative positioning layout for month labels and fallback mock data.

### Changed
- Unified typography styles in `root.css` by separating structural margins from global heading elements (`h2`, `h3`, `h4`).
- Migrated legacy `div` header structures to semantic headings (`h2` and `h3`) across home page, project details, and resume details.
- Refactored `Chip` component to accept custom tailwind and CSS classes via props.
- Integrated absolute positioning for GitHub contribution tracker months to prevent scroll clipping.

## [9.2.5] - 2026-06-10 09:27:30

### Fixed
- Resolved transient "transparent box" and flickering glitches in `ProjectPopup` by rendering all preloaded images concurrently in DOM overlay layers and cross-fading them via CSS opacity transitions.
- Resolved top-left viewport coordinates jump behavior in `ProjectPopup` by introducing a coordinate initialization state (`hasCoords`), keeping the popup hidden until cursor movement initializes valid coordinates.

## [9.2.4] - 2026-06-10 09:13:20

### Changed
- Relocated the social icons bar (`SocialsBar`) out of the desktop navigation header and placed it centered at the bottom of the About page content.
- Kept the socials bar in the mobile navigation menu drawer (`NavMenu.tsx`) for responsive ease-of-use.

## [9.2.3] - 2026-06-10 09:05:00

### Fixed
- Fixed Firestore query error on the home page by aligning the collection query to `intro` (matching security rules).

### Changed
- Removed unused `colorjs.io` dependency.

### Removed
- Deleted unused `usePreferredColorScheme.tsx` hook.

## [9.2.2] - 2026-06-10 08:51:30

### Fixed
- Fixed typescript MouseEvent type shadowing in `NavMenu.tsx` to resolve compile errors.
- Resolved `react-hooks/exhaustive-deps` in `useIntersectionObserver.tsx` by destructuring configuration options.
- Resolved `react-hooks/refs` in `ProjectPopup.tsx` by using CSS custom properties for position rendering.

### Changed
- Refactored codebase to completely remove all legacy `eslint-disable` and `eslint-disable-next-line` comments.
- Renamed lowercase component `linkRenderer` to `LinkRenderer` for React Fast Refresh export compliance.
- Moved synchronous state updates in effects to render-phase state adjustments in `useMountTransition.tsx`, `Main.tsx`, and `NavMenu.tsx`.
- Derived `hasArticle` state directly from static imports during rendering in `ProjectItem.tsx`.
- Standardized data-fetching components to use async inlined queries with active flags to prevent race conditions and satisfy `react-hooks/set-state-in-effect`.
- Upgraded project toolchain dependencies (Vite 8, React 19, Tailwind 4, KaTeX 0.17) and cleaned up deprecated animation imports.

## [9.2.1] - 2026-06-09 21:13:00

### Fixed
- Resolved a bug where the project popup hover event was missed on initial load.

### Changed
- Updated social icons (GitHub, LinkedIn, WordPress, Instagram) to use `currentColor`, ensuring a seamless transition to white in dark mode.

## [9.2.0] - 2026-06-09 20:50:00

### Changed
- Replaced `motion`/`react` animations with native CSS transitions and Tailwind utility classes across components to optimize bundle size and execution.
- Created `useMountTransition` and `useIntersectionObserver` hooks to handle mount animations natively without third-party dependencies.

### Removed
- Uninstalled `motion` dependency.
- Removed unused `ScrollHint` and `Sidebar` components.

## [9.1.0] - 2026-06-09 18:19:00

### Changed
- Migrated icons from FontAwesome to Lucide and custom SVGs to optimize bundle size.
- Added native SVG assets for GitHub, LinkedIn, Instagram, and WordPress in `socialsBar.tsx`.
- Refactored `ProjectLink.tsx` to use a clean `renderIcon` helper with `lucide-react`.

### Removed
- Uninstalled `@fortawesome` packages and unused simple-icons dependencies.
## [9.0.0] - 2026-06-09 17:14:00

### Added
- Created dedicated atomic components for rendering articles: `ArticleCode`, `ArticleFormula`, `ArticleImage`, `ArticleList`, `ArticleParagraph`, `ArticleTable`, and `ArticleTitle` in `src/components/atoms`.
- Added shared helper utility functions for article formatting in `src/lib/articleUtils.tsx`.
- Implemented robust global module-level image cache (`globalImgCache`) in `src/lib/firestoreLib.tsx` to optimize re-renders in `LazyImg` components.

### Changed
- Refactored `ProjectArticle.tsx` to use the new atomic layout components.
- Renamed components/pages (`Navbar`, `Sidebar`, `ProjectsPage`, `ResumePage`) to PascalCase for consistency.
- Hardened Firestore and Storage rules (`firestore.rules` and `storage.rules`) to follow the principle of least privilege, restricting all read/write paths except for public showcase collections.
- Updated navigation SVGs to semantic HTML `<button>` elements with clear `aria-label` tags for accessibility.
- Enhanced `.gitignore` with detailed Node, Vite, and Firebase debugging/temp file ignore rules (including `.vite/`, `.firebase/`, and logs).

### Removed
- Removed unnecessary server-side `firebase-admin` dependency from `package.json`.
- Deleted unused guides (`agents/article_conversion_guide.txt`) and old configuration files (`.eslintrc.cjs`, `.firebaserc`).
