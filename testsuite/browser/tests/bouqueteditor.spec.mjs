// Creates, fills, renames and deletes a bouquet with the bouquet editor.
import { expect, test } from '@playwright/test';
import { answer, checkSteps, setMode } from './box.mjs';

const NAME = 'Browser test';
const BUTTONS = {
  classic: { add: '#btn-bouquet-add', rename: '#btn-bouquet-rename', remove: '#btn-bouquet-delete', addChannel: '#btn-channel-add' },
  modern: { add: '[name="newBq"]', rename: '[name="renameBq"]', remove: '[name="deleteBq"]', addChannel: '[name="addChannelToBq"]' },
};

async function services(page, sRef) {
  const { services: list } = await (await page.request.get('/api/getservices', { params: sRef ? { sRef } : {} })).json();
  return list.map((x) => ({ name: x.servicename, ref: x.servicereference }));
}

const testBouquets = async (page) => (await services(page)).filter((x) => x.name.startsWith(NAME));

async function removeTestBouquets(page) {
  for (const { ref } of await testBouquets(page)) {
    await page.request.get('/bouqueteditor/api/removebouquet', { params: { sBouquetRef: ref, mode: 0 } });
  }
}

const listed = (page, list) => page.locator(`#${list} li`).allInnerTexts().then((x) => x.map((text) => text.replace(/\s+/g, ' ').trim()));

// The name is clicked, the left side of an entry is for dragging and the right side has buttons.
async function select(page, entry) {
  await entry.getByText(NAME).last().click();
  await expect(entry).toHaveClass(/ui-selected/);
}

for (const mode of ['classic', 'modern']) {
  test.describe(`bouquet editor ${mode}`, () => {
    test.beforeAll(({ request }) => setMode(request, mode));

    test('add, fill, rename and delete', async ({ browser, contextOptions, viewport, locale, timezoneId }) => {
      const buttons = BUTTONS[mode];
      await checkSteps(browser, { ...contextOptions, viewport, locale, timezoneId }, `bouqueteditor ${mode}`, async (page) => {
        await removeTestBouquets(page);
        try {
          const steps = {};
          const bouquet = (name) => page.locator('#bql li').filter({ hasText: name });
          await page.evaluate(() => { lastcontenturl = null; load_maincontent('ajax/bqe'); });
          await bouquet('Demo TV').waitFor();
          await page.waitForTimeout(1500); // All four lists are loaded one after the other.
          steps.start = { provider: await listed(page, 'provider'), channels: await listed(page, 'channels'), bql: await listed(page, 'bql'), bqs: await listed(page, 'bqs') };

          await page.evaluate(() => document.querySelector('#toolbar-choose-channels').click());
          await page.waitForTimeout(1500); // This selects the first bouquet again in modern.
          await answer(page, () => page.locator(buttons.add).click(), NAME);
          await bouquet(NAME).waitFor();
          await page.waitForTimeout(500);
          await select(page, bouquet(NAME));
          await expect(page.locator('#bqs')).not.toContainText('Sport One HD'); // The new bouquet is empty.
          const channel = page.locator('#channels li').filter({ hasText: 'Sport One HD' });
          await channel.waitFor();
          await channel.click();
          await page.locator(buttons.addChannel).click();
          const [{ ref }] = await testBouquets(page);
          await expect.poll(async () => (await services(page, ref)).map((x) => x.name)).toEqual(['Sport One HD']);
          await expect(page.locator('#bqs li')).toHaveCount(1);
          steps.filled = await services(page, ref);

          await select(page, bouquet(NAME));
          await answer(page, () => page.locator(buttons.rename).click(), `${NAME} changed`);
          await bouquet(`${NAME} changed`).waitFor();
          steps.renamed = await testBouquets(page);

          await page.waitForTimeout(500);
          await select(page, bouquet(`${NAME} changed`));
          await answer(page, () => page.locator(buttons.remove).click());
          await expect.poll(async () => (await testBouquets(page)).length).toBe(0);
          return steps;
        } finally {
          await removeTestBouquets(page);
        }
      });
    });
  });
}
