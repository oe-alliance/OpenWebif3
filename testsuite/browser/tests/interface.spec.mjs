// Web TV, remote control, packages and more. Requests that would change the box are answered by the test.
import { expect, test } from '@playwright/test';
import { BOX, openBox } from './box.mjs';

const REF = '1:0:19:1:1:1:C00000:0:0:0:';
const PACKAGES = [
  { name: 'demo-one', v: '1.0', d: 'First package', i: '1', u: '0' },
  { name: 'demo-two', v: '1.0', d: 'Second package', i: '1', u: '1.1' },
  { name: 'demo-three', v: '2.0', d: 'Something else', i: '0', u: '0' },
];

async function open(browser, info, url) {
  const { contextOptions, viewport, locale, timezoneId } = info.project.use;
  const box = await openBox(browser, { ...contextOptions, viewport, locale, timezoneId });
  box.page.setDefaultTimeout(10_000);
  if (url) await box.page.evaluate((x) => { lastcontenturl = null; load_maincontent(x); }, url);
  return box;
}

// Every request that starts with one of the urls gets the answer and is not sent to the box.
async function fake(page, answers) {
  const requests = [];
  for (const [url, body] of Object.entries(answers)) {
    await page.route((x) => (x.pathname + x.search).startsWith(url), (route) => {
      const { pathname, search } = new URL(route.request().url());
      requests.push(decodeURIComponent(pathname + search).replace(/[?&]_=\d+/, ''));
      return typeof body === 'string' ? route.fulfill({ contentType: 'text/html', body }) : route.fulfill({ json: body });
    });
  }
  return requests;
}

const jsErrors = (problems) => problems.filter((x) => x.startsWith('JS error'));

for (const mode of ['classic', 'modern']) {
  test.describe(`interface ${mode}`, () => {
    test.beforeAll(async ({ request }) => {
      await request.get(`${BOX}/api/setwebconfig?responsive_enabled=${mode === 'modern'}`);
    });

    test('jquery', async ({ browser }, info) => {
      const { context, page } = await open(browser, info);
      expect(await page.evaluate(() => typeof window.jQuery)).toBe(mode === 'modern' ? 'undefined' : 'function');
      await context.close();
    });

    test('web tv', async ({ browser }, info) => {
      const { context, page, problems } = await open(browser, info);
      const requests = await fake(page, {
        '/api/bouquets': { bouquets: [['bq1', 'First'], ['bq2', 'Second']] },
        '/api/servicelistplayable': { services: [{ servicereference: 'none', servicename: 'Off' }, { servicereference: REF, servicename: 'Channel' }] },
        '/api/serviceplayable': { service: { isplayable: false } },
        '/api/zap': { result: true },
        '/api/movielist': { directory: '/media/hdd/movie/', bookmarks: ['sub'], movies: [
          { filename: '/media/hdd/movie/b.ts', eventname: 'B', begintime: '1.1.', recordingtime: 1 },
          { filename: '/media/hdd/movie/a.ts', eventname: 'A', begintime: '2.1.', recordingtime: 2 }] },
      });
      await page.evaluate(() => { lastcontenturl = null; load_maincontent('ajax/webtv'); });
      await expect(page.locator('#streamchannels option')).toHaveText(['', 'Off', 'Channel']);
      const options = page.locator('#streamrecordings optgroup:last-child option');
      await expect(options).toHaveText([/^A/, /^B/]);

      const box = (id) => page.locator(mode === 'modern' ? `#${id} + .ts-wrapper` : `#${id}_chosen`);
      const choose = async (id, text) => {
        await box(id).click();
        await box(id).locator(mode === 'modern' ? '.option' : '.active-result').filter({ hasText: text }).click();
      };
      await expect(box('streamrecordings')).toBeHidden();
      await choose('streambouquets', 'Second');
      await expect.poll(() => requests.some((x) => x.startsWith('/api/servicelistplayable?sRef=bq2'))).toBe(true);
      await page.waitForTimeout(300);
      await box('streamchannels').click();
      await expect(box('streamchannels').locator(mode === 'modern' ? '.option' : '.active-result').filter({ hasText: /\w/ })).toHaveText(['Off', 'Channel']);
      await page.keyboard.press('Escape');
      await choose('streamchannels', 'Channel');
      await page.locator(mode === 'modern' ? '.swal2-confirm' : '.ui-dialog:visible .ui-dialog-buttonset button >> nth=0').click(); // No free tuner, zap?
      await expect.poll(() => requests.filter((x) => x.startsWith('/api/zap'))).toEqual([`/api/zap?sRef=${REF}&title=Channel`]);
      await expect.poll(() => page.locator('#hlsPlayer').getAttribute('src')).toContain(REF);

      await page.evaluate(() => document.getElementById('sbtn1').click());
      await expect(box('streamrecordings')).toBeVisible();
      await expect(box('streamchannels')).toBeHidden();
      await choose('streamrecordings', /^A/);
      await expect.poll(() => page.locator('#hlsPlayer').getAttribute('src')).toContain('/file?file=%2Fmedia%2Fhdd%2Fmovie%2Fa.ts');
      expect(jsErrors(problems)).toEqual([]);
      await context.close();
    });

    test('remote control', async ({ browser }, info) => {
      const { context, page, problems } = await open(browser, info, 'ajax/screenshot');
      const requests = await fake(page, { '/api/remotecontrol': { result: true } });
      await page.locator('#screenshotimage').waitFor({ state: 'attached' });
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.press('ArrowUp');
      await expect(page.locator('#keyoverlay')).toHaveText('▲');
      await page.keyboard.press('Shift+ArrowUp');
      await expect.poll(() => requests).toEqual(['/api/remotecontrol?command=103', '/api/remotecontrol?type=long&command=103']);
      expect(jsErrors(problems)).toEqual([]);
      await context.close();
    });

    test('power', async ({ browser }, info) => {
      const { context, page, problems } = await open(browser, info);
      const requests = await fake(page, { '/api/powerstate': { result: true } });
      await page.evaluate(() => handle_power_state_dialog(0)).catch((error) => { if (mode === 'modern') throw error; }); // Classic needs its dialog.
      if (mode === 'modern') await expect.poll(() => requests).toEqual(['/api/powerstate?newstate=0']);
      expect(jsErrors(problems)).toEqual([]);
      await context.close();
    });
  });
}

test.describe('interface modern', () => {
  test.beforeAll(async ({ request }) => {
    await request.get(`${BOX}/api/setwebconfig?responsive_enabled=true`);
  });

  test('packages', async ({ browser }, info) => {
    const { context, page, problems } = await open(browser, info);
    const requests = await fake(page, {
      '/ipkg?command=listall': PACKAGES,
      '/ipkg?command=tmp': { ipkfiles: [{ name: 'local.ipk' }] },
      '/ipkg?command=remove': '<html><body><br>Removing demo-one<br></body></html>',
    });
    await page.evaluate(() => { lastcontenturl = null; load_maincontent('ajax/settings'); });
    await page.locator('#settingselection').waitFor({ state: 'attached' });
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const select = document.getElementById('settingselection');
      if (![...select.options].some((x) => x.value === 'packagemenu')) select.add(new Option('Packages', 'packagemenu'));
      select.value = 'packagemenu';
      select.dispatchEvent(new Event('change'));
    });
    await expect(page.locator('#tmpfiles li')).toContainText('/tmp/local.ipk');
    const list = page.locator('#packagelist li');
    await page.locator('#pkgbtn1').click();
    await expect(list).toHaveText([/demo-two \(1\.0 -> 1\.1\)/]);
    await page.locator('#pkgbtn2').click();
    await expect(list).toHaveCount(2);
    await page.locator('#pkgbtn3').click();
    await expect(list).toHaveCount(3);
    await page.locator('#searchpk').fill('PACKAGE');
    await expect(list).toHaveCount(2);
    await list.filter({ hasText: 'demo-one' }).click();
    await page.locator('.swal2-confirm').click();
    await expect(page.locator('#resulttext pre')).toHaveText('Removing demo-one');
    expect(requests).toContain('/ipkg?command=remove&package=demo-one');
    expect(jsErrors(problems)).toEqual([]);
    await context.close();
  });

  test('running timer', async ({ browser }, info) => {
    const { context, page, problems } = await open(browser, info);
    const { timers } = await (await page.request.get('/api/timerlist')).json();
    await fake(page, { '/api/timerlist': { result: true, timers: timers.map((x) => ({ ...x, state: 2 })) } });
    await page.evaluate(() => { lastcontenturl = null; load_maincontent('ajax/timers'); });
    await page.locator('[data-bs-target="#TimerModal"]').filter({ hasText: 'edit' }).first().click();
    await expect(page.locator('#timerEditTitle')).toContainText(timers[0].name);
    await expect(page.locator('#bouquet_select')).toBeDisabled();
    await expect(page.locator('#timerbegin')).toHaveJSProperty('readOnly', true);
    const texts = await page.evaluate(() => {
      const { tomselect } = document.getElementById('bouquet_select');
      return tomselect.search('').items.map((x) => parseInt(tomselect.options[x.id].text)).filter(Boolean);
    });
    expect(texts).toEqual(texts.map((x, index) => index + 1));
    await page.evaluate(() => addTimer());
    await expect(page.locator('#bouquet_select')).toBeEnabled();
    expect(jsErrors(problems)).toEqual([]);
    await context.close();
  });

  test('bouquet editor lists', async ({ browser }, info) => {
    const { context, page, problems } = await open(browser, info, 'ajax/bqe');
    const requests = await fake(page, { '/bouqueteditor/api/moveservice': { Result: [true, 'Moved'] } });
    const entry = (list, name) => page.locator(`#${list} li`).filter({ hasText: name }).first();
    await entry('bqs', 'Doku World HD').waitFor();
    await page.waitForTimeout(1500);

    const selected = page.locator('#bqs .ui-selected');
    await entry('bqs', 'News 24 HD').getByText('News 24 HD').click();
    await expect(selected).toHaveCount(1);
    await entry('bqs', 'Series Plus HD').getByText('Series Plus HD').click({ modifiers: ['Shift'] });
    await expect(selected).toHaveCount(4);
    await entry('bqs', 'Sport One HD').getByText('Sport One HD').click({ modifiers: ['ControlOrMeta'] });
    await expect(selected).toHaveCount(3);
    await entry('bqs', 'Sport One HD').getByText('Sport One HD').hover(); // With the mouse over two entries.
    await page.mouse.down();
    await entry('bqs', 'Movie Max HD').getByText('Movie Max HD').hover();
    await page.mouse.up();
    await expect(selected).toHaveText([/Sport One HD/, /Movie Max HD/]);

    const ref = await entry('bqs', 'News 24 HD').getAttribute('data-sref');
    const target = await entry('bqs', 'Movie Max HD').boundingBox();
    await entry('bqs', 'News 24 HD').locator('.handle').hover();
    await page.mouse.down();
    await page.mouse.move(target.x + 10, target.y + target.height / 2, { steps: 10 });
    await page.mouse.move(target.x + 10, target.y + target.height - 2, { steps: 5 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0]).toContain(`sRef=${ref}`);
    expect(requests[0]).toMatch(/position=2\b/);
    expect(jsErrors(problems)).toEqual([]);
    await context.close();
  });

  test('multi epg', async ({ browser }, info) => {
    const { context, page, problems } = await open(browser, info, 'ajax/myepg');
    const tab = (value) => page.locator(`.plusclick[data-day="${value}"]`);
    try {
      await tab(102).click();
      await page.locator('#tblinner .eventlist').first().waitFor();
      await tab(203).click();
      await expect.poll(() => page.locator('#tblinner').evaluate((x) => x.scrollLeft)).toBeGreaterThan(0);
      await tab(2).click();
      await expect(page.locator('.navtab-active[data-day="2"]')).toBeVisible();
      await page.locator('.bq').last().click();
      await expect(page.locator('.bq.navtab-active')).toHaveText(await page.locator('.bq').last().textContent());
    } finally {
      await page.request.get('/api/setwebconfig?mepgmode=1');
    }
    expect(jsErrors(problems)).toEqual([]);
    await context.close();
  });
});
