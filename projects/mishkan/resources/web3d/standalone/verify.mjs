import { chromium, devices } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';

const output = new URL('../../../output/research-2026-12-01/', import.meta.url);
const browser = await chromium.launch({ channel: 'chrome' });
const report = [];
try {
  for (const mode of ['desktop', 'mobile']) {
    const viewport = mode === 'mobile' ? devices['Pixel 7'] : { viewport: { width: 1440, height: 900 } };
    const context = await browser.newContext({ ...viewport, offline: true });
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
    await page.goto(new URL('ark-offline.html', output).href);
    await page.waitForSelector('body[data-loaded=true]', { timeout: 45000 });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: new URL(`ark-offline-${mode}.png`, output).pathname });
    const orbit = () => page.locator('#ark').evaluate(element => element.getCameraOrbit());
    const original = await orbit();
    if (mode === 'mobile') {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 140, y: 400, id: 1 }] });
      for (let step = 1; step <= 10; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 140 + step * 10, y: 400, id: 1 }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(500, 400);
      await page.mouse.down();
      await page.mouse.move(700, 450, { steps: 20 });
      await page.mouse.up();
    }
    await page.waitForTimeout(400);
    const rotated = await orbit();
    assert(Math.abs(original.theta - rotated.theta) > 0.03, `${mode} rotation failed`);
    if (mode === 'mobile') {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 160, y: 450, id: 1 }, { x: 250, y: 450, id: 2 }] });
      for (let step = 1; step <= 8; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 160 - step * 6, y: 450, id: 1 }, { x: 250 + step * 6, y: 450, id: 2 }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.wheel(0, -180);
    }
    await page.waitForTimeout(400);
    const zoomed = await orbit();
    assert(Math.abs(zoomed.radius - rotated.radius) > 0.03, `${mode} zoom failed`);
    await page.locator('#reset').click();
    const reset = await orbit();
    assert(Math.abs(reset.theta - original.theta) < 0.005, `${mode} reset failed`);
    await page.locator('#evidence').click();
    await page.locator('#sources').waitFor({ state: 'visible' });
    assert(await page.locator('#sources img').evaluate(image => image.complete && image.naturalWidth > 0));
    await page.locator('#close').click();
    assert.deepEqual(errors, [], `${mode} browser errors`);
    assert.deepEqual(requests, [], `${mode} attempted HTTP requests`);
    report.push({ mode, loaded: true, offline: true, protocol: 'file:', rotated: true, zoomed: true, reset: true, imageLoaded: true, errors, httpRequests: requests });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(new URL('ark-offline-validation.json', output), JSON.stringify(report, null, 2) + '\n');
console.log(report);
