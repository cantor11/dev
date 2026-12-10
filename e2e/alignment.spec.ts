import { expect, type Page, test } from '@playwright/test';

// Force Chromium smooth scrolling across platforms so Windows matches Linux CI
test.use({ launchOptions: { args: ['--enable-smooth-scrolling'] } });

/**
 * Layout guard for the 2D body (cover and the version without 3D). It measures
 * the rendered page instead of comparing screenshots, so it survives copy and
 * theme changes and only fails on real misalignment:
 *
 * - box: a button or link whose single line of content is not vertically
 *   centred in its box (the global 24/44 px touch target makes links taller
 *   than their text, which then sticks to the top);
 * - row: children of a row declared `align-items: center` whose visible ink
 *   (text, icons, bordered controls) does not share a centre line;
 * - edge: stacked siblings whose left edges almost line up (1.5 to 6 px apart),
 *   the typical slip between an inset image and the text under it;
 * - card: content escaping its card horizontally.
 */
function auditLayout() {
  const TOL = 1.6;
  type Finding = { kind: string; detail: string };
  const findings: Finding[] = [];

  const hidden = (el: Element): boolean => {
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return true;
    }
    const r = el.getBoundingClientRect();
    return r.width <= 1 || r.height <= 1;
  };
  const hasChrome = (el: Element) => {
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor;
    const border = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopColor !== 'rgba(0, 0, 0, 0)';
    return border || (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent');
  };
  const name = (el: Element) => {
    const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const cls = (el.getAttribute('class') ?? '').split(' ').slice(0, 3).join('.');
    return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} "${text}"`;
  };
  const textRects = (node: Node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
  };
  const lineCount = (el: Element) => {
    const tops = new Set<number>();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim() || !n.parentElement || hidden(n.parentElement)) continue;
      for (const r of textRects(n)) tops.add(Math.round(r.top / 4));
    }
    return tops.size;
  };
  // Vertical extent of what the eye sees: text, icons, and descendants with their own border or fill
  const ink = (root: Element) => {
    let top = Infinity;
    let bottom = -Infinity;
    const add = (r: DOMRect) => {
      if (r.width <= 1 || r.height <= 1) return;
      top = Math.min(top, r.top);
      bottom = Math.max(bottom, r.bottom);
    };
    const walk = (node: Node, isRoot: boolean) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent?.trim()) textRects(node).forEach(add);
        return;
      }
      if (!(node instanceof Element) || hidden(node)) return;
      const position = getComputedStyle(node).position;
      if (position === 'absolute' || position === 'fixed') return;
      if (!isRoot && hasChrome(node)) return add(node.getBoundingClientRect());
      if (['svg', 'IMG', 'INPUT', 'TEXTAREA', 'CANVAS'].includes(node.tagName)) return add(node.getBoundingClientRect());
      node.childNodes.forEach((c) => walk(c, false));
    };
    if (hasChrome(root)) {
      const r = root.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }
    walk(root, true);
    return top === Infinity ? null : { top, bottom };
  };
  const visualLeft = (el: Element) => {
    if (hasChrome(el) || ['svg', 'IMG', 'INPUT', 'TEXTAREA', 'CANVAS'].includes(el.tagName)) {
      return el.getBoundingClientRect().left;
    }
    let left = Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n instanceof Element) {
        if (!hidden(n) && (hasChrome(n) || n.tagName === 'svg' || n.tagName === 'IMG')) {
          left = Math.min(left, n.getBoundingClientRect().left);
        }
        continue;
      }
      if (!n.textContent?.trim() || !n.parentElement || hidden(n.parentElement)) continue;
      const first = textRects(n)[0];
      if (first) left = Math.min(left, first.left);
    }
    return left === Infinity ? null : left;
  };

  // box
  for (const el of document.querySelectorAll('a[href], button, label, summary, [role="button"], [role="tab"]')) {
    if (hidden(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || lineCount(el) > 1) continue;
    const box = el.getBoundingClientRect();
    const contentTop = box.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth);
    const contentBottom = box.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth);
    let top = Infinity;
    let bottom = -Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const rects =
        n instanceof Element
          ? n.tagName === 'svg' && !hidden(n)
            ? [n.getBoundingClientRect()]
            : []
          : n.textContent?.trim() && n.parentElement && !hidden(n.parentElement)
            ? textRects(n)
            : [];
      for (const r of rects) {
        top = Math.min(top, r.top);
        bottom = Math.max(bottom, r.bottom);
      }
    }
    if (top === Infinity) continue;
    const skew = top - contentTop - (contentBottom - bottom);
    if (Math.abs(skew) > TOL && contentBottom - contentTop > bottom - top + TOL) {
      findings.push({ kind: 'box', detail: `${name(el)} off-centre by ${skew.toFixed(1)}px` });
    }
  }

  // row
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (!cs.display.includes('flex') || !cs.flexDirection.startsWith('row') || cs.alignItems !== 'center') continue;
    // The sound level bars sit on the speaker's baseline on purpose (an equaliser at rest)
    if (hidden(el) || el.classList.contains('sound-toggle')) continue;
    const kids = [...el.children].filter((c) => {
      const position = getComputedStyle(c).position;
      return !hidden(c) && position !== 'absolute' && position !== 'fixed';
    });
    if (kids.length < 2) continue;
    const rows: { bottom: number; items: Element[] }[] = [];
    for (const { c, r } of kids.map((c) => ({ c, r: c.getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top)) {
      const row = rows.find((g) => r.top < g.bottom - 2);
      if (row) {
        row.items.push(c);
        row.bottom = Math.max(row.bottom, r.bottom);
      } else rows.push({ bottom: r.bottom, items: [c] });
    }
    for (const row of rows) {
      const mids = row.items
        .filter((c) => lineCount(c) <= 1)
        .map((c) => ink(c))
        .filter((b): b is { top: number; bottom: number } => b !== null)
        .map((b) => (b.top + b.bottom) / 2);
      if (mids.length < 2) continue;
      const spread = Math.max(...mids) - Math.min(...mids);
      if (spread > TOL) findings.push({ kind: 'row', detail: `${name(el)} children off by ${spread.toFixed(1)}px` });
    }
  }

  // edge
  for (const parent of document.querySelectorAll('header, main, footer, header *, main *, footer *')) {
    if (hidden(parent) || parent.closest('[aria-hidden="true"], svg')) continue;
    const pcs = getComputedStyle(parent);
    if (pcs.display.includes('flex') && pcs.flexDirection.startsWith('row')) continue;
    if (pcs.display.includes('grid') && pcs.gridTemplateColumns.split(' ').length > 1) continue;
    const lefts = [...parent.children]
      .filter((c) => {
        const cs = getComputedStyle(c);
        return !hidden(c) && cs.position !== 'absolute' && cs.position !== 'fixed' && cs.textAlign !== 'center' && cs.textAlign !== 'right';
      })
      .map((c) => ({ c, left: visualLeft(c) }))
      .filter((x): x is { c: Element; left: number } => x.left !== null);
    for (let i = 1; i < lefts.length; i++) {
      const d = Math.abs(lefts[i].left - lefts[i - 1].left);
      if (d > 1.5 && d < 6) {
        findings.push({ kind: 'edge', detail: `${name(lefts[i - 1].c)} vs ${name(lefts[i].c)}: ${d.toFixed(1)}px` });
      }
    }
  }

  // card
  for (const card of document.querySelectorAll('.classic-card')) {
    if (hidden(card)) continue;
    const cr = card.getBoundingClientRect();
    const escaping = [...card.querySelectorAll('*')].find((el) => {
      if (hidden(el) || el.closest('[aria-hidden="true"]')) return false;
      const r = el.getBoundingClientRect();
      return r.right > cr.right + 0.5 || r.left < cr.left - 0.5;
    });
    if (escaping) findings.push({ kind: 'card', detail: `${name(escaping)} escapes ${name(card)}` });
  }

  return findings.map((f) => `${f.kind}: ${f.detail}`);
}

/**
 * Entrance fades and reveals start at opacity 0, which the audit skips. Wait
 * for the cover entrance to start, for every fade to be visible and for every
 * finite animation to end, so nothing is measured while still invisible.
 */
async function settle(page: Page) {
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-entrance="pending"]') &&
      [...document.querySelectorAll('.enter-fade, .reveal')].every((el) => getComputedStyle(el).opacity === '1') &&
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .every((a) => a.playState === 'finished' || a.playState === 'idle'),
  );
}

async function expectAligned(page: Page) {
  await settle(page);
  const toggles = page.locator('header :is(button, a).icon-tilt:visible');
  const heights = await toggles.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(1);
  expect(new Set(heights).size).toBe(1);
  expect(await page.evaluate(auditLayout)).toEqual([]);
}

async function openClassic(page: Page, goto = true) {
  if (goto) await page.goto('./');
  await page.getByRole('button', { name: /^(Ver sin 3D|View without 3D)$/ }).click();
  await expect(page.locator('#clasica-contacto-title')).toBeVisible();
  // Walk the scroller once with instant jumps so smooth scroll never swallows
  // programmatic steps and IntersectionObserver marks every .reveal block
  await page.evaluate(async () => {
    const scroller = document.querySelector<HTMLElement>('.classic');
    if (!scroller) return;
    const step = Math.max(240, Math.floor(scroller.clientHeight * 0.6));
    const waitFrames = () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const previousBehavior = scroller.style.scrollBehavior;
    scroller.style.scrollBehavior = 'auto';
    try {
      for (let y = 0; y < scroller.scrollHeight; y += step) {
        scroller.scrollTo({ top: y, behavior: 'instant' });
        await waitFrames();
      }
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' });
      await waitFrames();
      scroller.scrollTo({ top: 0, behavior: 'instant' });
      await waitFrames();
    } finally {
      scroller.style.scrollBehavior = previousBehavior;
    }
  });
}

for (const width of [1440, 1024, 768, 390, 360]) {
  test.describe(`2D layout at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('cover: text, icons and controls line up', async ({ page }) => {
      await page.goto('./');
      await expect(page.getByRole('button', { name: 'Ver portafolio' })).toBeVisible();
      await expectAligned(page);
    });

    test('version without 3D: text, icons and controls line up', async ({ page }) => {
      await openClassic(page);
      await expectAligned(page);
    });
  });
}

test('the same holds in English and in the light theme', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('jc-portfolio-locale', 'en');
    localStorage.setItem('jc-portfolio-theme', 'light');
  });
  await page.goto('./');
  await expect(page.getByRole('button', { name: /View portfolio|Ver portafolio/ })).toBeVisible();
  await expectAligned(page);
  await openClassic(page, false);
  await expectAligned(page);
});

test('version without 3D settles and aligns with full motion enabled', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('jc-portfolio-motion', 'on');
  });
  await openClassic(page);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expectAligned(page);
});
