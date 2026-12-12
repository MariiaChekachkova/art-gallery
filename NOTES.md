# Notes

## Feature 1

### Prompt

Створи сторінку-каталог картин Art Gallery. На кожній картці має бути зображення картини, назва, ім’я художника та рік створення.

Дані бери з Art Institute of Chicago API.
Документація API: https://api.artic.edu/docs/

Стек: Vite + React + TypeScript, стилізація за допомогою CSS Modules.

Дизайн мінімалістичний, у стилі художньої галереї: молочний фон, елегантна типографіка, адаптивна сітка карток.

Готово, коли на сторінці відображаються 20 карток із реальними зображеннями та даними з API. Поки дані завантажуються, видно індикатор завантаження. Якщо запит не вдався, з’являється повідомлення про помилку. Перевір успішне завантаження, стан завантаження та стан помилки.

Не реалізовуй пошук, перемикач теми та модальне вікно на цьому етапі.

Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.

Перед планом спитай мене про все, що незрозуміло. Постав усі необхідні уточнювальні запитання, зокрема щодо рішень, які за відсутності конкретних вимог ти прийняв би самостійно. Це стосується дизайну, функціональності, архітектури, структури проєкту, додаткових залежностей та поведінки інтерфейсу.

Якщо є кілька варіантів реалізації, коротко поясни їхні переваги й недоліки та запропонуй рекомендований варіант. Не приймай важливих рішень без мого погодження. Дочекайся моїх відповідей перед складанням остаточного плану.

Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

- Після затвердження плану: замінити Art Institute of Chicago API на Cleveland Museum of Art Open Access API (`https://openaccess-api.clevelandart.org/api`), бо Cloudflare блокує запити до AIC API з браузера на іншому домені.

### Plan

#### Art Gallery — Feature 1: painting catalog

##### Context

The repo `art-gallery` has only `NOTES.md` (one commit). We need the first page of the app: a catalog of 20 paintings from the Art Institute of Chicago (AIC) API. Each card shows the image, title, artist and year. The page has a loading state (skeleton cards) and an error state (message + "Try again"). Search, theme switch and modal are out of scope.

Agreed decisions:
- Data: 20 paintings with images, via `/artworks/search` (`artwork_type_id = 1` "Painting", `image_id` exists).
- Fetching: `fetch` + custom hook, no new library.
- Checks: in the browser only, no test framework.
- Loading: skeleton cards. Error: message + "Try again" button.
- Fonts: self-hosted via `@fontsource`.
- Images: fixed frame (4:5), `object-fit: contain`, lazy loading.
- UI text: English. Year: `date_display`.
- Project in the repo root.

API facts checked with curl:
- `GET https://api.artic.edu/api/v1/artworks/search?query[bool][filter][0][term][artwork_type_id]=1&query[bool][filter][1][exists][field]=image_id&fields=id,title,artist_title,date_display,image_id,thumbnail&limit=20` returns 20 paintings, all with `image_id` (The Bedroom, Nighthawks, American Gothic, …).
- Response has `config.iiif_url` = `https://www.artic.edu/iiif/2`. Image URL: `{iiif_url}/{image_id}/full/843,/0/default.jpg` (843 px is the size the AIC docs recommend).
- `thumbnail.alt_text` gives a description for `alt`.
- Risk: the API is behind Cloudflare. A plain curl got 403 (challenge); with the `AIC-User-Agent` header it got 200. A browser request is expected to pass, but I have not verified it yet. The app will send a simple GET without custom headers (a custom header would trigger a CORS preflight). If the browser is blocked, I will stop and report.

##### Plan

###### 1. Notes

Add to `NOTES.md` the section `## Feature 1` with `### Prompt` (the prompt as is), `### Plan changes` (in Ukrainian, or "None"), `### Plan` (this plan, headings 3 levels lower: `#` → `####`, `##` → `#####`, `###` → `######`).

###### 2. Scaffold

- Run `npm create vite@latest` with template `react-ts` in the scratchpad, then copy the files into the repo root (the root is not empty, so this avoids the overwrite prompt). Keep the template ESLint config.
- `npm install`, then `npm install @fontsource/cormorant-garamond @fontsource/inter`.
- Remove template demo files: `src/App.css`, `src/assets/react.svg`, `public/vite.svg`, demo code in `App.tsx`. Replace template `index.css` with global styles.
- Set `<title>Art Gallery</title>`, `lang="en"`.

###### 3. Code structure

```
src/
  main.tsx                 font imports, global CSS, <App/>
  index.css                CSS variables (colors, fonts), reset, milk background
  App.tsx                  header + <Gallery/>
  App.module.css
  api/artworks.ts          types, fetchArtworks(signal), imageUrl()
  hooks/useArtworks.ts     state machine: loading | success | error, retry()
  components/
    Gallery/Gallery.tsx + .module.css         grid, switches by state
    ArtworkCard/ArtworkCard.tsx + .module.css
    SkeletonCard/SkeletonCard.tsx + .module.css
    ErrorMessage/ErrorMessage.tsx + .module.css
  vite-env.d.ts            type for VITE_AIC_API_URL
```

###### 4. Data layer

- `api/artworks.ts`:
  - Base URL: `import.meta.env.VITE_AIC_API_URL ?? 'https://api.artic.edu/api/v1'`. This env variable exists so I can point the app at a bad URL to check the error state without test-only code.
  - `fetchArtworks(signal)`: builds the search URL above with `URLSearchParams`, checks `response.ok` (throws on non-2xx), maps the response to `Artwork { id, title, artist, year, imageUrl, alt }`.
  - Fallbacks: `artist_title` null → "Unknown artist"; `date_display` null → empty, not shown; `alt_text` null → title.
- `hooks/useArtworks.ts`: `useEffect` with `AbortController` (cleans up on unmount and in StrictMode), state `{ status: 'loading' } | { status: 'success', artworks } | { status: 'error' }`, `retry()` bumps a counter to re-run the effect. Aborted requests do not set error.

###### 5. UI and styles (CSS Modules)

- Palette: background milk `#f7f3ec`, text `#1f1d1a`, muted `#6f685e`, skeleton/mat `#ece6dc`, thin border `#e2dbcf`.
- Type: Cormorant Garamond for the "Art Gallery" header and card titles; Inter for artist, year, messages.
- Header: centered title, small caption "Paintings from the Art Institute of Chicago".
- Grid: `<ul>`, `grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))`, gaps grow with viewport; max width ~1280 px, side padding.
- Card (`<li><article>`): image frame `aspect-ratio: 4 / 5`, mat background, padding, `<img loading="lazy" decoding="async">` with `object-fit: contain`; below: title (serif, 2-line clamp), artist, year (sans, small, muted). No click action.
- Skeleton: 20 cards with the same layout, soft pulse animation, disabled under `prefers-reduced-motion`. Grid has `aria-busy="true"` and visually hidden text "Loading collection…".
- Error: `role="alert"`, text "We couldn't load the collection. Please try again.", button "Try again" calls `retry()` (shows skeletons again).

###### 6. Checks

- `npm run build` (tsc + vite build) and `npm run lint` must pass.
- Browser (Claude in Chrome, new tab, `npm run dev`):
  1. Success: 20 cards, every image loaded (`img.complete && naturalWidth > 0` via JS), title/artist/year present. Screenshots at desktop width and at narrow width (grid reflows).
  2. Error: restart dev server with `VITE_AIC_API_URL=https://api.artic.edu/api/v1/not-found` → message and "Try again" visible.
  3. Loading: on that error page, patch `window.fetch` in the page to rewrite the URL to the real API and delay it ~5 s; click "Try again" → screenshot of skeletons; then 20 cards appear (also proves retry works).
  4. Read console messages after each step and list any errors.
- Report: what I checked, what I saw, what I did not check (e.g. Safari/Firefox, real slow mobile network, screen readers).

No commit: I commit only when you ask.

### Code review

- `src/api/artworks.ts:70`: карток може бути менше за 20. Запит брав рівно 20 записів, а `toArtwork` відкидає записи без `images.web.url`. Фільтр `has_image=1` не гарантує версію `web`. Рішення: запитувати 30 записів і після фільтрації залишати перші 20. Виправлено.
- `src/components/Gallery/Gallery.tsx:32`: якщо API повертає порожній список, сторінка порожня, без повідомлення і без повтору. Рішення: показувати повідомлення «No paintings to show right now» і кнопку «Try again», бо порожній результат не обов’язково означає помилку запиту. Виправлено.

### After review

- Показати список змінених і нових файлів, коротко пояснити зміни в кожному і показати diff. Зроблено.
- Пояснити, чому замість ESLint використано Oxlint, чи це стандарт шаблону Vite і чому цього немає в Plan changes. Пояснення: Oxlint — стандартне налаштування встановленого шаблону (create-vite 9.4.0, `react-ts`). ESLint потрапив у план, бо я не перевірив поточний шаблон. Я продовжив роботу без погодження, хоча мав зупинитися й запитати. У Plan changes цього немає, бо там лише зміни, про які просили. Рішення: залишити Oxlint, бо це стандартне налаштування встановленого шаблону Vite і перевірка lint проходить.
- Пояснити, чи заміна Art Institute of Chicago API на Cleveland Museum of Art API прибирає причину помилок 403 і CORS чи лише ховає симптом. Пояснення: це обхід. Причина (перевірка Cloudflare перед `api.artic.edu` і `www.artic.edu`) залишилась на боці AIC. Помилку в нашому коді заміна не ховає, бо запит до AIC був правильний, а обробка помилок працює.
- Виправити обидві знахідки /code-review (див. Code review). Зроблено.

### Browser check

- AIC API: відкрив `http://localhost:5173/` — 0 карток, стан помилки, у консолі `TypeError: Failed to fetch`.
- AIC API: клікнув «Try again» — запит `/artworks/search` завершився `net::ERR_FAILED, CORS (MissingAllowOriginHeader)`.
- AIC API: відкрив `https://api.artic.edu/docs/` — сторінка перевірки Cloudflare, потім CAPTCHA «Подтвердите, что вы человек». Я її не проходив, документацію не прочитав.
- AIC API: на `localhost` виконав fetch до `/artworks`, `/artworks/search` і зображення IIIF, а також завантажив зображення через `<img>` — усі запити `Failed to fetch`, зображення не завантажилось, у мережі 403.
- AIC API: на `localhost` виконав fetch із заголовком `AIC-User-Agent` — preflight `OPTIONS` отримав 403.
- AIC API, після того як ви отримали JSON у своїй вкладці: перезавантажив `localhost` — знову стан помилки, `CORS (MissingAllowOriginHeader)`.
- AIC API: відкрив у вкладці `https://api.artic.edu/api/v1/artworks?limit=1&fields=id,title` — побачив JSON.
- AIC API: на сторінці `api.artic.edu` виконав fetch `/artworks/search` — 200, 20 записів, `access-control-allow-origin: *`.
- AIC API: на `localhost` виконав fetch до `/artworks` і завантажив зображення IIIF через `<img>` — `CORS (MissingAllowOriginHeader)` і `net::ERR_BLOCKED_BY_ORB`.
- AIC API: затримав fetch на 6 с і клікнув «Try again» — 20 скелетон-карток і «Loading collection…», потім знову стан помилки.
- AIC API, точка доступу з телефона: перезавантажив `localhost` — стан помилки, `CORS (MissingAllowOriginHeader)`.
- AIC API, точка доступу з телефона: затримав fetch на 6 с і клікнув «Try again» — скелетон-картки, потім стан помилки.
- Cleveland API: на `localhost` виконав fetch до API і завантажив одне зображення — 200, 20 записів, зображення 900×897.
- Cleveland API: відкрив `localhost` — 20 карток, 20 з 20 зображень, у всіх картках є назва, художник і рік, 4 колонки, помилок у консолі немає.
- Cleveland API: змінив розмір вікна до 420 px — розмір не змінився (ширина сторінки лишилась 1512 px).
- Cleveland API: відкрив застосунок в iframe шириною 360, 600, 900 і 1200 px — 1, 2, 3 і 4 колонки, горизонтальної прокрутки немає.
- Cleveland API: перезапустив сервер із хибним URL і відкрив сторінку — стан помилки, у мережі 404, у консолі `Error: Artworks API request failed with status 404`.
- Cleveland API: затримав fetch на 6 с, виправив у ньому URL і клікнув «Try again» — 20 скелетон-карток і «Loading collection…», потім 20 карток і 20 зображень.
- Спробував відкрити застосунок для вашої перевірки — розширення Chrome не відповіло, вкладку не відкрито.
- Після виправлень /code-review: перезавантажив `localhost` — запит із `limit=30`, статус 200, 20 карток, 20 з 20 зображень, помилок у консолі немає.
- Після виправлень: перезапустив сервер із хибним URL і відкрив сторінку — «We couldn’t load the collection. Please try again.», кнопка «Try again», `role="alert"`.
- Після виправлень: підмінив fetch на відповідь `{"data": []}` і клікнув «Try again» — «No paintings to show right now», кнопка «Try again», `role="status"`, 0 карток.
- Після виправлень: підмінив fetch так, що у 8 з 30 записів немає `images.web`, і клікнув «Try again» — 20 карток, 20 зображень, перша картка «View of Schroon Mountain, Essex County, New York, After a Storm».

## Feature 2

### Prompt

Додай над каталогом картин поле пошуку за ключовим словом через Cleveland Museum of Art API. Використай наявну логіку запитів до API.

Коли нічого не знайдено, сторінка показує повідомлення про це.

Готово, коли після введення пошукового запиту відображаються лише відповідні картини, під час завантаження видно індикатор, а за відсутності результатів — відповідне повідомлення. Після очищення поля пошуку знову відображається початковий каталог із 20 картин.

Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.

Перед планом спитай мене про все, що незрозуміло.

Після затвердження плану спершу створи в NOTES.md розділ «Feature 2» з підрозділами Prompt, Plan changes і Plan.

У Prompt встав цей промпт без змін.

У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.

У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Art Gallery — Feature 2: keyword search

##### Context

The catalog page shows 20 paintings from the Cleveland Museum of Art Open Access API (`src/api/artworks.ts`). We add a keyword search field above the catalog. The search uses the same API request logic. During loading the page shows the existing skeleton cards. When nothing is found, the page shows a message. When the field is cleared, the initial catalog of 20 paintings comes back.

Agreed decisions:
- Search starts while typing, 400 ms after the last keystroke (debounce). An older request is cancelled when a new one starts.
- Up to 20 results, the same logic as the catalog (request 30 → drop items without an image → first 20). No pagination.
- A × button inside the field when it is not empty. Esc also clears the field.
- Empty result: `No paintings found for “{query}”`, no "Try again" button.
- UI text in English, like the existing UI.

API facts checked with curl:
- `GET /api/artworks/?q=<keyword>&type=Painting&has_image=1&limit=30&fields=...` works: `monet` → 12 paintings, `water lilies` → 4, `zzqxnotfound` → 0 (`data: []`).

##### Plan

###### 1. Notes

Add to `NOTES.md` the section `## Feature 2` with `### Prompt` (the prompt as is), `### Plan changes` (in Ukrainian, or "None"), `### Plan` (this plan, headings 3 levels lower).

###### 2. Data layer

- `src/api/artworks.ts`: `fetchArtworks(signal?, query = '')`. `buildArtworksUrl(query)` adds `q` to the existing `URLSearchParams` only when the trimmed query is not empty. Everything else (filters, `FETCH_LIMIT`, `toArtwork`, slice to 20, error on non-2xx) stays the same.
- `src/hooks/useArtworks.ts`: `useArtworks(query)`. The effect depends on `[query, attempt]` and keeps the `AbortController`, so a new query cancels the old request. To show loading on every new query without `setState` inside the effect, the hook stores the request key (`query` + `attempt`) with the result; if the stored key differs from the current key, the hook returns `{ status: 'loading' }`. `retry()` stays and repeats the current query.
- New `src/hooks/useDebouncedValue.ts`: `useDebouncedValue(value, delayMs)` with `setTimeout` / `clearTimeout`.

###### 3. UI

- New `src/components/SearchBar/SearchBar.tsx` + `.module.css` (controlled component: `value`, `onChange`, `onClear`):
  - `<form role="search">` with submit prevented (Enter does not reload the page).
  - Visually hidden `<label>` "Search paintings", `<input type="search">`, placeholder "Search by keyword…", `autocomplete="off"`.
  - × button (`aria-label="Clear search"`) when the value is not empty; click and Esc clear the field and keep focus in it. The native WebKit cancel button is hidden in CSS, so there is only one ×.
  - Style: centered, max width ~32rem, thin bottom border, Inter, muted placeholder, focus outline in the text color; matches the gallery look.
- `src/components/Gallery/Gallery.tsx`:
  - Holds `input` state. Effective query: `input.trim() === '' ? '' : debounced.trim()`. So clearing returns to the catalog at once, without the 400 ms delay.
  - Renders `<SearchBar>` above the content in every state (loading, error, empty, success), so the field never disappears.
  - Loading: existing skeleton grid and "Loading collection…" (for a search: "Searching…").
  - Error: existing `ErrorMessage` with "Try again" (repeats the current query).
  - Success with 0 items: with a query → `No paintings found for “{query}”`, `role="status"`, no button; without a query → existing "No paintings to show right now" + "Try again".
- `src/components/ErrorMessage/ErrorMessage.tsx`: make `onRetry` optional; no `onRetry` → no button. Existing uses do not change.
- `src/vite-env.d.ts`, `App.tsx`: no changes.

###### 4. Checks

- `npm run build` and `npm run lint` must pass.
- Browser (Claude in Chrome, new tab, `npm run dev`):
  1. Initial page: 20 cards, search field above the grid.
  2. Type `monet`: skeletons are visible during the request (if the request is too fast to see, I patch `fetch` with a ~5 s delay), then only the matching cards (12; I compare titles with the API response); the network shows one request with `q=monet` after the debounce, not one per keystroke.
  3. Type `zzqxnotfound`: message `No paintings found for “zzqxnotfound”`, 0 cards.
  4. Click ×: empty field, 20 cards of the initial catalog (same titles as in step 1). Repeat with Esc and with deleting the text by hand.
  5. Search error: patch `fetch` to return 500 for a search → error message + "Try again"; the search field stays.
  6. Read console messages after each step and list any errors.
- Report: what I checked, what I saw, what I did not check (e.g. Safari/Firefox, screen readers, slow mobile network).

Decision without your input: after clearing, the catalog is fetched again (no cache). It is the same request, so it gives the same 20 paintings; a cache would add code for little gain.

No commit: I commit only when you ask.

### Code review

- `src/components/Gallery/Gallery.tsx:17`: після очищення поля і швидкого введення нового запиту (менше ніж за 400 мс) знову йшов старий пошук. Причина: `debouncedInput` ще тримав старий текст (наприклад, `monet`), а непорожнє поле брало запит саме з нього. Картини Моне на мить з'являлися під полем із текстом `deg`. Рішення: прибрати `useDebouncedValue` і перенести затримку в обробники подій у `Gallery`; очищення скасовує таймер і одразу показує каталог. Виправлено.
- `src/hooks/useArtworks.ts:41`: під час нового запиту замість індикатора міг з'явитися старий результат. Причина: мітку запиту будували з `attempt` і тексту запиту, тож повернення до попереднього запиту (`monet` → `monetx` → `monet`), поки інший запит ще йшов, давало ту саму мітку. Рішення: лічильник `searchId`, що росте з кожним новим запитом; мітка тепер `${searchId}:${attempt}`. Виправлено.

### After review

- Пояснити простими словами, навіщо в `useArtworks.ts` `StoredResult`, `key` і `requestKey`, чому старої логіки зі `state` і `setState` було недостатньо і як нова логіка працює при швидкій зміні запиту. Пояснення: результат зберігається з міткою запиту, і сторінка показує його лише тоді, коли мітка збігається з поточною; інакше показує індикатор. Стара логіка не ставила `loading` при зміні запиту.
- Виправити обидві знахідки /code-review запропонованим способом, переконатися, що таймер очищується при розмонтуванні і що ручне очищення поля працює. Зроблено. Очищення таймера при розмонтуванні перевірено лише за кодом, не в браузері.
- Пояснити, чи правки прибирають причини обох проблем чи лише ховають симптоми. Пояснення: прибирають причини. Застарілої відкладеної копії запиту більше немає, а кожен новий запит має унікальну мітку.
- Додати перевірку `controller.signal.aborted` у гілку успіху в `useArtworks.ts`, щоб скасований запит не міг оновити стан. Зроблено.

### Browser check

Мої перевірки (Claude):

- Відкрив `http://localhost:5173/` — 20 карток, поле пошуку над сіткою, завантажено 16 з 20 зображень (4 мають `loading="lazy"` і були поза екраном).
- Затримав fetch на 4 с і ввів `monet` — 20 скелетон-карток і прихований текст «Searching…», на 5 літер пішов один запит.
- Дочекався відповіді на `monet` — 12 карток, назви й порядок збігаються з прямою відповіддю API.
- Ввів `zzqxnotfound` — «No paintings found for “zzqxnotfound”», 0 карток, кнопки «Try again» немає, у мережі один запит із `q=zzqxnotfound`, статус 200.
- Клікнув × — поле порожнє, фокус у полі, 20 карток із тими самими назвами, що на початку.
- Ввів `monet` і натиснув Esc — поле порожнє, 20 початкових карток.
- Ввів `monet` і стер текст клавішею Backspace — поле порожнє, 20 початкових карток.
- Підмінив fetch так, щоб пошук отримав відповідь 500, і ввів `monet` — повідомлення про помилку і кнопка «Try again», у полі лишився `monet`.
- Повернув справжній fetch і клікнув «Try again» — 12 карток.
- Прочитав консоль — одна помилка `Error: Artworks API request failed with status 500`, її спричинила моя підміна.
- Після виправлень /code-review: натиснув Esc і ввів `deg` окремими викликами інструмента — запити: каталог і `deg`, картини Моне не з'являлися; результат не доказовий, бо пауза між викликами могла бути довшою за 400 мс.
- Після виправлень: через JS натиснув Esc і ввів `deg` з інтервалом 50 мс — запити: каталог і `deg`, другого `q=monet` немає, стани: скелетони → каталог → «No paintings found for “deg”».
- Після виправлень: зберіг результат `monet`, затримав fetch на 3 с, ввів `monetx` і стер `x` — скелетони замість старих карток, потім 12 карток.
- Після виправлень: те саме зі збереженою помилкою (відповідь 500 для `monet`) — скелетони замість помилки, потім 12 карток.
- Після виправлень: після `monet` стер текст клавішею Backspace (5 разів) — поле порожнє, один запит каталогу, 20 початкових карток.
- Після виправлень: після `monet` клікнув × — поле порожнє, фокус у полі, 20 початкових карток.
- Після виправлень: на каталозі ввів і стер літеру за 100 мс — нових запитів немає, 20 карток.
- Після виправлень: прочитав консоль — одна помилка `Error: Artworks API request failed with status 500`, її спричинила моя підміна.
- Після додавання перевірки `aborted`: у браузері не перевіряв.

Ваша перевірка:

- Після останньої правки (перевірка `aborted`) ви самостійно перевірили пошук `monet`, очищення через Esc, швидке введення `degas` і повернення до початкового каталогу кнопкою очищення. Усе працює правильно.

Не перевірено в браузері:

- Safari і Firefox.
- Вузький екран.
- Читачі екрана.
- Очищення таймера при розмонтуванні компонента `Gallery` (перевірено лише за кодом).

## Feature 3

### Prompt

Додай перемикач світлої і темної теми.

Вибрана тема зберігається після перезавантаження сторінки.

Готово, коли у світлій темі зберігається поточний дизайн галереї, а в темній темі фон стає темним, текст — світлим, усі елементи інтерфейсу залишаються читабельними. Перемикач дозволяє змінювати тему в обох напрямках. Після перезавантаження сторінки вибрана тема зберігається. Перевір перемикання та перезавантаження сторінки для обох тем.

Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.

Якщо в консолі є помилки, наведи їх.

Перед планом спитай мене про все, що незрозуміло.

Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.

У Prompt встав цей промпт без змін.

У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.

У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Art Gallery — Feature 3: light / dark theme toggle

##### Context

The gallery has one light design (milk background, dark text). All colors already live in CSS variables in `src/index.css` (`--color-bg`, `--color-text`, `--color-muted`, `--color-mat`, `--color-border`); no component has hard-coded colors. We add a toggle that switches between light and dark themes. The chosen theme is saved and comes back after a page reload. The light theme keeps the current design unchanged.

Agreed decisions:
- First visit (nothing saved): light theme. The OS setting is ignored.
- Toggle: sun/moon icon button in the top-right corner of the header. The title stays centered.
- Dark palette: warm charcoal background, cream text.
- No new dependencies. UI text in English, like the existing UI.

##### Plan

###### 1. Notes

Add to `NOTES.md` the section `## Feature 3` with `### Prompt` (the prompt as is), `### Plan changes` (in Ukrainian, or "None"), `### Plan` (this plan, headings 3 levels lower).

###### 2. Theme colors

- `src/index.css`: keep the current `:root` values (light theme). Add `:root[data-theme='dark']` that overrides only the color variables and sets `color-scheme: dark`:
  - `--color-bg: #1a1816`, `--color-text: #ece6dc`, `--color-muted: #a39a8d`, `--color-mat: #25221f`, `--color-border: #38332d` (final values may be tuned in the browser for readability; text and muted text must keep a contrast of at least 4.5:1 on the background).
- Components need no color changes: they already use the variables (cards, skeletons, search field, error box, "Try again" button hover).

###### 3. Saving and restoring the theme

- Storage: `localStorage`, key `art-gallery-theme`, values `'light'` | `'dark'`. Any other value or no value → light. Reading and writing are wrapped in `try/catch` (storage can be blocked); on failure the toggle still works, only without saving.
- `index.html`: a small inline `<script>` in `<head>` reads the key and sets `data-theme="dark"` on `<html>` before the page renders. This prevents a flash of the light theme on reload in the dark theme.
- New `src/hooks/useTheme.ts`: `useTheme()` returns `{ theme, toggleTheme }`. The initial state is read from `document.documentElement.dataset.theme` (already set by the inline script). An effect writes `data-theme` on `<html>` and saves the value to `localStorage` when the theme changes.

###### 4. Toggle UI

- New `src/components/ThemeToggle/ThemeToggle.tsx` + `ThemeToggle.module.css`:
  - `<button type="button">` with an inline SVG icon: moon in the light theme, sun in the dark theme.
  - `aria-label` and `title`: "Switch to dark theme" / "Switch to light theme".
  - Style: about 2.5rem square, transparent background, icon in `--color-muted`, `--color-text` on hover, `focus-visible` outline in `--color-text`, like other buttons.
- `src/App.tsx` / `App.module.css`: render `<ThemeToggle>` inside the header. The header gets `position: relative`; the toggle is absolutely positioned in the top-right corner, so the centered title does not move.

###### 5. Checks

- `npm run lint` and `npm run build` must pass.
- In the browser (Claude in Chrome, `npm run dev`):
  1. Fresh start (key removed): light theme; screenshot; compare with the current look (only the new icon is added).
  2. Click the toggle → dark: background dark, text light; check header, search field and placeholder, cards (mat, title, artist, year), × button, skeletons during a search, "No paintings found" message. Check `localStorage` value and `data-theme`.
  3. Reload → dark theme stays, no light flash visible.
  4. Click the toggle → light. Reload → light stays.
  5. Keyboard: Tab to the toggle, focus outline visible, Enter/Space switch the theme.
  6. Read the console for errors in each step.
- The error state ("Try again") in the dark theme: I will try to show it by blocking the API request in the browser; if I cannot, I will report it as not checked.
- Not covered: other browsers, a real slow connection, automated tests (the project has none).

### Code review

- `src/App.module.css:14`: на вузькому екрані кнопка теми могла заходити на заголовок. На ширині 320px кнопка займала 16–56px від верху, а заголовок починався з 48px, тобто вони перекривалися на 8px по вертикалі. Причина: кнопка мала `position: absolute` і не займала місця в шапці. Рішення: спершу збільшити мінімальний верхній відступ шапки з `3rem` до `4rem`. Потім, після пояснення, що це лише частково прибирає причину, винести кнопку в окремий рядок над заголовком (варіант 1). Виправлено.

### After review

- Виправити знахідку /code-review (збільшити верхній відступ шапки), перевірити в браузері на ширині 320px і не вносити інших змін. Зроблено.
- Пояснити, чи ця правка прибирає причину чи лише ховає симптом. Пояснення: частково. Перекриття зникло на всіх ширинах, але тільки тому, що числа у двох різних правилах CSS збіглися. Кнопка з `position: absolute` і далі не займала місця в шапці. Якби кнопку збільшили, перекриття повернулося б. По горизонталі місце теж не було зарезервоване.
- Перейти на варіант 1 (кнопка в окремому рядку над заголовком), зберегти дизайн максимально близьким до наявного, перевірити на мобільному і десктопному екранах в обох темах, інших змін не вносити. Зроблено. На ширинах 320, 1280 і 1480px положення елементів не змінилися. На 800px заголовок на 8px нижчий.

### Browser check

Мої перевірки (Claude):

- Видалив збережену тему з `localStorage` і перезавантажив сторінку — світла тема, 20 карток, іконка місяця в правому верхньому куті, у `localStorage` одразу записалося `light`.
- Клікнув перемикач — темна тема: фон `rgb(26, 24, 22)`, текст `rgb(236, 230, 220)`, у `localStorage` `dark`, `aria-label` «Switch to light theme».
- Перезавантажив сторінку в темній темі — тема лишилася темною.
- Ввів `zzqxnotfound` у темній темі — повідомлення «No paintings found for “zzqxnotfound”» читабельне, кнопка × видна.
- Підмінив fetch на запит, що ніколи не завершується, і дописав `a` — скелетони видно, але на темному фоні вони слабко виділяються.
- Підмінив fetch на помилку мережі і дописав `b` — повідомлення про помилку і кнопка «Try again» читабельні.
- Навів курсор на «Try again» — кнопка інвертується: світлий фон, темний текст.
- Повернув справжній fetch і поставив фокус на перемикач через JS (не клавішею Tab) — обведення фокусу суцільне, кольору тексту.
- Натиснув Enter на перемикачі — світла тема, у `localStorage` `light`.
- Натиснув пробіл на перемикачі — темна тема; потім клікнув через JS — знову світла.
- Перезавантажив сторінку у світлій темі — тема лишилася світлою.
- Записав `dark` у `localStorage` і перезавантажив — темна тема, 20 карток; записав `light` і перезавантажив — консоль без помилок, лише налагоджувальні повідомлення Vite.
- Після першої правки /code-review: змінив розмір вікна до 320px — ширина сторінки лишилася 1512px, тому далі перевіряв в iframe.
- Після першої правки: відкрив сторінку в iframe шириною 320px (темна тема) — кнопка 16–56px від верху, заголовок починається з 64px, проміжок 8px; по горизонталі від тексту заголовка до кнопки 12px; на знімку іконка над заголовком, без перекриття.
- Перед варіантом 1: виміряв положення в iframe шириною 320, 1280 і 1480px — заголовок починається з 64, 96 і 96px.
- Після варіанту 1: виміряв ширини 320, 800, 1280 і 1480px у світлій і темній темах — на 320, 1280 і 1480px положення кнопки, заголовка, підзаголовка і поля пошуку збігаються з попередніми до пікселя; на 800px заголовок починається з 72px (за розрахунком до правки було 64px); у двох темах положення однакові.
- Після варіанту 1: відкрив два iframe шириною 320px, світлий і темний — на знімку кнопка над заголовком в обох темах, нічого не перекривається.
- Після варіанту 1: клікнув перемикач у світлому iframe шириною 320px — тема стала темною, `aria-label` «Switch to light theme».
- Після варіанту 1: перезавантажив сторінку на десктопі (ширина 1485px) — темна тема збереглася; на знімку кнопка в правому верхньому куті над заголовком.
- Після варіанту 1: клікнув перемикач на десктопі — світла тема, у `localStorage` `light`.
- Після варіанту 1: перезавантажив сторінку і прочитав консоль — помилок немає, лише налагоджувальні повідомлення Vite.

Ваша перевірка:

- Після останньої правки (кнопка теми в окремому рядку над заголовком) ви самостійно перевірили перемикання тем, збереження теми після перезавантаження, відображення на мобільному екрані через Chrome DevTools (не на реальному телефоні) та зовнішній вигляд сторінки. Проблем не виявили.

Не перевірено в браузері:

- Чи немає миготіння світлої теми під час перезавантаження в темній темі: зчитування йшло після завантаження сторінки і не може його зафіксувати.
- Safari і Firefox.
- Справжній телефон: мобільну версію перевіряли лише в iframe шириною 320px (я) і в режимі мобільного пристрою Chrome DevTools (ви).
- Положення на ширинах, крім 320, 800, 1280 і 1480px.
- Справжній збій мережі і повільне з'єднання (стани завантаження й помилки показував підміною fetch).
- Читачі екрана.
