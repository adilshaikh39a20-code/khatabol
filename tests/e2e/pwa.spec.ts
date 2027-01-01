import { test, expect } from '@playwright/test';

const controlUrl = '**/functions/v1/khatapro-control**';
const config = {
  upiId: '',
  upiName: 'KhataPro',
  adEnabled: false,
  adText: '',
  adLink: '',
  adImage: '',
  homeAdActive: false,
  homeAdText: '',
  homeAdLink: '',
  homeAdImage: '',
  deals: [],
  notice: '',
  noticeActive: false,
};

async function mockUserBackend(page) {
  await page.route(controlUrl, async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('action') === 'config') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ config }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
}

async function mockOwnerBackend(page, writes) {
  await page.route(controlUrl, async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('action') !== 'owner') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      return;
    }
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ totalUsers: 12, activeUsersToday: 4, activeUsers7d: 9, versionCounts: { '108': 12 }, config, updatedAt: '2027-01-01T00:00:00Z' }),
      });
      return;
    }
    const body = route.request().postDataJSON();
    writes.push(body);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, config: body.config || config }) });
  });
}

test('User PWA loads, adds a customer, and closes the customer form with phone Back', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await expect(page.getByText('KhataPro', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await page.getByPlaceholder('Customer name').fill('Playwright Customer');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  await expect(page.getByRole('button', { name: /Playwright Customer/ })).toBeVisible();
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await expect(page.getByRole('heading', { name: 'Add Customer' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Add Customer' })).toHaveCount(0);
});

test('User PWA navigation Back returns to Home and offline navigation does not blank the screen', async ({ page, context }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await expect(page.getByRole('heading', { name: /Mera Hisaab/ })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Customers' })).toHaveClass(/selected/);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Bazaar' }).click();
  await expect(page.locator('main')).toBeVisible();
  await context.setOffline(false);
});

test('User PWA narrow mobile viewport has no horizontal document overflow', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
});

test('Owner PWA refreshes dashboard and saves a Home Ad through mocked API only', async ({ page }) => {
  const writes = [];
  await mockOwnerBackend(page, writes);
  const token = 'mock-owner-token-1234567890123456789012345678901234567890';
  await page.goto('http://127.0.0.1:4174/#token=' + token);
  await expect(page.getByText('Ab tak ke kul users')).toBeVisible();
  await page.getByLabel('Home Ad Text').fill('Mock Home Ad');
  await page.getByRole('button', { name: 'Home Ad Save' }).click();
  await expect(page.locator('#toast')).toContainText('Home Ad save ho gaya');
  expect(writes).toHaveLength(1);
  expect(writes[0].config.homeAdText).toBe('Mock Home Ad');
});

test('Owner PWA read-only mode never sends a POST', async ({ page }) => {
  const writes = [];
  await mockOwnerBackend(page, writes);
  const token = 'mock-owner-token-1234567890123456789012345678901234567890';
  await page.goto('http://127.0.0.1:4174/?readonly=1#token=' + token);
  await expect(page.getByText('Ab tak ke kul users')).toBeVisible();
  await page.getByLabel('Home Ad Text').fill('Must not save');
  await page.getByRole('button', { name: 'Home Ad Save' }).click();
  expect(writes).toHaveLength(0);
  await expect(page.locator('#error')).toContainText('Read-only test site: saving is disabled.');
});
