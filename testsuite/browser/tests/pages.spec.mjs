// Opens every page in classic and modern, on a desktop and a phone.
import { expect, test } from '@playwright/test';
import { BOX, openBox, setMode } from './box.mjs';

const BOUQUET = encodeURIComponent('1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.demo.tv" ORDER BY bouquet');
const CHANNEL = encodeURIComponent('1:0:19:101:DE01:DE00:C00000:0:0:0:');

// "shows" is demo data that must be visible.
// "host" is the page with the tab the content belongs to, for each interface.
const PAGES = [
  { name: 'tv', url: 'ajax/tv', shows: 'Demo TV' },
  { name: 'channels', url: `ajax/channels?id=${BOUQUET}&stype=tv`, shows: 'News 24 HD' },
  { name: 'multiepg', url: 'ajax/multiepg?epgmode=tv', shows: 'News 24 HD', host: { classic: 'ajax/tv', modern: 'ajax/myepg?epgmode=tv' } },
  { name: 'epgchannel', url: `ajax/epgpop?sref=${CHANNEL}`, shows: 'News', modes: ['classic'] },
  { name: 'epgsearch', url: 'ajax/epgdialog?sstr=City%20Detectives&bouquetsonly=1', shows: 'City Detectives' },
  { name: 'event', url: `ajax/event?sref=${CHANNEL}&idev=100`, shows: 'demo EPG data' },
  { name: 'radio', url: 'ajax/radio', shows: 'Demo Radio' },
  { name: 'bouqueteditor', url: 'ajax/bqe', shows: 'Demo TV' },
  { name: 'current', url: 'ajax/current', shows: 'News 24 HD' },
  { name: 'about', url: 'ajax/about', shows: 'OpenWebif' },
  { name: 'timers', url: 'ajax/timers', shows: 'The Last Lighthouse' },
  { name: 'movies', url: 'ajax/movies', shows: 'History of Flight' },
  { name: 'autotimer', url: 'ajax/at', shows: 'Switched off' },
  { name: 'epgrefresh', url: 'ajax/epgr', shows: 'EPG' },
  { name: 'settings', url: 'ajax/settings', shows: 'Einstellungen' },
];

for (const mode of ['classic', 'modern']) {
  test.describe(mode, () => {
    test.beforeAll(({ request }) => setMode(request, mode));

    test('menu', async ({ browser, contextOptions, viewport, locale, timezoneId }) => {
      const { context, page, problems } = await openBox(browser, { ...contextOptions, viewport, locale, timezoneId });
      try {
        await expect(page.locator(mode === 'modern' ? '#osd__current-service' : '#osd')).toContainText('News 24 HD'); // The first status.
        // Everything that can be used outside of the content, without the parts a library adds.
        const items = await page.evaluate(() => [...document.querySelectorAll('a, button, input, select')]
          .filter((x) => !x.closest('#content_container, #editTimerForm, .ui-dialog-titlebar'))
          .filter((x) => x.localName === 'select' || !x.closest('.ts-wrapper, .chosen-container'))
          .map((x) => [x.localName, x.id, x.name, x.type, x.options || x.closest('#osd, [id^="osd__"]') ? '' : x.textContent, ...['href', 'onclick', 'title', 'accesskey', 'data-bs-toggle', 'data-bs-target', 'data-bs-dismiss'].map((key) => (key === 'href' && x.closest('#osd, [id^="osd__"]') ? '' : x.getAttribute(key)))] // The current event changes.
            .map((value) => (value ?? '').replace(/\s+/g, ' ').trim()).join(' | ')));
        expect(items.length).toBeGreaterThan(20);
        expect(`${items.join('\n')}\n`).toMatchSnapshot(`menu-${mode}.txt`);
        expect(problems).toEqual([]);
      } finally {
        await context.close();
      }
    });

    for (const { name, url, shows, host, modes } of PAGES) {
      if (modes && !modes.includes(mode)) continue;
      test(name, async ({ browser, contextOptions, viewport, locale, timezoneId }, testInfo) => {
        const { context, page, problems } = await openBox(browser, { ...contextOptions, viewport, locale, timezoneId });
        try {
          if (host) {
            await page.evaluate((target) => { lastcontenturl = null; load_maincontent(target); }, host[mode]);
            await page.waitForFunction(() => document.querySelector('#tvcontent')?.children.length > 0);
            await page.waitForTimeout(1500); // The page loads its first tab later and would replace ours.
          }
          const loaded = page.waitForResponse((response) => response.url() === new URL(url, BOX).href);
          await page.evaluate(([target, isTab]) => {
            lastcontenturl = null; // Load it again, even if it is the current page.
            if (isTab && window.$) $('#tvcontent').load(target);
            else if (isTab) load_tvcontent(target);
            else load_maincontent(target);
          }, [url, Boolean(host)]);
          expect((await loaded).status()).toBe(200);
          const content = page.locator('#content_container').first();
          await expect(content).toContainText(shows, { useInnerText: true });
          await page.waitForTimeout(3000); // The status is polled all the time, so the network never gets idle.
          await testInfo.attach('desktop', { body: await content.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
          await page.setViewportSize({ width: 390, height: 844 });
          await page.waitForTimeout(700);
          await testInfo.attach('mobile', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
          expect([...new Set(problems)]).toEqual([]);
        } finally {
          await context.close();
        }
      });
    }
  });
}
