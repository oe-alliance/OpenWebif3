// Helpers to open the box in the browser.
import { expect } from '@playwright/test';

export const BOX = process.env.BOX_URL ?? 'http://127.0.0.1:8101';
const NOW = Date.parse('2026-12-15T20:15:33+01:00'); // Not a full minute, some code depends on it.

// Not page.clock: it swallows JS errors that happen in setTimeout and setInterval.
// The clock keeps running, animations never end without it.
function shiftDate(start) {
  const RealDate = Date;
  const shift = start - RealDate.now();
  const now = () => RealDate.now() + shift;
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [now()], newTarget),
    apply: () => new RealDate(now()).toString(),
    get: (target, key) => (key === 'now' ? now : Reflect.get(target, key)),
  });
}

export async function setMode(request, mode) {
  const response = await request.get(`${BOX}/api/setwebconfig?responsive_enabled=${mode === 'modern'}`);
  expect((await response.json()).result, `Switch to ${mode}`).toBe(true);
}

// Answers the next question of the page, with "text" if it asks for one.
// Browser dialogs in classic, SweetAlert2 in modern. "action" is what makes the page ask.
export async function answer(page, action, text) {
  const onDialog = (dialog) => dialog.accept(text);
  page.on('dialog', onDialog);
  await action();
  if (await page.evaluate(() => typeof swal === 'function')) {
    await page.locator('.sweet-alert.visible').waitFor();
    await page.waitForTimeout(700); // Clicks are ignored while it opens.
    if (text !== undefined) await page.locator('.sweet-alert input').fill(text);
    await page.locator('.sweet-alert .confirm').click();
    await page.locator('.sweet-overlay').waitFor({ state: 'hidden' });
  } else if (await page.evaluate(() => typeof AdminBSB === 'object')) {
    await page.locator('.swal2-popup').waitFor();
    if (text !== undefined) await page.locator('.swal2-input').fill(text);
    await page.locator('.swal2-confirm').click();
  }
  page.off('dialog', onDialog);
}

// Runs the steps and compares what they return with the file in tests/expected.
export async function checkSteps(browser, options, name, steps) {
  const { context, page, problems } = await openBox(browser, options);
  page.setDefaultTimeout(10_000);
  try {
    const result = await steps(page);
    expect(problems).toEqual([]);
    expect(`${JSON.stringify(result, null, 2)}\n`).toMatchSnapshot(`${name.replace(/\W+/g, '-')}.json`);
  } finally {
    await context.close();
  }
}

export async function openBox(browser, contextOptions) {
  const context = await browser.newContext({ ...contextOptions, baseURL: BOX });
  const page = await context.newPage();
  const problems = [];
  const report = (text) => problems.push(text.replaceAll(BOX, ''));
  page.on('pageerror', (error) => report(`JS error: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() >= 400) report(`HTTP ${response.status()}: ${response.url()}`);
  });
  await page.addInitScript(shiftDate, NOW);
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#content_container')?.children.length > 0);
  return { context, page, problems };
}

export const openPage = (page, url) => page.evaluate((target) => { lastcontenturl = null; load_maincontent(target); }, url);

// The values of all fields, and what a select shows. The libraries keep their own copy of a select,
// so it can show something else than what is saved.
export const formValues = (page, selector) => page.evaluate((root) => {
  const texts = (nodes) => [...nodes].map((x) => (x.firstChild?.nodeType === Node.TEXT_NODE ? x.firstChild.data : x.textContent).trim()).filter(Boolean).sort().join(', ');
  const shown = (field) => {
    if ([...field.selectedOptions].every((x) => x.disabled)) return ''; // Only a placeholder.
    if (field.tomselect) return texts(field.tomselect.control.querySelectorAll('.item'));
    const chosen = document.getElementById(`${field.id}_chosen`);
    if (chosen && field.id) return texts(chosen.querySelectorAll('.search-choice span, .chosen-single span'));
    return texts(field.selectedOptions);
  };
  const result = [];
  for (const field of document.querySelector(root).querySelectorAll('input, select')) {
    if (!field.id && !field.name) continue; // Search fields of the select libraries.
    if (/-ts-control$|^tomselect-/.test(field.id) && field.localName === 'input') continue;
    const name = field.name || field.id;
    if (field.localName === 'select') result.push(`${name}: ${[...field.selectedOptions].map((x) => x.value).sort().join(', ')} | shows: ${shown(field)}`);
    else result.push(`${name}: ${['checkbox', 'radio'].includes(field.type) ? field.checked : field.value}${field.disabled ? ' (disabled)' : ''}`);
  }
  return result;
}, selector);

// What the user can choose in each select, in the order of the list. The libraries may leave out options.
export const selectChoices = (page, selector) => page.evaluate((root) => [...document.querySelector(root).querySelectorAll('select')]
  .map((x) => {
    const options = x.tomselect ? Object.values(x.tomselect.options).sort((a, b) => a.$order - b.$order) : [...x.options];
    const names = options.filter((option) => !option.disabled).map((option) => option.text.trim());
    return `${x.name || x.id}: ${[...new Set(names)].join(', ')}`;
  }), selector);
