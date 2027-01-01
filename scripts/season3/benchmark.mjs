import { chromium } from 'playwright-core';
const s3 = process.argv[2] === 's3',
  base = 'http://127.0.0.1:' + (s3 ? '4176' : '4175') + '/Season2App/',
  home = base + (s3 ? 'volleyball/season-3/' : '');
const keys = s3
  ? { home: '.s3-feature', match: '.s3-columns .s3-board', standings: '.s3-standings tbody tr' }
  : { home: 'li.list-card', match: 'h2 + .card', standings: '.standings-row' };
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (let i = 0; i < 3; i++) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }),
        p = await ctx.newPage(),
        cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 60,
        downloadThroughput: 1500000 / 8,
        uploadThroughput: 750000 / 8,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.goto(home, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector(keys.home, { timeout: 90000 });
      console.log(i, 'initial', await p.evaluate(() => Math.round(performance.now())));
      async function closePopup() {
        for (let n = 0; n < 3; n++) {
          const x = p.locator('button[aria-label*="popup"]');
          if (!(await x.count())) break;
          await x.first().click();
        }
      }
      async function nav(link, selector, name) {
        await link.scrollIntoViewIfNeeded();
        await p.evaluate(
          ({ selector }) => {
            window.result = null;
            document.addEventListener(
              'click',
              () => {
                const start = performance.now(),
                  old = document.querySelector('main')?.innerText ?? document.body.innerText;
                let visual;
                function frame() {
                  const now = performance.now();
                  if (
                    visual == null &&
                    (document.querySelector('main')?.innerText ?? document.body.innerText) !== old
                  )
                    visual = now - start;
                  if (document.querySelector(selector) && visual != null) {
                    requestAnimationFrame(
                      () =>
                        (window.result = [
                          Math.round(visual),
                          Math.round(performance.now() - start),
                        ]),
                    );
                    return;
                  }
                  requestAnimationFrame(frame);
                }
                requestAnimationFrame(frame);
              },
              { once: true, capture: true },
            );
          },
          { selector },
        );
        await link.click();
        await p.waitForFunction(() => window.result !== null, null, { timeout: 60000 });
        console.log(i, name, await p.evaluate(() => window.result));
      }
      for (const state of ['cold', 'warm']) {
        if (!s3) {
          await closePopup();
          await nav(
            p.locator('a[href$="/schedule"]').last(),
            'a[href$="/matches/opener"]',
            state + ' schedule',
          );
        }
        await nav(
          p.locator(s3 ? 'a[href$="/pressure"]' : 'a[href$="/opener"]').first(),
          keys.match,
          state + ' match',
        );
        if (!s3) await p.getByLabel('Toggle navigation menu').click();
        await nav(
          p.getByRole('link', { name: 'Standings', exact: true }).first(),
          keys.standings,
          state + ' standings',
        );
        if (!s3) await p.getByLabel('Toggle navigation menu').click();
        await nav(
          p.getByRole('link', { name: 'Home', exact: true }).first(),
          keys.home,
          state + ' home',
        );
      }
      await ctx.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
