import { expect, test, type Page } from '@playwright/test';

test.use({
  hasTouch: true,
  isMobile: true,
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
});

async function openClassic(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Ver sin 3D', exact: true }).tap();
  await expect(page.locator('.classic')).toBeVisible();
}

test('keeps every classic header control usable at 320 CSS px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openClassic(page);

  const header = page.locator('.classic-header');
  const language = header.getByRole('link', { name: /Cambiar idioma a inglés/ });
  await expect(language).toBeInViewport({ ratio: 1 });
  await language.tap();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveURL(/\/en\/#clasica$/);
  await expect(page.locator('.classic')).toHaveJSProperty('scrollWidth', 320);
  await page.reload();
  await expect(page.getByRole('button', { name: 'View without 3D', exact: true })).toBeVisible();
});

test('keeps the assistant questions tappable on a short landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await openClassic(page);

  await page.getByRole('button', { name: 'Preguntarle al asistente' }).tap();
  const chat = page.locator('#classic-chat');
  const question = chat.getByRole('button', { name: '¿En qué está ahora?' });
  await expect(chat).toBeInViewport({ ratio: 1 });
  await expect(question).toBeInViewport({ ratio: 1 });
  const panelBottom = await chat.evaluate(el => el.getBoundingClientRect().bottom);
  const questionBottom = await question.evaluate(el => el.getBoundingClientRect().bottom);
  expect(questionBottom).toBeLessThan(panelBottom);
  await question.tap();
  await expect(chat.getByRole('log')).toContainText('Fue practicante');
  await chat.getByRole('button', { name: 'Cerrar asistente' }).tap();
  await expect(page.getByRole('button', { name: 'Preguntarle al asistente' })).toBeFocused();
});

test('keeps the invalid contact field below the sticky header', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await openClassic(page);

  await page.getByRole('button', { name: 'Enviar mensaje', exact: true }).tap();
  const field = page.getByRole('textbox', { name: 'Nombre o empresa' });
  await expect(field).toBeFocused();
  const labelBox = await page.locator('label[for="cf-name"]').boundingBox();
  const headerBox = await page.locator('.classic-header').boundingBox();
  expect(labelBox!.y).toBeGreaterThan(headerBox!.y + headerBox!.height);
});

test.describe('touch navigation in the 3D tour', () => {
  test('opens the resume and switches stations on a landscape tablet', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver portafolio', exact: true }).tap();
    const fallback = page.getByRole('button', { name: 'Abrir el 3D de todos modos' });
    const stage = page.getByRole('main', { name: /Escenario 3D/ });
    await expect(fallback.or(stage)).toBeVisible();
    if (await fallback.isVisible()) await fallback.tap();
    await expect(stage.locator('canvas')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.loader-overlay')).toHaveCount(0, { timeout: 60_000 });

    await page.getByRole('button', { name: 'Hoja de vida', exact: true }).tap();
    const resume = page.getByRole('dialog');
    await expect(resume).toBeVisible();
    await resume.getByRole('button', { name: /Cerrar selector/ }).tap();
    await expect(resume).toBeHidden();
    const stations = page.getByRole('navigation', { name: 'Estaciones del portafolio' });
    await stations.getByRole('button', { name: /Contacto/ }).tap();
    await expect(page.locator('#station-heading')).toContainText('Contacto');
    await page.getByRole('button', { name: 'Escribir correo' }).tap();
    const composer = page.getByRole('dialog');
    await expect(composer).toBeVisible();
    await expect(composer).toBeInViewport({ ratio: 1 });
    await composer.getByRole('button', { name: 'Cerrar panel de detalle' }).tap();
    await expect(composer).toBeHidden();

    await page.setViewportSize({ width: 667, height: 375 });
    const header = await page.locator('.hud-safe-top').boundingBox();
    const footer = await page.locator('#station-actions').boundingBox();
    expect(footer!.y - header!.y - header!.height).toBeGreaterThan(150);
    await page.getByRole('button', { name: 'Abrir navegación de secciones' }).tap();
    await stations.getByRole('button', { name: /Sobre Mí/ }).tap();
    await expect(page.locator('#station-heading')).toContainText('Sobre Mí');
  });
});
