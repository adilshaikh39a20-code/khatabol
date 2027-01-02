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

test('Successful customer and ledger saves show immediate non-blocking confirmation', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await page.getByPlaceholder('Customer name').fill('Save Feedback QA');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  await expect(page.locator('.save-feedback-toast')).toContainText('Saved');
  await page.getByRole('button', { name: /Save Feedback QA/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  await page.locator('.new-entry-screen input[type="number"]').fill('40');
  await page.getByRole('button', { name: 'Diya (Customer ko diya)' }).click();
  await page.getByRole('button', { name: 'Paise diye' }).click();
  await page.getByRole('button', { name: 'Save / Add Entry' }).click();
  await expect(page.locator('.save-feedback-toast')).toContainText('Saved');
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').find(p => p.name === 'Save Feedback QA'));
  expect(person.entries[0]).toMatchObject({ kind: 'given', givenType: 'money', amount: 40 });
});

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

test('production PWA registers cache v115 and reloads offline from its precache', async ({ page, context }) => {
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistrations()).some((registration) => !!registration.active));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cacheNames = await page.evaluate(() => caches.keys());
  expect(cacheNames.some((name) => name.includes('khatapro-v116'))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('KhataPro', { exact: true }).first()).toBeVisible();
  await context.setOffline(false);
});

test('PWA updates an older active service worker to the current precache and works offline', async ({ page, context }) => {
  await page.route('**/sw.js*', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: "self.addEventListener('install', event => event.waitUntil(self.skipWaiting())); self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));",
    });
  });
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    return !!registration?.active;
  });
  await page.unroute('**/sw.js*');
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) throw new Error('Service worker registration missing');
    await registration.update();
  });
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    return keys.some(name => name.includes('khatapro-v116'));
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated');
  const registrationState = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    return { active: registration?.active?.state, cacheNames: await caches.keys() };
  });
  expect(registrationState.active).toBe('activated');
  expect(registrationState.cacheNames.some(name => name.includes('khatapro-v116'))).toBe(true);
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


test('PWA Android install prompt is invoked and install button hides after appinstalled', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  const install = page.getByRole('button', { name: /INSTALL APP/ });
  await expect(install).toBeVisible();
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.defineProperty(event, 'prompt', { value: async () => {} });
    Object.defineProperty(event, 'userChoice', { value: Promise.resolve({ outcome: 'accepted', platform: 'web' }) });
    window.dispatchEvent(event);
  });
  await install.click();
  await expect(page.getByRole('button', { name: /INSTALL APP/ })).toHaveCount(0);
});

test('PWA iPhone Add to Home Screen instructions open and dismiss; installed standalone hides install button', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /INSTALL APP/ }).click();
  const help = page.getByRole('dialog', { name: 'Install KhataPro' });
  await expect(help).toContainText('Safari');
  await expect(help).toContainText('Add to Home Screen');
  await help.getByRole('button', { name: 'Samajh gaya' }).click();
  await expect(help).toHaveCount(0);
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true }));
  await page.reload();
  await expect(page.getByRole('button', { name: /INSTALL APP/ })).toHaveCount(0);
});

const seedCustomer = (overrides = {}) => ({
  id: 'qa-customer-1',
  name: 'QA Reminder Customer',
  phone: '',
  address: '',
  notes: '',
  entries: [{
    id: 'qa-entry-1',
    kind: 'given',
    givenType: 'money',
    amount: 200,
    paymentMode: 'Cash',
    date: '2027-01-01',
    dueDate: '2026-12-31',
    note: 'QA opening due',
  }],
  ...overrides,
});

async function seedLedger(page, { people = [seedCustomer()], cash = { opening: 0, transactions: [] }, expenses = [], selfEntries = [] } = {}) {
  await page.addInitScript((data) => {
    localStorage.setItem('khatapro-data', JSON.stringify(data.people));
    localStorage.setItem('khatapro-cash-ledger', JSON.stringify(data.cash));
    localStorage.setItem('khatapro-expenses', JSON.stringify(data.expenses));
    localStorage.setItem('khatapro-self-entries', JSON.stringify(data.selfEntries));
    localStorage.setItem('khatapro-auto-reminder', 'false');
  }, { people, cash, expenses, selfEntries });
}

test('Reports All Time summary reconciles customer, goods, Cash, expense and self-ledger totals', async ({ page }) => {
  const customer = {
    id: 'report-customer', name: 'Report Customer', entries: [
      { id: 'report-given-money', kind: 'given', givenType: 'money', amount: 200, paymentMode: 'Cash', date: '2027-01-01' },
      { id: 'report-received', kind: 'received', amount: 50, paymentMode: 'Cash', date: '2027-01-01' },
      { id: 'report-goods', kind: 'given', givenType: 'goods', amount: 125, paymentMode: 'Udhaar', date: '2027-01-01' },
    ],
  };
  await seedLedger(page, {
    people: [customer],
    cash: { opening: 20, transactions: [{ id: 'cash-in', kind: 'in', amount: 10, date: '2027-01-01' }, { id: 'cash-out', kind: 'out', amount: 5, date: '2027-01-01' }] },
    expenses: [{ id: 'expense-30', amount: 30, date: '2027-01-01', category: 'Stock', paymentMode: 'Cash' }],
    selfEntries: [{ id: 'income-100', kind: 'income', amount: 100, date: '2027-01-01', paymentMode: 'Cash', category: 'Dukaan Sale' }, { id: 'self-expense-15', kind: 'expense', amount: 15, date: '2027-01-01', paymentMode: 'Cash', category: 'Other' }],
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.locator('details.wallet-report-section > summary').click();
  await page.locator('.reports-period').getByRole('button', { name: 'All Time' }).click();
  const summary = page.locator('.report-overview-card .report-summary');
  await expect(summary).toContainText('₹160');
  await expect(summary).toContainText('₹250');
  await expect(summary).toContainText('₹90');
  await expect(page.locator('.report-details-card')).toContainText('Report Customer');
});

test('Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.locator('details.wallet-report-section > summary').click();
  await page.getByRole('button', { name: 'Share Report' }).click();
  const generate = page.getByRole('button', { name: 'Generate Report / Bill' });
  await page.getByRole('button', { name: 'Clear All' }).click();
  await expect(generate).toBeDisabled();
  await page.getByRole('button', { name: 'Select All' }).click();
  await expect(generate).toBeEnabled();
  await page.locator('.report-share-period').getByRole('button', { name: 'Custom', exact: true }).click();
  const dates = page.locator('.report-share-period input[type="date"]');
  await dates.nth(0).fill('2027-01-10');
  await dates.nth(1).fill('2027-01-01');
  await generate.click();
  await expect(page.getByRole('alert')).toContainText('Valid date range select karein.');
  await page.locator('.report-share-period').getByRole('button', { name: 'All Time' }).click();
  await generate.click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'KhataPro Report' })).toBeVisible();
});

test('Reminder Snooze records the chosen duration without changing customer dues', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: /Reminder Screen/ }).click();
  await expect(page.locator('.reminder-balance')).toContainText('₹200');
  await page.getByRole('button', { name: 'Snooze' }).click();
  await page.getByRole('button', { name: '7 days' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.snooze_until).toBeTruthy();
  expect(person.reminder_log.at(-1).action).toBe('snoozed_7d');
  expect(person.entries.reduce((sum, entry) => sum + (entry.kind === 'given' ? entry.amount : -entry.amount), 0)).toBe(200);
});

test('Reminder partial payment reduces the exact due and writes a received ledger entry', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: /Reminder Screen/ }).click();
  await page.getByPlaceholder('Partial ya full amount').fill('75');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Save Payment' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries).toHaveLength(2);
  expect(person.entries[1]).toMatchObject({ kind: 'received', amount: 75, note: 'Payment received' });
  expect(person.entries.reduce((sum, entry) => sum + (entry.kind === 'given' ? entry.amount : -entry.amount), 0)).toBe(125);
  expect(person.reminder_log.at(-1).action).toBe('payment_75');
});

test('Reminder pause and resume persist the enabled state', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: /Reminder Screen/ }).click();
  await page.getByRole('button', { name: 'Hamesha Ke Liye Band Karo' }).click();
  let person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.reminder_paused).toBe(true);
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: /Reminder Screen/ }).click();
  await page.getByRole('button', { name: 'Resume Reminders' }).click();
  person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.reminder_paused).toBe(false);
  expect(person.reminder_log.slice(-2).map(item => item.action)).toEqual(['paused', 'resumed']);
});

test('Recycle Bin restores a deleted transaction without changing its amount or customer', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Recycle', exact: true }).click();
  let person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries[0].deletedAt).toBeTruthy();
  // This is a same-document SPA history entry. Playwright goBack() waits for a load event
  // that never fires for pushState/popstate, so drive the real browser Back action and
  // assert the app's popstate handler closes the profile overlay.
  await page.evaluate(() => window.history.back());
  await expect(page.locator('.customer-profile-overlay')).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries[0].deletedAt).toBeUndefined();
  expect(person.entries[0]).toMatchObject({ id: 'qa-entry-1', amount: 200, kind: 'given' });
});

test('Expense form saves exact amount, category, date and payment mode once', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.getByRole('button', { name: /Kharcha Add Karein/ }).click();
  const form = page.locator('.quick-entry-dialog');
  await form.locator('input[type="number"]').fill('42.50');
  await form.locator('select').first().selectOption('Stock');
  await form.getByRole('button', { name: 'Save Kharcha' }).click();
  const expenses = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-expenses') || '[]'));
  expect(expenses).toHaveLength(1);
  expect(expenses[0]).toMatchObject({ amount: 42.5, category: 'Stock', paymentMode: 'Cash' });
  await expect(page.locator('.my-ledger-entries')).toContainText('₹42.5');
});

test('User PWA self-ledger entry menu edits and deletes the selected income safely', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.getByRole('button', { name: /Kamai Add Karein/ }).click();
  const income = page.locator('.report-income-dialog');
  await income.locator('input[type="number"]').fill('100');
  await income.getByRole('button', { name: 'Save Kamai' }).click();
  await expect(page.locator('.my-ledger-entry-row')).toHaveCount(1);
  await page.locator('.my-ledger-entry-menu-trigger').click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.locator('.report-income-dialog input[type="number"]').fill('125');
  await page.locator('.report-income-dialog').getByRole('button', { name: 'Save Kamai' }).click();
  let entries = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-self-entries') || '[]'));
  expect(entries).toHaveLength(1);
  expect(entries[0].amount).toBe(125);
  await page.locator('.my-ledger-entry-menu-trigger').click();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.locator('.my-ledger-entry-row')).toHaveCount(0);
  entries = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-self-entries') || '[]'));
  expect(entries).toHaveLength(0);
});

test('Cash and expense amount/date/category shortcuts save the exact selected values', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  const yesterday = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  });
  await page.getByRole('button', { name: /Cash Balance/ }).click();
  const cash = page.locator('.quick-entry-dialog');
  await cash.locator('.amount-chips').getByRole('button', { name: '₹500' }).click();
  await cash.getByRole('button', { name: 'Yesterday' }).click();
  await cash.getByRole('button', { name: 'Save Cash Entry' }).click();
  const cashLedger = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-cash-ledger') || '{"transactions":[]}'));
  expect(cashLedger.transactions).toHaveLength(1);
  expect(cashLedger.transactions[0]).toMatchObject({ amount: 500, date: yesterday, kind: 'in' });
  await page.getByRole('button', { name: /Cash Balance/ }).click();
  const cashToday = page.locator('.quick-entry-dialog');
  await cashToday.locator('.amount-chips').getByRole('button', { name: '₹100' }).click();
  await cashToday.getByRole('button', { name: 'Today' }).click();
  await cashToday.getByRole('button', { name: 'Save Cash Entry' }).click();
  const today = await page.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  const cashAfterToday = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-cash-ledger') || '{"transactions":[]}'));
  expect(cashAfterToday.transactions[1]).toMatchObject({ amount: 100, date: today, kind: 'in' });

  await page.getByRole('button', { name: /Kharcha Add Karein/ }).click();
  let expense = page.locator('.quick-entry-dialog');
  await expense.locator('.amount-chips').getByRole('button', { name: '₹200' }).click();
  await expense.getByRole('button', { name: 'Bus / Auto' }).click();
  await expense.getByRole('button', { name: 'Yesterday' }).click();
  await expense.getByRole('button', { name: 'Save Kharcha' }).click();
  let expenses = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-expenses') || '[]'));
  expect(expenses[0]).toMatchObject({ amount: 200, category: 'Bus / Auto', date: yesterday });

  await page.getByRole('button', { name: /Kharcha Add Karein/ }).click();
  expense = page.locator('.quick-entry-dialog');
  await expense.locator('input[placeholder="Add custom category"]').fill('QA Custom');
  await expense.getByRole('button', { name: 'Add', exact: true }).click();
  await expense.locator('input[type="number"]').fill('35');
  await expense.getByRole('button', { name: 'Today' }).click();
  await expense.getByRole('button', { name: 'Save Kharcha' }).click();
  expenses = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-expenses') || '[]'));
  expect(expenses).toHaveLength(2);
  expect(expenses[1]).toMatchObject({ amount: 35, category: 'QA Custom' });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-expense-categories') || '[]'))).toContain('QA Custom');
});

test('Customer ledger Liya action records the exact received amount', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  const form = page.locator('.new-entry-screen');
  await form.locator('.entry-kind-toggle').getByRole('button', { name: /Liya/ }).click();
  await form.locator('input[type="number"]').fill('50');
  await form.getByRole('button', { name: 'Save / Add Entry' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries.at(-1)).toMatchObject({ kind: 'received', amount: 50 });
});

test('Customer ledger Paise diye action records money credit in the selected payment mode', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  const form = page.locator('.new-entry-screen');
  await form.locator('.entry-kind-toggle').getByRole('button', { name: /Diya/ }).click();
  await form.getByRole('button', { name: 'Paise diye' }).click();
  await form.locator('input[type="number"]').fill('60');
  await form.locator('select').selectOption('Bank');
  await form.getByRole('button', { name: 'Save / Add Entry' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries.at(-1)).toMatchObject({ kind: 'given', givenType: 'money', amount: 60, paymentMode: 'Bank' });
});

test('Customer ledger Edit updates the selected original transaction without changing its ID', async ({ page }) => {
  const source = seedCustomer();
  source.entries[0].date = '2026-12-30';
  await seedLedger(page, { people: [source] });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  const originalRow = page.locator('.customer-profile-history-list .entry').filter({ hasText: 'QA opening due' });
  await originalRow.getByRole('button', { name: 'Edit', exact: true }).click();
  const edit = page.locator('.new-entry-screen');
  await edit.locator('input[type="number"]').fill('55');
  await edit.getByRole('button', { name: 'Save / Add Entry' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries.find(entry => entry.id === 'qa-entry-1')).toMatchObject({ id: 'qa-entry-1', amount: 55, kind: 'given' });
});

test('Recycle Bin restores a deleted entry from the Settings list without changing source fields', async ({ page }) => {
  const deleted = { ...seedCustomer(), entries: [{ ...seedCustomer().entries[0], deletedAt: '2027-01-01T00:00:00.000Z' }] };
  await seedLedger(page, { people: [deleted] });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(person.entries[0].deletedAt).toBeUndefined();
  expect(person.entries[0]).toMatchObject({ id: 'qa-entry-1', amount: 200, kind: 'given' });
});

test('Settings UPI setup saves, generates, downloads, shares, edits and removes payment details', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__shareCalls = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push(data); } });
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Payment UPI \/ QR/ }).click();
  const setup = page.locator('.payment-qr-dialog');
  await setup.locator('input[placeholder="name@bank"]').fill('shop@okaxis');
  await setup.locator('input[placeholder="Shop name"]').fill('QA Shop');
  await setup.getByRole('button', { name: 'Save UPI & Generate QR' }).click();
  await expect(page.locator('.payment-qr-large')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => localStorage.getItem('khatapro-upi-id'))).toBe('shop@okaxis');
  expect(await page.evaluate(() => localStorage.getItem('khatapro-upi-name'))).toBe('QA Shop');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download QR' }).click(),
  ]);
  expect(download.suggestedFilename()).toContain('KhataPro_Payment_QR');
  await page.getByRole('button', { name: 'WhatsApp Bhejo' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);

  await page.getByRole('button', { name: 'Edit UPI' }).click();
  await page.locator('.payment-qr-dialog input[placeholder="name@bank"]').fill('newshop@okaxis');
  await page.locator('.payment-qr-dialog').getByRole('button', { name: 'Save UPI & Generate QR' }).click();
  expect(await page.evaluate(() => localStorage.getItem('khatapro-upi-id'))).toBe('newshop@okaxis');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Remove UPI' }).click();
  expect(await page.evaluate(() => localStorage.getItem('khatapro-upi-id'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('khatapro-upi-name'))).toBeNull();
});

test('Installed PWA opens Payment QR and Share Report QR after an offline reload', async ({ page, context }) => {
  page.on('console', message => { if (message.type() === 'error') console.log('OFFLINE_QR_CONSOLE_ERROR', message.text()); });
  page.on('pageerror', error => console.log('OFFLINE_QR_PAGE_ERROR', error.stack || error.message));
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__bill-upi-seeded')) {
      localStorage.setItem('khatapro-upi-id', 'shop@okaxis');
      localStorage.setItem('khatapro-upi-name', 'QA Shop');
      sessionStorage.setItem('__bill-upi-seeded', 'true');
    }
  });
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  expect(await page.evaluate(() => ({ id: localStorage.getItem('khatapro-upi-id'), name: localStorage.getItem('khatapro-upi-name') }))).toEqual({ id: 'shop@okaxis', name: 'QA Shop' });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Payment UPI \/ QR/ }).click();
  await expect(page.getByRole('heading', { name: 'Mera Payment QR' })).toBeVisible();
  await expect(page.locator('.payment-qr-large')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.payment-qr-large')).toHaveAttribute('src', /data:image/);
  await page.locator('.fullpage-modal-overlay').click({ position: { x: 4, y: 4 } });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.offline-banner')).toBeVisible();
  expect(await page.evaluate(() => ({ id: localStorage.getItem('khatapro-upi-id'), name: localStorage.getItem('khatapro-upi-name') }))).toEqual({ id: 'shop@okaxis', name: 'QA Shop' });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Payment UPI \/ QR/ }).click();
  await expect(page.locator('.payment-qr-large')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.payment-qr-large')).toHaveAttribute('src', /data:image/);
  await page.locator('.fullpage-modal-overlay').click({ position: { x: 4, y: 4 } });

  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.locator('details.wallet-report-section > summary').click();
  await page.getByRole('button', { name: 'Share Report' }).click();
  await page.getByRole('button', { name: 'Select All' }).click();
  await page.getByRole('button', { name: 'Generate Report / Bill' }).click();
  const reportQr = page.locator('.report-receipt-qr img[alt="UPI Payment QR"]');
  await expect(reportQr).toBeVisible({ timeout: 15000 });
  await expect(reportQr).toHaveAttribute('src', /data:image/);
});

test('Reminder Payment QR uses saved UPI details and includes the customer payment request', async ({ page }) => {
  await seedLedger(page);
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-upi-id', 'shop@okaxis');
    localStorage.setItem('khatapro-upi-name', 'QA Shop');
    (window as any).__shareCalls = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push(data); } });
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: /Reminder Screen/ }).click();
  await page.getByRole('button', { name: 'Payment QR Bhejo' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  const shared = await page.evaluate(() => ({ text: (window as any).__shareCalls[0].text, fileCount: (window as any).__shareCalls[0].files?.length || 0 }));
  expect(shared.text).toContain('QA Reminder Customer');
  expect(shared.fileCount).toBe(1);
});

test('Share Report WhatsApp, Copy, Save Image and Print actions perform their output', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__shareCalls = [];
    (window as any).__copiedText = '';
    (window as any).__printCalled = false;
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push({ title: data.title, text: data.text, fileCount: data.files?.length || 0 }); } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { (window as any).__copiedText = value; } } });
    window.open = (() => ({ document: { open() {}, write() {}, close() {} }, focus() {}, print() { (window as any).__printCalled = true; } })) as any;
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Mera Hisaab' }).click();
  await page.locator('details.wallet-report-section > summary').click();
  await page.getByRole('button', { name: 'Share Report' }).click();
  await page.getByRole('button', { name: 'Select All' }).click();
  await page.getByRole('button', { name: 'Generate Report / Bill' }).click();
  const actions = page.locator('.report-receipt-actions');
  await actions.getByRole('button', { name: 'WhatsApp Share' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  await actions.getByRole('button', { name: 'Copy as Text' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__copiedText.length)).toBeGreaterThan(20);
  const [imageDownload] = await Promise.all([page.waitForEvent('download'), actions.getByRole('button', { name: 'Save as Image' }).click()]);
  expect(imageDownload.suggestedFilename()).toContain('.png');
  await actions.getByRole('button', { name: 'Download PDF / Print' }).click();
  expect(await page.evaluate(() => (window as any).__printCalled)).toBe(true);
});

test('Customer Bill language selector changes screen, share text and PDF independently of app language', async ({ page }) => {
  await seedLedger(page, { people: [{ ...seedCustomer(), entries: [
    { id: 'same-day-b', date: '2027-01-02', kind: 'given', amount: 20, note: 'Second saved entry', createdAt: '2027-01-02T10:02:00.000Z' },
    { id: 'same-day-a', date: '2027-01-02', kind: 'given', amount: 10, note: 'First saved entry', createdAt: '2027-01-02T10:01:00.000Z' },
  ] }] });
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-language', 'hinglish');
    localStorage.setItem('khatapro-upi-id', 'shop@okaxis');
    (window as any).__shareCalls = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push(data); } });
    window.open = (() => ({ document: { write: (html: string) => { (window as any).__printedHtml = html; }, close() {} }, focus() {}, print() {} })) as any;
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const bill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(bill.getByRole('combobox', { name: 'Bill language' })).toHaveValue('hinglish');
  let dates = await bill.locator('.customer-bill-row:not(.customer-bill-row-head) span:first-child').allTextContents();
  expect(dates).toEqual(['2027-01-02', '2027-01-02']);
  let details = await bill.locator('.customer-bill-row:not(.customer-bill-row-head) span:nth-child(2)').allTextContents();
  expect(details).toEqual(['First saved entry', 'Second saved entry']);
  await bill.getByRole('combobox', { name: 'Bill language' }).selectOption('en');
  await expect(bill).toContainText('Shop:');
  await expect(bill).toContainText('Customer:');
  await bill.getByRole('button', { name: 'Share Bill' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  expect((await page.evaluate(() => (window as any).__shareCalls[0].text)) as string).toContain('Shop:');
  expect((await page.evaluate(() => (window as any).__shareCalls[0].text)) as string).toContain('https://khatabol-zfvx.onrender.com');
  await bill.getByRole('button', { name: 'PDF / Print' }).click();
  expect(await page.evaluate(() => (window as any).__printedHtml)).toContain('Shop:');
  await page.locator('.report-share-overlay').click({ position: { x: 2, y: 2 } });
});

test('Customer statement and bill share actions include the customer and create downloadable bill image', async ({ page }) => {
  await seedLedger(page, { people: [{ ...seedCustomer(), phone: '9876543210' }] });
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-upi-id', 'shop@okaxis');
    localStorage.setItem('khatapro-upi-name', 'QA Shop');
    (window as any).__shareCalls = [];
    (window as any).__openedUrls = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push({ title: data.title, text: data.text, fileCount: data.files?.length || 0 }); } });
    window.open = ((url: string) => { (window as any).__openedUrls.push(url); return null; }) as any;
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Share Statement Summary on WhatsApp' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__openedUrls.length)).toBe(1);
  expect(await page.evaluate(() => (window as any).__openedUrls[0])).toContain('wa.me');
  await page.getByRole('button', { name: 'Share Full Statement' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const bill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(bill).toBeVisible();
  await bill.getByRole('button', { name: 'Share Bill' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(2);
  const billShare = await page.evaluate(() => (window as any).__shareCalls[1]);
  expect(billShare.text).toContain('KhataPro free me use karein: https://khatabol-zfvx.onrender.com');
  expect(billShare.text).not.toContain('upi://pay');
  expect(billShare.fileCount).toBeGreaterThan(0);
  const [billDownload] = await Promise.all([page.waitForEvent('download'), bill.getByRole('button', { name: 'Save as Image' }).click()]);
  expect(billDownload.suggestedFilename()).toContain('KhataPro');
});

test('Backup reminder Later, WhatsApp backup share and both Share App buttons work', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-02T10:00:00Z') });
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-installed-at', '2026-12-01T00:00:00.000Z');
    localStorage.setItem('khatapro-last-backup', '2026-12-01T00:00:00.000Z');
    localStorage.setItem('khatapro-auto-backup-reminder', 'true');
    (window as any).__shareCalls = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => { (window as any).__shareCalls.push({ title: data.title, text: data.text, url: data.url, fileCount: data.files?.length || 0 }); } });
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.clock.fastForward(60_000);
  const reminder = page.locator('.backup-reminder-card');
  await expect(reminder).toBeVisible();
  await reminder.getByRole('button', { name: 'Baad me' }).click();
  await expect(reminder).toHaveCount(0);
  expect(Number(await page.evaluate(() => localStorage.getItem('khatapro-backup-reminder-snooze')))).toBeGreaterThan(Date.now());

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Backup Share on WhatsApp' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  expect(await page.evaluate(() => (window as any).__shareCalls[0].fileCount)).toBe(1);
  await page.getByRole('button', { name: 'Share App' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(2);
  expect(await page.evaluate(() => (window as any).__shareCalls[1].url)).toContain('http');
  await page.getByRole('button', { name: 'Bazaar' }).click();
  await page.getByRole('button', { name: 'Share App' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(3);
});

test('Backup reminder Backup button downloads JSON and preserves the local customer ledger', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-02T10:00:00Z') });
  await seedLedger(page);
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-installed-at', '2026-12-01T00:00:00.000Z');
    localStorage.setItem('khatapro-last-backup', '2026-12-01T00:00:00.000Z');
    localStorage.setItem('khatapro-auto-backup-reminder', 'true');
  });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.clock.fastForward(60_000);
  const reminder = page.locator('.backup-reminder-card');
  await expect(reminder).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    reminder.getByRole('button', { name: 'Backup' }).click(),
  ]);
  expect(download.suggestedFilename()).toContain('KhataPro_Backup');
  await expect(reminder).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]'));
  expect(saved[0]).toMatchObject({ id: 'qa-customer-1', name: 'QA Reminder Customer' });
  expect(saved[0].entries[0]).toMatchObject({ id: 'qa-entry-1', amount: 200 });
});

test('Customer list Show 100 more customers reveals the remaining customers', async ({ page }) => {
  const people = Array.from({ length: 105 }, (_, index) => ({ id: 'bulk-' + index, name: 'Bulk Customer ' + index, phone: '', entries: [] }));
  await page.addInitScript((rows) => localStorage.setItem('khatapro-data', JSON.stringify(rows)), people);
  await mockUserBackend(page);
  await page.goto('/');
  await expect(page.locator('button.person')).toHaveCount(100);
  await page.getByRole('button', { name: /Show 100 more customers|Aur 100 customers dekhein/ }).click();
  await expect(page.locator('button.person')).toHaveCount(105);
  await expect(page.getByRole('button', { name: /Bulk Customer 104/ })).toBeVisible();
});

test('Quick customer picker changes customer, selects Liya payment and saves to the chosen customer', async ({ page }) => {
  const first = seedCustomer({ id: 'quick-first', name: 'Quick First' });
  const second = seedCustomer({ id: 'quick-second', name: 'Quick Second', entries: [] });
  await seedLedger(page, { people: [first, second] });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Quick First/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  await page.getByRole('button', { name: 'Change' }).click();
  const picker = page.locator('.quick-customer-screen');
  await picker.getByRole('button', { name: 'Liya / Payment' }).click();
  await picker.getByRole('button', { name: /Quick Second/ }).click();
  const form = page.locator('.new-entry-screen');
  await expect(form.locator('.entry-kind-toggle button').nth(1)).toHaveClass(/on/);
  await form.locator('input[type="number"]').fill('35');
  await form.getByRole('button', { name: 'Save / Add Entry' }).click();
  const people = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]'));
  expect(people.find(person => person.id === 'quick-second').entries.at(-1)).toMatchObject({ kind: 'received', amount: 35 });
  expect(people.find(person => person.id === 'quick-first').entries).toHaveLength(1);
});

test('Quick customer picker Naya Customer add karein opens and saves a new customer', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  await page.getByRole('button', { name: 'Change' }).click();
  await page.locator('.quick-customer-screen').getByRole('button', { name: 'Naya Customer add karein' }).click();
  await page.getByPlaceholder('Customer name').fill('Quick Added Customer');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  const people = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]'));
  expect(people.find(person => person.name === 'Quick Added Customer')).toBeTruthy();
});

test('Customer camera picker, Remove photo and current-location action update only the form fields', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 19.076, longitude: 72.8777 });
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Add Customer/ }).click();
  await page.getByRole('button', { name: 'Set Current Location' }).click();
  await expect(page.locator('textarea').first()).toContainText('GPS 19.07600, 72.87770');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a6kAAAAASUVORK5CYII=', 'base64');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Camera' }).click()]);
  await chooser.setFiles({ name: 'camera-qa.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.photo-large img')).toBeVisible();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.locator('.photo-large img')).toHaveCount(0);
  await page.getByPlaceholder('Customer name').fill('Location QA Customer');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').find(p => p.name === 'Location QA Customer'));
  expect(person.address).toContain('GPS 19.07600, 72.87770');
  expect(person.photo).toBeUndefined();
});

test('Customer ledger amount chip and Today/Yesterday shortcuts persist the chosen date and amount', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  const form = page.locator('.new-entry-screen');
  const amountChip = form.locator('.amount-chips').getByRole('button', { name: '₹100' });
  await amountChip.click();
  await form.getByRole('button', { name: 'Today' }).click();
  const today = await page.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  await form.getByRole('button', { name: 'Yesterday' }).click();
  const yesterday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  await form.locator('.new-entry-scroll > .seg').nth(1).getByRole('button', { name: /Maal udhaar/ }).click();
  await form.getByRole('button', { name: 'Save / Add Entry' }).click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  expect(today).not.toBe(yesterday);
  expect(person.entries.at(-1)).toMatchObject({ kind: 'given', givenType: 'goods', amount: 100, date: yesterday, paymentMode: 'Udhaar' });
});

test('Entry Camera / Gallery photo is saved on the correct ledger entry', async ({ page }) => {
  await seedLedger(page);
  await mockUserBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: /QA Reminder Customer/ }).click();
  await page.getByRole('button', { name: 'Add Entry' }).click();
  const form = page.locator('.new-entry-screen');
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#ffffff"/><circle cx="60" cy="60" r="42" fill="#236b35"/></svg>');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), form.getByRole('button', { name: 'Camera / Gallery' }).click()]);
  await chooser.setFiles({ name: 'entry-slip.svg', mimeType: 'image/svg+xml', buffer: svg });
  await expect(form.locator('.reminder-slip')).toBeVisible({ timeout: 10000 });
  await expect(form.locator('.reminder-slip')).toHaveAttribute('src', /data:image/);
  await form.locator('.entry-kind-toggle').getByRole('button', { name: /Diya/ }).click();
  await form.locator('.new-entry-scroll > .seg').nth(1).getByRole('button', { name: /Maal udhaar/ }).click();
  await form.locator('.amount-chips').getByRole('button', { name: '₹50' }).first().click();
  await form.getByRole('button', { name: 'Yesterday' }).click();
  const saveButton = form.getByRole('button', { name: 'Save / Add Entry' });
  await expect(saveButton).toBeEnabled();
  await saveButton.click();
  const person = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]')[0]);
  const yesterday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  console.log('ENTRY_PHOTO_QA', JSON.stringify(person.entries.map(entry => ({ id: entry.id, amount: entry.amount, hasPhoto: !!entry.photo, mime: entry.photo?.slice(0, 24) }))));
  const savedEntry = person.entries.find(entry => entry.amount === 50);
  expect(savedEntry).toBeTruthy();
  expect(savedEntry.photo.startsWith('data:image/')).toBe(true);
  expect(savedEntry).toMatchObject({ kind: 'given', amount: 50, date: yesterday });
});

test('Batch reminder opens for multiple overdue customers and opens the selected customer reminder', async ({ page }) => {
  const a = seedCustomer({ id: 'due-a', name: 'Batch Due A', entries: [{ id: 'due-a-entry', kind: 'given', givenType: 'money', amount: 90, paymentMode: 'Cash', date: '2026-12-01', dueDate: '2026-12-10' }] });
  const b = seedCustomer({ id: 'due-b', name: 'Batch Due B', entries: [{ id: 'due-b-entry', kind: 'given', givenType: 'money', amount: 120, paymentMode: 'Cash', date: '2026-12-01', dueDate: '2026-12-10' }] });
  await seedLedger(page, { people: [a, b] });
  await page.addInitScript(() => localStorage.setItem('khatapro-auto-reminder', 'true'));
  await mockUserBackend(page);
  await page.goto('/');
  const batch = page.locator('.reminder-overlay .reminder-screen');
  await expect(batch).toContainText('Batch Due A');
  await expect(batch).toContainText('Batch Due B');
  await batch.getByRole('button', { name: /Batch Due A/ }).click();
  await expect(page.locator('.reminder-overlay .reminder-screen')).toContainText('Reminder');
  await expect(page.locator('.reminder-overlay .reminder-screen')).toContainText('₹90');
});

test('Customer Gallery photo is compressed, saved, copied to IndexedDB and preserved in localStorage', async ({ page }) => {
  await mockUserBackend(page);
  await page.goto('http://127.0.0.1:4175/');
  await page.getByRole('button', { name: /Add Customer/ }).click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a6kAAAAASUVORK5CYII=', 'base64');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Gallery' }).click()]);
  await chooser.setFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.photo-large img')).toBeVisible();
  await page.getByPlaceholder('Customer name').fill('Photo QA Customer');
  await page.getByRole('button', { name: /Save Customer/ }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').find(p => p.name === 'Photo QA Customer')?.photo?.startsWith('data:image/'))).toBe(true);
  const copied = await page.evaluate(async () => new Promise((resolve) => {
    const request = indexedDB.open('khatapro-media', 1);
    request.onsuccess = () => {
      const tx = request.result.transaction('photos', 'readonly');
      const get = tx.objectStore('photos').get('customer:' + JSON.parse(localStorage.getItem('khatapro-data') || '[]').find(p => p.name === 'Photo QA Customer').id);
      get.onsuccess = () => resolve(!!get.result);
      get.onerror = () => resolve(false);
    };
    request.onerror = () => resolve(false);
  }));
  expect(copied).toBe(true);
});


test('Customer Bill screen, WhatsApp text, image and PDF use the full same ledger for due, clear and advance', async ({ page }) => {
  const due = seedCustomer({ id: 'bill-due', name: 'Bill Due', entries: [
    { id: 'due-1', kind: 'given', givenType: 'money', amount: 100, paymentMode: 'Cash', date: '2027-01-01', note: 'First credit' },
    { id: 'due-2', kind: 'received', amount: 25, paymentMode: 'Cash', date: '2027-01-02', note: 'Partial jama' },
    { id: 'due-deleted', kind: 'given', amount: 500, paymentMode: 'Cash', date: '2027-01-03', note: 'Deleted row', deletedAt: '2027-01-04T00:00:00.000Z' },
  ] });
  const clear = seedCustomer({ id: 'bill-clear', name: 'Bill Clear', entries: [
    { id: 'clear-1', kind: 'given', amount: 50, paymentMode: 'Cash', date: '2027-01-01', note: 'Credit' },
    { id: 'clear-2', kind: 'received', amount: 50, paymentMode: 'Cash', date: '2027-01-02', note: 'Paid' },
  ] });
  const advance = seedCustomer({ id: 'bill-advance', name: 'Bill Advance', entries: [
    { id: 'advance-1', kind: 'received', amount: 75, paymentMode: 'Cash', date: '2027-01-01', note: 'Extra payment' },
  ] });
  const long = seedCustomer({ id: 'bill-long', name: 'Bill Long Ledger', entries: Array.from({ length: 120 }, (_, index) => ({
    id: 'long-' + index, kind: 'given', givenType: 'money', amount: 1, paymentMode: 'Cash',
    date: '2027-01-' + String((index % 28) + 1).padStart(2, '0'), note: 'Long entry ' + index,
  })) });
  await seedLedger(page, { people: [due, clear, advance, long] });
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-upi-id', 'shop@okaxis');
    localStorage.setItem('khatapro-upi-name', 'QA Shop');
    const previousShareCount = Number(sessionStorage.getItem('__bill-share-count') || '0');
    (window as any).__shareCalls = Array.from({ length: previousShareCount }, () => ({}));
    (window as any).__printedHtml = '';
    (window as any).__printCalled = false;
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: any) => {
      (window as any).__shareCalls.push(data);
      sessionStorage.setItem('__bill-share-count', String((window as any).__shareCalls.length));
    } });
    window.open = (() => ({ document: {
      write: (html: string) => { (window as any).__printedHtml = html; },
      close: () => {},
    }, focus: () => {}, print: () => { (window as any).__printCalled = true; } })) as any;
  });
  await mockUserBackend(page);
  await page.goto('/');

  await page.getByRole('button', { name: /Bill Due/ }).click();
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const dueBill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(dueBill).toBeVisible();
  await expect(dueBill.locator('.customer-bill-row')).toHaveCount(3);
  await expect(dueBill).toContainText('First credit');
  await expect(dueBill).toContainText('Partial jama');
  await expect(dueBill).not.toContainText('Deleted row');
  await expect(dueBill).toContainText('Baaki');
  await expect(dueBill.locator('.customer-bill-qr')).toBeVisible();
  const rowDates = await dueBill.locator('.customer-bill-row:not(.customer-bill-row-head) span:first-child').allTextContents();
  expect(rowDates).toEqual(['2027-01-01', '2027-01-02']);
  await dueBill.getByRole('button', { name: 'Share Bill' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(1);
  const sharedText = await page.evaluate(() => (window as any).__shareCalls[0].text);
  expect(sharedText).toContain('First credit');
  expect(sharedText).toContain('Partial jama');
  expect(sharedText).toContain('Total Udhaar');
  expect(sharedText).toContain('Total Jama');
  expect(sharedText).toContain('Baaki');
  await dueBill.getByRole('button', { name: 'PDF / Print' }).click();
  const printed = await page.evaluate(() => (window as any).__printedHtml);
  expect(printed).toContain('First credit');
  expect(printed).toContain('Partial jama');
  expect(printed).toContain('Scan to Pay');
  await expect.poll(() => page.evaluate(() => (window as any).__printCalled)).toBe(true);
  await page.locator('.report-share-overlay').click({ position: { x: 2, y: 2 } });
  await page.evaluate(() => { localStorage.removeItem('khatapro-upi-id'); localStorage.removeItem('khatapro-upi-name'); });
  await page.reload();

  await page.getByRole('button', { name: /Bill Clear/ }).click();
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const clearBill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(clearBill).toContainText('Hisaab Clear');
  await expect(clearBill.locator('.customer-bill-qr')).toHaveCount(0);
  await page.locator('.report-share-overlay').click({ position: { x: 2, y: 2 } });
  await page.goBack();
  await expect(page.locator('.customer-profile-overlay')).toHaveCount(0);

  await page.getByRole('button', { name: /Bill Advance/ }).click();
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const advanceBill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(advanceBill.locator('.customer-bill-status')).toContainText('Aapka ₹75.00 advance jama hai');
  await expect(advanceBill.locator('.customer-bill-qr')).toHaveCount(0);
  await page.locator('.report-share-overlay').click({ position: { x: 2, y: 2 } });
  await page.evaluate(() => { localStorage.setItem('khatapro-upi-id', 'shop@okaxis'); localStorage.setItem('khatapro-upi-name', 'QA Shop'); });
  await page.reload();

  await page.getByRole('button', { name: /Bill Long Ledger/ }).click();
  await page.getByRole('button', { name: 'Share Bill' }).click();
  const longBill = page.getByRole('dialog', { name: 'Customer Bill' });
  await expect(longBill.locator('.customer-bill-row')).toHaveCount(121);
  await expect(longBill.locator('.customer-bill-preview img')).toHaveCount(0);
  await expect(longBill.locator('.customer-bill-action-bar button')).toHaveCount(3);
  await expect(longBill).toContainText('Long entry 119');
  await longBill.getByRole('button', { name: 'Share Bill' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shareCalls.length)).toBe(2);
  expect(await page.evaluate(() => (window as any).__shareCalls[1].text)).toContain('Long entry 119');
  expect(await page.evaluate(() => (window as any).__shareCalls[1].files.length)).toBe(2);
});

test('Startup snapshot failure blocks the app, offers a raw backup and leaves local data untouched', async ({ page }) => {
  const raw = '[{"id":"preserve-me","name":"Existing customer","entries":[]}]';
  await page.addInitScript((value) => {
    localStorage.setItem('khatapro-data', value);
    Object.defineProperty(window, 'indexedDB', {
      configurable: true,
      value: { open() { throw new Error('QuotaExceededError: simulated full storage'); } },
    });
  }, raw);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'KhataPro safety check ruk gaya' })).toBeVisible();
  await expect(page.getByText(/App ne koi customer, entry, balance ya photo write nahi ki/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download full data backup' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Add Customer/ })).toHaveCount(0);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download full data backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('KhataPro_Raw_Recovery_Backup.json');
  const unchanged = await page.evaluate(() => localStorage.getItem('khatapro-data'));
  expect(unchanged).toBe(raw);
});
