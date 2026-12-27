// Uses the timer dialog like a user does. The timer on the box must be as expected.
import { expect, test } from '@playwright/test';
import { answer, checkSteps, setMode } from './box.mjs';

const NAME = 'Browser test';
const at = (time) => Date.parse(`2026-12-20T${time}:00+01:00`);

async function timers(page) {
  const { timers: list } = await (await page.request.get('/api/timerlist')).json();
  // Without the time of the log entries, it is a bit different every time.
  return list.filter((x) => x.name.startsWith(NAME))
    .map((x) => ({ ...x, logentries: x.logentries.map(([, ...entry]) => entry) }));
}

async function removeTestTimers(page) {
  for (const { serviceref, begin, end } of await timers(page)) {
    await page.request.get('/api/timerdelete', { params: { sRef: serviceref, begin, end } });
  }
}

async function openTimers(page) {
  await page.evaluate(() => { lastcontenturl = null; load_maincontent('ajax/timers'); });
  await page.locator('#content_container').getByText('The Last Lighthouse').first().waitFor();
  await page.waitForTimeout(1500); // The dialog is loaded after the page.
}

async function openNewTimer(page, mode) {
  if (mode === 'modern') await page.locator('a:has(+ #timerbuttons)').click();
  await page.locator('#timerbutton0:visible').click();
  await page.locator('#timername:visible').waitFor();
  await page.waitForFunction(() => document.querySelector('#bouquet_select').options.length > 5);
  await page.waitForTimeout(500);
}

// The channel is chosen with the mouse and the keyboard, so the select library itself is tested, too.
async function chooseChannel(page, name) {
  const library = await page.evaluate(() => (document.querySelector('#bouquet_select').tomselect ? 'tomselect' : 'chosen'));
  if (library === 'tomselect') {
    await page.locator('#bouquet_select + .ts-wrapper .ts-control').click();
    await page.keyboard.type(name);
    await page.locator('.ts-dropdown .option', { hasText: name }).first().click();
  } else {
    await page.locator('#bouquet_select_chosen').click();
    await page.keyboard.type(name);
    await page.locator('#bouquet_select_chosen .active-result', { hasText: name }).first().click();
  }
}

async function setDate(page, id, time) {
  await page.evaluate(([selector, value]) => {
    const element = document.querySelector(selector);
    if (element.type === 'datetime-local') {
      element.valueAsNumber = value - new Date(value).getTimezoneOffset() * 60000;
      element.dispatchEvent(new Event('change'));
    }
    else $(element).datetimepicker('setDate', new Date(value));
  }, [id, time]);
}

const row = (page, begin) => page.locator(`#content_container [id^="${begin}-"]`);

const toggle = (page, id) => page.evaluate((x) => document.getElementById(x).click(), id); // Styled, the real checkbox is hidden.

async function clickSave(page, mode) {
  if (mode === 'modern') await page.locator('#TimerModal button[onclick*="btn_saveTimer"]').click();
  else await page.locator('.ui-dialog-buttonpane button', { hasText: await page.evaluate(() => tstr_save) }).locator('visible=true').click();
}

async function save(page, mode) {
  await clickSave(page, mode);
  await page.locator('#timername').waitFor({ state: 'hidden' });
}

// The dates are read from the widgets, their text may look different.
const dialogValues = (page) => page.evaluate(() => Object.fromEntries(
  ['timername', 'description', 'bouquet_select', 'timerbegin', 'timerend', 'dirname', 'afterevent', 'enabled', 'justplay', 'always_zap',
    'day0', 'day1', 'day2', 'day3', 'day4', 'day5', 'day6'].map((id) => {
    const element = document.getElementById(id);
    if (['timerbegin', 'timerend'].includes(id)) return [id, (element.type === 'datetime-local' ? new Date(element.value) : $(element).datetimepicker('getDate')).getTime()];
    return [id, element.type === 'checkbox' ? element.checked : element.value];
  })));

const STEPS = {
  async add(page, mode) {
    await openTimers(page);
    await openNewTimer(page, mode);
    await page.fill('#timername', NAME);
    await page.fill('#description', 'Created by the test');
    await chooseChannel(page, 'Sport One HD');
    await setDate(page, '#timerend', at('22:45')); // First the end, a start after the end is refused.
    await setDate(page, '#timerbegin', at('21:30'));
    await toggle(page, 'day2');
    await save(page, mode);
    const [timer] = await timers(page);
    expect(timer).toMatchObject({ name: NAME, description: 'Created by the test', servicename: 'Sport One HD', repeated: 4 });
    return timer;
  },

  // The suggested times are kept, like a user does who starts a recording now.
  // Compares the request, the box refuses this timer because of the demo timers.
  async addNow(page, mode) {
    await openTimers(page);
    await openNewTimer(page, mode);
    await page.fill('#timername', NAME);
    await chooseChannel(page, 'Sport One HD');
    const request = page.waitForRequest(/\/api\/timeradd\?/);
    await clickSave(page, mode);
    const sent = Object.fromEntries(new URL((await request).url()).searchParams);
    delete sent._; // Only there to avoid caching.
    expect(sent).toMatchObject({ name: NAME, sRef: '1:0:19:102:DE01:DE00:C00000:0:0:0:' });
    return sent;
  },

  async edit(page, mode) {
    await page.request.get('/api/timeradd', { params: { sRef: '1:0:19:103:DE01:DE00:C00000:0:0:0:', begin: at('10:00') / 1000, end: at('11:00') / 1000, name: NAME, description: 'Before', afterevent: 1, repeated: 0, disabled: 0, justplay: 0 } });
    await openTimers(page);
    await row(page, at('10:00') / 1000).locator('a[href="#edittimer"], a[onclick*="editTimer"]').click();
    await page.locator('#timername:visible').waitFor();
    await expect(page.locator('#timername')).toHaveValue(NAME);
    await page.waitForTimeout(500);
    const shown = await dialogValues(page);
    await page.fill('#timername', `${NAME} changed`);
    await setDate(page, '#timerend', at('12:15'));
    await save(page, mode);
    const list = await timers(page);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe(`${NAME} changed`);
    expect(Number(list[0].end)).toBe(at('12:15') / 1000);
    return { shown, timer: list[0] };
  },

  async delete(page) {
    await page.request.get('/api/timeradd', { params: { sRef: '1:0:19:103:DE01:DE00:C00000:0:0:0:', begin: at('10:00') / 1000, end: at('11:00') / 1000, name: NAME, description: '' } });
    await openTimers(page);
    await answer(page, () => row(page, at('10:00') / 1000).locator('a[onclick*="deleteTimer"]').click());
    await expect.poll(async () => (await timers(page)).length).toBe(0);
    return 'deleted';
  },
};

for (const mode of ['classic', 'modern']) {
  test.describe(`timer ${mode}`, () => {
    test.beforeAll(({ request }) => setMode(request, mode));

    for (const [name, step] of Object.entries(STEPS)) {
      test(name, async ({ browser, contextOptions, viewport, locale, timezoneId }) => {
        await checkSteps(browser, { ...contextOptions, viewport, locale, timezoneId }, `timer ${mode} ${name}`, async (page) => {
          await removeTestTimers(page);
          try {
            return await step(page, mode);
          } finally {
            await removeTestTimers(page);
          }
        });
      });
    }
  });
}
