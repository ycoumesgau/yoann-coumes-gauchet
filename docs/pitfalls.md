# Pitfalls

Measured traps, dated. A trap that changes how sessions work also gets a one-line rule in
`CLAUDE.md`.

## 2026-10-20 — Payload 4: `_status` is per locale

With localization configured, Payload 4 sets `drafts.localizeStatus` automatically
(`node_modules/payload/dist/versions/types.d.ts`). Publishing in English leaves French
unpublished, and publishing French fails ("The following field is invalid: Title") until French
has its own required fields. Observed on 4.0.0-beta.3: `findByID` in `fr` returned
`_status: 'published'` while a `find` filtered on `_status` in `fr` returned nothing; trust the
filtered query. Covered by `tests/db/pages-access.test.ts`.

## 2026-10-20 — plugin-mcp exposes every collection by default

`@payloadcms/plugin-mcp` 4.0.0-beta.3 builds tools for every collection in the config, Payload's
own included, unless each tool is set to `false`. The site filters items by a closed list in
`overrideGetAuthorizedMCP` (`src/mcp/plugin.ts`, `isExposedItem`) instead. And a Payload custom
admin view is not behind the login: the consent view enforces the session itself.

## 2026-10-20 — Node 24 is required

Payload 4 refuses Node < 24.15.0. The cloud session ships Node 22: install Node 24 before
`pnpm install`.

## 2026-10-20 — Payload 4: versions and the trash inherit `read`

Without `readVersions`, Payload 4 copies `read` onto versions and rewrites its `where`
(`node_modules/payload/dist/collections/config/defaults.js`). With `read: publishedOrAdmin`, an
anonymous caller could read every version ever published, including one corrected or
unpublished since. And the REST `find` honours `?trash=true`, which drops the "not trashed"
filter: a trashed published page stayed public. Hence `readVersions: adminOnly` and a
`deletedAt` condition in the anonymous read. Covered by `tests/db/public-surface.test.ts`.

## 2026-10-20 — Payload 4: `delete` with `trash: true` ignores the trash

`trash: true` lifts the "not trashed" filter (`collections/operations/deleteByID.js`); it does not
restrict to trashed documents. A delete meant for the trash says so in its `where`
(`deletedAt: { exists: true }`), as `DeletionRequests` does.

## 2026-10-20 — MCP plugin: `draft` defaults to `false`, `afterToolCall` skips throws

`updateDocument` writes the published row unless the call passes `draft: true`; `afterToolCall`
runs only for a handler that returns. Hence `mcpWritesAsDrafts` and the `journaled` wrapper.

## 2026-10-20 — Supabase: tables created by `postgres` are granted to `anon`

`pg_default_acl` grants `anon` and `authenticated` everything on tables `postgres` creates in
`public`. Payload connects as its own role so its tables escape those grants.

## 2026-10-20 — Supabase pooler: the user carries the role

The "Connect" string of Supabase names `postgres.<ref>`. Payload connects as its own role, so
`DATABASE_URL` uses `<role>.<ref>`. The first production build failed on exactly this
("password authentication failed for user postgres").

## 2026-10-20 — Vercel: the project kept the "Other" preset of the old static site

The first Next build succeeded and every route answered 404: the project's framework preset was
still "Other", so Vercel served no Next output. `vercel.json` now pins `framework: "nextjs"`.
Seen on `/admin` after the first production deployment.

## 2026-10-20 — `PageProps` and `LayoutProps` exist only after a Next build

Next 16 declares these helpers in `.next/types`, which CI does not have when `pnpm typecheck`
runs (before `pnpm build`). Routes type their `params` explicitly instead.

## 2026-10-20 — Payload's locale fallback is off on the public site

The configuration keeps `fallback: true` for `/admin`. The public reads pass `fallbackLocale:
false`: with the fallback, a French page with an empty field shows the English text
(`tests/db/public-locales.test.ts`, seen red when the option is removed).

## 2026-10-20 — Payload 4: a storage adapter goes in `storage`, and is always registered

`s3Storage()` returns a `StorageAdapter` in Payload 4; in `plugins` it fails the type check. The
config key is `storage: StorageAdapter[]`, initialised after the plugins and transformers
(`node_modules/payload/dist/config/build.js`). The adapter adds `prefix` and `_objectKey` to the
collection even when disabled: registering it only when its variables exist made the schema
differ with and without them, and a migration generated without them missed two columns that
storage, once on, reads (`tests/db/media-schema.test.ts`). Register it always, with `enabled`.

## 2026-10-21 — MCP: `layout` replaces the whole list; `restoreVersion` with `select` saves an empty version

Through `updateDocument`, `layout` is the whole list for the locale: a block left out is deleted,
ids or not. Seen on page 5 (Licorn): one row sent, the other seven English blocks gone until a
restore. `updateBlock` changes one block and writes the rest back (`src/domain/mcp-blocks.ts`).

Payload 4.0.0-beta.3 saves the version a `restoreVersion` creates through its `select`: with
`select: { updatedAt: true }`, the new latest version had no title, slug, layout nor createdAt,
and every later update failed ("title required", then a null `created_at` on insert). The page
itself stayed whole. A second restore without `select` repaired it. The MCP server now drops
`select` on `restoreVersion` and `restoreGlobalVersion` (`withoutSelect`,
`tests/unit/mcp-blocks.test.ts`).

Correction, same day: the `site` global does keep versions (`_site_v`). `updateGlobal` on it with
`select` failed three times on the version insert, "null value in column version_name" in the
Postgres log, and wrote nothing; the same call without `select` went through. `updateGlobal` now
drops `select` too.

Seen again on 2026-12-03, with that guard in production: `updateGlobal` on `site` (FR, the whole
`filmTexts` array) with `select` failed three times on the same insert (`version_name` null, in
the Vercel runtime log); the same call without `select` went through. Either the guard does not
reach the served `updateGlobal` item (its unit test builds a synthetic one), or `select` is not
the cause. Not explained yet: until it is, call `updateGlobal` without `select`.

## 2026-10-23 — Live preview: a path, not `req.origin`; and the last header rule wins

`admin.livePreview.url` returns a path. On the admin page the server's request has no URL, so
`req.origin` falls back to `http://<host>` (`createPayloadRequest`, no `serverURL` set): an
`https` admin would frame an `http` URL, blocked as mixed content, and the `postMessage` origin
checks would fail too. The admin makes a path absolute in the browser (`formatAbsoluteURL`,
`window.location.origin`). Locally both are `http`, so only a test of the value catches it
(`tests/unit/preview.test.ts`). The frame needs its own framing headers: every page answers
`frame-ancestors 'none'` and `X-Frame-Options: DENY`, and when two `headers()` rules of
`next.config.ts` match a path, Next sends the value of the last one; the preview rule sits after
the catch-all. A `next.config.ts` change needs `next dev` restarted to show.

## 2026-12-07 — MCP signing key: a WebCrypto export was refused

Seen on another project running this OAuth module. `crypto.subtle.exportKey('jwk', …)` adds
`key_ops: ["sign"]` (and `ext`, harmless). Dropping `d` alone left `key_ops` on the public half,
whose import for `verify` failed: `bad-key`, every route answered 503, and Claude, finding no
discovery document, fell back to `/authorize` and showed a 404. The key of `.env.example`
(`jose`'s `exportJWK`) has neither member, so this site never met it. Only `kty`, `crv`, `x`,
`y` and `d` are imported now, and the server logs the reason the connector is closed, never a
value (`tests/unit/mcp-oauth.test.ts`, `tests/unit/mcp-runtime.test.ts`).
