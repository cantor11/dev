import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];

async function expectMessageClipboard(page: Page, field: Locator) {
  const message = 'Primera línea del mensaje.\nSegunda línea pegada.';
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate((text) => navigator.clipboard.writeText(text), message);
  await field.press('ControlOrMeta+V');
  await expect(field).toHaveValue(message);
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await field.press('ControlOrMeta+A');
  await field.press('ControlOrMeta+C');
  await expect.poll(() => page.evaluate(async () =>
    (await navigator.clipboard.readText()).replace(/\r\n/g, '\n'),
  )).toBe(message);
  const copyOutsideForm = await page.locator('main').evaluate((element) =>
    element.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true })),
  );
  expect(copyOutsideForm).toBe(false);
}

async function expectNoAxeViolations(page: Page) {
  // Dialogs fade even with reduced motion. Measure the colors after the fade.
  await page.waitForFunction(() => document.getAnimations().every(
    (animation) => animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity,
  ));
  const results = await new AxeBuilder({ page: page as unknown as AxePage })
    .withTags(WCAG_TAGS)
    .exclude('canvas')
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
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
    await expect(cvLinks).toHaveCount(3);
    await expect(cvLinks.nth(0)).toHaveAttribute('href', /drive\.google\.com\/file\/d\/1xbumK_A7wqwKgiIdwSgWw9e-ICj71aN2/);
    await expect(cvLinks.nth(1)).toHaveAttribute('href', /drive\.google\.com\/file\/d\/1qwXJQRNaBYUEKvIf6gfeUgGkk5M3-5L2/);
    await expect(cvLinks.nth(2)).toHaveAttribute('href', 'https://resume-ats-jcantor.vercel.app/');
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

test.describe('Theme on animated entry and classic console', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  for (const theme of ['light', 'dark'] as const) {
    test(`renders the curtain and terminal in ${theme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme === 'light' ? 'dark' : 'light' });
      await page.addInitScript((value) => localStorage.setItem('jc-portfolio-theme', value), theme);
      await page.route('**/assets/index-*.js', (route) => route.abort());
      await page.goto('./');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await page.unroute('**/assets/index-*.js');
      await page.reload();
      await expect(page.locator('[data-scribble-cover] path').first()).toHaveCSS(
        'stroke',
        theme === 'light' ? 'rgb(230, 224, 212)' : 'rgb(36, 34, 30)',
      );
      await expect(page.locator('[data-scribble-cover]')).toHaveCount(0);
      await page.getByRole('button', { name: 'Ver sin 3D', exact: true }).click();
      await expect(page.locator('.classic-terminal')).toHaveCSS(
        'background-color',
        theme === 'light' ? 'rgb(244, 241, 234)' : 'rgb(22, 21, 19)',
      );
    });
  }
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

    // Floating assistant pill clears the vertical scrollbar track and keeps optical padding balance
    const launcherMetrics = await page.evaluate(() => {
      const scroller = document.querySelector<HTMLElement>('.classic');
      const btn = document.querySelector<HTMLElement>('.classic-chat-launcher');
      if (!scroller || !btn) return null;
      const rect = btn.getBoundingClientRect();
      const cs = getComputedStyle(btn);
      return {
        rightClearance: scroller.clientWidth - rect.right,
        bottomClearance: window.innerHeight - rect.bottom,
        padLeft: parseFloat(cs.paddingLeft),
        padRight: parseFloat(cs.paddingRight),
      };
    });
    expect(launcherMetrics).not.toBeNull();
    expect(launcherMetrics!.rightClearance).toBeGreaterThanOrEqual(18);
    expect(Math.abs(launcherMetrics!.rightClearance - launcherMetrics!.bottomClearance)).toBeLessThanOrEqual(2);
    expect(launcherMetrics!.padRight).toBeGreaterThan(launcherMetrics!.padLeft);

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, '.classic');
    const cases = page.getByRole('region', { name: 'Casos de estudio' });
    await expect.poll(() => cases.evaluate((list) => list.scrollHeight - list.clientHeight)).toBeGreaterThan(0);
    await cases.press('PageDown');
    await expect.poll(() => cases.evaluate((list) => list.scrollTop)).toBeGreaterThan(0);
    await page.getByRole('button', { name: /Datos e IA/ }).click();
    await expect.poll(() => cases.evaluate((list) => list.scrollTop)).toBe(0);
    await expectMessageClipboard(page, page.locator('#cf-message'));
    await page.getByLabel('Asunto').fill('Asunto personalizado');
    await expect(page.getByLabel('Asunto')).toHaveValue('Asunto personalizado');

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

test.describe('Classic view CLI boot', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('runs static English CLI boot and pure-ASCII finale before revealing the 2D view', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver sin 3D' }).click();

    const boot = page.locator('[data-boot-overlay]');
    await expect(boot).toBeVisible();
    await expect(boot).toContainText('JC-STUDIO/OS v2.6.0');
    await expect(boot).toContainText('junior@portfolio:~$ ./boot-classic --2d --ascii');
    await expect(boot.getByRole('progressbar', { name: 'Booting 2D classic workspace' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);

    // Wait for 100% pure-ASCII finale phase and verify strictly 7-bit printable ASCII on both layers
    await expect(boot).toHaveAttribute('data-phase', 'finale', { timeout: 6_000 });
    for (const selector of ['[data-ascii-base]', '[data-ascii-accent]']) {
      const asciiText = await boot.locator(selector).textContent();
      expect(asciiText).toBeTruthy();
      expect(asciiText ?? '').toMatch(/^[\x20-\x7E\n]+$/);
      const rows = (asciiText ?? '').split('\n');
      expect(rows).toHaveLength(21);
      for (const row of rows) {
        expect(row).toHaveLength(86);
      }
    }

    // Wait for smooth exit into ClassicPage
    await expect(boot).toHaveCount(0, { timeout: 6_000 });
    await expect(page).toHaveURL(/#clasica$/);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
  });

  test('lets visitors skip the CLI boot with Escape and fits a 390 px phone without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await page.getByRole('button', { name: 'Ver sin 3D' }).click();

    const boot = page.locator('[data-boot-overlay]');
    await expect(boot).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(boot).toHaveCount(0, { timeout: 3_000 });
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
  });
});

test.describe('3D view', () => {
  /** Into the 3D view: directly on a GPU, through "open anyway" on software rendering. */
  async function enter3d(page: Page, goto = true) {
    if (goto) await page.goto('./');
    await page.getByRole('button', { name: 'Ver portafolio' }).click();
    const anyway = page.getByRole('button', { name: 'Abrir el 3D de todos modos' });
    const stage = page.getByRole('main', { name: /Escenario 3D/ });
    await expect(anyway.or(stage)).toBeVisible();
    if (await anyway.isVisible()) await anyway.click();
  }

  test('never leaves the visitor stuck: the scene loads or a recovery card appears', async ({ page }) => {
    // The full tour enters 3D twice, including on Chromium's software renderer in CI.
    test.slow();
    await enter3d(page);
    const stationHeading = page.locator('#station-heading');
    const recovery = page.getByRole('alert').filter({ hasText: /no pudo/ });
    await expect(stationHeading.or(recovery)).toBeVisible({ timeout: 75_000 });
    if (await stationHeading.isVisible()) {
      await expect(page.locator('.loader-overlay')).toHaveCount(0, { timeout: 75_000 });
      await expect(page.getByRole('region', { name: /Sobre Mí/ })).toBeVisible();
      const stationNav = page.locator('#portfolio-station-nav');
      await expect(stationNav).toHaveCSS('border-top-width', '0px');
      const navCenterOffset = await stationNav.evaluate((nav) => {
        const tabs = nav.getBoundingClientRect();
        const row = nav.closest('.hud-top-row')!.getBoundingClientRect();
        return Math.abs(tabs.y + tabs.height / 2 - row.y - row.height / 2);
      });
      expect(navCenterOffset).toBeLessThan(1);

      const footer = page.locator('#station-actions');
      const arcadeLaunch = footer.getByRole('button', { name: 'Jugar en el PC' });
      const footerButton = await arcadeLaunch.elementHandle();
      const footerBefore = (await footer.boundingBox())!;
      await arcadeLaunch.click();
      const arcade = page.getByRole('region', { name: 'Arcade del PC' });
      await expect(arcade.getByRole('button', { name: /Packet Runner/ })).toBeFocused();
      await expect(arcade.getByRole('button', { name: /Pulso de relés/ })).toBeVisible();
      await expect(footer.locator('.hud-telemetry-panel')).toBeVisible();
      await expect(stationHeading).toBeVisible();
      const exitGame = footer.getByRole('button', { name: 'Salir del juego', exact: true });
      await expect(footer.getByRole('button', { name: 'Estación anterior' })).toBeVisible();
      await expect(footer.getByRole('button', { name: 'Siguiente estación' })).toBeVisible();
      await expect(footer.getByRole('button', { name: 'Inspeccionar perfil' })).toBeVisible();
      await expect(exitGame).toBeVisible();
      expect(await footerButton!.evaluate((button) => button.textContent)).toBe('Salir del juego');
      expect((await footer.boundingBox())!.height).toBeCloseTo(footerBefore.height);
      await expect(page.locator('main canvas')).toHaveCSS('pointer-events', 'none');
      const expectArcadeToFit = async () => {
        await expect(arcade).toBeInViewport({ ratio: 1 });
        await expect(page.locator('#portfolio-header')).toBeVisible();
        await expect.poll(() => arcade.evaluate((screen) => {
          const bounds = screen.getBoundingClientRect();
          const header = document.getElementById('portfolio-header')!.getBoundingClientRect();
          const footer = document.getElementById('station-actions')!.getBoundingClientRect();
          return Math.min(bounds.top - header.bottom, footer.top - bounds.bottom);
        })).toBeGreaterThanOrEqual(7);
      };
      await expectArcadeToFit();
      const desktop = page.viewportSize()!;
      const arcadeHeight = (await arcade.boundingBox())!.height;
      expect(arcadeHeight).toBeGreaterThan(desktop.height * 0.55);
      expect(arcadeHeight).toBeLessThanOrEqual(desktop.height * 0.59);
      for (const viewport of [{ width: 390, height: 844 }, { width: 667, height: 375 }, { width: 568, height: 320 }]) {
        await page.setViewportSize(viewport);
        await expect(arcade).toHaveAttribute('data-expanded', 'true');
        await expectArcadeToFit();
      }
      await page.setViewportSize(desktop);
      await expect(arcade).not.toHaveAttribute('data-expanded', 'true');
      await arcade.getByRole('button', { name: /Buscaminas/ }).press('Enter');
      await expect.poll(async () => (await arcade.boundingBox())!.height).toBeGreaterThan(arcadeHeight * 1.1);
      await expectArcadeToFit();
      const mineBoard = arcade.getByRole('group', { name: 'Tablero 8 por 8' });
      await expect(mineBoard.getByRole('button')).toHaveCount(64);
      await expect(mineBoard.getByRole('button', { name: /Fila 1, columna 1/ })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(mineBoard.getByRole('button', { name: /Fila 1, columna 2/ })).toBeFocused();
      await page.keyboard.press('f');
      await expect(mineBoard.getByRole('button', { name: 'Fila 1, columna 2: marcada' })).toBeFocused();
      await arcade.getByRole('button', { name: 'Reiniciar partida' }).press('Enter');
      await expect(mineBoard.getByRole('button', { name: 'Fila 1, columna 2: oculta' })).toBeVisible();
      await arcade.getByRole('button', { name: 'Juegos' }).press('Enter');
      await expect(arcade.getByRole('heading', { name: 'Elige un juego' })).toBeVisible();
      await expect.poll(async () => (await arcade.boundingBox())!.height).toBeCloseTo(arcadeHeight);
      await arcade.getByRole('button', { name: /Packet Runner/ }).press('Enter');
      await arcade.getByRole('button', { name: 'Jugar', exact: true }).press('Enter');
      await expect(arcade.getByRole('button', { name: 'Volar', exact: true })).toBeVisible();
      await arcade.getByRole('button', { name: 'Juegos', exact: true }).press('Enter');
      await expect(arcade.getByRole('button', { name: /Packet Runner/ })).toBeFocused();
      await exitGame.press('Enter');
      await expect(arcadeLaunch).toBeFocused();
      await expect(page.locator('main canvas')).toHaveCSS('pointer-events', 'auto');

      // The centered dialog stacks its content and animation on a phone.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: 'Inspeccionar perfil' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Jugar en el PC' })).toHaveCount(0);
      const terminal = dialog.locator('.station-terminal');
      await expect(terminal.locator('pre')).toContainText('junior@studio');
      const mobileOrder = await dialog.evaluate((d) => {
        const body = d.querySelector('.station-detail-body')!;
        const copy = body.querySelector('.station-detail-copy')!.getBoundingClientRect();
        const visual = body.querySelector('.station-detail-visual')!.getBoundingClientRect();
        return { gap: visual.top - copy.bottom, alignment: visual.left - copy.left };
      });
      expect(Math.abs(mobileOrder.gap)).toBeLessThan(1);
      expect(Math.abs(mobileOrder.alignment)).toBeLessThan(1);
      await dialog.locator('summary').filter({ hasText: 'Líneas de trabajo' }).press('Enter');
      await expect.poll(() => dialog.locator('.station-detail-copy')
        .evaluate((body) => body.scrollHeight > body.clientHeight)).toBe(true);
      const sizes = await dialog.evaluate((d) => {
        d.scrollTop = 40;
        return { moved: d.scrollTop, wide: d.scrollWidth - d.clientWidth };
      });
      expect(sizes.moved).toBe(0);
      expect(sizes.wide).toBeLessThanOrEqual(0);

      // The projects tab shows one case at a time and keeps focus on the pager.
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.keyboard.press('4');
      await page.getByRole('button', { name: 'Proyectos seleccionados', exact: true }).click();
      await expect(terminal.locator('pre')).toContainText('TRANSFORMACION');
      const unified = await dialog.evaluate((d) => {
        const frame = d.getBoundingClientRect();
        const copy = d.querySelector('.station-detail-copy')!.getBoundingClientRect();
        const visual = d.querySelector('.station-detail-visual')!.getBoundingClientRect();
        return {
          horizontalCenter: frame.x + frame.width / 2 - innerWidth / 2,
          verticalCenter: frame.y + frame.height / 2 -
            (document.getElementById('portfolio-header')!.getBoundingClientRect().bottom +
              document.getElementById('station-actions')!.getBoundingClientRect().top) / 2,
          gap: visual.left - copy.right,
          row: visual.top - copy.top,
        };
      });
      expect(Math.abs(unified.horizontalCenter)).toBeLessThan(1);
      expect(Math.abs(unified.verticalCenter)).toBeLessThan(1);
      expect(Math.abs(unified.gap)).toBeLessThan(1);
      expect(Math.abs(unified.row)).toBeLessThan(1);
      const measurePreview = () => dialog.evaluate((d) => {
        const frame = d.getBoundingClientRect();
        const pre = d.querySelector('.station-terminal__output')!.getBoundingClientRect();
        const screen = d.querySelector('.station-terminal__screen')!.getBoundingClientRect();
        return {
          modal: [frame.x, frame.y, frame.width, frame.height],
          ascii: [pre.x, pre.y, pre.width, pre.height],
          center: [pre.x + pre.width / 2 - screen.x - screen.width / 2, pre.y + pre.height / 2 - screen.y - screen.height / 2],
          clearance: [
            frame.top - document.getElementById('portfolio-header')!.getBoundingClientRect().bottom,
            document.getElementById('station-actions')!.getBoundingClientRect().top - frame.bottom,
          ],
        };
      });
      const beforeExpansion = await measurePreview();
      expect(beforeExpansion.center.every((offset) => Math.abs(offset) < 1)).toBe(true);
      await dialog.locator('summary').filter({ hasText: 'Casos de estudio' }).press('Enter');
      const cases = dialog.getByRole('region', { name: 'Casos de estudio' });
      await expect(cases.getByRole('article')).toHaveCount(1);
      await expect(cases.getByRole('heading', { name: /AI-Triage/ })).toBeVisible();
      await expect.poll(async () => (await measurePreview()).modal[3]).toBeGreaterThan(beforeExpansion.modal[3]);
      const expanded = await measurePreview();
      expect(expanded.center.every((offset) => Math.abs(offset) < 1)).toBe(true);
      expect(expanded.clearance.every((gap) => gap >= 9)).toBe(true);
      const scrolled = await dialog.locator('.station-detail-copy').evaluate((copy) => {
        copy.scrollTop = copy.scrollHeight;
        return copy.scrollTop;
      });
      expect(scrolled).toBeGreaterThan(0);
      expect(await measurePreview()).toEqual(expanded);
      const pager = cases.getByRole('group', { name: 'Navegar entre proyectos' });
      const bounds = await pager.evaluate((el) => {
        const [prev, count, next] = Array.from(el.children, (child) => child.getBoundingClientRect());
        return {
          widthDifference: Math.abs(prev.width - next.width),
          verticalSpread: Math.max(...[prev, count, next].map((r) => r.y + r.height / 2)) -
            Math.min(...[prev, count, next].map((r) => r.y + r.height / 2)),
          centeringError: Math.abs(count.x + count.width / 2 - (prev.left + next.right) / 2),
        };
      });
      expect(bounds.widthDifference).toBeLessThan(1);
      expect(bounds.verticalSpread).toBeLessThan(1);
      expect(bounds.centeringError).toBeLessThan(1);
      const next = cases.getByRole('button', { name: 'Siguiente' });
      await next.press('Enter');
      await expect(next).toBeFocused();
      await expect(cases.getByRole('status')).toContainText('Caso 2 de 8');
      await expect(cases.getByRole('heading', { name: /PredictivePlayer/ })).toBeVisible();
      const currentCard = cases.locator('.project-case');
      await expect(currentCard).toHaveCSS('animation-name', 'none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await cases.getByRole('button', { name: 'Anterior' }).click();
      await expect(cases.getByRole('status')).toContainText('Caso 1 de 8');
      await expect(currentCard).toHaveAttribute('data-direction', 'previous');
      await expect(currentCard).toHaveCSS('animation-name', 'project-case-in');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      // Contact links stay vertically centered on their rows.
      await page.keyboard.press('5');
      const contactBtn = page.getByRole('button', { name: 'Canales y correo' });
      await expect(contactBtn).toBeVisible({ timeout: 10_000 });
      await contactBtn.click();
      await expect(dialog).toBeVisible();
      const ascii = terminal.locator('pre');
      await expect(ascii).toContainText('CORREO');
      const still = await ascii.textContent();
      await page.waitForTimeout(200);
      expect(await ascii.textContent()).toBe(still);
      const play = terminal.getByRole('button', { name: 'Reproducir animación ASCII' });
      await expect(play).toHaveText('');
      await expect(play.locator('svg')).toBeVisible();
      await play.press('Enter');
      await expect.poll(() => ascii.textContent()).not.toBe(still);
      await terminal.getByRole('button', { name: 'Pausar animación ASCII' }).press('Enter');
      const paused = await ascii.textContent();
      await page.waitForTimeout(200);
      expect(await ascii.textContent()).toBe(paused);
      const contactMisaligned = await dialog.evaluate((dlg) => {
        const issues: string[] = [];
        const centerY = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.top + r.height / 2;
        };
        const textCenterY = (el: Element) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          const rects: DOMRect[] = [];
          let node = walker.nextNode();
          while (node) {
            if (node.textContent?.trim() && !node.parentElement?.closest('.sr-only')) {
              const range = document.createRange();
              range.selectNodeContents(node);
              rects.push(...[...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0));
            }
            node = walker.nextNode();
          }
          if (rects.length === 0) return centerY(el);
          const top = Math.min(...rects.map((r) => r.top));
          const bottom = Math.max(...rects.map((r) => r.bottom));
          return (top + bottom) / 2;
        };
        for (const row of dlg.querySelectorAll('dl > div')) {
          const dt = row.querySelector('dt');
          const link = row.querySelector('dd a');
          const btn = row.querySelector('dd button');
          if (!dt || !link) continue;
          const dtY = textCenterY(dt);
          const linkY = textCenterY(link);
          if (Math.abs(dtY - linkY) > 2) {
            issues.push(`${dt.textContent?.trim()} dt/link delta=${Math.abs(dtY - linkY).toFixed(1)}px`);
          }
          if (btn) {
            const btnY = centerY(btn);
            if (Math.abs(linkY - btnY) > 2) {
              issues.push(`${dt.textContent?.trim()} link/btn delta=${Math.abs(linkY - btnY).toFixed(1)}px`);
            }
          }
        }
        return issues;
      });
      expect(contactMisaligned).toEqual([]);
      const references = dialog.locator('summary').filter({ hasText: 'Referencias profesionales' });
      const firstReference = dialog.getByText(/Eric Blandon/);
      await expect(firstReference).toBeHidden();
      await references.press('Enter');
      await expect(firstReference).toBeVisible();
      await dialog.getByRole('button', { name: 'Escribir correo' }).click();
      await expectMessageClipboard(page, dialog.locator('#contact-message'));

      // Escape closes the card first; a second Escape goes back to the cover
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();

      // The flight starts after the curtains open, and Escape fast-forwards it.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await enter3d(page, false);
      const stage = page.getByRole('main', { name: /Escenario 3D/ });
      await expect(page.locator('.loader-overlay')).toHaveCount(0, { timeout: 30_000 });
      await expect(stage).toHaveAttribute('data-entrance', 'flying');
      await page.keyboard.press('Escape');
      await expect(stage).toHaveAttribute('data-entrance', 'settled');
      const backBtn = page.getByRole('button', { name: 'Volver a la portada', exact: true });
      await expect(backBtn).toBeVisible({ timeout: 15_000 });
      await backBtn.click();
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
