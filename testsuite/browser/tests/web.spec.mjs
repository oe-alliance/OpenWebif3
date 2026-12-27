// Checks the answers of /web/... and /bouqueteditor/web/..., they are used by apps. No browser is needed.
// The exact XML is checked by testsuite/xmlresponse_test.py.
// Only requests that change nothing. The others are called without their parameters, so they only return an error.
import { expect, test } from '@playwright/test';
import { BOX, setMode } from './box.mjs';

const BOUQUET = encodeURIComponent('1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.demo.tv" ORDER BY bouquet');
const CHANNEL = encodeURIComponent('1:0:19:101:DE01:DE00:C00000:0:0:0:');

// The second value must be part of the answer, otherwise an empty answer would be fine, too.
const REQUESTS = [
  ['about', '<e2abouts>'],
  ['allservices', '<e2servicelist>'],
  ['bouqueteditor/web/getprotectionsettings', '<e2serviceprotectionconfigured>'],
  ['bouqueteditor/web/getservices', 'Demo TV'],
  [`bouqueteditor/web/getservices?sRef=${BOUQUET}`, 'News 24 HD'],
  ['bouquets', 'Demo TV'],
  ['bouquets?stype=radio', 'Demo Radio'],
  ['css', ''],
  ['currenttime', '<e2currenttime>'],
  ['deviceinfo', '<e2deviceinfo>'],
  [`epgbouquet?bRef=${BOUQUET}`, 'News 24 HD'],
  [`epgmulti?bRef=${BOUQUET}`, 'City Detectives'],
  [`epgnext?bRef=${BOUQUET}`, 'News 24 HD'],
  [`epgnow?bRef=${BOUQUET}`, 'News 24 HD'],
  [`epgnownext?bRef=${BOUQUET}`, 'News 24 HD'],
  ['epgsearch?search=City%20Detectives', 'City Detectives'],
  ['epgsearch?search=no%20such%20event', '<e2eventlist>'],
  ['epgsearchrss?search=City%20Detectives', 'City Detectives'],
  [`epgservice?sRef=${CHANNEL}`, 'News 24 HD'],
  [`epgservicenext?sRef=${CHANNEL}`, 'News 24 HD'],
  [`epgservicenow?sRef=${CHANNEL}`, 'News 24 HD'],
  [`epgxmltv?bRef=${BOUQUET}&lang=de`, '<programme'],
  ['external', '<e2webifexternals>'],
  ['getallservices', 'Demo TV'],
  ['getallservices?type=radio', 'Demo Radio'],
  ['getaudiotracks', '<e2audiotracklist>'],
  ['getcurrent', 'News 24 HD'],
  ['getcurrlocation', '/media/hdd'],
  ['getlocations', '/media/hdd'],
  ['getpid', 'http://'],
  ['getservices', 'Demo TV'],
  [`getservices?sRef=${BOUQUET}`, 'News 24 HD'],
  ['gettags', '<e2tags>'],
  ['mediaplayerfindfile?path=/media/hdd/movie/', '<e2findfile>'],
  ['mediaplayerlist?path=/media/hdd/', '<e2filelist>'],
  ['messageanswer', '<e2simplexmlresult>'],
  ['movielist', 'History of Flight'],
  ['movielisthtml', 'History of Flight'],
  ['movielistm3u', 'History of Flight'],
  ['movielistrss', 'History of Flight'],
  ['movietags', '<e2tags>'],
  ['parentcontrollist', '<e2servicelist>'],
  ['powerstate', '<e2instandby>'],
  [`servicelistplayable?sRef=${BOUQUET}`, '<e2serviceplayable>'],
  [`serviceplayable?sRef=${CHANNEL}`, '<e2serviceplayable>'],
  [`servicesm3u?bRef=${BOUQUET}`, 'News 24 HD'],
  [`servicesxspf?bRef=${BOUQUET}`, 'News 24 HD'],
  ['settings', 'config.OpenWebif'],
  ['signal', '<e2frontendstatus>'],
  ['sleeptimer', '<e2sleeptimer>'],
  ['streamsubservices', '<e2servicelist>'],
  ['subservices', '<e2servicelist>'],
  ['timerlist', 'The Last Lighthouse'],
  ['tunersignal', '<e2frontendstatus>'],
  ['vol', '<e2volume>'],
  ['vol?set=wrong', '<e2volume>'],
  // Missing parameters
  ['remotecontrol', '<e2remotecontrol>'],
  ...['addlocation', 'mediaplayeradd', 'mediaplayercmd', 'mediaplayerload', 'mediaplayerplay', 'mediaplayerremove', 'mediaplayerwrite', 'message', 'moviedelete', 'moviemove', 'movierename',
    'removelocation', 'servicelistreload', 'timeradd', 'timeraddbyeventid', 'timerchange', 'timerdelete', 'timertogglestatus', 'zap'].map((x) => [x, '<e2simplexmlresult>']),
  ['mediaplayercurrent', '<e2mediaplayercurrent>'],
  ['moviedetails', '<e2movie>'],
  ...['epgbouquet', 'epgmulti', 'epgnow', 'epgservice', 'epgservicenow', 'epgsimilar'].map((x) => [x, '<e2eventlist>']),
  [`epgsimilar?sRef=${CHANNEL}&eventid=100`, '<e2eventlist>'],
  ['epgxmltv', '<tv'],
];

async function checkAnswer(request, url, shows) {
  const response = await request.get(`${BOX}/${url.startsWith('bouqueteditor/') ? url : `web/${url}`}`);
  expect(response.status(), url).toBe(200);
  const text = await response.text();
  expect(text, url).toContain(shows);
  // The type and the tags in the order they appear first, the values change with the time and the box.
  const tags = [...new Set([...text.matchAll(/<([a-z][\w:-]*)/gi)].map((x) => x[1]))];
  return `${title(url)}: ${response.headers()['content-type']}: ${tags.join(' ')}`;
}

const title = (url) => `web ${decodeURIComponent(url).replace(/\?.*(FROM BOUQUET|DE01).*/, '?...')}`;

test.beforeAll(({ request }) => setMode(request, 'classic'));

for (const [url, shows] of REQUESTS) {
  test(title(url), async ({ request }) => { await checkAnswer(request, url, shows); });
}

test('web types and tags', async ({ request }) => {
  const lines = [];
  for (const [url, shows] of REQUESTS) lines.push(await checkAnswer(request, url, shows));
  expect(`${lines.join('\n')}\n`).toMatchSnapshot('web.txt');
});

test('web moviedetails and movietags of a movie', async ({ request }) => {
  const { movies } = await (await request.get(`${BOX}/api/movielist`)).json();
  const movie = movies.find((x) => x.eventname.startsWith('History of Flight'));
  await checkAnswer(request, `moviedetails?sRef=${encodeURIComponent(movie.serviceref)}`, 'History of Flight');
  await checkAnswer(request, `movietags?sRef=${encodeURIComponent(movie.serviceref)}`, '<e2tags>');
});

test('web bouqueteditor in modern', async ({ request }) => {
  await setMode(request, 'modern');
  for (const [url, shows] of REQUESTS.filter(([x]) => x.startsWith('bouqueteditor/'))) {
    await checkAnswer(request, url, shows);
  }
});

test('web picon addresses in the channel lists work', async ({ request }) => {
  for (const url of [`servicesm3u?bRef=${BOUQUET}`, `servicesxspf?bRef=${BOUQUET}`]) {
    const [address] = (await (await request.get(`${BOX}/web/${url}`)).text()).match(/http:[^"<]*\/picon\/[^"<]*/);
    const response = await request.get(address);
    expect(response.status(), address).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  }
});
