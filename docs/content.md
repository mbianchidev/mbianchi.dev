# Content and configuration

[Documentation index](README.md) · [Development](development.md) ·
[Status simulation](status.md)

Most content changes belong in structured data, not duplicated component copy.
Rebuild the export after changing content or configuration.

| What to change | Source |
| --- | --- |
| Site identity, production origin, and blog source repository | [src/lib/siteConfig.ts](../src/lib/siteConfig.ts) |
| Canonical URLs and social metadata helpers | [src/lib/siteMetadata.ts](../src/lib/siteMetadata.ts) |
| Public profile and `/links/` destinations | [src/data/links.ts](../src/data/links.ts) |
| Open-source evidence | [src/data/projects.json](../src/data/projects.json) |
| Customer history and local logo mapping | [src/data/customers.json](../src/data/customers.json), [src/data/customerLogos.ts](../src/data/customerLogos.ts) |
| Team page roles and photos | [src/data/team.ts](../src/data/team.ts), black and white WebP files in `src/assets/team/` |
| Homepage announcement bar | [src/components/Announcement.tsx](../src/components/Announcement.tsx) |
| Career roles, departments, and locations | [src/data/jobs.ts](../src/data/jobs.ts) |
| Integration inventory | [src/data/integrations.ts](../src/data/integrations.ts) |
| Short links | [src/data/redirects.json](../src/data/redirects.json) and matching App Router pages |
| Fictional components and incident catalogue | [src/data/status.ts](../src/data/status.ts) |
| Shared social image catalogue | [src/data/socialImages.json](../src/data/socialImages.json) |

## Base path

`NEXT_BASE_PATH` optionally sets a build-time mount prefix in
[`next.config.js`](../next.config.js). An unset, empty, or `/` value uses the site
root; a value such as `/portfolio` supplies a prefix.

It does not change the production origin, canonical URLs, or external
destinations. Root deployment on `mbianchi.dev` is the default. Review those
values and asset paths before publishing a fork or mounting the site elsewhere;
this is not a general hosting migration switch.

## Career pages and indexing

`/careers/` and `/job/[slug]/` describe roles Matteo wants to do, not vacancies.
Lead with "Matteo is looking for..." and keep the intent and policy link in the
initial HTML. All current roles have the `hired` status in
[`src/data/jobs.ts`](../src/data/jobs.ts); both listings and detail pages render
its shared label. The product parody can be ambiguous, but links lead to role
details rather than inviting applications.
Compensation bands are Matteo's targets, not salary offers. Do not add
`JobPosting` structured data.

Both routes publish `noindex, follow, nosnippet` robots metadata and stay out of
the sitemap. [`vercel.json`](../vercel.json) also sends those directives in an
`X-Robots-Tag` header for `/careers/:path*` and `/job/:path*`. Other hosts retain
the exported HTML metadata and should apply equivalent headers.

Keep these routes crawlable in `robots.txt`. Search engines must fetch the pages
to discover `noindex` and remove previously indexed results, as explained in
[Google's indexing guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing).
The rest of the portfolio remains indexable.

The public [no-scraping policy](https://mbianchi.dev/terms/#no-scraping) forbids
unauthorized scraping and republication, including job aggregation. The policy
and crawler directives are not access controls. Noncompliant bots can still
fetch public pages, and existing search results or third-party copies do not
disappear immediately.

## Customers and integrations

Add customer history entries to
[`src/data/customers.json`](../src/data/customers.json) with a unique `code`.
Map that code in [`src/data/customerLogos.ts`](../src/data/customerLogos.ts) to
a local 360×160 transparent WebP in `src/assets/customer-logos/`. Entries
without a mapped logo fall back to their initials.

The homepage integration panel reads
[`src/data/integrations.ts`](../src/data/integrations.ts). Cloud-native tools
use the category and subcategory names from the
[CNCF landscape](https://landscape.cncf.io/). Platform engineering, SRE, and AI
tools belong in the **Dev Platform**, **SRE**, and **AI** groups, and autoscalers
belong in **Orchestration & Management › Autoscaling**, even when the landscape
files them elsewhere. Everything else belongs in **Beyond the
landscape**. List each technology once. Each tile shows only a name and a mark,
so do not copy other landscape metadata into the inventory.

Prefer a [Simple Icons](https://simpleicons.org/) mark. When Simple Icons lacks
the brand, as with Microsoft products such as Azure, add a single-mark SVG to
`src/assets/integrations/`. Never substitute a parent company's logo for a
product. Marks render as one-colour masks, so crop wordmarks and other padded
artwork to their visible bounds.

Each mark shows its brand colour on hover.
[`src/lib/brandColor.ts`](../src/lib/brandColor.ts) lightens dark brand colours
without changing their hue until they reach 3:1 contrast on the hovered tile.
Only black or grey brands become white. When Simple Icons records a brand as
black but the logo has a real colour, as with OpenTelemetry, pass that colour
explicitly.

The panel packs groups, in order, into rows of up to eight tiles. Groups in a row
are sized by tile count, so every tile in a row has the same width. Subcategory
titles reserve the same height. Narrow screens stack groups on a fixed
three- or four-column grid.

## Blog posts

Start from [content/blog/_template.md](../content/blog/_template.md). A Markdown
filename becomes its `/blog/[slug]/` URL; files prefixed with `_` are drafts or
templates and stay out of the public archive and sitemap.

Required front matter: `title`, `date`, `author`, `category`, `excerpt`, `image`,
and `imageAlt`. Use a local WebP cover under `public/images/blog/`.
The same image appears in the archive and social previews. Development, tests,
and builds validate published covers before Next.js starts; missing or invalid
images fail the command.

The [blog authoring guide](../content/blog/README.md) defines date formats,
optional edit timestamps, tags, supported image formats, and migration rules.
Markdown is trusted repository-authored content, not an untrusted upload
interface. The shared YAML parser is described in
[dependency maintenance](development.md#dependency-maintenance).

### Blog images

Store cover and body images as WebP under `public/images/blog/` and reference
them from `/images/blog/`. Do not include `/public/` in browser URLs.

After adding a post with remote images or local PNG/JPEG/GIF sources, run:

```bash
npm run blog:images:optimize
```

The importer processes published posts and drafts, excluding the authoring
guide and template examples. It downloads HTTPS image sources, creates local
WebP assets, and updates only image destinations in Markdown and front matter.
Shared cover keys are copied into blog-local WebP assets without changing the
site-wide catalogue.

PNG and GIF conversion is lossless; JPEG conversion uses quality 85. Display
dimensions, animation content, timing, loops, alt text, captions, and non-image
content are preserved. Remote images receive stable URL-derived filenames under
`public/images/blog/body/`; rerunning the command reuses imported assets.

Original local files are not deleted. Check the changed references and remove
originals only when nothing else uses them. Commit the WebP files with the
Markdown changes. The importer refuses to overwrite a different destination or
a post edited while conversion was running.

This is an explicit authoring command, not part of development, testing, or
build startup. Rendering blog images does not contact the original image hosts.
The [authoring guide](../content/blog/README.md#headings) also explains explicit
section IDs for table-of-contents links.

### Draft previews

Keep the leading underscore while writing. `_my-post.md` is available at
`/blog/draft/my-post/` after rebuilding, including for files with unfinished
publication dates or cover images. Every underscore-prefixed Markdown file has
a preview, including the template. Previews only require `title` and `excerpt`
front matter and use the same Markdown renderer and article styles as public
posts.

Enter the shared password configured in
[`BlogDraftGate.tsx`](../src/app/blog/draft/BlogDraftGate.tsx) to render the
article. A reload locks it again. The gate requires JavaScript and stores no
cookie or browser-storage state.

Draft routes have only a generic preview title and `noindex, nofollow`; they
generate no post-specific SEO, canonical, social, or structured metadata and no
social images. They are not linked from the public archive or added to the
sitemap, and `/blog/_my-post/` does not publish an alternate copy.

This is a convenience gate, not authentication. The password and draft content
are shipped to the browser in the static export, and the source is public.
Do not use it for confidential material. Remove the filename's leading
underscore and complete the required publication front matter to publish.

### Corrections

Published articles include a **Propose a fix** link to that post's source in
GitHub's editor. It works without JavaScript. Readers sign in to GitHub and
propose a change through a branch or fork and pull request. Repository and
branch destinations are configured in
[`siteConfig.repository`](../src/lib/siteConfig.ts).

## Public links

Add an item to `linksPageConfig.links` in
[`src/data/links.ts`](../src/data/links.ts):

```ts
{
  service: 'Service name',
  title: 'Visible link title',
  description: 'One-line description',
  href: 'https://example.com',
  icon: 'github',
}
```

Built-in icons are `mentor`, `youtube`, and `github`. For another icon, extend
`PublicLinkIcon` and add its SVG case to `LinkIcon` in
[`src/app/links/page.tsx`](../src/app/links/page.tsx).

## Short links

Keep [`src/data/redirects.json`](../src/data/redirects.json) synchronized with
the matching `src/app/<short-link>/page.tsx` pages that render `ShortLinkPage`.
`next.config.js` uses the declarations only during development. Production
builds export static pages without unsupported Next.js redirect rules.

After changing the declarations, run `npm run redirects:sync` and commit the
updated `vercel.json`. This generates host-level 307/308 rules for each path
with and without its trailing slash. The build rejects stale Vercel rules,
missing fallback pages, and incorrect exported destinations.

The exported pages navigate with JavaScript and retain a normal destination
link without JavaScript. Vercel serves the HTTP redirects; other static hosts
need equivalent routing configuration and can use those fallback pages until
it is configured.
