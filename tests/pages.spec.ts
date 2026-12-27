import { test, expect } from '@playwright/test';
import customersData from '../src/data/customers.json';
import {
  careerDepartments,
  careerLocations,
  careerRoles,
} from '../src/data/jobs';
import { linksPageConfig } from '../src/data/links';
import projectsData from '../src/data/projects.json';
import pathRedirects from '../src/data/redirects.json';
import { statusSystems } from '../src/data/status';
import { getAllPostSlugs, getSortedPostsData, parseBlogDate } from '../src/lib/markdown';
import {
  buildStatusSnapshot,
  getIncidentUpdates,
  getLiveStatus,
  getScheduledStatusIncidents,
  STATUS_WINDOW_DAYS,
} from '../src/lib/status';
import { contrastRatio, hoverBackground, minimumBrandContrast, readableBrandColor } from '../src/lib/brandColor';
import { profilePortrait, siteConfig } from '../src/lib/siteConfig';
import {
  createAbsoluteImageUrl,
  getSocialImageDefinition,
  withBasePath,
} from '../src/lib/siteMetadata';
import vercelConfig from '../vercel.json';

const publishedPosts = getSortedPostsData();
const samplePost = publishedPosts[0]!;
const visibleCustomers = customersData.companies.filter((company) => company.show);

function activeStatusExample(severity: 'degraded' | 'critical') {
  const candidates = getScheduledStatusIncidents(new Date('2026-09-30T00:00:00Z'));
  const incident = candidates.find((candidate) =>
    candidate.severity === severity
    && getLiveStatus(new Date(candidate.startedAt + 60_000)).severity === severity
    && getLiveStatus(new Date(candidate.resolvedAt + 60_000)).severity === 'operational'
  );
  if (!incident) {
    throw new Error(`The mock status catalogue needs an isolated ${severity} example`);
  }
  return incident;
}

const careerPages = [
  { name: 'careers', path: '/careers' },
  ...careerRoles.map((role) => ({
    name: `job-${role.id}`,
    path: `/job/${role.slug}`,
  })),
];

const pages = [
  { name: 'homepage', path: '/' },
  { name: 'links', path: '/links' },
  { name: 'about', path: '/about' },
  { name: 'team', path: '/team' },
  { name: 'blog', path: '/blog' },
  {
    name: 'blog-article',
    path: `/blog/${samplePost.slug}`,
  },
  { name: 'roadmap', path: '/roadmap' },
  { name: 'open-source', path: '/open-source' },
  { name: 'customers', path: '/customers' },
  ...careerPages,
  { name: 'pricing', path: '/pricing' },
  { name: 'docs', path: '/docs' },
  { name: 'press', path: '/press' },
  { name: 'support', path: '/support' },
  { name: 'status', path: '/status' },
  { name: 'privacy', path: '/privacy' },
  { name: 'cookies', path: '/cookies' },
  { name: 'terms', path: '/terms' },
];

test.describe('Short links', () => {
  test('redirects every configured path', async ({ request }) => {
    for (const redirect of pathRedirects) {
      const expectedLocation = redirect.destination.startsWith('http')
        ? new URL(redirect.destination).toString()
        : redirect.destination;
      const expectedStatus = redirect.permanent ? 308 : 307;

      const canonicalResponse = await request.get(redirect.source, { maxRedirects: 0, maxRetries: 2 });
      expect(canonicalResponse.status(), redirect.source).toBe(308);
      expect(canonicalResponse.headers().location, redirect.source).toBe(`${redirect.source}/`);

      const response = await request.get(`${redirect.source}/`, { maxRedirects: 0, maxRetries: 2 });
      expect(response.status(), redirect.source).toBe(expectedStatus);
      expect(response.headers().location, redirect.source).toBe(expectedLocation);
    }
  });

  test('serves the placeholder resume PDF', async ({ request }) => {
    const response = await request.get('/static/Matteo_Bianchi_resume.pdf', { maxRetries: 2 });

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  });
});

test.describe('Static route experience', () => {
  test('does not publish underscore-prefixed blog files', () => {
    const slugs = getAllPostSlugs();

    expect(slugs).not.toContain('_template');
    expect(slugs.every((slug) => !slug.startsWith('_'))).toBe(true);
  });

  test('accepts timezone-aware blog publication dates', () => {
    expect(parseBlogDate('2026-08-23T09:00:00+02:00').toISOString()).toBe(
      '2026-08-23T07:00:00.000Z'
    );
    expect(() => parseBlogDate('2026-02-30T09:00:00+02:00')).toThrow();
  });

  test('renders blog edit timestamps only when frontmatter declares them', async ({ request }) => {
    const posts = getSortedPostsData();
    const editedPosts = posts.flatMap((post) =>
      post.editedAt === null ? [] : [{ ...post, editedAt: post.editedAt }]
    );
    const uneditedPost = posts.find((post) => post.editedAt === null);
    expect(editedPosts.length).toBeGreaterThan(0);
    expect(uneditedPost).toBeDefined();

    for (const post of editedPosts) {
      const response = await request.get(`/blog/${post.slug}/`, { maxRetries: 2 });
      expect(response.ok(), post.slug).toBe(true);
      const html = await response.text();
      expect(html, post.slug).toContain(
        `dateTime="${parseBlogDate(post.editedAt).toISOString()}"`
      );
    }

    if (!uneditedPost) {
      throw new Error('Expected at least one blog post without an edit timestamp');
    }

    const response = await request.get(`/blog/${uneditedPost.slug}/`, { maxRetries: 2 });
    expect(response.ok(), uneditedPost.slug).toBe(true);
    expect(await response.text(), uneditedPost.slug).not.toMatch(
      /<article[^>]*>[\s\S]*<time dateTime=/
    );
  });

  test('publishes canonical sitemap and robots metadata routes', async ({ request }) => {
    const sitemapResponse = await request.get('/sitemap.xml', { maxRetries: 2 });
    expect(sitemapResponse.ok()).toBe(true);

    const sitemap = await sitemapResponse.text();
    const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    const expectedUrls = [
      ...new Set([
        ...pages
          .filter(({ path }) => !careerPages.some((careerPage) => careerPage.path === path))
          .map(({ path }) =>
            new URL(path.endsWith('/') ? path : `${path}/`, 'https://mbianchi.dev').toString()
          ),
        ...publishedPosts.map(({ slug }) => `https://mbianchi.dev/blog/${slug}/`),
      ]),
    ].sort();

    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemapUrls).toEqual(expectedUrls);
    expect(new Set(sitemapUrls).size).toBe(sitemapUrls.length);

    for (const redirect of pathRedirects) {
      expect(sitemapUrls).not.toContain(
        new URL(`${redirect.source}/`, 'https://mbianchi.dev').toString()
      );
    }
    expect(sitemapUrls.some((url) => url.includes('/redirect/'))).toBe(false);

    const robotsResponse = await request.get('/robots.txt', { maxRetries: 2 });
    expect(robotsResponse.ok()).toBe(true);

    const robots = await robotsResponse.text();
    expect(robots).toContain('User-Agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /redirect/');
    expect(robots).toContain('Disallow: /secret/');
    expect(robots).toContain('Sitemap: https://mbianchi.dev/sitemap.xml');
    expect(robots).toContain('Host: https://mbianchi.dev');
    expect(robots).not.toContain('/_next/');
    expect(robots).not.toContain('Disallow: /careers');
    expect(robots).not.toContain('Disallow: /job');
  });

  test('marks wanted-role pages noindex and explains candidate intent without JavaScript', async ({
    browser,
    request,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      reducedMotion: 'reduce',
    });

    try {
      const page = await context.newPage();

      for (const { path } of careerPages) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });

        const directives = await page.locator('meta[name="robots"]').getAttribute('content');
        expect(directives?.split(/,\s*/)).toEqual(
          expect.arrayContaining(['noindex', 'follow', 'nosnippet'])
        );
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          new URL(`${path}/`, siteConfig.url).toString()
        );

        const notice = page.locator('[data-career-intent="seeking-role"]');
        await expect(notice).toBeVisible();
        await expect(notice.getByRole('link')).toHaveAttribute('href', '/terms/#no-scraping');

        const statuses = page.locator('[data-career-status]');
        const expectedStatusCount = path === '/careers' ? careerRoles.length : 1;
        await expect(statuses).toHaveCount(expectedStatusCount);
        expect(await statuses.evaluateAll((elements) =>
          elements.map((element) => element.getAttribute('data-career-status'))
        )).toEqual(Array.from({ length: expectedStatusCount }, () => 'hired'));
        await expect(statuses).toHaveText(
          Array.from({ length: expectedStatusCount }, () => 'Hired')
        );

        const structuredData = await page.locator('script[type="application/ld+json"]').allTextContents();
        expect(structuredData.join('\n')).not.toContain('"JobPosting"');
      }

      await page.locator('[data-career-intent] a').click();
      await expect(page.locator('#no-scraping')).toBeVisible();

      for (const path of ['/', '/blog/']) {
        const response = await request.get(path, { maxRetries: 2 });
        expect(response.ok(), path).toBe(true);
        expect(await response.text(), path).not.toMatch(
          /<meta name="robots" content="[^"]*\bnoindex\b/
        );
      }
    } finally {
      await context.close();
    }
  });

  for (const page of pages) {
    test(`renders ${page.name}`, async ({ page: browserPage }) => {
      await browserPage.goto(page.path, { waitUntil: 'domcontentloaded' });

      await expect
        .poll(() => browserPage.title().then((title) => title.trim().length))
        .toBeGreaterThan(0);
      await expect(browserPage.locator('header')).toBeVisible();
      await expect(browserPage.locator('main')).toBeVisible();
      await expect(browserPage.locator('h1').first()).toBeVisible();
      await expect(browserPage.locator('footer')).toBeVisible();

      await browserPage.screenshot({
        path: `tests/screenshots/${page.name}-page.png`,
        fullPage: true,
      });
    });
  }

  test('publishes canonical URLs on static and dynamic routes', async ({ page }) => {
    const canonical = page.locator('link[rel="canonical"]');

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(canonical).toHaveAttribute('href', 'https://mbianchi.dev/');

    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await expect(canonical).toHaveAttribute('href', 'https://mbianchi.dev/about/');

    await page.goto('/links', { waitUntil: 'domcontentloaded' });
    await expect(canonical).toHaveAttribute('href', 'https://mbianchi.dev/links/');

    await page.goto(`/blog/${samplePost.slug}`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(canonical).toHaveAttribute(
      'href',
      `https://mbianchi.dev/blog/${samplePost.slug}/`
    );
  });

  test('publishes complete default social previews with reachable images', async ({
    page,
    request,
  }) => {
    for (const route of ['/', '/about']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      const openGraphImage = await page.locator('meta[property="og:image"]').getAttribute('content');

      expect(canonical).toBe(
        new URL(route.endsWith('/') ? route : `${route}/`, 'https://mbianchi.dev').toString()
      );
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical!);
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
        'content',
        '1600'
      );
      await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
        'content',
        '1066'
      );
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image'
      );
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
        'content',
        openGraphImage!
      );

      expect(openGraphImage).toBe(new URL(profilePortrait.src, siteConfig.url).toString());
      const imageResponse = await request.get(new URL(openGraphImage!).pathname, { maxRetries: 2 });
      expect(imageResponse.ok(), openGraphImage!).toBe(true);
      expect(imageResponse.headers()['content-type']).toContain('image/jpeg');
    }
  });

  test('uses blog frontmatter to override article social previews', async ({ page, request }) => {
    await page.goto(`/blog/${samplePost.slug}`, {
      waitUntil: 'domcontentloaded',
    });

    const image = getSocialImageDefinition(samplePost.image, samplePost.imageAlt);
    const expectedUrl = `https://mbianchi.dev/blog/${samplePost.slug}/`;
    const expectedImage = createAbsoluteImageUrl(image.src).toString();

    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', expectedUrl);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      expectedImage
    );
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.+/);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
      'content',
      String(image.width)
    );
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
      'content',
      String(image.height)
    );
    await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
      'content',
      parseBlogDate(samplePost.date).toISOString()
    );
    await expect(page.locator('meta[property="article:author"]')).toHaveAttribute('content', /.+/);
    const articleTags = page.locator('meta[property="article:tag"]');
    expect(await articleTags.count()).toBeGreaterThan(0);
    expect(
      await articleTags.evaluateAll((tags) =>
        tags.every((tag) => Boolean(tag.getAttribute('content')?.trim()))
      )
    ).toBe(true);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image'
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      'content',
      expectedImage
    );

    const imageResponse = await request.get(new URL(expectedImage).pathname, { maxRetries: 2 });
    expect(imageResponse.ok()).toBe(true);
    expect(imageResponse.headers()['content-type']).toContain(image.type);
  });

  test('shows every post social image in the blog archive', async ({ page, request }) => {
    const posts = getSortedPostsData();

    await page.goto('/blog', { waitUntil: 'domcontentloaded' });

    for (const post of posts) {
      const image = getSocialImageDefinition(post.image, post.imageAlt);
      const expectedPath = image.src;
      const archiveRow = page.locator(`[data-blog-slug="${post.slug}"]`);
      const cover = archiveRow.locator('img');

      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      await expect(archiveRow).toBeVisible();
      await expect(cover).toBeVisible();
      await expect(cover).toHaveAttribute('src', withBasePath(expectedPath));
      await expect(cover).toHaveAttribute('alt', /.+/);

      const imageResponse = await request.get(expectedPath, { maxRetries: 2 });
      expect(imageResponse.ok(), expectedPath).toBe(true);
      expect(imageResponse.headers()['content-type']).toContain(image.type);
    }
  });

  test('keeps social image URLs absolute and independent of an export base path', () => {
    const previousBasePath = process.env.NEXT_BASE_PATH;
    process.env.NEXT_BASE_PATH = '/mbianchi.dev';

    try {
      expect(
        createAbsoluteImageUrl('/mbianchi.dev/_next/static/media/preview.jpg').toString()
      ).toBe('https://mbianchi.dev/_next/static/media/preview.jpg');
      expect(createAbsoluteImageUrl('/mbianchi.dev/brand/matteo-mark.png').toString()).toBe(
        'https://mbianchi.dev/brand/matteo-mark.png'
      );
      expect(withBasePath('/images/matteo-kcd-denmark.jpg')).toBe(
        '/mbianchi.dev/images/matteo-kcd-denmark.jpg'
      );
    } finally {
      if (previousBasePath === undefined) {
        delete process.env.NEXT_BASE_PATH;
      } else {
        process.env.NEXT_BASE_PATH = previousBasePath;
      }
    }
  });

  test('keeps redirect fallback pages noncanonical and noindex', async ({ request }) => {
    const response = await request.get('/redirect/blog/', { maxRetries: 2 });
    const html = await response.text();

    expect(response.ok()).toBe(true);
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"\/?>/);
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('property="og:');
    expect(html).not.toContain('name="twitter:');
  });

  test('publishes the configurable public link manifest', async ({ page }) => {
    await page.goto('/links', { waitUntil: 'domcontentloaded' });

    const publicLinks = page.locator('main li > a');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(publicLinks).toHaveCount(linksPageConfig.links.length);

    for (const expectedLink of linksPageConfig.links) {
      const link = page.locator(`main a[href="${expectedLink.href}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute('target', '_blank');
    }
  });

  test('publishes the complete English blog archive', async ({ page }) => {
    const expectedBlogRoutes = publishedPosts
      .map(({ slug }) => `/blog/${slug}/`)
      .sort();

    await page.goto('/blog', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('[data-blog-slug]')).toHaveCount(publishedPosts.length);
    await expect(
      page.locator(`main a[href="/blog/${samplePost.slug}/"]`)
    ).toHaveCount(2);

    for (const post of publishedPosts) {
      const archiveRow = page.locator(`[data-blog-slug="${post.slug}"]`);
      await expect(archiveRow.getByRole('heading')).toBeVisible();
      await expect(archiveRow.locator(`a[href="/blog/${post.slug}/"]`).first()).toBeVisible();
      await expect(archiveRow.locator(`time[datetime="${post.date}"]`)).toBeVisible();
    }

    const publishedRoutes = await page.locator('a[href^="/blog/"]').evaluateAll((links) =>
      [
        ...new Set(
          links
            .map((link) => link.getAttribute('href'))
            .filter((href) => href !== null && href !== '/blog/')
        ),
      ].sort()
    );
    expect(publishedRoutes).toEqual(expectedBlogRoutes);
  });

  test('filters the blog archive by text and topic', async ({ page }) => {
    const topicId = samplePost.category
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    await page.goto('/blog', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const search = page.locator('input[type="search"]');
    const rows = page.locator('[data-blog-slug]:visible');
    const sampleRow = page.locator(`[data-blog-slug="${samplePost.slug}"]`);

    await search.fill(samplePost.title);
    await expect(sampleRow).toBeVisible();
    await expect.poll(() => rows.count()).toBeLessThan(publishedPosts.length);

    await search.fill('');
    await page.locator(`[data-blog-topic-filter="${topicId}"]`).click();

    await expect.poll(() =>
      rows.evaluateAll((items) =>
        items.map((item) => item.getAttribute('data-blog-topic'))
      )
    ).toEqual(publishedPosts
      .filter((post) => post.category === samplePost.category)
      .map(() => topicId));

    await page.locator('[data-blog-topic-filter="all"]').click();
    await expect(rows).toHaveCount(publishedPosts.length);
  });

  test('renders the company logo set', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const lovedBy = page.locator('section[aria-labelledby="loved-by-title"]');
    const logos = lovedBy.locator('ul:not([aria-hidden="true"]) img');
    await expect(lovedBy).toBeVisible();
    await expect(logos).toHaveCount(15);

    const logoState = await logos.evaluateAll((images) =>
      images.map((image) => ({
        alt: image.getAttribute('alt'),
        width: (image as HTMLImageElement).naturalWidth,
      }))
    );
    expect(logoState.every(({ alt, width }) => Boolean(alt?.trim()) && width > 0)).toBe(true);
  });

  test('renders the CNCF-aligned integration landscape with distinct, readable marks', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const panel = page.locator('section#integrations [data-integration-panel]');
    const groups = panel.locator('[data-integration-group]');
    const integrations = panel.locator('[data-integration]');
    const declaredCount = Number(await panel.getAttribute('data-integration-count'));

    await expect(panel).toBeVisible();
    await expect(integrations).toHaveCount(declaredCount);
    expect(declaredCount).toBeGreaterThanOrEqual(30);
    expect(
      await groups.evaluateAll((items) =>
        items.every((item) => item instanceof HTMLDetailsElement && item.open)
      )
    ).toBe(true);

    const landscapeOrder = await groups.evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-landscape'))
    );
    expect(landscapeOrder.indexOf('false')).toBeGreaterThan(0);
    expect(landscapeOrder.slice(landscapeOrder.indexOf('false'))).not.toContain('true');

    const firstGroup = groups.first();
    await firstGroup.locator('summary').click();
    await expect(firstGroup).toHaveJSProperty('open', false);
    await firstGroup.locator('summary').click();
    await expect(firstGroup).toHaveJSProperty('open', true);

    const subcategoryLabels = await panel.locator('[data-integration-subcategory] ul').evaluateAll((lists) =>
      lists.map((list) => document.getElementById(list.getAttribute('aria-labelledby') ?? '')?.textContent?.trim())
    );
    expect(subcategoryLabels.length).toBeGreaterThan(0);
    expect(subcategoryLabels.every(Boolean)).toBe(true);

    const integrationState = await integrations.evaluateAll((items) => {
      const panelElement = items[0]!.closest('[data-integration-panel]')!;
      const luminance = (color: string) => {
        const [red, green, blue] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((value) => {
          const channel = Number(value) / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
      };
      const resolveColor = (value: string) => {
        const probe = document.createElement('span');
        probe.style.color = value;
        panelElement.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
      };
      const background = luminance(
        resolveColor(getComputedStyle(document.documentElement).getPropertyValue('--bg-elevated').trim())
      );

      return items.map((item) => {
        const marks = item.querySelectorAll<HTMLElement | SVGElement>('[data-integration-logo]');
        const mark = marks[0];
        const signature = mark instanceof HTMLImageElement
          ? mark.currentSrc || mark.src
          : mark instanceof SVGElement
            ? `${mark.getAttribute('viewBox')} ${mark.querySelector('path')?.getAttribute('d')}`
            : getComputedStyle(mark!).getPropertyValue('--integration-mask');
        const hover = luminance(resolveColor(getComputedStyle(item).getPropertyValue('--integration-color').trim()));
        const name = item.querySelector<HTMLElement>('[data-integration-name]');

        return {
          id: item.getAttribute('data-integration'),
          name: name?.textContent?.trim() ?? '',
          nameVisible: Boolean(name && name.getBoundingClientRect().width > 0),
          logoCount: marks.length,
          signature,
          contrast: (Math.max(hover, background) + 0.05) / (Math.min(hover, background) + 0.05),
        };
      });
    });

    expect(new Set(integrationState.map(({ id }) => id)).size).toBe(declaredCount);
    expect(new Set(integrationState.map(({ name }) => name.toLowerCase())).size).toBe(declaredCount);
    expect(new Set(integrationState.map(({ signature }) => signature)).size).toBe(declaredCount);
    expect(
      integrationState.every(({ name, nameVisible, logoCount }) => Boolean(name) && nameVisible && logoCount === 1)
    ).toBe(true);
    expect(integrationState.filter(({ contrast }) => contrast < 3)).toEqual([]);

    const groupTops = async () =>
      groups.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    const panelOverflows = async () =>
      panel.evaluate((element) => element.scrollWidth > element.clientWidth + 1);
    const gridAlignment = async () =>
      panel.evaluate((element) => {
        const heights = (selector: string) =>
          new Set([...element.querySelectorAll(selector)].map((node) => Math.round(node.getBoundingClientRect().height))).size;
        const rows = new Map<number, number[]>();
        for (const tile of element.querySelectorAll('[data-integration]')) {
          const box = tile.getBoundingClientRect();
          const top = Math.round(box.top);
          rows.set(top, [...(rows.get(top) ?? []), box.width]);
        }

        return {
          titleHeights: heights('[data-integration-subcategory] > p'),
          tileHeights: heights('[data-integration]'),
          widestRowSpread: Math.max(...[...rows.values()].map((widths) => Math.max(...widths) - Math.min(...widths))),
        };
      });
    const expectAlignedGrid = async () => {
      const alignment = await gridAlignment();
      expect(alignment.titleHeights).toBe(1);
      expect(alignment.tileHeights).toBe(1);
      expect(alignment.widestRowSpread).toBeLessThanOrEqual(1.5);
    };

    const desktopTops = await groupTops();
    expect(new Set(desktopTops).size).toBeLessThan(desktopTops.length);
    expect(await panelOverflows()).toBe(false);
    await expectAlignedGrid();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'domcontentloaded' });

    const mobileTops = await groupTops();
    expect(new Set(mobileTops).size).toBe(mobileTops.length);
    expect(await panelOverflows()).toBe(false);
    await expectAlignedGrid();
  });

  test('keeps dark integration brand colours recognisable on the hover surface', () => {
    const darkBrand = readableBrandColor('#632CA6');
    expect(darkBrand).not.toBe('#FFFFFF');
    expect(contrastRatio(darkBrand, hoverBackground)).toBeGreaterThanOrEqual(minimumBrandContrast);

    const [hue, saturated] = [darkBrand, '#632CA6'].map((hex) => {
      const [red, green, blue] = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
      return Math.atan2(Math.sqrt(3) * (green! - blue!), 2 * red! - green! - blue!);
    });
    expect(Math.abs(hue! - saturated!)).toBeLessThan(0.05);

    expect(readableBrandColor('#181717')).toBe('#FFFFFF');
    expect(readableBrandColor('#FF9900')).toBe('#FF9900');
  });

  test('renders compliance boundaries without claiming certification', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const compliance = page.locator('[data-compliance]');
    const frameworks = compliance.locator('[data-compliance-framework]');

    await expect(compliance).toBeVisible();
    await expect(frameworks).toHaveCount(12);
    await expect(compliance.locator('[data-compliance-mark]')).toHaveCount(12);
    await expect(compliance.locator('[data-compliance-disclaimer]')).toBeVisible();

    const gdpr = frameworks.first();
    const gdprTooltip = gdpr.locator('[aria-hidden="true"]').last();
    await expect(gdpr).toHaveAttribute('title', 'General Data Protection Regulation');
    await expect(gdpr).toHaveAttribute('aria-label', 'General Data Protection Regulation');
    await expect(gdprTooltip).toHaveCSS('opacity', '0');
    await gdpr.hover();
    await expect(gdprTooltip).toHaveCSS('opacity', '1');

    expect(
      await frameworks.evaluateAll((items) =>
        items.map((item) => item.getAttribute('data-compliance-framework'))
      )
    ).toEqual([
      'gdpr',
      'soc-2',
      'iso-27001',
      'fedramp',
      'hipaa',
      'pci-dss',
      'nist-csf',
      'cis-controls',
      'dora',
      'nis2',
      'slsa',
      'owasp-asvs',
    ]);
  });

  test('shows the current year and month in the release badge', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const currentVersion = await page.evaluate(() => {
      const now = new Date();
      return `${now.getFullYear()}.${now.getMonth() + 1}`;
    });

    await expect(page.locator('[data-release-badge]')).toContainText(`v${currentVersion}`);
  });

  test('keeps the compatibility intro visible and updates the result', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const introBox = await page.locator('section#compatibility > div').first().boundingBox();
    expect(introBox).not.toBeNull();
    expect(introBox!.x).toBeGreaterThanOrEqual(0);
    expect(introBox!.x + introBox!.width).toBeLessThanOrEqual(1280);

    const automationBacklog = page.locator('[data-scenario-id="ai-automation"]');
    await automationBacklog.click();

    await expect(automationBacklog).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#compatibility-result')).toHaveAttribute(
      'data-selected-scenario',
      'ai-automation'
    );

    const result = page.locator('#compatibility-result');
    await expect(result.locator('a[href="#numbers"]')).toBeVisible();
    await expect(page.locator('#numbers')).toBeAttached();
    expect(await result.locator('ul').innerText()).not.toMatch(/\d/);
  });

  test('exposes the mobile navigation with accurate state', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const menuButton = page.locator('header button[aria-controls]');
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    await menuButton.click();

    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('header nav a[href="/#features"]')).toBeVisible();
  });

  test('uses the requested top navigation routes', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const destinations = await page.locator('header nav ul a[href^="/"]').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href'))
    );
    expect(destinations).toEqual(['/#features', '/customers/', '/about/', '/blog/']);
  });

  test('resets scroll on client navigation while preserving smooth anchor scrolling', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();
    await expect(page.locator('html')).toHaveAttribute('data-scroll-behavior', 'smooth');

    const aboutLink = page.locator('footer a[href="/about/"]');
    await aboutLink.scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await aboutLink.click();

    await expect(page).toHaveURL(/\/about\/?$/);
    await expect(page.locator('main h1')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('presents the About page as an accessible CEO note', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto('/about', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('article#the-note')).toBeVisible();
    await expect(page.locator('article#the-note blockquote')).toHaveCount(2);
    await expect(page.locator('article#the-note blockquote').first()).toBeVisible();
    await expect(page.locator('picture[data-responsive-portrait] img')).toBeVisible();

    await page.locator('html[data-hydrated="true"]').waitFor();
    await page.locator('header button[aria-controls]').click();
    const aboutLink = page.locator('header nav a[href="/about/"]');
    await expect(aboutLink).toHaveAttribute('aria-current', 'page');
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
  });

  test('presents every team member with a photo and role', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto('/team', { waitUntil: 'domcontentloaded' });

    const members = page.locator('[data-team-member]');
    expect(await members.count()).toBeGreaterThan(0);
    for (const member of await members.all()) {
      await expect(member.getByRole('heading', { level: 2 })).toHaveText(/\S/);
      const photo = member.getByRole('img');
      await expect(photo).toHaveAttribute('alt', /\S/);
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0);
    }
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
  });

  test('announces the current role on the homepage', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const announcement = page.getByRole('complementary', { name: 'Announcement' });
    await expect(announcement).toBeVisible();
    await expect(announcement.getByRole('link')).toHaveAttribute('href', '/customers/');
  });

  test('renders the Duck Runtime identity and app metadata', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const headerLogo = page.locator('header a[href="/"]');
    const footerLogo = page.locator('footer a[href="/"]');

    await expect(headerLogo).toBeVisible();
    await expect(footerLogo).toBeVisible();
    await expect(page.locator('[data-brand-mark]')).toHaveCount(2);

    const loadedMarks = await page.locator('[data-brand-mark]').evaluateAll((images) =>
      images.map((image) => (image as HTMLImageElement).naturalWidth)
    );
    expect(loadedMarks.every((width) => width > 0)).toBe(true);

    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      /\/manifest\.webmanifest$/
    );
    await expect(page.locator('link[rel~="icon"]').first()).toHaveAttribute('href', /icon|favicon/);
    await expect(page.locator('link[href*="fonts.googleapis.com"]')).toHaveCount(0);
    await expect(page.locator('body > a[href="#main-content"]')).toBeVisible();
    await expect(page.locator('main#main-content')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('script[data-sdkn="@vercel/analytics/next"]')).toHaveAttribute(
      'src',
      'https://va.vercel-scripts.com/v1/script.debug.js'
    );
    await expect(page.locator('script[data-sdkn="@vercel/speed-insights/next"]')).toHaveAttribute(
      'src',
      'https://va.vercel-scripts.com/v1/speed-insights/script.debug.js'
    );
  });

  test('serves responsive modern portrait formats', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const portrait = page.locator('picture[data-responsive-portrait]').first();
    await expect(portrait.locator('source[type="image/avif"]')).toHaveAttribute(
      'srcset',
      /\.avif 320w.+\.avif 1280w/
    );
    await expect(portrait.locator('source[type="image/webp"]')).toHaveAttribute(
      'srcset',
      /\.webp 320w.+\.webp 1280w/
    );
    await expect
      .poll(() => portrait.locator('img').evaluate((image: HTMLImageElement) => image.currentSrc))
      .toMatch(/\.avif$/);
  });

  test('defines hardened production response headers', () => {
    const routeHeaders = vercelConfig.headers.find(({ source }) => source === '/(.*)');
    expect(routeHeaders).toBeDefined();

    const headers = Object.fromEntries(
      routeHeaders!.headers.map(({ key, value }) => [key, value])
    );
    expect(Object.keys(headers)).toEqual(
      expect.arrayContaining([
        'Content-Security-Policy',
        'Cross-Origin-Opener-Policy',
        'Permissions-Policy',
        'Referrer-Policy',
        'Strict-Transport-Security',
        'X-Content-Type-Options',
        'X-Frame-Options',
      ])
    );
    expect(headers['Content-Security-Policy']).toContain("default-src 'self'");
    expect(headers['Content-Security-Policy']).toContain("object-src 'none'");
    expect(headers['Content-Security-Policy']).toContain('https://va.vercel-scripts.com');
    expect(headers['Content-Security-Policy']).toContain('https://vitals.vercel-insights.com');
    expect(headers['Content-Security-Policy']).not.toContain("'unsafe-eval'");
  });

  test('scopes production noindex headers to wanted-role pages', () => {
    const indexingRules = vercelConfig.headers.filter(({ headers }) =>
      headers.some(({ key }) => key.toLowerCase() === 'x-robots-tag')
    );

    expect(indexingRules.map(({ source }) => source)).toEqual([
      '/careers/:path*',
      '/job/:path*',
    ]);
    for (const { headers } of indexingRules) {
      const directives = headers.find(({ key }) => key.toLowerCase() === 'x-robots-tag')!.value;
      expect(directives.split(/,\s*/)).toEqual(
        expect.arrayContaining(['noindex', 'follow', 'nosnippet'])
      );
    }
  });

  test('reports calculated status history and complete incident resolutions', async ({ page }) => {
    const referenceDate = new Date('2026-09-30T12:00:00Z');
    const snapshot = buildStatusSnapshot(referenceDate);
    await page.clock.install({ time: referenceDate });
    await page.goto('/status', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('[data-status-reference-date]'))
      .toHaveAttribute('data-status-reference-date', '2026-09-30');
    await expect(page.locator('[data-status-overall]')).toBeVisible();
    await expect(page.locator('[data-status-summary] > div')).toHaveCount(3);
    await expect(page.locator('[data-status-availability]'))
      .toHaveText(`${snapshot.overall.availabilityPercentage.toFixed(3)}%`);
    await expect(page.locator('[data-uptime-day]'))
      .toHaveCount(statusSystems.length * (STATUS_WINDOW_DAYS + 1));

    for (const system of snapshot.systems) {
      const component = page.locator(`[data-status-component="${system.id}"]`);
      await expect(component.locator('[data-component-availability]'))
        .toContainText(`${system.metrics.availabilityPercentage.toFixed(3)}%`);
      const today = snapshot.current.components.find(({ id }) => id === system.id)!.today;
      await expect(component.locator('[data-uptime-day]').last())
        .toHaveAttribute('data-uptime-day', '2026-09-30');
      await expect(component.locator('[data-status-current-day]'))
        .toHaveAttribute('datetime', '2026-09-30');
      for (const severity of ['operational', 'degraded', 'critical']) {
        await expect(component.locator(`[data-uptime-day][data-severity="${severity}"]`))
          .toHaveCount(
            system.days.filter((date) => date.severity === severity).length
            + Number(today.severity === severity)
          );
      }
    }

    await expect(page.locator('[data-status-period]')).toHaveCount(snapshot.periods.length);
    for (const period of snapshot.periods) {
      await expect(
        page.locator(`[data-status-period="${period.id}"] [data-period-availability]`)
      ).toHaveText(`${period.metrics.availabilityPercentage.toFixed(3)}%`);
    }

    const incidents = page.locator('[data-status-incident]');
    await expect(incidents).toHaveCount(snapshot.incidents.length);
    const history = page.locator('[data-status-history]');
    await expect(history).toHaveJSProperty('open', false);
    await expect(incidents.first()).toBeHidden();
    await expect(page.locator('[class*="statusHeroCopy"] > p')).toHaveCount(1);
    await history.locator(':scope > summary').click();
    for (const incident of snapshot.incidents) {
      const record = page.locator(`[data-incident-instance="${incident.instanceId}"]`);
      await expect(record).toHaveAttribute('data-incident-severity', incident.severity);
      await record.locator('summary').click();
      await expect(record.locator('[data-incident-breakdown]')).toBeVisible();
      await expect(record.locator('[data-incident-update]')).toHaveCount(4);
      await expect(record.locator('[data-incident-update="resolved"]')).toBeVisible();
      await expect(record.locator('[data-incident-update="resolved"] time'))
        .toHaveAttribute('datetime', new Date(incident.resolvedAt).toISOString());
      await expect(record.locator('h4')).toHaveCount(2);
    }

    const policy = page.locator('[data-availability-policy]');
    await expect(policy).toHaveAttribute('data-degraded-weight', '0.5');
    await expect(policy).toHaveAttribute('data-critical-weight', '1');
    await expect(policy).toContainText('50%');
    await expect(policy).toContainText('100%');
    const [policyBox, lastIncidentBox] = await Promise.all([
      policy.boundingBox(),
      incidents.last().boundingBox(),
    ]);
    expect(policyBox).not.toBeNull();
    expect(lastIncidentBox).not.toBeNull();
    expect(policyBox!.y).toBeGreaterThanOrEqual(lastIncidentBox!.y + lastIncidentBox!.height);
  });

  for (const severity of ['degraded', 'critical'] as const) {
    test(`shows current ${severity} incidents and restores live component statuses`, async ({ page }, testInfo) => {
      const incident = activeStatusExample(severity);
      const now = incident.startedAt + 60_000;
      const current = getLiveStatus(new Date(now));
      await page.clock.install({ time: new Date(now) });
      await page.goto('/status', { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-hydrated="true"]').waitFor();
      const banner = page.locator('[data-status-overall]');
      await expect(banner).toHaveAttribute('data-severity', severity);
      await expect(banner.getByRole('heading')).toBeVisible();
      const records = page.locator('[data-current-incident]');
      await expect(records).toHaveCount(current.activeIncidents.length);
      expect(await records.evaluateAll((items) =>
        items.map((item) => item.getAttribute('data-current-incident'))
      )).toEqual(current.activeIncidents.map(({ instanceId }) => instanceId));
      await expect(page.locator('[data-current-incident-count]'))
        .toHaveText(`${current.activeIncidents.length} active`);

      const [activeBox, componentsBox] = await Promise.all([
        page.locator('[data-current-incidents]').boundingBox(),
        page.locator('[aria-labelledby="systems-title"]').boundingBox(),
      ]);
      expect(activeBox).not.toBeNull();
      expect(componentsBox).not.toBeNull();
      expect(activeBox!.y).toBeLessThan(componentsBox!.y);
      await expect(page.locator('[data-current-update="resolved"]')).toHaveCount(0);

      for (const component of current.components) {
        const badge = page.locator(`[data-status-component-state="${component.id}"]`);
        await expect(badge).toHaveAttribute('data-severity', component.severity);
        await expect(badge).toHaveText(
          component.severity[0].toUpperCase() + component.severity.slice(1)
        );
        const expectedColor = {
          operational: 'rgb(0, 255, 148)',
          degraded: 'rgb(255, 189, 46)',
          critical: 'rgb(255, 116, 124)',
        }[component.severity];
        await expect(badge).toHaveCSS('color', expectedColor);
      }
      for (const active of current.activeIncidents) {
        const update = getIncidentUpdates(active)
          .filter(({ timestamp }) => timestamp <= now).at(-1)!;
        await expect(
          page.locator(`[data-current-incident="${active.instanceId}"] [data-current-update]`)
        ).toHaveAttribute('data-current-update', update.id);
      }
      const historicalAvailability = await page.locator('[data-status-availability]').textContent();
      await page.screenshot({ path: testInfo.outputPath(`status-live-${severity}.png`), fullPage: true });
      await page.clock.fastForward(incident.resolvedAt - now + 60_000);
      await expect(banner).toHaveAttribute('data-severity', 'operational');
      await expect(records).toHaveCount(0);
      await expect(page.locator('[data-current-incidents]')).toBeHidden();
      await expect(page.locator('[data-status-availability]')).toHaveText(historicalAvailability!);
      for (const component of current.components) {
        await expect(page.locator(`[data-status-component-state="${component.id}"]`))
          .toHaveAttribute('data-severity', 'operational');
      }
    });
  }

  test('keeps current incidents readable at mobile widths', async ({ page }, testInfo) => {
    await page.clock.install();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const severity of ['degraded', 'critical'] as const) {
        const incident = activeStatusExample(severity);
        await page.clock.setFixedTime(new Date(incident.startedAt + 60_000));
        await page.goto('/status', { waitUntil: 'domcontentloaded' });
        await page.locator('html[data-hydrated="true"]').waitFor();
        await expect(page.locator('[data-status-overall]'))
          .toHaveAttribute('data-severity', severity);
        await expect(page.locator(`[data-current-incident="${incident.instanceId}"]`))
          .toBeVisible();
        expect(await page.evaluate(() =>
          document.documentElement.scrollWidth > window.innerWidth
        )).toBe(false);
        if (width === 390) {
          await page.screenshot({
            path: testInfo.outputPath(`status-current-mobile-${severity}.png`),
            fullPage: true,
          });
        }
      }
    }
  });

  test('previews elapsed incident time on the current-day bar', async ({ page }, testInfo) => {
    const incident = activeStatusExample('degraded');
    const now = new Date(incident.startedAt + 60_000);
    const current = getLiveStatus(now);
    const component = current.components.find(({ today }) => today.severity !== 'operational');
    if (!component) {
      throw new Error('The mock current-day incident needs an affected component');
    }
    await page.clock.install({ time: now });
    await page.clock.setFixedTime(now);
    await page.goto('/status', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const row = page.locator(`[data-status-component="${component.id}"]`);
    const lastDay = row.locator('[data-uptime-day]').last();
    await expect(lastDay).toHaveAttribute('data-uptime-day', component.today.date);
    await expect(lastDay).toHaveAttribute('data-today', 'true');
    await expect(lastDay).toHaveAttribute('data-severity', component.today.severity);
    await expect(row.locator('[data-status-current-day]'))
      .toHaveAttribute('datetime', component.today.date);
    await lastDay.hover();
    const popover = row.getByRole('tooltip');
    await expect(popover).toHaveAttribute('data-popover-day', component.today.date);
    await expect(popover.locator('[data-day-weighted-duration]')).toHaveAttribute(
      'datetime', `PT${component.today.metrics.effectiveDowntimeMinutes}M`
    );
    expect(await popover.locator('[data-popover-incident]').evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-popover-incident'))
    )).toEqual(current.todayIncidents
      .filter(({ systemIds }) => systemIds.includes(component.id))
      .map(({ instanceId }) => instanceId));
    await page.screenshot({ path: testInfo.outputPath('status-today-popover.png') });
  });

  test('advances the UTC status window without rewriting existing incident dates', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-09-30T23:59:30Z') });
    await page.goto('/status', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();
    const dashboard = page.locator('[data-status-reference-date]');
    await expect(dashboard).toHaveAttribute('data-status-reference-date', '2026-09-30');

    const previousSnapshot = buildStatusSnapshot(new Date('2026-09-30T12:00:00Z'));
    await page.locator('[data-status-history] > summary').click();
    const keptIncident = previousSnapshot.incidents[0];
    const record = page.locator(`[data-incident-instance="${keptIncident.instanceId}"]`);
    await record.locator('summary').click();
    await page.clock.fastForward(60_000);
    await expect(dashboard).toHaveAttribute('data-status-reference-date', '2026-10-01');
    for (const system of previousSnapshot.systems) {
      await expect(
        page.locator(`[data-status-component="${system.id}"] [data-uptime-day]`).last()
      ).toHaveAttribute('data-uptime-day', '2026-10-01');
    }

    const nextSnapshot = buildStatusSnapshot(new Date('2026-10-01T12:00:00Z'));
    const ids = await page.locator('[data-status-incident]').evaluateAll((incidents) =>
      incidents.map((incident) => incident.getAttribute('data-status-incident'))
    );
    expect(ids).toEqual(nextSnapshot.incidents.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    await expect(record.locator('details')).toHaveAttribute('open', '');
    await expect(record.locator('[data-incident-update="resolved"] time'))
      .toHaveAttribute('datetime', new Date(keptIncident.resolvedAt).toISOString());
    await expect(page.locator('[data-status-availability]'))
      .toHaveText(`${nextSnapshot.overall.availabilityPercentage.toFixed(3)}%`);
  });

  test('opens the incidents behind every historical availability period', async ({ page }) => {
    const referenceDate = new Date('2026-09-30T12:00:00Z');
    const snapshot = buildStatusSnapshot(referenceDate);
    await page.clock.install({ time: referenceDate });
    await page.goto('/status', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();
    await expect(page.locator('[data-status-reference-date]'))
      .toHaveAttribute('data-status-reference-date', '2026-09-30');

    for (const period of snapshot.periods) {
      await page.locator(`[data-status-period="${period.id}"] a`).click();
      await expect(page.locator('[data-status-history]')).toHaveJSProperty('open', true);
      const records = page.locator('[data-status-incident]');
      await expect(records).toHaveCount(period.incidents.length);
      expect(await records.evaluateAll((incidents) =>
        incidents.map((incident) => incident.getAttribute('data-incident-instance'))
      )).toEqual(period.incidents.map(({ instanceId }) => instanceId));
      const incident = period.incidents[0];
      const record = page.locator(`[data-incident-instance="${incident.instanceId}"]`);
      await record.locator('summary').click();
      await expect(record.locator('[data-incident-update="resolved"] time'))
        .toHaveAttribute('datetime', new Date(incident.resolvedAt).toISOString());
    }

    await page.getByLabel('Incident history period').selectOption('0');
    await expect(page.locator('[data-status-incident]')).toHaveCount(snapshot.incidents.length);
  });

  test('keeps status diagnostics and incident details usable at narrow and wide widths', async ({ page }, testInfo) => {
    await page.clock.install({ time: new Date('2026-09-30T12:00:00Z') });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const viewport of [
      { width: 320, height: 780 },
      { width: 390, height: 844 },
      { width: 1600, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/status', { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-hydrated="true"]').waitFor();
      await expect(page.locator('[data-status-reference-date]'))
        .toHaveAttribute('data-status-reference-date', '2026-09-30');

      const record = page.locator('[data-status-incident]').first();
      const historySummary = page.locator('[data-status-history] > summary');
      await historySummary.focus();
      await page.keyboard.press('Enter');
      await record.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(record.locator('[data-incident-update="resolved"]')).toBeVisible();
      await expect(record.locator('summary')).toHaveCSS('outline-style', 'solid');

      const probe = page.locator('[data-status-probe]');
      await probe.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-status-probe-result]'))
        .toHaveAttribute('data-probe-step', '1');
      const reducedDurations = await probe.evaluate((element) =>
        getComputedStyle(element).transitionDuration.split(',').map(Number.parseFloat)
      );
      expect(Math.max(...reducedDurations)).toBeLessThanOrEqual(0.00001);
      expect(await page.evaluate(() =>
        document.documentElement.scrollWidth > window.innerWidth
      )).toBe(false);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: testInfo.outputPath(`status-${viewport.width}.png`),
        fullPage: true,
      });
    }
  });

  test('publishes usable status history without JavaScript', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    try {
      const page = await context.newPage();
      await page.goto('/status', { waitUntil: 'domcontentloaded' });
      const reference = await page.locator('[data-status-reference-date]')
        .getAttribute('data-status-reference-date');
      expect(reference).not.toBeNull();
      const snapshot = buildStatusSnapshot(new Date(`${reference}T12:00:00Z`));

      await expect(page.locator('[data-status-availability]'))
        .toHaveText(`${snapshot.overall.availabilityPercentage.toFixed(3)}%`);
      await expect(page.locator('[data-status-incident]')).toHaveCount(snapshot.incidents.length);
      await page.locator('[data-status-history] > summary').click();
      const record = page.locator('[data-status-incident]').first();
      await record.locator('summary').click();
      await expect(record.locator('[data-incident-update="resolved"]')).toBeVisible();
      await expect(page.locator('[data-availability-policy]')).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('previews related incidents on timeline hover and keyboard focus', async ({ page }, testInfo) => {
    const referenceDate = new Date('2026-09-30T12:00:00Z');
    const snapshot = buildStatusSnapshot(referenceDate);
    await page.clock.install({ time: referenceDate });
    await page.goto('/status', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();
    await expect(page.locator('[data-status-reference-date]'))
      .toHaveAttribute('data-status-reference-date', '2026-09-30');

    const system = snapshot.systems[0];
    const incidentDays = system.days.filter(({ severity }) => severity !== 'operational');
    const component = page.locator(`[data-status-component="${system.id}"]`);
    const timeline = component.locator('[data-status-timeline]');
    const popover = component.getByRole('tooltip');
    await component.locator(`[data-uptime-day="${incidentDays[0].date}"]`).hover();
    await expect(popover).toBeVisible();
    await expect(popover).toHaveAttribute('data-popover-day', incidentDays[0].date);
    await expect(popover.locator('[data-day-total-duration]')).toHaveAttribute(
      'datetime',
      `PT${incidentDays[0].metrics.criticalMinutes + incidentDays[0].metrics.degradedMinutes}M`
    );
    await expect(popover.locator('[data-day-weighted-duration]')).toHaveAttribute(
      'datetime',
      `PT${incidentDays[0].metrics.effectiveDowntimeMinutes}M`
    );

    const startedAt = new Date(`${incidentDays[0].date}T00:00:00Z`).getTime();
    const related = snapshot.incidents.filter((incident) =>
      incident.systemIds.includes(system.id)
      && incident.startedAt < startedAt + 86_400_000
      && incident.resolvedAt > startedAt
    );
    expect(await popover.locator('[data-popover-incident]').evaluateAll((incidents) =>
      incidents.map((incident) => incident.getAttribute('data-popover-incident'))
    )).toEqual(related.map(({ instanceId }) => instanceId));

    await popover.hover();
    await expect(popover).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('status-hover-popover.png') });
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await page.mouse.move(0, 0);
    await timeline.focus();
    await expect(popover).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(popover).toHaveAttribute('data-popover-day', incidentDays[1].date);
    await page.keyboard.press('End');
    await expect(popover).toHaveAttribute('data-popover-day', incidentDays.at(-1)!.date);
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(timeline).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(popover).toBeHidden();
  });

  test('keeps incident previews inside a touch viewport', async ({ browser, baseURL }, testInfo) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const page = await context.newPage();
      await page.clock.install({ time: new Date('2026-09-30T12:00:00Z') });
      await page.goto('/status', { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-hydrated="true"]').waitFor();
      const component = page.locator('[data-status-component]').first();
      const trigger = component.locator('[data-uptime-day]:not([data-severity="operational"])').first();
      await trigger.tap();
      const popover = component.getByRole('tooltip');
      await expect(popover).toBeVisible();
      const bounds = await popover.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
      await page.screenshot({ path: testInfo.outputPath('status-touch-popover.png') });
      await page.locator('main h1').tap();
      await expect(popover).toBeHidden();
    } finally {
      await context.close();
    }
  });

  test('keeps the homepage proof layout balanced', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('main h1')).toBeVisible();

    const proofArticles = page.locator('#proof article');
    await expect(proofArticles).toHaveCount(2);
    const featured = proofArticles.nth(0);
    const supporting = proofArticles.nth(1);
    const [featuredBox, supportingBox] = await Promise.all([
      featured.boundingBox(),
      supporting.boundingBox(),
    ]);

    expect(featuredBox).not.toBeNull();
    expect(supportingBox).not.toBeNull();
    expect(Math.abs(featuredBox!.height - supportingBox!.height)).toBeLessThan(2);

    const integrations = page.locator('#integrations');
    const integrationsColors = await integrations.evaluate((section) => {
      const computed = getComputedStyle(section);
      return {
        background: computed.backgroundColor,
        color: computed.color,
      };
    });

    expect(integrationsColors).toEqual({
      background: 'rgb(0, 217, 255)',
      color: 'rgb(10, 10, 11)',
    });
  });

  test('renders portfolio and changelog records', async ({ page }) => {
    await page.goto('/open-source', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main article')).toHaveCount(projectsData.projects.length);
    for (const project of projectsData.projects) {
      await expect(page.locator(`main a[href="${project.url}"]`)).toHaveCount(1);
    }

    await page.goto('/roadmap', { waitUntil: 'domcontentloaded' });
    const releases = page.locator('main ol > li');
    expect(await releases.count()).toBeGreaterThan(0);
    await expect(releases.locator('h3')).toHaveCount(await releases.count());
  });

  test('renders customer history and careers closing layout', async ({ page }) => {
    await page.goto('/customers', { waitUntil: 'domcontentloaded' });
    const customerCodes = page.locator('[data-customer-logo]');
    await expect(customerCodes).toHaveCount(7);
    expect(await customerCodes.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-customer-logo'))
    )).toEqual(visibleCustomers.slice(0, 7).map((company) => company.code));

    const loadMoreHistory = page.locator('[data-load-more-customers]');
    while (await loadMoreHistory.count()) {
      await loadMoreHistory.click();
    }
    await expect(customerCodes).toHaveCount(visibleCustomers.length);

    await page.goto('/careers', { waitUntil: 'domcontentloaded' });
    const careerRoleRecords = page.locator('[data-career-role]');
    await expect(careerRoleRecords).toHaveCount(careerRoles.length);
    expect(
      await careerRoleRecords.evaluateAll((roles) =>
        roles.map((role) => role.getAttribute('data-career-role'))
      )
    ).toEqual(careerRoles.map(({ id }) => id));
    expect(
      await careerRoleRecords.locator('[data-career-details]').evaluateAll((links) =>
        links.map((link) => link.getAttribute('href'))
      )
    ).toEqual(careerRoles.map(({ slug }) => `/job/${slug}/`));
    await expect(careerRoleRecords.locator('ul')).toHaveCount(0);
    await expect(page.locator('[data-career-role] > p')).toHaveCount(0);
    await expect(careerRoleRecords.locator('dl')).toHaveCount(careerRoles.length);
    for (const role of careerRoles) {
      const record = page.locator(`[data-career-role="${role.id}"]`);
      expect(role.locationIds).toEqual(careerLocations.map(({ id }) => id));
      await expect(record.locator('[data-career-location-list]')).toHaveText(
        careerLocations.map(({ label }) => label).join(' · ')
      );
    }

    const workPrinciples = page.locator('[data-work-principle]');
    await expect(workPrinciples).toHaveCount(6);
    await expect(workPrinciples.first()).toHaveAttribute('data-work-principle', 'have-fun');

    const careerValues = page.locator('[data-career-value]');
    await expect(careerValues).toHaveCount(4);
    expect(
      await careerValues.evaluateAll((values) =>
        values.map((value) => value.getAttribute('data-career-value'))
      )
    ).toEqual(['transparency', 'integrity', 'reliability', 'creativity']);

    const close = page.locator('[data-careers-close]');
    const deploy = close.locator('a');
    const [headingBox, deployBox] = await Promise.all([
      close.getByRole('heading').boundingBox(),
      deploy.boundingBox(),
    ]);

    expect(headingBox).not.toBeNull();
    expect(deployBox).not.toBeNull();
    expect(deployBox!.y).toBeGreaterThan(headingBox!.y + headingBox!.height);
    expect(Math.abs(deployBox!.x - headingBox!.x)).toBeLessThanOrEqual(1);
  });

  test('filters careers roles by search, location, and department', async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1600, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/careers', { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-hydrated="true"]').waitFor();

      const roles = page.locator('[data-career-role]:visible');
      const visibleRoleIds = () =>
        roles.evaluateAll((items) =>
          items.map((item) => item.getAttribute('data-career-role'))
        );
      const search = page.getByRole('searchbox', { name: 'Search roles' });
      await search.focus();
      await page.keyboard.press('Tab');
      await expect(page.getByLabel('Location')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByLabel('Department')).toBeFocused();

      for (const location of careerLocations) {
        await page.getByLabel('Location').selectOption(location.id);
        await expect.poll(visibleRoleIds).toEqual(
          careerRoles
            .filter((role) => role.locationIds.includes(location.id))
            .map((role) => role.id)
        );
      }

      await page.getByLabel('Location').selectOption('all');
      const department = careerDepartments[0];
      await page.getByLabel('Department').selectOption(department.id);
      await expect.poll(visibleRoleIds).toEqual(
        careerRoles
          .filter((role) => role.departmentId === department.id)
          .map((role) => role.id)
      );

      await page.getByLabel('Department').selectOption('all');
      const searchedRole = careerRoles[2];
      await search.fill(`  ${searchedRole.title.toUpperCase()}  `);
      await expect.poll(visibleRoleIds).toEqual([searchedRole.id]);

      await page.getByLabel('Department').selectOption(department.id);
      await expect(roles).toHaveCount(0);
      await expect(page.getByRole('search').locator('p')).toBeVisible();

      await search.fill('');
      await expect.poll(visibleRoleIds).toEqual(
        careerRoles
          .filter((role) => role.departmentId === department.id)
          .map((role) => role.id)
      );
      await page.getByLabel('Department').selectOption('all');
      await expect.poll(visibleRoleIds).toEqual(careerRoles.map(({ id }) => id));
      await expect(page.getByRole('search').locator('p')).toBeHidden();

      expect(await page.evaluate(() =>
        document.documentElement.scrollWidth > window.innerWidth
      )).toBe(false);
    }
  });

  test('publishes complete role descriptions from the careers source', async ({ page }) => {
    for (const role of careerRoles) {
      await page.goto(`/job/${role.slug}`, { waitUntil: 'domcontentloaded' });

      const description = page.locator(`[data-job-description="${role.id}"]`);
      await expect(description).toBeVisible();
      await expect(description.locator('[data-job-location-list]')).toHaveText(
        careerLocations.map(({ label }) => label).join(' · ')
      );
      await expect(description.locator('[data-job-responsibility]')).toHaveCount(
        role.responsibilities.length
      );
      await expect(description.locator('[data-job-profile]')).toHaveCount(
        role.candidateProfile.length
      );
      await expect(description.locator('[data-job-compensation]')).toHaveCount(
        role.compensation.length
      );
      await expect(description.locator('[data-career-back]')).toHaveAttribute(
        'href',
        '/careers/'
      );
    }
  });

  test('keeps benchmark metrics separated and pricing cards aligned', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const benchmarks = page.locator('[data-benchmarks]');
    const primaryBenchmark = benchmarks.locator('[data-primary-metric]').locator('..');
    const benchmarkList = benchmarks.locator('dl');
    const metricRows = benchmarks.locator('dl > div');
    const metricRowCount = await metricRows.count();
    expect(metricRowCount).toBe(6);

    const [primaryBox, listBox] = await Promise.all([
      primaryBenchmark.boundingBox(),
      benchmarkList.boundingBox(),
    ]);
    expect(primaryBox).not.toBeNull();
    expect(listBox).not.toBeNull();
    expect(Math.abs(primaryBox!.x - listBox!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(primaryBox!.width - listBox!.width)).toBeLessThanOrEqual(1);
    expect(primaryBox!.y + primaryBox!.height).toBeLessThanOrEqual(listBox!.y + 1);

    const metricBoxes = await metricRows.evaluateAll((rows) =>
      rows.map((row) => {
        const box = row.getBoundingClientRect();
        return { x: Math.round(box.x), y: Math.round(box.y) };
      })
    );
    expect(new Set(metricBoxes.map(({ x }) => x)).size).toBe(3);
    expect(new Set(metricBoxes.map(({ y }) => y)).size).toBe(2);

    for (let index = 0; index < metricRowCount; index += 1) {
      const row = metricRows.nth(index);
      const [valueBox, copyBox] = await Promise.all([
        row.locator('dt').boundingBox(),
        row.locator('dd').boundingBox(),
      ]);

      expect(valueBox).not.toBeNull();
      expect(copyBox).not.toBeNull();
      expect(valueBox!.y + valueBox!.height).toBeLessThan(copyBox!.y);
    }

    const primaryMetricLines = await benchmarks.locator('[data-primary-metric]').evaluate(
      (element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      }
    );
    expect(primaryMetricLines).toBe(1);

    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });

    const pricingRows: Array<{
      articleTop: number;
      articleBottom: number;
      headingTop: number;
      priceTop: number;
      descriptionTop: number;
      toggleTop: number;
      actionTop: number;
    }> = [];

    for (const planId of ['advisory', 'delivery', 'full-time']) {
      const plan = page.locator(`[data-pricing-plan="${planId}"]`);
      const [articleBox, headingBox, priceBox, descriptionBox, toggleBox, actionBox, hasOverflow] =
        await Promise.all([
          plan.boundingBox(),
          plan.locator('h3').boundingBox(),
          plan.locator('strong').first().boundingBox(),
          plan.locator(':scope > p').boundingBox(),
          plan.getByRole('button').boundingBox(),
          plan.locator(':scope > a').boundingBox(),
          plan.evaluate((article) => article.scrollWidth > article.clientWidth + 1),
        ]);

      expect(articleBox).not.toBeNull();
      expect(headingBox).not.toBeNull();
      expect(priceBox).not.toBeNull();
      expect(descriptionBox).not.toBeNull();
      expect(toggleBox).not.toBeNull();
      expect(actionBox).not.toBeNull();
      expect(headingBox!.y + headingBox!.height).toBeLessThan(priceBox!.y);
      expect(hasOverflow).toBe(false);

      pricingRows.push({
        articleTop: articleBox!.y,
        articleBottom: articleBox!.y + articleBox!.height,
        headingTop: headingBox!.y,
        priceTop: priceBox!.y,
        descriptionTop: descriptionBox!.y,
        toggleTop: toggleBox!.y,
        actionTop: actionBox!.y,
      });
    }

    for (const row of [
      'articleTop',
      'articleBottom',
      'headingTop',
      'priceTop',
      'descriptionTop',
      'toggleTop',
      'actionTop',
    ] as const) {
      const positions = pricingRows.map((plan) => plan[row]);
      expect(Math.max(...positions) - Math.min(...positions)).toBeLessThanOrEqual(1);
    }
  });

  test('navigates to every policy from the footer', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const footer = page.getByRole('contentinfo');
    await footer.locator('a[href="/privacy/"]').click();
    await expect(page).toHaveURL(/\/privacy\/?$/);
    await expect(page.locator('main h1')).toBeVisible();

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('footer a[href="/cookies/"]').click();
    await expect(page).toHaveURL(/\/cookies\/?$/);
    await expect(page.locator('main h1')).toBeVisible();

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('footer a[href="/terms/"]').click();
    await expect(page).toHaveURL(/\/terms\/?$/);
    await expect(page.locator('main h1')).toBeVisible();
  });

  test('documents the active measurement tools without claiming cookies', async ({ page }) => {
    await page.goto('/privacy', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('main section[aria-label] section')).toHaveCount(8);
    await expect(
      page.locator('main a[href="https://vercel.com/docs/analytics/privacy-policy"]')
    ).toBeVisible();
    await expect(
      page.locator('main a[href="https://vercel.com/docs/speed-insights/privacy-policy"]')
    ).toBeVisible();
    await expect(page.locator('main a[href="/cookies/"]')).toBeVisible();

    await page.goto('/cookies', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main section[aria-label] section')).toHaveCount(6);
    await expect(
      page.locator('main a[href="https://vercel.com/docs/analytics/privacy-policy"]')
    ).toBeVisible();
    await expect(
      page.locator('main a[href="https://vercel.com/docs/speed-insights/privacy-policy"]')
    ).toBeVisible();
  });

  test('uses the requested footer navigation routes', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const footer = page.getByRole('contentinfo');
    const product = footer.getByRole('navigation', { name: 'Product' });
    const company = footer.getByRole('navigation', { name: 'Company' });
    const resources = footer.getByRole('navigation', { name: 'Resources' });
    const social = footer.getByRole('navigation', { name: 'Social' });
    expect(await product.locator('a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href'))
    )).toEqual(['/#features', '/#integrations', '/pricing/', '/roadmap/']);
    expect(await company.locator('a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href'))
    )).toEqual(['/open-source/', '/about/', '/team/', '/careers/', '/customers/']);
    expect(await resources.locator('a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href'))
    )).toEqual([
      '/blog/',
      '/docs/',
      '/press/',
      '/support/',
      'mailto:info@mb-consulting.dev',
      '/status/',
    ]);
    expect(await social.locator('a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href'))
    )).toEqual([
      'https://github.com/mbianchidev',
      'https://www.linkedin.com/in/mbianchidev',
    ]);

    for (const navigation of [product, company, resources, social]) {
      const positions = await navigation.getByRole('link').evaluateAll((links) =>
        links.map((link) => link.getBoundingClientRect().top)
      );

      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(new Set(positions).size).toBe(positions.length);
    }
  });

  test('shows SyncTune registration details without footer overflow', async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1600, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'domcontentloaded' });

      const footer = page.getByRole('contentinfo');
      const businessDetails = footer.locator(
        'dl[aria-label="Business registration details"]'
      );
      await expect(businessDetails.locator(':scope > div')).toHaveCount(2);
      const identifiers = await businessDetails.locator(':scope > div').evaluateAll((entries) =>
        entries.map((entry) => ({
          term: entry.querySelector('dt')?.textContent?.trim(),
          value: entry.querySelector('dd')?.textContent?.trim(),
        }))
      );
      expect(identifiers.every(({ term, value }) => Boolean(term) && Boolean(value))).toBe(true);

      const hasOverflow = await footer.evaluate(
        (element) => element.scrollWidth > element.clientWidth
      );
      expect(hasOverflow).toBe(false);
    }
  });

  test('calculates an advisory quote accessibly', async ({ page }) => {
    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    await page.locator('#hours-input').fill('20');
    await page.locator('#tier-select').selectOption('advisory');

    await expect(page.locator('output')).toHaveText('€2,000');
    await expect(page.locator('[data-hours-preset="20"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  test('loads more deployment history without replacing existing entries', async ({ page }) => {
    await page.goto('/customers', { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-hydrated="true"]').waitFor();

    const historyEntries = page.locator('main section ol > li');
    const historyLogos = page.locator('[data-customer-logo]');
    const historyImages = historyLogos.locator('img');
    await expect(historyEntries).toHaveCount(7);
    await expect(historyLogos).toHaveCount(7);
    await expect(historyImages).toHaveCount(7);
    await expect(historyImages.first()).toBeVisible();

    await page.locator('[data-load-more-customers]').click();
    await expect(historyEntries).toHaveCount(14);
    await expect(historyLogos).toHaveCount(14);
    await expect(historyImages).toHaveCount(13);

    await expect
      .poll(() => historyImages.evaluateAll((images) =>
        images.every((image) => (image as HTMLImageElement).naturalWidth > 0)
      ))
      .toBe(true);
  });

  test('renders the branded not-found route', async ({ page }) => {
    const response = await page.goto('/definitely-not-a-route', { waitUntil: 'domcontentloaded' });

    expect(response?.status()).toBe(404);
    await expect(page.locator('main h1')).toBeVisible();
  });
});
