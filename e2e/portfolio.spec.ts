import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page: page as unknown as AxePage })
    .withTags(WCAG_TAGS)
    .exclude('canvas')
    .analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodes`);
  expect(summary).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page, scroller?: string) {
  const overflow = await page.evaluate((selector) => {
    const el = selector ? document.querySelector(selector) : document.documentElement;
    return el ? el.scrollWidth - el.clientWidth : 0;
  }, scroller);
  expect(overflow).toBeLessThanOrEqual(0);
}

const BASE_PATH = process.env.VITE_BASE_PATH || '/dev/';

test.describe('2D cover', () => {
  test('is accessible and offers every way in', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Junior\s*Cantor/);
    await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'jcantor.dev@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:jcantor.dev@gmail.com',
    );
    await page.getByRole('button', { name: /Descargar hoja de vida/ }).click();
    const resumeDialog = page.getByRole('dialog');
    await expect(resumeDialog).toBeVisible();
    const cvLinks = resumeDialog.getByRole('link');
    await expect(cvLinks).toHaveCount(2);
    await expect(cvLinks.nth(0)).toHaveAttribute('href', /drive\.google\.com\/file\/d\/1xbumK_A7wqwKgiIdwSgWw9e-ICj71aN2/);
    await expect(cvLinks.nth(1)).toHaveAttribute('href', /drive\.google\.com\/file\/d\/1qwXJQRNaBYUEKvIf6gfeUgGkk5M3-5L2/);
    await expectNoAxeViolations(page);
    await resumeDialog.getByRole('button', { name: /Cerrar selector/ }).click();
    await expect(resumeDialog).toBeHidden();
    await expectNoAxeViolations(page);
  });

  test('fits a 390 px phone without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
    await expectNoHorizontalOverflow(page, '.landing');
  });
});

test.describe('Classic view', () => {
  test('shows all the content as accessible HTML and leads back', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver sin 3D' }).click();
    await expect(page).toHaveURL(/#clasica$/);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
    await expect(page.getByRole('link', { name: /^Código/ }).first()).toHaveAttribute('href', /github\.com\/cantor11\//);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expectNoAxeViolations(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, '.classic');

    await page.getByRole('button', { name: /volver a la portada/ }).click();
    await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
  });

  test('a refresh always starts on the cover, whatever the URL said', async ({ page }) => {
    await page.goto('./#clasica');
    await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(BASE_PATH);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test.describe('3D view', () => {
  /** Into the 3D view: directly on a GPU, through "open anyway" on software rendering. */
  async function enter3d(page: Page) {
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver portafolio' }).click();
    const anyway = page.getByRole('button', { name: 'Abrir el 3D de todos modos' });
    const stage = page.getByRole('main', { name: /Escenario 3D/ });
    await expect(anyway.or(stage)).toBeVisible();
    if (await anyway.isVisible()) await anyway.click();
  }

  test('never leaves the visitor stuck: the scene loads or a recovery card appears', async ({ page }) => {
    await enter3d(page);
    const stationHeading = page.locator('#station-heading');
    const recovery = page.getByRole('alert').filter({ hasText: /no pudo/ });
    await expect(stationHeading.or(recovery)).toBeVisible({ timeout: 75_000 });
    if (await stationHeading.isVisible()) {
      await expect(page.locator('.loader-overlay')).toHaveCount(0, { timeout: 75_000 });
      await expect(page.getByRole('region', { name: /Sobre Mí/ })).toBeVisible();

      // On a phone the card scrolls inside its panel only: the dialog box never grows
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: 'Inspeccionar perfil' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog).toBeVisible();
      const sizes = await dialog.evaluate((d) => ({ scroll: d.scrollHeight, client: d.clientHeight, wide: d.scrollWidth - d.clientWidth }));
      expect(sizes.scroll).toBeLessThanOrEqual(sizes.client + 1);
      expect(sizes.wide).toBeLessThanOrEqual(0);

      // Escape closes the card first; a second Escape goes back to the cover
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();

      // The corner button does the same
      await page.getByRole('button', { name: 'Ver portafolio' }).click();
      await expect(page.getByRole('button', { name: 'Volver a la portada' })).toBeVisible({ timeout: 30_000 });
      await page.getByRole('button', { name: 'Volver a la portada' }).click();
      await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
    }
  });

  test('a 3D chunk that fails to download ends on a recovery card, not a blank page', async ({ page }) => {
    await page.route('**/assets/PortfolioPage-*.js', (route) => route.abort());
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver portafolio' }).click();
    // Without a GPU the classic view asks first; with one, the chunk fails right away
    const anyway = page.getByRole('button', { name: 'Abrir el 3D de todos modos' });
    const asked = await anyway
      .waitFor({ timeout: 5_000 })
      .then(() => true)
      .catch(() => false);
    if (asked) await anyway.click();
    const card = page.getByRole('alert').filter({ hasText: 'Esta vista no pudo abrirse' });
    await expect(card).toBeVisible({ timeout: 45_000 });
    await card.getByRole('button', { name: 'Ver versión sin 3D' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Experiencia' })).toBeVisible();
  });
});

test.describe('404 page', () => {
  test('explains the missing page and leads back to the cover', async ({ page }) => {
    await page.goto('./404.html');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe');
    const back = page.getByRole('link', { name: 'Volver a la portada' });
    await expect(back).toHaveAttribute('href', BASE_PATH);
    await expectNoAxeViolations(page);
    await back.click();
    await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
  });
});
