// The new interface in /ui/. Its data is compared with the API.
import { expect, test } from '@playwright/test';
import { BOX } from './box.mjs';

const DEMO = '1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.demo.tv" ORDER BY bouquet';

test.use({ baseURL: BOX });

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('response', (response) => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
  await page.goto('/ui/');
  await page.getByRole('button', { name: 'Demo TV' }).click();
  await page.locator('.channel').first().waitFor();
});
test.afterEach(() => expect(errors).toEqual([]));

const channel = (page, name) => page.locator('.channel').filter({ has: page.getByText(name, { exact: true }) });

test('ui shows all channels with their events', async ({ page }) => {
  const { services } = await (await page.request.get('/api/getservices', { params: { sRef: DEMO } })).json();
  const { events } = await (await page.request.get('/api/epgnow', { params: { bRef: DEMO } })).json();
  await expect(page.locator('.channel .name, .marker')).toHaveText(services.map((x) => x.servicename));
  for (const event of events.slice(0, 5)) {
    await expect(channel(page, event.sname).locator('.event')).toContainText(event.title);
  }
  await channel(page, events[0].sname).click();
  await expect(page.locator('#details .description').first()).toHaveText(`${events[0].shortdesc}\n\n${events[0].longdesc}`);
  await expect(page.locator('.channel .logo img').first()).toHaveJSProperty('complete', true);
});

test('ui search', async ({ page }) => {
  await page.locator('#search').fill('sport');
  await expect(channel(page, 'Sport One HD')).toBeVisible();
  await expect(channel(page, 'News 24 HD')).toHaveCount(0);
});

test('ui details and zap', async ({ page }) => {
  const current = async () => (await (await page.request.get('/api/statusinfo')).json()).currservice_station;
  // The box switches, but the infobar of enigma2 fails with the simulated services, so the answer is 500.
  await page.route('**/api/zap?*', async (route) => {
    await route.fetch();
    await route.fulfill({ json: { result: true, message: '' } });
  });
  const before = await current();
  const name = before === 'Sport One HD' ? 'News 24 HD' : 'Sport One HD';
  try {
    await channel(page, name).click();
    await expect(page.locator('#details h2')).toHaveText(name);
    await expect(page.locator('#details article')).toHaveCount(2);
    await page.locator('#details .primary').click();
    await expect(page.locator('#onair')).toHaveText(name);
    await expect(page.locator('.channel.onair .name')).toHaveText(name);
    expect(await current()).toBe(name);
  } finally {
    await channel(page, before).click();
    await page.locator('#details .primary').click();
    await expect.poll(current).toBe(before);
  }
});

test('ui light and dark', async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  for (const [theme, colour] of [['dark', 'rgb(16, 19, 23)'], ['light', 'rgb(244, 245, 247)']]) {
    await page.locator(`[data-theme-choice=${theme}]`).click();
    expect(await background()).toBe(colour);
    await page.reload();
    expect(await background()).toBe(colour);
  }
});

test('ui on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await channel(page, 'News 24 HD').click();
  await expect(page.locator('#details .primary')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
