// Uses the EPGRefresh page like a user does. The settings on the box must be as expected.
import { expect, test } from '@playwright/test';
import { checkSteps, formValues, openPage, setMode } from './box.mjs';

const BOUQUET = '1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.demo.tv" ORDER BY bouquet';
const service = (sid) => `1:0:19:${sid}:DE01:DE00:C00000:0:0:0:`;
const DEFAULTS = 'enabled=&enablemessage=true&begin=1797370200&end=1797316200&delay_standby=10&afterevent=&force=&wakeup=&adapter=main&inherit_autotimer=&parse_autotimer=never&interval_seconds=120';

// Same services as in docker/epgrefresh.xml.
async function resetBox(page) {
  await page.request.get(`/epgrefresh/set?${DEFAULTS}`);
  await page.request.get(`/epgrefresh/add?multi=1&${[service('101'), service('103'), BOUQUET].map((x) => `sref=${encodeURIComponent(x)}`).join('&')}`);
}

async function boxState(page) {
  const values = async (url, pattern) => (await (await page.request.get(url)).text()).match(pattern);
  return {
    settings: await values('/epgrefresh/get', /config\.plugins\.epgrefresh\.\w+|(?<=<e2settingvalue>)[^<]*/g),
    services: (await values('/epgrefresh', /(?<=<e2servicename>)[^<]*/g)).sort(), // Tom Select adds new ones at the end.
  };
}

async function openEpgRefresh(page) {
  const loaded = page.waitForResponse(/\/epgrefresh\/get/);
  await openPage(page, 'ajax/epgr');
  await loaded;
  await page.waitForTimeout(1000);
}

async function save(page) {
  const saved = page.waitForResponse(/\/epgrefresh\/set/);
  await page.locator('#epgrbutton1').click();
  expect(await (await saved).text()).toContain('<e2state>true</e2state>');
  await page.waitForTimeout(1000); // The channels are saved with a second request.
}

const STEPS = {
  async 'show all options'(page) {
    await openEpgRefresh(page);
    const shown = await formValues(page, '#epgrefreshcontent, #info');
    expect(JSON.stringify(shown)).toContain('Movie Max HD');
    return { shown, box: await boxState(page) };
  },

  async 'save without changes'(page) {
    await openEpgRefresh(page);
    await save(page);
    return boxState(page);
  },

  async 'change settings and channels'(page, mode) {
    await openEpgRefresh(page);
    await page.fill('#er_delay_standby', '25');
    await page.fill('#er_interval', '45');
    await page.evaluate(() => { for (const id of ['er_force', 'er_wakeup']) document.getElementById(id).click(); });
    if (mode === 'classic') {
      await page.locator('#channels_chosen').click();
      await page.keyboard.type('Sport One');
      await page.locator('#channels_chosen .active-result', { hasText: 'Sport One HD' }).first().click();
    } else {
      await page.locator('#channels + .ts-wrapper .ts-control input').click(); // Not on one of the channels.
      await page.keyboard.type('Sport One');
      await page.locator('.ts-dropdown .option', { hasText: 'Sport One HD' }).first().click();
    }
    await page.keyboard.press('Escape');
    await save(page);
    const box = await boxState(page);
    expect(box.services).toContain('Sport One HD');
    return box;
  },

  // The demo data has only a few channels, but a select library may limit its list.
  async 'offer all channels'(page) {
    await page.route('**/api/getallservices*', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (!route.request().url().includes('radio')) {
        for (let i = 0; i < 100; i += 1) json.services[0].subservices.push({ servicename: `Extra ${i}`, servicereference: `1:0:19:${(4096 + i).toString(16)}:1:1:C00000:0:0:0:` });
      }
      await route.fulfill({ response, json });
    });
    await openEpgRefresh(page);
    const extra = await page.evaluate(() => {
      const select = document.querySelector('#channels');
      select.tomselect?.open();
      const list = select.tomselect?.dropdown ?? select;
      return [...list.querySelectorAll('.option, li a, option')].filter((x) => x.textContent.trim().startsWith('Extra')).length;
    });
    expect(extra).toBeGreaterThanOrEqual(100);
    return 'all';
  },

  // Only the request is checked, a real refresh would switch the channel.
  async 'start refresh'(page) {
    await openEpgRefresh(page);
    let requests = 0;
    await page.route('**/epgrefresh/refresh', (route) => {
      requests += 1;
      return route.fulfill({ contentType: 'application/xhtml+xml', body: '<e2simplexmlresult><e2state>True</e2state><e2statetext>started by the test</e2statetext></e2simplexmlresult>' });
    });
    await page.locator('#epgrbutton2').click();
    await page.getByText('started by the test').waitFor();
    return requests;
  },
};

for (const mode of ['classic', 'modern']) {
  test.describe(`epgrefresh ${mode}`, () => {
    test.beforeAll(({ request }) => setMode(request, mode));

    for (const [name, step] of Object.entries(STEPS)) {
      test(name, async ({ browser, contextOptions, viewport, locale, timezoneId }) => {
        await checkSteps(browser, { ...contextOptions, viewport, locale, timezoneId }, `epgrefresh ${mode} ${name}`, async (page) => {
          await resetBox(page);
          try {
            return await step(page, mode);
          } finally {
            await resetBox(page);
          }
        });
      });
    }
  });
}
