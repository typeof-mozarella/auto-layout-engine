import { test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `docs/img/${name}.png` });

async function dragCorner(page: Page, dx: number, dy: number) {
  const b = (await page.locator('.handle-corner').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 12 });
  await page.mouse.up();
}

test('sandbox', async ({ page }) => {
  await page.goto('/');
  await shot(page, 'sandbox');
});

test('resized card', async ({ page }) => {
  await page.goto('/');
  await dragCorner(page, 140, 0);
  await shot(page, 'resize');
});

test('overlay', async ({ page }) => {
  await page.goto('/');
  await page.selectOption('header select', 'tags');
  await page.getByLabel('browser overlay').check();
  await dragCorner(page, -90, 0);
  await shot(page, 'overlay');
});
