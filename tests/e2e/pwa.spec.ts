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
  await expect(page.getByRole('status')).toContainText('offline');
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


test('User PWA backup export downloads a JSON backup without clearing local data', async ({ page }) => {
  await mockUserBackend(page);
  await page.addInitScript(() => localStorage.setItem('khatapro-data', JSON.stringify([
    { id: 'existing-customer', name: 'Existing Customer', entries: [] },
  ])));
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  const backupButton = page.locator('button.setting').filter({ hasText: '1 tap JSON backup download' });
  await expect(backupButton).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await backupButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^KhataPro_Backup_.*\.json$/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').length)).toBe(1);
});

test('User PWA restore merges backup records and preserves existing customer data', async ({ page }) => {
  await mockUserBackend(page);
  await page.addInitScript(() => localStorage.setItem('khatapro-data', JSON.stringify([
    { id: 'existing-customer', name: 'Existing Customer', entries: [] },
  ])));
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('input[type="file"][accept="application/json,.json"]').setInputFiles({
    name: 'KhataPro_test_backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      app: 'KhataPro',
      version: 4,
      people: [{ id: 'imported-customer', name: 'Imported Customer', entries: [] }],
      cash: { opening: 0, transactions: [] },
      expenses: [],
      selfEntries: [],
      openingOnline: { upi: 0, card: 0, bank: 0 },
    })),
  });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').map(p => p.id).sort())).toEqual(['existing-customer', 'imported-customer']);
});

test('User PWA supports all four language choices and Urdu RTL direction', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  const language = page.locator('select').filter({ has: page.locator('option[value="hinglish"]') });
  await language.selectOption('hinglish');
  await expect(page.locator('.app')).toHaveAttribute('dir', 'ltr');
  await language.selectOption('hi');
  await expect(language).toHaveValue('hi');
  await language.selectOption('en');
  await expect(language).toHaveValue('en');
  await language.selectOption('ur');
  await expect(language).toHaveValue('ur');
  await expect(page.locator('.app')).toHaveAttribute('dir', 'rtl');
});

test('Owner PWA exercises every primary dashboard action with mocked backend', async ({ page }) => {
  const writes = [];
  await mockOwnerBackend(page, writes);
  const token = 'mock-owner-token-1234567890123456789012345678901234567890';
  await page.goto('http://127.0.0.1:4174/#token=' + token);
  await page.getByRole('button', { name: 'App Install Karein' }).click();
  await page.getByRole('button', { name: 'Jaankari Taaza Karein' }).click();
  await page.getByLabel('UPI ID').fill('shop@upi').catch(() => {});
  await page.getByRole('button', { name: 'UPI / Tip Save Karein' }).click();
  await page.getByRole('button', { name: 'Ad Save Karein' }).click();
  await page.getByRole('button', { name: 'Home Ad Save' }).click();
  await page.getByRole('button', { name: '+ Naya Offer Jodein' }).click();
  await page.getByRole('button', { name: 'Deals Save Karein' }).click();
  await page.getByRole('button', { name: 'Notice Save Karein' }).click();
  await page.getByRole('button', { name: 'Sab Kuch Save Karein' }).click();
  expect(writes.length).toBeGreaterThanOrEqual(6);
  await page.getByRole('button', { name: 'App Share Link Copy' }).click();
  await expect(page.locator('#error')).toBeEmpty();
});


test('User PWA creates a customer ledger entry and stores goods credit separately', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await page.getByPlaceholder('Customer name').fill('Ledger Flow Customer');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  await page.getByRole('button', { name: /Ledger Flow Customer/ }).click();
  await page.getByRole('button', { name: /^Add Entry$/ }).click();
  await page.getByRole('button', { name: /Diya \(Customer ko diya\)|Given \(I gave\)/ }).click();
  const goodsButton = page.locator('.new-entry-screen .seg button').filter({ hasText: /Maal udhaar|Goods on credit/ });
  await goodsButton.click();
  await expect(goodsButton).toHaveClass(/on/);
  await page.locator('.new-entry-screen input[type="number"]').fill('125');
  await page.getByRole('button', { name: /Save \/ Add Entry/ }).click();
  await expect.poll(() => page.evaluate(() => {
    const people = JSON.parse(localStorage.getItem('khatapro-data') || '[]');
    return people.find(p => p.name === 'Ledger Flow Customer')?.entries?.[0];
  })).toMatchObject({ kind: 'given', givenType: 'goods', paymentMode: 'Udhaar', amount: 125 });
});

test('User PWA Mera Hisaab saves income and expense through their own forms', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.getByRole('button', { name: /Kamai Add Karein/ }).click();
  await page.locator('.report-income-dialog input[type="number"]').fill('300');
  await page.getByRole('button', { name: /Save Kamai/ }).click();
  await page.getByRole('button', { name: /Kharcha Add Karein/ }).click();
  await page.locator('.quick-entry-dialog input[type="number"]').fill('75');
  await page.locator('.quick-entry-dialog button.primary.full').last().click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-self-entries') || '[]').length)).toBe(1);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-expenses') || '[]').length)).toBe(1);
});


test('User PWA edits a customer and restores it from Recycle Bin', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await page.getByPlaceholder('Customer name').fill('Before Edit');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  await page.getByRole('button', { name: /Before Edit/ }).click();
  await page.getByRole('button', { name: /Edit Profile/ }).click();
  await page.getByPlaceholder('Customer name').fill('After Edit');
  await page.getByRole('button', { name: /Update Customer/ }).click();
  await page.getByRole('button', { name: /After Edit/ }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: /Move Customer to Recycle Bin/ }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Restore Customer/ }).click();
  await page.getByRole('button', { name: 'Customers' }).click();
  await expect(page.getByRole('button', { name: /After Edit/ })).toBeVisible();
});

test('production PWA copies legacy photos into IndexedDB without deleting localStorage photos', async ({ page }) => {
  const photo = 'data:image/svg+xml;base64,PHN2Zy8+';
  await page.addInitScript((dataUrl) => {
    localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'photo-customer', name: 'Photo Customer', photo: dataUrl, entries: [] }]));
  }, photo);
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await expect.poll(() => page.evaluate(async () => {
    const databases = await indexedDB.databases();
    return databases.some((database) => database.name === 'khatapro-media');
  })).toBe(true);
  const result = await page.evaluate(() => new Promise((resolve) => {
    const request = indexedDB.open('khatapro-media', 1);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('photos', 'readonly');
      const get = transaction.objectStore('photos').get('customer:photo-customer');
      get.onsuccess = () => resolve({ copied: !!get.result, mimeType: get.result?.mimeType });
      get.onerror = () => resolve({ copied: false });
    };
    request.onerror = () => resolve({ copied: false });
  }));
  expect(result).toEqual({ copied: true, mimeType: 'image/svg+xml' });
  expect(await page.evaluate(() => localStorage.getItem('khatapro-data'))).toContain(photo);
});

test('production PWA registers cache v111 and reloads offline from its precache', async ({ page, context }) => {
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistrations()).some((registration) => !!registration.active));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cacheNames = await page.evaluate(() => caches.keys());
  expect(cacheNames.some((name) => name.includes('khatapro-v111'))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('KhataPro', { exact: true }).first()).toBeVisible();
  await context.setOffline(false);
});

test('User PWA ErrorBoundary shows recovery UI instead of a blank screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('khatapro-data', '[]'));
  await page.route('**/src/App.tsx*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'export default function App(){throw new Error("Injected render failure")}',
    });
  });
  await page.goto('/');
  await expect(page.getByText('KhataPro load nahi ho paya')).toBeVisible();
  await expect(page.getByText('Injected render failure')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('khatapro-data'))).toBe('[]');
});

test('Mera Hisaab Cash Balance opens Cash In/Out and records both directions', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.getByRole('button', { name: /Cash Balance/ }).click();
  await expect(page.getByRole('heading', { name: 'Cash In / Cash Out' })).toBeVisible();
  await page.locator('.quick-entry-dialog input[type="number"]').fill('100');
  await page.getByRole('button', { name: 'Save Cash Entry' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-cash-ledger') || '{"transactions":[]}').transactions.length)).toBe(1);
  await page.getByRole('button', { name: /Cash Balance/ }).click();
  await page.getByRole('button', { name: 'Cash Out (−)' }).click();
  await page.locator('.quick-entry-dialog input[type="number"]').fill('30');
  await page.getByRole('button', { name: 'Save Cash Entry' }).click();
  const ledger = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-cash-ledger') || '{"transactions":[]}'));
  expect(ledger.transactions.map((transaction) => [transaction.kind, transaction.amount])).toEqual([['in', 100], ['out', 30]]);
});
