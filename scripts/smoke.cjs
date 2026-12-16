const { chromium } = require('playwright');
const path = require('node:path');

async function main() {
  const baseUrl = process.env.MOON_ISLAND_URL || 'http://127.0.0.1:4173/';
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-01-guide.png') });
  await page.click('[data-start-role="insider"]');
  await page.waitForSelector('#zone-panel.is-open', { timeout: 6000 });
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-02-moon-house.png') });

  await page.click('[data-focus-id]');
  await page.waitForTimeout(120);
  await page.click('[data-mood-checkin]');
  await page.waitForTimeout(120);
  await page.click('[data-task-id="eyewear"]');
  await page.waitForTimeout(150);
  const fragmentText = await page.textContent('#hud-fragments');
  if (fragmentText?.trim() !== '7/7') {
    await page.screenshot({ path: path.join(process.env.TEMP, 'moon-debug.png') });
    await browser.close();
    throw new Error(`Expected 7/7 fragments after second task, received ${fragmentText}`);
  }
  await page.click('[data-task-id="journal"]');
  await page.waitForSelector('.chest-reward-modal', { timeout: 3000 });
  const rewardedStars = await page.textContent('#hud-stars');
  if (Number(rewardedStars) !== 32) {
    throw new Error(`Expected 32 stars after focus, 3 tasks and mood, received ${rewardedStars}`);
  }
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-03-chest.png') });
  await page.click('.chest-reward-modal [data-close-modal]');

  await page.click('#zone-close');
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-04-island.png') });

  await page.click('[data-go-location="journal-workshop"]');
  await page.waitForSelector('#zone-panel.is-open', { timeout: 7000 });
  await page.waitForTimeout(450);
  const exchangeCount = await page.locator('.exchange-card').count();
  if (exchangeCount !== 4) {
    throw new Error(`Expected four illustrated exchange categories, received ${exchangeCount}`);
  }
  await page.locator('#exchange-section').scrollIntoViewIfNeeded();
  await page.locator('.zone-panel__body').evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-05-exchange.png') });
  await page.click('[data-open-puzzle]');
  await page.waitForSelector('.puzzle-modal');
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-06-puzzle.png') });

  for (let index = 0; index < 7; index += 1) {
    await page.click(`[data-piece="${index}"]`);
    await page.click(`[data-slot="${index}"]`);
    await page.waitForTimeout(60);
  }
  await page.waitForSelector('.week-card-modal', { timeout: 3000 });
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-07-week-card.png') });

  const starCount = await page.textContent('#hud-stars');
  if (Number(starCount) < 35) {
    throw new Error(`Expected puzzle reward, received ${starCount} stars`);
  }

  await page.click('.week-card-modal [data-close-modal]');
  await page.click('#zone-close');
  await page.waitForTimeout(200);
  await page.keyboard.press('4');
  await page.waitForSelector('#zone-panel.is-open', { timeout: 7000 });
  if ((await page.textContent('#zone-title'))?.trim() !== '月读学院') {
    throw new Error('Keyboard shortcut 4 did not open Moon Academy.');
  }
  const articleCount = await page.locator('[data-article-id]').count();
  if (articleCount < 10) {
    throw new Error(`Expected at least 10 library articles, found ${articleCount}`);
  }
  await page.click('[data-article-id="sun-protection"]');
  await page.waitForSelector('.reader-modal');
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-08-reader.png') });
  await page.click('.reader-modal [data-close-modal]');

  await page.click('#search-button');
  await page.fill('#island-search', '防晒');
  const searchResults = await page.locator('[data-search-result]').count();
  if (!searchResults) throw new Error('Search returned no results for 防晒.');
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-09-search.png') });
  await page.keyboard.press('Escape');

  await page.click('#settings-button');
  await page.click('[data-setting="theme"]');
  await page.waitForTimeout(200);
  if ((await page.getAttribute('body', 'data-theme')) !== 'day') {
    throw new Error('Day theme was not persisted from settings.');
  }
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-10-day.png') });
  await page.click('.settings-modal [data-close-modal]');

  await page.reload({ waitUntil: 'networkidle' });
  const savedTheme = await page.getAttribute('body', 'data-theme');
  const savedFragments = await page.textContent('#hud-fragments');
  if (savedTheme !== 'day' || savedFragments?.trim() !== '7/7') {
    throw new Error(`Save state did not survive reload: theme=${savedTheme}, fragments=${savedFragments}`);
  }

  await page.keyboard.press('2');
  await page.waitForFunction(() => document.querySelector('#zone-title')?.textContent === '星光广场', null, { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-11-plaza.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  await page.keyboard.press('3');
  await page.waitForFunction(() => document.querySelector('#zone-title')?.textContent === '潮声剧场', null, { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-12-theater.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-13-1920.png') });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(process.env.TEMP, 'moon-14-1280.png') });

  await browser.close();
  if (errors.length) {
    throw new Error(errors.join('\n'));
  }
  console.log('Smoke test passed: onboarding, task reward, island view, puzzle, reader, search, settings, persistence, 1280x720 and 1920x1080.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
