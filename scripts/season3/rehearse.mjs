// Run after seeding, against the Pages-style rehearsal build only.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const origin = 'http://127.0.0.1:4176',
  root = origin + '/Season2App/volleyball/season-3';
const url = root + '/match/opener',
  output = process.argv[2];
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const viewport = { width: 390, height: 844 };
async function snapshot(page, name) {
  if (!output) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll('main img')].map((i) => i.decode().catch(() => {})),
    );
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' });
}
try {
  const fan = await browser.newContext({
    viewport,
    permissions: ['clipboard-read', 'clipboard-write'],
    reducedMotion: 'reduce',
  });
  const staff = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  fan.setDefaultTimeout(15000);
  staff.setDefaultTimeout(15000);
  const page = await fan.newPage(),
    desk = await staff.newPage(),
    errors = [];
  for (const p of [page, desk]) p.on('pageerror', (e) => errors.push(e.message));
  const ready = async (p, text) => p.getByText(text, { exact: true }).first().waitFor();
  await page.goto(url);
  await ready(page, 'Rehearsal · Fictional fixtures and rules');
  await page.locator('.s3-status.upcoming').waitFor();
  await page.getByRole('button', { name: 'Enlarge match poster' }).click();
  await page.locator('dialog[open] img').waitFor();
  await page.keyboard.press('Escape');
  await snapshot(page, 'upcoming-mobile');
  await desk.goto(url + '/score');
  await desk.getByRole('button', { name: 'Sign in to rehearsal' }).click();
  const button = (name) => desk.getByRole('button', { name, exact: true });
  async function press(name) {
    const revision = desk.locator('.s3-feedback');
    await desk.waitForTimeout(425);
    await button(name).click();
    await revision.filter({ hasText: 'Confirmed ·' }).waitFor();
  }
  await press('Start match');
  await page.locator('.s3-status.live').waitFor();
  const blue = 'Point for Blue Raptors',
    green = 'Point for Green Vipers';
  async function points(a, b) {
    await page.waitForFunction(
      ([a, b]) =>
        [...document.querySelectorAll('.s3-digits')].map((e) => e.textContent).join(',') ===
        [a, b].join(','),
      [a, b],
    );
    assert.deepEqual(await desk.locator('.s3-digits').allTextContents(), [String(a), String(b)]);
  }
  await button(blue).dblclick({ delay: 25 });
  await points(1, 0);
  await press('Undo last point');
  await points(0, 0);
  console.log('Point and double-tap correction verified');
  await staff.setOffline(true);
  await ready(desk, 'Connection lost. Scoring resumes after sync.');
  assert(await button(blue).isDisabled());
  await staff.setOffline(false);
  await desk.waitForFunction(() => !document.querySelector('.s3-pointbuttons button')?.disabled);
  await desk.getByText('Credit a player (optional)').click();
  await desk.getByLabel('Player', { exact: true }).selectOption('alex');
  await desk.getByLabel('Action', { exact: true }).selectOption('Block');
  await press(blue);
  for (let i = 0; i < 4; i++) await press(blue);
  await ready(page, 'Set 2 points');
  await points(0, 0);
  await press('Undo last point');
  await ready(page, 'Set 1 points');
  await points(4, 0);
  await press(blue);
  await ready(page, 'Set 2 points');
  console.log('Set correction verified');
  for (let i = 0; i < 5; i++) await press(green);
  await ready(page, 'Set 3 points');
  await press(blue);
  await press(blue);
  await ready(page, 'Match point');
  await press(blue);
  await page.locator('.s3-status.final').waitFor();
  await press('Undo last point');
  await points(2, 0);
  await press(blue);
  await page.locator('.s3-status.final').waitFor();
  await ready(page, 'Blue Raptors win');
  await snapshot(page, 'final-mobile');
  await page.getByRole('button', { name: 'Copy result' }).click();
  await ready(page, 'Copied to clipboard.');
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  assert(shared.includes('Blue Raptors vs Green Vipers'));
  assert(shared.includes('2–1 sets (5–0, 0–5, 3–0)'));
  const third = await browser.newContext({ viewport: { width: 1440, height: 900 } }),
    fresh = await third.newPage();
  await fresh.goto(shared.split('\n').at(-1));
  await fresh.locator('.s3-status.final').waitFor();
  await fresh.reload();
  await ready(fresh, 'Blue Raptors win');
  await snapshot(fresh, 'final-desktop');
  await fresh.getByRole('link', { name: 'Standings', exact: true }).click();
  assert.match(
    await fresh.locator('tr').filter({ hasText: 'Blue Raptors' }).innerText(),
    /Blue Raptors\s+1\s+0\s+1/,
  );
  await page.goto(root + '/match/pressure');
  await ready(page, 'Set 2 points');
  await snapshot(page, 'live-mobile');
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(
      await page
        .locator('.s3-digits')
        .allTextContents()
        .then((a) => a.join('-')),
      '23-22',
    );
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('link', { name: 'Teams', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: /Alex Vale/ }).waitFor();
  await desk.goto(root + '/match/court-two/score');
  await press('Start match');
  await desk.getByLabel('Green Vipers', { exact: true }).fill('7');
  await desk.getByLabel('Yellow Lions', { exact: true }).fill('0');
  await button('Save set score').click();
  await ready(desk, 'Enter a legal closing score for this set.');
  await desk.getByLabel('Green Vipers', { exact: true }).fill('5');
  await press('Save set score');
  await fresh.goto(root + '/match/court-two');
  await ready(fresh, 'Updates after each set');
  await ready(fresh, 'Set 2');
  await press('Undo last set');
  await ready(fresh, 'Set 1');
  await desk.getByText('Publish match media').click();
  await desk.locator('input[type=file]').setInputFiles('public/logos/greenvipers.png');
  await desk.getByLabel('Caption').fill('Rehearsal team crest');
  let release;
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  await desk.route('http://127.0.0.1:9298/**', async (route) => {
    await hold;
    await route.continue();
  });
  await button('Publish photo').click();
  await ready(desk, 'Uploading photo…');
  await desk.getByLabel('Green Vipers', { exact: true }).fill('5');
  await desk.getByLabel('Yellow Lions', { exact: true }).fill('1');
  await press('Save set score');
  await ready(fresh, 'Set 2');
  release();
  await ready(desk, 'Published.');
  await ready(fresh, 'Rehearsal team crest');
  assert.deepEqual(errors, []);
  console.log(
    'PASS · Separate scorer and spectators, double tap, correction across set and final, reconnect, optional credit, sets-only, clipboard, Pages reload, responsive widths and keyboard.',
  );
} finally {
  await browser.close();
}
