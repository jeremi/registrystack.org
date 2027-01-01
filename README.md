# registrystack.org

Static Astro site for `registrystack.org`, the public website for Registry Stack.
Contributors follow [AGENTS.md](AGENTS.md).

## GovTech Studio

This checkout builds GovTech Studio in English at `/govtech/` and in French
at `/govtech/fr/`. Both editions share the same 29 routes and section IDs.
The language switch opens the corresponding page. With scripts enabled, it
retains the section and any recognised pricing or contact topic. It does not
transfer a visitor’s draft.
Software access at `/govtech/pricing/` is distinct from optional implementation
at `/govtech/services/`. Maintain the annual Starter and Pro rates per active
service, the Service Build Week starting fee and the World Bank classification
in `src/lib/govtech-pricing.ts`. Check the year, country groups and rate tests
together. The public institution’s country sets the rate even if a partner pays.
The local quote draft looks up the annual fee from the product, plan and
country. With no country selected, the request omits the amount. All rates
are available without scripts.

Selected organisations and partners can request an invitation to evaluate the
tools at `/govtech/evaluation/`. The demo at `/govtech/demo/` is open to everyone.
The optional five-day workshop at `/govtech/services/#build-week` includes
12 months of Service Builder Starter, which includes Service Designer.

The five interactive examples and the configuration search live at
`/govtech/solutions/`. The searchable directory at `/govtech/sectors/`
links to eight sector guides. Each guide has an example and a section
on adapting the service, with links to the live Registry Stack Marketplace.
Maintain the guides in `src/data/govtech-sectors.ts` and its French counterpart
in `src/data/fr/`. The school enrolment example starts at
`/govtech/services/#worked-example` and continues at `/govtech/customization/`.

The preview is excluded from indexing. Run `npm run build` and
`node scripts/check-govtech-static.mjs` from the repository root.
Set `PUBLIC_REGISTRY_STACK_URL` to a loopback origin with an explicit port
when reviewing against a separate local Registry Stack build. The default
uses the public developer site. For a coordinated preview, run the link checks
with the same value so that the sector links use the bilingual Examples pages
from the new developer site. Unset the variable for a production export and
check both live sites after publication.

For a standalone preview, export to a new absolute directory with
`node scripts/build-govtech-root.mjs /absolute/path/to/preview`. Check the
result with `node scripts/check-govtech-static.mjs --root /absolute/path/to/preview`.
Serve it at the root of a local HTTP origin. The two browser checks are
`node scripts/check-govtech.mjs PORT --root` and
`node scripts/check-govtech-site.mjs PORT --root`. Omit `--root` for the
nested preview. The checks use Chromium by default. Set `GOVTECH_BROWSER`
to `webkit` or `firefox` for the other engines.

To build the public files, unset `PUBLIC_REGISTRY_STACK_URL`, run
`npm run build` again and run
`node scripts/build-govtech-root.mjs --production /absolute/path/to/new-output`.
Only that output directory belongs at the root of `https://govtech.studio/`.
The two editions at `/` and `/fr/` have their own canonical URLs, reciprocal
language links and localised social previews. They share robots.txt and a sitemap.
The parent Astro build also contains unrelated Registry Stack pages.
The export does not publish files or change any service.
Run `node scripts/check-govtech-static.mjs --root /absolute/path/to/new-output`
to check the exported files offline. The production sitemap selects the
public metadata checks. Preview exports must keep their noindex tags.

To check the deployed public site manually, use the local production sitemap
with `node scripts/check-govtech-indexing.mjs --public /absolute/path/to/new-output/sitemap.xml`.
For an offline rehearsal, serve the production output at the root of
`http://127.0.0.1:PORT/` and replace `--public` with `--local PORT`.
Only the explicit public command contacts govtech.studio.

The check requests robots.txt and the 58 listed pages with GET and requires
HTTP 200 without redirects. It expects the export’s allow-all policy and
sitemap declaration, one matching public canonical per page, language links
for English, French and the default (English), and no
`noindex` or `none` in X-Robots-Tag or robots meta tags. It checks all
header scopes and meta names containing bot, crawler, spider or slurp.
It reads the static HTML and headers served to this client.
It cannot establish how a particular crawler is served, whether the remote
sitemap is current or whether a search engine has indexed the pages.

The sector and implementation guides reuse related cover illustrations
from `public/illustrations/govtech/prints/` for their social previews.
The Service Builder film page uses the Stall 12 PNG cover.
The Stall 12 player uses the 720p film, WebP cover, English captions,
French subtitles and both descriptive transcripts in `public/films/`.
Keep all seven files together when updating the film.

The Service Designer and Service Builder pages each use an English and
a French cut. For each cut, keep the fast-start 720p MP4, WebP poster,
WebVTT captions and descriptive transcript together under `public/films/`
with the prefix `govtech-{designer,builder}-{en,fr}`. The two narrations
have different timings. Use the captions made for that cut. The standalone
export includes the transcripts in the HTML and loads video on demand.

## Site implementation

The seven Marketplace families in `src/data/solutions.ts` supply the directory at
`/examples/#models` and `/fr/examples/#models`. The three technical walkthroughs
live under Examples. The 0.63 component map lives in `src/data/platform.ts`.
The product directory and tutorial destinations use `src/data/product-overview.ts`.
Product guides share `src/layouts/Developer.astro`.

Starter catalogue data in `src/data/starters.json` is generated, not hand-edited:

```sh
npm run sync:starters -- EXPORT_DIR --release TAG --repo PATH
```

Use a compatible catalogue export from the owning starters repository;
`scripts/sync-starters.mjs` defines the required input files.
`src/upstream/starters.json` records the upstream release, revision and catalogue
digest. The local detail pages are versioned reference snapshots; current
configuration access belongs to the marketplace. Catalogue metadata does not
establish current download availability. Do not regenerate it for a prose edit.

Starter summaries come from the upstream `display.description`; technical
identifiers belong in expandable details. The shared starter wording and archive
handoffs are covered by tests.

### Website enquiries

The shared inline form covers website contact invitations. The marketplace
handles access requests for active configurations.
Set this public build variable to the exact HTTPS route for the unlinked
native Mautic form:

```sh
PUBLIC_STARTER_REQUEST_ENDPOINT='https://mautic.example.org/form/submit?formId=1&privacy=kiosk'
```

When the variable is unset, the contact flow shows email recovery. The form
works without accepting visit tracking and records the canonical source page,
a bounded request type and short page-specific context. The current contact
form leaves `starter_id` blank. Legacy starter-type invitations can retain
catalogue context; this compatibility is not permission to restore archive
forms. See [server/README.md](server/README.md) for the two Mautic forms, narrow
proxy routes, deployment and verification setup.

General questions, privacy and terms use `src/data/contact.ts`. Older contact
links retain their original request type. The footer sends new service
and proposal enquiries to GovTech Studio. Model requests start on the
corresponding Marketplace listing.

The old `/starters/` index offers seven collection handoffs. Its 84 detail pages
remain indexable reference snapshots labelled with their catalogue version.
The 83 models with active listings link to their exact marketplace configurations.
The `firearms-possessors` snapshot explains that there is no current listing.
See `isArchiveOnlyStarter` in `src/lib/marketplace-routes.mjs` for that distinction.
The pages do not collect
requests for the archived model. Do not change live marketplace indexing as
part of website content work. Preserve no-JavaScript and reduced-motion access.

Preserve the civic-print design: civic-blue cover, quiet paper backgrounds,
Public Sans and IBM Plex Mono, ink text, stamp red and restrained brass on dark
backgrounds. Keep readable text, visible focus, adequate link targets and
layouts that work from mobile through desktop.

## French localization

French pages live in `src/pages/fr/` under the same slug as their English page,
so `/examples/` becomes `/fr/examples/`. `src/i18n.ts` lists the English paths
that have a French version (`frenchPagePaths`) and provides the helpers:
`localeForPath`, `localizedPath`, `alternatePaths`, `englishHreflang` and
`translator`. Pages not in that list (starters, marketplace, blog, legal pages,
404 and the docs) stay English.

- `Base.astro` sets `<html lang>`, the canonical URL and reciprocal `hreflang`
  alternates (`en`, `fr`, and `x-default` pointing to English) for every listed
  page, and switches the default title, description and social image
  (`public/og-image-fr.png`, built by `npm run build:og`) on French pages.
- Shared components read the locale from `Astro.url.pathname` and pick their
  wording with `t(english, french)`. French data lives in `src/data/fr/`: same
  keys, slugs and links as the English data, with every reader-facing text
  translated. `tests/french-data.test.mjs` enforces that parity.
- The header's language switch leads to the same page in the other language.
  An English page without a French version leads to `/fr/`. There is no
  automatic redirect by browser language.
- On French pages, internal links go to the French page when one exists
  (`localizedPath`). A link to an English page or an English outside site
  carries `hreflang="en"` and says "(en anglais)" in its text.
- French typography uses the typographic apostrophe (’), guillemets « » and a
  no-break space before `:` `;` `?` `!` and inside guillemets.
- Contact links pass the locale (`describeServiceHref(context, 'fr')`) and lead
  to `/fr/contact/`; the email fallback is then written in French.

`npm run check:french` (part of `npm run check`, after a build) checks every
listed pair: `lang`, one canonical, the alternates, one `h1`, the language
switch, French link destinations and fragments, labelled English links, no
English wording left from the shared components, and no horizontal overflow
on a phone or desktop screen. It names each French page that is not built.

## Video channel, episodes and email sign-up

Three additions stay off until the site owner supplies an input. With none of
them supplied, the site has no episodes pages, channel link, sign-up or Email
updates section, and the build prints no added warning.

- Video channel: set `videoChannelUrl` in `src/data/channels.ts` to an HTTPS
  address without credentials, and without a `si`, `feature` or `utm_*` query
  parameter (the build fails on anything else). The footer "Explore" column
  then links to it as "Video channel" / « Chaîne vidéo ». The channel's language
  is not known to the site, so the link names none. The channel is linked,
  never embedded; no episodes page may load an iframe, embed, object or script
  from another origin.
- Episodes pages: `/episodes/` and `/fr/episodes/` are built only when at least
  one episode is published in both languages. They then join the footer
  ("Episodes" / « Épisodes »), the sitemap, the language switch and the French
  pair check. A published episode that lacks either language fails the build.
- Email sign-up: set `PUBLIC_EMAIL_SIGNUP_ENDPOINT` to a Mautic form address in
  the form of the kiosk endpoint above, for example
  `https://mautic.example.org/form/submit?formId=3&privacy=kiosk`. The form must
  not be a form the contact page uses: the same server and `formId` as
  `PUBLIC_STARTER_REQUEST_ENDPOINT` or `PUBLIC_STARTER_REQUEST_TRACKED_ENDPOINT`
  fails the build. The sign-up renders below the list on the episodes pages,
  and the privacy page gains its "Email updates" section, only when the setting
  is valid and an episode is published. Setting it asserts that the receiving
  form sends a confirmation message before subscribing, that every note has an
  unsubscribe link, and that notes carry no open or click tracking, because the
  page text says so. The sign-up posts `email`, `language`, `source_page`, a
  honeypot `website` and `formId`, sends no browser identifier and never
  attaches the visitor's current visits (Mautic can still keep a sign-up and an
  enquiry from the same address on one contact record). The form needs the
  Mautic fields `email`, `language` and `source_page`. Without JavaScript the
  form is hidden and a line says it needs JavaScript. The contact form does not
  subscribe anyone.

The sign-up is not ready to switch on. `server/` describes a Mautic setup with
two published forms, no form actions and no mail sent from a submission. A
sign-up with a confirmation message needs a third form, a send action,
confirmation and unsubscribe routes and a proxy route, and `server/` describes
none of them yet. The deploy workflow does not pass `PUBLIC_EMAIL_SIGNUP_ENDPOINT`
to the build, so setting the repository variable changes nothing. Add the
server description, its acceptance checks (including a browser run with the
visit tracker switched on) and the workflow line in one reviewed change before
switching it on.

Each addition adds wording to the privacy page (the channel link and episodes
add the video service to the linked third parties; the sign-up adds the Email
updates section). The page therefore shows a different effective date once any
of them is on: set `channelsPrivacyDate` in `src/data/channels.ts`, written as
on the page, for example `'January 12, 2027'`. The build fails when an
addition is on and the date is missing or not in the form `Month D, YYYY`.
With none on, the page keeps its own date.

To add an episode, create two Markdown files with the same number and date:
`src/content/episodes/en/NNN-<slug>.md` and `src/content/episodes/fr/NNN-<slug>.md`.
Front matter holds `number` (a positive integer), `date` (`YYYY-MM-DD`),
`status` (`published` or `draft`; the default `draft` keeps it off the site and
any other value fails the build), `title` and `filmUrl` (an HTTPS address of the
film on the channel; a `si`, `feature` or `utm_*` parameter fails the build,
other parameters stay allowed). The body is the short written version, a few
paragraphs of Markdown. Episodes list newest first.

`npm run check:episodes` builds the site in three states (no episode; sample
episodes without the setting; sample episodes with the setting and a sample
channel) and checks the points above, driving the sign-up in a browser against
an intercepted endpoint. It also fails when the repository's own `dist/` holds
sample content. The sample episodes live in `tests/fixtures/episodes` and load
only when `SITE_TEST_FIXTURES=episodes` is set, a switch for tests alone.

## Pages

`src/components/home/Home.astro` sets the section order for both languages.
The installer, example command and coding prompt live in `src/data/home.ts`.
The CLI tab uses the pinned command from `src/data/quickstart.ts` and adds
the default executable directory to the current session. The example tab
extracts the downloaded archive and starts the register from its first project
folder. Pin the installer and the downloadable projects to the same release.

Both homepages and five product guides follow one surveyor's licence. The
projects and their captured responses live in `examples/`. The build packs the
projects without their responses into `/examples/licence.tar.gz` using
`src/lib/archive.ts`. Get started, Build with AI, Examples and Client SDKs use the
same folders in English and French. The French pages also keep the contact
directory exercises and their original bookmarks. `src/data/licence-example.ts`
names the lines and fields to show. The build reads them from those files.
Run the downloadable journeys with the matching tools when the release changes.
Keep the first-step results in sync with those runs, including the two failures.
The recorded review, evidence, letter and notice are a separate set. Label them
with their actual `captureRelease` in `src/data/quickstart.ts`. Update that value
only after importing a new set with
`node scripts/import-example-responses.mjs CAPTURE_DIR vX.Y.Z`. Build with AI
uses the licensing excerpts in `src/data/home.ts`. Keep each one and its first
line in sync with the linked file in the matching release. The standards banner
and directory use the scoped entries in `src/data/interoperability.ts`.
The header, product pages, self-hosting guide, examples and community share
the developer theme in `src/layouts/Developer.astro`. Security, Contact, About,
FAQ and the blog use the same theme through `src/layouts/Resource.astro`
and `src/styles/resource.css`. The guide at `/for-institutions/` and `/fr/for-institutions/` covers technical evaluation and independent deployment.

The standalone installer at `/get-started/#launcher` sets up only rstack.
Each component guide then explains how to add the component used in its exercise.
The English trial launcher and agent commands live in `src/data/launcher.ts`.
The homepage, Get started, Build with AI, Examples, search results and
`/llms.txt` share the build setting `REGISTRY_STACK_SETUP`. Leave it unset
for the native installer and standalone skills. Set it to `preview` when
running `npm run dev` or `npm run check` to show the GitHub commands with an
access notice. Use `github` to check the same paths without the notice.

Enable the Pages variable `REGISTRY_STACK_GITHUB_SETUP_LIVE=true` only once
both repositories support anonymous use. Verify both trials and all three
skill installation methods from a clean account first. Unset the variable
and rebuild to return to the native installer. These choices leave French
onboarding unchanged. Keep the two trials and six prompts aligned with the
corresponding tools when updating the release.

GovTech Studio hosts the sector guides, implementation, support, service design and paid customisation. Publish and verify the English and French GovTech pages first. The default destination is `https://govtech.studio/`. For a joint local preview, set `PUBLIC_GOVTECH_STUDIO_URL` to a loopback URL such as `http://127.0.0.1:8080/govtech/` when building and checking Registry Stack. Set `PUBLIC_REGISTRY_STACK_URL` to the developer site’s loopback origin when running GovTech Studio.

`src/data/site-moves.ts` maps former paths and known sections. GitHub Pages serves static redirect documents. Scripts preserve recognised sections. With scripts disabled, a native refresh opens the replacement page. Neither path forwards incoming query strings. Implementation pricing belongs at `/services/#pricing` on GovTech Studio. Its separate `/pricing/` page covers software subscriptions. These moves are independent of the Marketplace migration.

The introduction film plays from YouTube when a visitor chooses "Watch demo"
or « Vidéo » on the homepage. Its address, length and English transcript are in
`introFilm` in `src/data/media.ts`. The French transcript, licence tour and rule
explanations are in `src/data/fr/home.ts`. The page contacts YouTube only after that
click, and closing the player stops the film. Do not add the video file to
this repository. The existing explainer films are separate.

The model guide and the tool selector use `src/data/home.ts`. The
Marketplace owns the models, their access terms and version information.
The optional project skills in `public/skills/` are readable Markdown.
`registry-model` helps a developer draft a model and plan tests before
editing. `registry-district` covers a separate example with synthetic data.

The homepage, Products overview and individual guides share the same menu
and component map in both languages. The French text for tasks, cards and
licence steps lives in `src/data/fr/product-overview.ts`. The licence walkthrough uses the recorded
exchanges in `src/data/licence-trace.ts`. The Base Registry Engine guide
uses `src/data/breg-guide.ts` for the recorded revisions and API examples and
`src/data/breg-starters.ts` to select fields from the starter catalogue. The
other four component guides use `GuideHero.astro` and `GuideExercise.astro`.
Their API examples use the captured responses. The release sections explain changes and link to the current documentation. Service Builder has its own
authoring example and access terms. Flow, Booking, Document Store, Adapter,
Manifest and Discovery use `PreviewGuide.astro`. Each has a 0.63 exercise in both languages.
The English and French pages share commands and sample data. Flow remains a
Preview for new procedures in one office.
The licence tour and rule tabs use `src/data/licence-tour.ts` and
`src/data/home-rules.ts`. The Flow simulation is separate from the archive.
Navigation and component listings use `src/data/developer.ts` and
`src/data/products.ts`. The product examples, operating guides and licence
renewal sequence use `src/data/product-guides.ts`. Keep the two-file patch
in `public/examples/district/extension.patch` in sync with the published
starter when updating `src/data/quickstart.ts`. Both the downloadable file
and the visible excerpts use this patch. Verify the command sequence in
a fresh project, compare the lists for both editors, then stop the run.
The clock fixtures and client examples live in `src/data/explore.ts`.
Redirects live in `astro.config.mjs`.

## Commands

```sh
npm ci
npm run dev
npm run check
```

`npm run check` runs unit tests, content wiring, Astro diagnostics, production
build, internal links, accessibility, responsive layout, keyboard navigation,
data-sharing illustrations and buyer/developer journeys. Journey coverage
includes no JavaScript and reduced motion. Inspect rendered pages as well as
these automated results.

`npm run report:repetition` lists sentences and phrases repeated across the
built pages in `dist/`; run it after a build. It only reports and is not part of
`npm run check`.

When the homepage headline or branding changes, update `scripts/build-og.mjs`
and run `npm run build:og` before the final build. Commit the generated social
images with their source. The generator uses bundled fonts and local artwork.
Both homepage cards use `scripts/registry-stack.svg`. The other cards
use the skyline in `public/illustrations/city.png`.

Optional analytics distinguishes tutorial and inquiry link clicks. A click is
not proof of tutorial completion or a submitted, qualified inquiry.

## Optional request capture and visit tracking

`PUBLIC_STARTER_REQUEST_ENDPOINT` enables sitewide enquiry forms through the
unlinked native Mautic form while preserving each email fallback.
`PUBLIC_STARTER_REQUEST_TRACKED_ENDPOINT` optionally names a second, same-origin
native form that links an opted-in visitor's existing Mautic device to the
request. Both variables contain a full HTTPS
`/form/submit?formId=...&privacy=...` URL. See [native form and proxy
setup](server/README.md).

`PUBLIC_MAUTIC_URL` enables an optional shared website and documentation tracking choice. Leave it unset
to omit the tracker and preference UI. Configure it as an HTTPS origin.
The native Mautic tracker runs only inside the main-origin `/tracking-bridge/`
frame after explicit consent. The main site and canonical documentation exchange
strictly validated messages with that frame. It holds the shared version-2
preference and server-issued device identity; neither property places identity
in navigation URLs or a parent-domain cookie. Earlier website-only acceptance
does not authorize this expanded scope. Refusing tracking does not prevent an
enquiry. A fresh, main-site-only association can attach the opted-in browser's
history to the submitted email through the consented form; the email is self-asserted, never an
authentication credential. An unlinked submission adds no new browser-device
association, but matching an existing Contact by email does not erase that
Contact's previously associated history.

The website records canonical page URLs, titles, referring site origins,
and bounded campaign labels. Tracking preferences are remembered for 180 days;
withdrawal rotates the shared consent generation and clears the shared identifiers.
The wire protocol stays version 2. New acceptances use persisted consent version 3,
which distinguishes fresh initialization from older saved acceptance. A coherent,
confirmed version 2 device continues with its original preference and expiry;
older acceptance without that device asks for a choice again before loading the
tracker. Refusals and unknown choices retain the compatible version 2 format.
Enquiries remain available without optional tracking or visit-history linking.
Other frames observe the change, and suspended pages check again on return. Browser DNT
and GPC signals keep Mautic tracking off. Umami remains separate aggregate
analytics and covers outbound links to documentation, demos and GitHub. Internal
website/documentation handoffs do not add acquisition UTMs. The bridge also
ignores the earlier internal handoff tuple in links from released pages.

The bridge accepts only the exact main website, documentation and separately
enrolled marketplace origins. Only the main website can request an identifier,
immediately before a form submission.
Iframe, storage, lock, or tracker failures keep attribution off and select the
unlinked form. A tracked request is aborted if consent changes while it is
pending; a request already accepted by Mautic cannot be recalled by withdrawal.
The bridge is noindex and excluded from the sitemap. GitHub Pages does not set
a path-specific frame-ancestors header; origin and window-source validation
enforce the message boundary.

Follow [Mautic tracking operations](server/mautic-tracking.md) before activation,
including exact-origin CORS, the tracking-cookie proxy boundary, zero form
actions, and absence of sending Campaigns. The workflow reads all three public
settings from repository variables. This source change does not publish the
forms or load the proxy configuration.

`npm run check:marketing-tracking` verifies the configured browser flow with a
deterministic tracking server. Set `DOCS_TRACKING_DIST` to the canonical docs
build directory and `TRACKING_BROWSERS=chromium,firefox,webkit` to verify both
actual sites across the complete browser matrix. Set `MARKETPLACE_TRACKING_DIST` to a tracking-enabled canonical marketplace
build to exercise its separate enrollment. `TRACKING_SCENARIO=marketplace-enrollment`
selects that one journey for diagnosis; leave it unset for the final full run.
The website and docs copies of `shared-tracking-client.mjs` and
`tracking-protocol.mjs` must stay identical.

`node scripts/check-shared-tracking-mautic.mjs` provides optional native
acceptance against fresh, disposable `mautic/mautic:7.2.1-apache` and
`mysql:8.4.13` containers. It requires Docker, OpenSSL, Playwright Chromium,
an installed loopback-only Mautic instance with `null://null` mail, no
campaigns or form actions, and empty email queues. Set `MAUTIC_TEST_CONTAINER`,
`MAUTIC_TEST_MYSQL_CONTAINER`, and `MAUTIC_TEST_URL=http://127.0.0.1:<port>`.
`SHARED_TRACKING_TEST_SCRATCH` selects where browser artifacts are retained.
The fixture creates synthetic forms and contacts and consumes only the hit
queue. Never use production or a restored production database for this check.

## Marketplace route cutover

The default build retains indexable legacy references. Set neither migration
variable for this publication mode. `npm run check:marketplace` verifies every
legacy route, its individual catalogue content, and seven collection handoffs.

The optional cutover redirects the index and the 83 models with active listings.
The archived-only page stays at its original URL with all its section bookmarks
and remains in the sitemap. Cutover requires both `PUBLIC_MARKETPLACE_MIGRATION_ENABLED=true` and an
explicit `MARKETPLACE_INDEXING_DECISION`:

- `require-indexable`: audit all destination responses, canonicals and indexing
  directives before building. Nonempty robots exclusions require manual review.
- `accept-current-noindex`: deliberately accept that the destination blocks
  indexing. This is a search-discoverability tradeoff, not an indexing fix.

The workflow reads these optional repository variables; it does not set them.
Do not enable cutover accidentally while the marketplace is blocked from search.
The default keeps current navigation going to the marketplace without retiring
searchable reference routes. Resolve indexing with the marketplace owner before
choosing the indexed cutover path.

GitHub Pages serves static HTML, so these are script/HTML-refresh redirects with
visible fallbacks, not HTTP 301 responses. Known category bookmarks map to their
collections with JavaScript; no-JavaScript category arrivals fall back to the
marketplace index. Redirect verification checks exact pack destinations and
supported fragments. The migrated routes leave the sitemap. No indexing setting
on the marketplace is changed by this build.

## GitHub Pages

The workflow installs locked dependencies and Chromium and runs `npm run check`
for pull requests and changes to `main`. The build uses read permissions;
publication permissions belong only to the deploy job, which runs on `main`.
The Pages source is GitHub Actions and `public/CNAME` preserves the custom domain.
