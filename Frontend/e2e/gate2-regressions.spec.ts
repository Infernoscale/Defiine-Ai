import { expect, test } from '@playwright/test';

test.describe('Gate 2 Regression Tests — Background Architecture Redesign', () => {
  test('All routes (/, /how-it-works, /about, /contact, 404) use crisp #ffffff body canvas with zero legacy .hero-atmosphere/.studio-grid-bg and preserve --bg-canvas', async ({
    page,
  }) => {
    const routes = ['/', '/how-it-works', '/about', '/contact', '/login', '/signup', '/nonexistent-route-check'];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' });

      const result = await page.evaluate(() => {
        const legacyCount = document.querySelectorAll(
          '.hero-atmosphere, .studio-grid-bg'
        ).length;
        const bodyStyle = window.getComputedStyle(document.body);
        const bgCanvasVar = window
          .getComputedStyle(document.documentElement)
          .getPropertyValue('--bg-canvas')
          .trim()
          .toLowerCase();

        return {
          legacyCount,
          bodyBgColor: bodyStyle.backgroundColor,
          bodyBgImage: bodyStyle.backgroundImage,
          bgCanvasVar,
        };
      });

      expect(
        result.legacyCount,
        `Zero .hero-atmosphere or .studio-grid-bg elements on ${route}`
      ).toBe(0);
      expect(
        result.bodyBgColor,
        `Body backgroundColor must be rgb(255, 255, 255) on ${route}`
      ).toBe('rgb(255, 255, 255)');
      expect(
        result.bodyBgImage,
        `Body backgroundImage must be none on ${route}`
      ).toBe('none');
      expect(
        result.bgCanvasVar,
        `--bg-canvas must remain #ece5eb on ${route}`
      ).toBe('#ece5eb');
    }
  });

  test('Marketing landing (/) at 1440x900 renders architectural bands, rails, plinth, flush footer seam, and zero horizontal overflow', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    try {
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const layout = await page.evaluate(() => {
        const measureBoxes = (selector: string) =>
          Array.from(document.querySelectorAll(selector)).map((el) => {
            const rect = el.getBoundingClientRect();
            return {
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          });

        const bandWhites = measureBoxes('.band-white');
        const bandMists = measureBoxes('.band-mist');
        const architecturalRails = measureBoxes('.architectural-rails');
        const studioPlinths = measureBoxes('.studio-plinth');

        const heroHeading = document.querySelector('h1');
        const heroBand = heroHeading?.closest('.band-white') ?? null;
        const howItWorksBand =
          document.querySelector('#how-it-works')?.closest('.band-mist') ?? null;
        const competitorsBand =
          document.querySelector('#workspace-preview')?.closest('.band-white') ?? null;
        const architectureBand =
          document.querySelector('#architecture')?.closest('.band-mist') ?? null;
        const footer = document.querySelector('footer');

        const heroBandBg = heroBand
          ? window.getComputedStyle(heroBand).backgroundColor
          : null;
        const competitorsBandBg = competitorsBand
          ? window.getComputedStyle(competitorsBand).backgroundColor
          : null;
        const howItWorksBandStyle = howItWorksBand
          ? window.getComputedStyle(howItWorksBand)
          : null;
        const architectureBandStyle = architectureBand
          ? window.getComputedStyle(architectureBand)
          : null;
        const footerStyle = footer ? window.getComputedStyle(footer) : null;

        return {
          bandWhites,
          bandMists,
          architecturalRails,
          studioPlinths,
          heroInsideBandWhite: Boolean(heroBand),
          competitorsInsideBandWhite: Boolean(competitorsBand),
          howItWorksInsideBandMist: Boolean(howItWorksBand),
          architectureInsideBandMist: Boolean(architectureBand),
          distinctBands:
            heroBand !== null &&
            competitorsBand !== null &&
            heroBand !== competitorsBand &&
            howItWorksBand !== null &&
            architectureBand !== null &&
            howItWorksBand !== architectureBand,
          heroBandBg,
          competitorsBandBg,
          howItWorksBandBgImage: howItWorksBandStyle?.backgroundImage ?? '',
          architectureBandBgImage: architectureBandStyle?.backgroundImage ?? '',
          architectureBandBorderBottomWidth:
            architectureBandStyle?.borderBottomWidth ?? '',
          footerMarginTop: footerStyle?.marginTop ?? '',
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(layout.bandWhites.length).toBeGreaterThanOrEqual(2);
      for (const box of layout.bandWhites) {
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }

      expect(layout.bandMists.length).toBeGreaterThanOrEqual(2);
      for (const box of layout.bandMists) {
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }

      expect(layout.architecturalRails.length).toBeGreaterThanOrEqual(1);
      for (const box of layout.architecturalRails) {
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }

      expect(layout.studioPlinths.length).toBeGreaterThanOrEqual(1);
      for (const box of layout.studioPlinths) {
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }

      expect(layout.heroInsideBandWhite).toBe(true);
      expect(layout.competitorsInsideBandWhite).toBe(true);
      expect(layout.howItWorksInsideBandMist).toBe(true);
      expect(layout.architectureInsideBandMist).toBe(true);
      expect(layout.distinctBands).toBe(true);

      expect(layout.heroBandBg).toBe('rgb(255, 255, 255)');
      expect(layout.competitorsBandBg).toBe('rgb(255, 255, 255)');
      expect(layout.howItWorksBandBgImage).toContain('rgb(236, 229, 235)');
      expect(layout.architectureBandBgImage).toContain('rgb(236, 229, 235)');
      expect(layout.architectureBandBorderBottomWidth).toBe('0px');
      expect(layout.footerMarginTop).toBe('0px');
      expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);
    } finally {
      await context.close();
    }
  });

  test('Marketing landing (/) fits cleanly within 390x844 mobile viewport without horizontal overflow', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    try {
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const layout = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);
      expect(layout.scrollWidth).toBeLessThanOrEqual(390);
    } finally {
      await context.close();
    }
  });
});
