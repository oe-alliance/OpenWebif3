// Uses the AutoTimer page like a user does. The AutoTimers on the box must be as expected.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { answer, checkSteps, formValues, openPage, selectChoices, setMode } from './box.mjs';

const CONFIG = readFileSync(new URL('../docker/autotimer.xml', import.meta.url), 'utf8');
const CONFIG_WITH_TAG = CONFIG.replace(' </timer>', '  <tag>Crime</tag>\n </timer>'); // For the first AutoTimer.
const NAME = 'Browser test';
const EVENT = 'City Detectives'; // From the demo data.
const EVENT_CHANNEL = '1:0:19:104:DE01:DE00:C00000:0:0:0:'; // Series Plus HD
const BOUQUET = '1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.demo.tv" ORDER BY bouquet';
const FULL = 'Detectives & more'; // Uses nearly every option, see docker/autotimer.xml.

const loadConfig = (page, xml) => page.request.post('/autotimer/upload_xmlconfiguration', { form: { xml } });

// The AutoTimers on the box, as lines to get a readable difference.
const autoTimers = async (page) => (await (await page.request.get('/autotimer')).text()).split('\n').map((x) => x.trim()).filter(Boolean);
const autoTimer = async (page, name) => {
  const lines = await autoTimers(page);
  const start = lines.findIndex((x) => x.startsWith(`<timer name="${name}"`));
  return start < 0 ? null : lines.slice(start, lines.indexOf('</timer>', start));
};

const settings = async (page) => (await (await page.request.get('/autotimer/get')).text()).match(/config\.plugins\.autotimer\.\w+|(?<=<e2settingvalue>)[^<]*/g);

const entry = (page, mode, name) => page.locator(mode === 'modern' ? '#at__list .at__item' : '#atlist li').filter({ hasText: name });

async function openAutoTimers(page, mode) {
  if (mode === 'modern') await page.evaluate(() => { window.location.hash = '/at'; }); // Like the menu, the links on the page need it.
  else await openPage(page, 'ajax/at');
  await entry(page, mode, 'Switched off').waitFor();
  if (mode === 'classic') await page.waitForFunction(() => document.querySelector('#bouquets').options.length > 1); // Loaded after the list.
  await page.waitForTimeout(1000);
}

async function openEntry(page, mode, name) {
  if (mode === 'modern') await entry(page, mode, name).locator('a[href*="/at/edit"]').click();
  else await entry(page, mode, name).click();
  await expect(page.locator(mode === 'modern' ? '[name="atedit"] [name="name"]' : '#ateditcontent #name')).toHaveValue(name);
  await page.waitForTimeout(500);
}

async function save(page, mode) {
  const saved = page.waitForResponse(/\/autotimer\/edit\?/);
  await page.locator(mode === 'modern' ? '[name="atedit"] [type="submit"]' : '#atbutton3').click();
  expect(await (await saved).text()).toContain('<e2state>True</e2state>');
  await entry(page, mode, 'Switched off').waitFor();
}

const form = (mode) => (mode === 'modern' ? 'form[name="atedit"]' : '#ateditcontent form');

const STEPS = {
  async list(page, mode) {
    await openAutoTimers(page, mode);
    const texts = await entry(page, mode, '').allInnerTexts();
    expect(texts).toHaveLength(3);
    return texts.map((x) => x.replace(/\s+/g, ' ').trim());
  },

  async 'show all options'(page, mode) {
    await openAutoTimers(page, mode);
    await openEntry(page, mode, FULL);
    return { values: await formValues(page, form(mode)), choices: await selectChoices(page, form(mode)) };
  },

  // Nothing may get lost if an AutoTimer is opened and saved.
  async 'save without changes'(page, mode) {
    await openAutoTimers(page, mode);
    await openEntry(page, mode, FULL);
    await save(page, mode);
    return autoTimers(page);
  },

  async add(page, mode) {
    await openAutoTimers(page, mode);
    if (mode === 'modern') {
      await page.locator('a[href="/#/at/new"]').click();
      await page.locator('[name="atedit"] [name="name"]').waitFor();
      await page.fill('[name="atedit"] [name="name"]', NAME);
      await page.fill('[name="atedit"] [name="match"]', 'Hospital Hearts');
      await page.selectOption('[name="atedit"] [name="searchType"]', 'exact', { force: true });
      await page.locator('label[for="_timespan"]').click();
      await page.fill('[name="timespanFrom"]', '19:00');
      await page.fill('[name="timespanTo"]', '23:00');
      const list = 'select[name="services"] + .ts-wrapper';
      await page.locator(`${list} .ts-control`).click();
      await page.keyboard.type('Sport One');
      await page.locator('.ts-dropdown .option', { hasText: 'Sport One HD' }).locator('visible=true').first().click();
      await page.keyboard.press('Escape');
      await page.locator('[name="addFilter"]').click();
      const filter = page.locator('.at__filter__line .filter-value--text input').last();
      await expect(async () => { // Tom Select can take back the focus just after a choice, then the text ends up in its input.
        await filter.fill('Final');
        await expect(filter).toHaveValue('Final', { timeout: 500 });
      }).toPass({ timeout: 5000 });
    } else {
      await page.locator('#atbutton0').click();
      await page.waitForTimeout(300);
      await page.fill('#ateditcontent #name', NAME);
      await page.fill('#ateditcontent #match', 'Hospital Hearts');
      await page.selectOption('#searchType', 'exact');
      await page.locator('#timeSpan').check();
      await page.fill('#from', '19:00');
      await page.fill('#to', '23:00');
      await page.keyboard.press('Escape');
      await page.locator('#Channels').check();
      await page.locator('#channels_chosen').click();
      await page.keyboard.type('Sport One');
      await page.locator('#channels_chosen .active-result', { hasText: 'Sport One HD' }).first().click();
      await page.locator('#Filter').check();
      await page.locator('#AddFilter').click();
      await page.locator('#filterlist .FI').last().fill('Final');
    }
    await save(page, mode);
    const added = await autoTimer(page, NAME);
    expect(added.join('\n')).toContain('Sport One HD');
    expect(added.join('\n')).toContain('from="19:00" to="23:00"');
    return added;
  },

  async delete(page, mode) {
    await openAutoTimers(page, mode);
    if (mode === 'modern') {
      await answer(page, () => entry(page, mode, 'History').locator('[name="delete"]').click());
    } else {
      await openEntry(page, mode, 'History');
      await answer(page, () => page.locator('#atbutton1').click());
    }
    await expect.poll(() => autoTimer(page, 'History')).toBeNull();
    return autoTimers(page);
  },

  async preview(page, mode) {
    await openAutoTimers(page, mode);
    await page.locator(mode === 'modern' ? '[name="previewAll"]' : '#atbutton5').click();
    const rows = page.locator(mode === 'modern' ? '#at-preview__list tr' : '#simtb tr');
    await rows.filter({ hasText: 'History of Flight' }).first().waitFor();
    const texts = await rows.allInnerTexts();
    return texts;
  },

  async settings(page, mode) {
    await openAutoTimers(page, mode);
    const before = await settings(page);
    await page.locator(mode === 'modern' ? '[name="settings"]' : '#atbutton8').click();
    await page.locator('#ats_interval').waitFor();
    await expect(page.locator('#ats_interval')).not.toHaveValue('');
    await page.waitForTimeout(700);
    const shown = await formValues(page, '#atsettingdlgcont');
    await page.fill('#ats_interval', '55');
    const saved = page.waitForResponse(/\/autotimer\/set/);
    if (mode === 'modern') await page.locator('[name="saveSettings"]').click();
    else await page.locator('.ui-dialog-buttonpane button', { hasText: 'Save' }).locator('visible=true').click();
    expect(await (await saved).text()).toMatch(/<e2state>true/i);
    const after = await settings(page);
    await page.request.get('/autotimer/set?interval=240');
    expect(after).toContain('55');
    return { before, shown, after };
  },
};

const MODERN_STEPS = {
  // The link in the EPG must open the form with the values of the event.
  async 'add from EPG'(page, mode) {
    await openPage(page, `ajax/channels?id=${encodeURIComponent(BOUQUET)}&stype=tv`);
    await page.locator(`[onclick^="open_epg_dialog('${EVENT_CHANNEL}'"]`).first().click();
    await page.locator(`#EPGModal.show [onclick*="name=${encodeURIComponent(EVENT)}&"]`).locator('visible=true').first().click();
    await page.locator('#EPGModal').waitFor({ state: 'hidden' });
    await expect(page.locator('[name="atedit"] [name="name"]')).toHaveValue(EVENT);
    await page.waitForTimeout(500);
    const values = await formValues(page, form(mode));
    await save(page, mode);
    return { values, added: await autoTimer(page, EVENT) };
  },

  async rename(page, mode) {
    await openAutoTimers(page, mode);
    await answer(page, () => entry(page, mode, 'History').locator('[name="rename"]').click(), NAME);
    await entry(page, mode, NAME).waitFor();
    return autoTimers(page);
  },

  async 'switch on and off'(page, mode) {
    await openAutoTimers(page, mode);
    await entry(page, mode, 'Switched off').locator('[name="toggle"]').click();
    await expect.poll(async () => (await autoTimer(page, 'Switched off'))[0]).toContain('enabled="yes"');
    return autoTimers(page);
  },
};

const MORE_STEPS = {
  classic: {
    async 'keep tags'(page, mode) {
      await openAutoTimers(page, mode);
      const before = await autoTimers(page);
      expect(before).toContain('<e2tag>Crime</e2tag>');
      await openEntry(page, mode, FULL);
      await save(page, mode);
      expect(await autoTimers(page)).toEqual(before);
      return 'kept';
    },
  },
  modern: {
    // The form is used again and must not keep values of the first AutoTimer.
    async 'show another one'(page, mode) {
      await openAutoTimers(page, mode);
      await openEntry(page, mode, FULL);
      await page.locator('[name="atedit"] [name="cancel"]').click();
      await page.locator('.swal2-popup').waitFor();
      await page.locator('.swal2-cancel').click();
      await openEntry(page, mode, 'History');
      const values = await formValues(page, form(mode));
      const labels = await page.evaluate(() => Object.fromEntries(['searchType', 'searchCase', 'afterevent', 'counterFormat', 'avoidDuplicateDescription']
        .map((x) => [x, document.querySelector(`[name="atedit"] [name="${x}"]`)])
        .map(([x, select]) => [x, [...select.options].map((option) => `${x}: ${option.value} | shows: ${option.text.trim()}`)])));
      for (const [name, value] of Object.entries({ searchType: 'partial', searchCase: 'insensitive', afterevent: '', counterFormat: '', avoidDuplicateDescription: '0' })) {
        expect.soft(values).toContain(labels[name].find((x) => x.startsWith(`${name}: ${value} |`)));
      }
      return values;
    },
  },
};

for (const mode of ['classic', 'modern']) {
  test.describe(`autotimer ${mode}`, () => {
    test.beforeAll(({ request }) => setMode(request, mode));

    for (const [name, step] of Object.entries({ ...STEPS, ...(mode === 'modern' ? MODERN_STEPS : {}), ...MORE_STEPS[mode] })) {
      test(name, async ({ browser, contextOptions, viewport, locale, timezoneId }) => {
        await checkSteps(browser, { ...contextOptions, viewport, locale, timezoneId }, `autotimer ${mode} ${name}`, async (page) => {
          await loadConfig(page, CONFIG_WITH_TAG);
          try {
            return await step(page, mode);
          } finally {
            await loadConfig(page, CONFIG);
          }
        });
      });
    }
  });
}
