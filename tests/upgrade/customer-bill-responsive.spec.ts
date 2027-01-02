import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const mode = process.env.BILL_CAPTURE_MODE || 'after';
const output = process.env.BILL_CAPTURE_DIR || 'artifacts/customer-bill';
const customerName = 'Shree-Mahalakshmi-Trading-and-Wholesale-Customer-Name-That-Must-Wrap-Without-Hiding-Any-Characters-ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const longNote = 'Customer requested a detailed written explanation for this transaction including product names, delivery information, payment reference, and a complete note that must wrap naturally onto additional lines without truncation or ellipsis.';

async function mockBackend(page, shareSupported = false) {
  await page.addInitScript((supported) => {
    if (supported) {
      window.__sharePayload = null;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => !!data?.files?.length });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async data => {
        window.__sharePayload = { title: data.title, text: data.text, fileCount: data.files?.length || 0, fileName: data.files?.[0]?.name, fileType: data.files?.[0]?.type };
      } });
    } else {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined });
    }
  }, shareSupported);
  await page.route('**/functions/v1/khatapro-control**', async route => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('action') === 'config') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ config: { upiId: 'merchant@upi', upiName: 'KhataPro Payments and Services', adEnabled: false, deals: [], notice: '' } }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
}

function stressEntries() {
  return Array.from({ length: 108 }, (_, index) => {
    const kind = index % 4 === 3 ? 'received' : 'given';
    const entry = {
      id: 'responsive-entry-' + String(index + 1).padStart(3, '0'),
      kind,
      amount: index === 0 ? 9999999 : 1250.75 + index,
      note: index === 0 ? longNote : 'Entry reference ' + (index + 1) + ' with full ledger detail.',
      date: '2026-01-02',
      paymentMode: index % 2 ? 'UPI' : 'Cash',
    };
    if (kind === 'given') entry.givenType = 'money';
    return entry;
  });
}

async function seed(page, language) {
  await page.addInitScript(() => {
    const originalFillText = CanvasRenderingContext2D.prototype.fillText;
    window.__khataBillCanvasText = [];
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
      window.__khataBillCanvasText.push(String(text));
      return originalFillText.call(this, text, ...args);
    };
  });
  await page.addInitScript(({ name, entries, lang }) => {
    window.print = () => {}; 
    localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'responsive-customer', name, phone: '9876543210', reminder_paused: true, entries }]));
    localStorage.setItem('khatapro-upi-id', 'merchant@upi');
    localStorage.setItem('khatapro-upi-name', 'KhataPro Payments and Services');
    localStorage.setItem('khatapro-business-phone', '9999999999');
    localStorage.setItem('khatapro-language', lang);
  }, { name: customerName, entries: stressEntries(), lang: language });
}

async function noOverlap(page) {
  return page.evaluate(() => {
    const modal = document.querySelector('.customer-bill-modal');
    const ledger = document.querySelector('.customer-bill-ledger');
    const rows = [...document.querySelectorAll('.customer-bill-row:not(.customer-bill-row-head)')];
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const rect = modal.getBoundingClientRect();
    const outsideViewport = rect.left < -1 || rect.right > viewport.width + 1 || rect.top < -1 || rect.bottom > viewport.height + 1;
    const overflow = (el) => el.scrollWidth > el.clientWidth + 1;
    const visible = (el) => {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0;
    };
    const outsideElements = [...modal.querySelectorAll('button,img,h2,h3,p,small,span,strong')]
      .filter(visible)
      .filter(el => {
        const box = el.getBoundingClientRect();
        return box.left < rect.left - 1 || box.right > rect.right + 1 || box.left < -1 || box.right > viewport.width + 1;
      })
      .map(el => ({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 80) }));
    const overlaps = rows.flatMap(row => {
      const cells = [...row.children].filter(visible);
      const found = [];
      cells.forEach((a, i) => cells.slice(i + 1).forEach(b => {
        const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        if (x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1) {
          found.push([a.textContent?.trim(), b.textContent?.trim()]);
        }
      }));
      return found;
    });
    const sections = [...modal.children].filter(visible);
    const sectionOverlaps = [];
    sections.forEach((a, i) => sections.slice(i + 1).forEach(b => {
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
      if (x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1) {
        sectionOverlaps.push([a.className, b.className]);
      }
    }));
    return {
      outsideViewport,
      modalOverflowX: overflow(modal),
      ledgerOverflowX: overflow(ledger),
      outsideElements,
      overlaps,
      sectionOverlaps,
      rows: rows.length,
    };
  });
}

for (const width of [320, 360, 412]) {
  for (const language of ['hinglish', 'hi', 'en', 'ur']) {
    test('Customer Bill full-content layout ' + width + 'px ' + language, async ({ page }) => {
      test.setTimeout(60000);
      fs.mkdirSync(output, { recursive: true });
      await page.setViewportSize({ width, height: 852 });
      await mockBackend(page);
      await seed(page, language);
      await page.goto('/');
      await expect(page.locator('.app')).toHaveAttribute('dir', language === 'ur' ? 'rtl' : 'ltr');
      await page.locator('button.person').filter({ hasText: customerName }).first().click();
      await page.locator('.customer-profile-history-head button').click();
      const modal = page.locator('.customer-bill-modal');
      await expect(modal).toBeVisible({ timeout: 15000 });
      await expect(modal.locator('.customer-bill-row:not(.customer-bill-row-head)')).toHaveCount(108);
      await expect(modal.locator('.customer-bill-qr')).toBeVisible();
      const appFooter = ({hinglish:'KhataPro free me use karein',hi:'खाताप्रो मुफ्त में इस्तेमाल करें',en:'Use KhataPro for free',ur:'خاتاپرو مفت استعمال کریں'})[language] + ': https://khatabol-zfvx.onrender.com';
      await expect(modal.locator('.customer-bill-footer')).toContainText(appFooter);
      await expect.poll(() => page.evaluate(() => window.__khataBillCanvasText?.some(text => String(text).includes('https://khatabol-zfvx.onrender.com')))).toBe(true);
      await expect(modal.locator('.customer-bill-preview')).toHaveCount(mode === 'after' ? 0 : 1);
      const suffix = width + '-' + language;
      await page.screenshot({ path: path.join(output, mode + '-screen-' + suffix + '.png'), fullPage: true });
      const images = modal.locator('.customer-bill-preview img');
      const imageCount = await images.count();
      expect(imageCount).toBe(mode === 'after' ? 0 : 1);
      const actionBar = modal.locator(mode === 'after' ? '.customer-bill-action-bar' : '.report-receipt-actions');
      await expect(actionBar).toBeVisible();
      await expect(actionBar.locator('button')).toHaveCount(3);
      for (const button of await actionBar.locator('button').all()) { const box = await button.boundingBox(); expect(box && box.width > 0 && box.height >= 44).toBeTruthy(); expect(box.y + box.height).toBeLessThanOrEqual(852); }
      if (mode === 'after') {
        await expect(modal.locator('.customer-bill-header')).toContainText('KhataPro Payments and Services');
        await expect(modal.locator('.customer-bill-header')).toContainText('9999999999');
        await expect(modal.locator('.customer-bill-header')).toContainText(customerName);
        const firstRowText = await modal.locator('.customer-bill-row:not(.customer-bill-row-head)').first().innerText();
        expect(firstRowText).toContain(longNote);
        expect(firstRowText).toContain(language === 'ur' ? '9,999,999' : '99,99,999');
      }
      for (let index = 0; index < imageCount; index++) {
        const image = images.nth(index);
        await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth === 1200)).toBe(true);
        const source = await image.getAttribute('src');
        expect(source?.startsWith('data:image/png;base64,')).toBe(true);
        fs.writeFileSync(path.join(output, mode + '-raw-saved-image-' + suffix + '-page-' + (index + 1) + '.png'), Buffer.from(source.split(',')[1], 'base64'));
        await image.screenshot({ path: path.join(output, mode + '-saved-image-' + suffix + '-page-' + (index + 1) + '.png') });
      }
      if (mode === 'after') {
        const layout = await noOverlap(page);
        expect(layout.outsideViewport, JSON.stringify(layout)).toBe(false);
        expect(layout.modalOverflowX, JSON.stringify(layout)).toBe(false);
        expect(layout.ledgerOverflowX, JSON.stringify(layout)).toBe(false);
        expect(layout.outsideElements, JSON.stringify(layout)).toEqual([]);
        expect(layout.overlaps, JSON.stringify(layout)).toEqual([]);
        expect(layout.sectionOverlaps, JSON.stringify(layout)).toEqual([]);
        expect(layout.rows).toBe(108);
      }
      const shareDownloadPromise = page.waitForEvent('download');
      const sharePopupPromise = page.waitForEvent('popup');
      const shareDialogPromise = page.waitForEvent('dialog').then(async dialog => {
        expect(dialog.type()).toBe('alert');
        expect(dialog.message().trim().length).toBeGreaterThan(0);
        await dialog.accept();
        return dialog;
      });
      await actionBar.locator('button').nth(0).click();
      const shareDownload = await shareDownloadPromise;
      expect(shareDownload.suggestedFilename()).toMatch(/\.png$/);
      await shareDialogPromise;
      const sharePopup = await sharePopupPromise;
      const sharedText = new URL(sharePopup.url()).searchParams.get('text') || '';
      expect(sharedText).toContain(appFooter);
      expect(sharedText).not.toContain('upi://pay');
      await sharePopup.close();
      const downloadPromise = page.waitForEvent('download');
      await actionBar.locator('button').nth(1).click();
      const savedBill = await downloadPromise;
      expect(savedBill.suggestedFilename()).toMatch(/\.png$/);
      const popupPromise = page.waitForEvent('popup');
      await actionBar.locator('button').nth(2).click();
      const popup = await popupPromise;
      await popup.waitForLoadState('domcontentloaded');
      await popup.setViewportSize({ width, height: 852 });
      await popup.emulateMedia({ media: 'print' });
      await expect(popup.locator('tbody tr')).toHaveCount(108);
      await expect(popup.locator('.qr')).toHaveCount(1);
      await expect(popup.locator('.app-link')).toContainText(appFooter);
      await expect(popup.locator('.app-link a')).toHaveAttribute('href', 'https://khatabol-zfvx.onrender.com');
      await popup.screenshot({ path: path.join(output, mode + '-pdf-' + suffix + '.png'), fullPage: true });
      if (mode === 'after') {
        // Validate the actual PDF bytes produced by Chromium, not only the source HTML table.
        const pdfBytes = await popup.pdf({ printBackground: true, preferCSSPageSize: true });
        expect(pdfBytes.subarray(0, 5).toString()).toBe('%PDF-');
        const pdfPath = path.join(os.tmpdir(), 'khatapro-urdu-bill-' + suffix + '-' + process.pid + '.pdf');
        fs.writeFileSync(pdfPath, pdfBytes);
        const extractedPdfText = execFileSync('pdftotext', ['-layout', pdfPath, '-'], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
        fs.rmSync(pdfPath, { force: true });
        const normalizedPdfText = extractedPdfText.replace(/-\s+/g, '-').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
        expect(normalizedPdfText).toContain(customerName);
        const pdfSearchText = normalizedPdfText.replace(/[.,;:!?]/g, ' ');
        const noteStart = pdfSearchText.indexOf('Customer requested');
        expect(noteStart).toBeGreaterThanOrEqual(0);
        let noteCursor = noteStart;
        for (const word of longNote.replace(/[.,;:!?]/g, '').split(/\s+/)) {
          const nextWord = pdfSearchText.indexOf(word, noteCursor);
          expect(nextWord, 'Actual PDF is missing or reordering note word: ' + word).toBeGreaterThanOrEqual(noteCursor);
          expect(nextWord - noteCursor, 'Unexpected PDF content gap before note word: ' + word).toBeLessThan(100);
          noteCursor = nextWord + word.length;
        }
        for (let entryNumber = 2; entryNumber <= 108; entryNumber++) {
          const entryStart = pdfSearchText.indexOf('Entry reference ' + entryNumber);
          expect(entryStart, 'Actual PDF is missing entry ' + entryNumber).toBeGreaterThanOrEqual(0);
          let entryCursor = entryStart;
          for (const word of ['Entry', 'reference', String(entryNumber), 'with', 'full', 'ledger', 'detail']) {
            const nextWord = pdfSearchText.indexOf(word, entryCursor);
            expect(nextWord, 'Actual PDF entry ' + entryNumber + ' is missing/reordering ' + word).toBeGreaterThanOrEqual(entryCursor);
            expect(nextWord - entryCursor, 'Unexpected gap in actual PDF entry ' + entryNumber).toBeLessThan(100);
            entryCursor = nextWord + word.length;
          }
        }
        expect(normalizedPdfText).toContain(language === 'ur' ? '9,999,999' : '99,99,999');
        const pdfLayout = await popup.evaluate(() => {
          const cells = [...document.querySelectorAll('tbody td')];
          return {
            documentOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            badCells: cells.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent),
            cellFontSize: cells.length ? Number.parseFloat(getComputedStyle(cells[0]).fontSize) : 0,
            bodyFontSize: Number.parseFloat(getComputedStyle(document.body).fontSize),
            rows: document.querySelectorAll('tbody tr').length,
          };
        });
        expect(pdfLayout.documentOverflow, JSON.stringify(pdfLayout)).toBe(false);
        expect(pdfLayout.badCells, JSON.stringify(pdfLayout)).toEqual([]);
        expect(pdfLayout.rows).toBe(108);
        expect(pdfLayout.bodyFontSize, JSON.stringify(pdfLayout)).toBeGreaterThanOrEqual(16);
        expect(pdfLayout.cellFontSize, JSON.stringify(pdfLayout)).toBeGreaterThanOrEqual(14);
        const pdfText = await popup.locator('body').innerText();
        expect(pdfText).toContain(customerName);
        expect(pdfText).toContain(longNote);
        expect(pdfText).toContain(language === 'ur' ? '9,999,999' : '99,99,999');
        expect(await popup.locator('html').getAttribute('dir')).toBe(language === 'ur' ? 'rtl' : 'ltr');
      }
      await popup.close();
    });
  }
}


for (const width of [320, 360, 412]) {
  test('Customer Bill short UPI balance phone scroll ' + width + 'px', async ({ page }) => {
    test.setTimeout(60000);
    fs.mkdirSync(output, { recursive: true });
    await page.setViewportSize({ width, height: 852 });
    await mockBackend(page);
    await page.addInitScript(() => {
      window.print = () => {};
      const entries = [
        { id: 'phone-given-1', kind: 'given', givenType: 'money', amount: 1000, date: '2026-01-01', paymentMode: 'UPI', note: 'UPI saved payment' },
        { id: 'phone-received-1', kind: 'received', amount: 990, date: '2026-01-02', paymentMode: 'UPI', note: 'Part received by UPI' },
      ];
      localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'phone-customer', name: 'Phone Bill Customer', phone: '9876543210', reminder_paused: true, entries }]));
      localStorage.setItem('khatapro-upi-id', 'merchant@upi');
      localStorage.setItem('khatapro-upi-name', 'KhataPro Payments');
      localStorage.setItem('khatapro-language', 'hinglish');
    });
    await page.goto('/');
    await page.locator('button.person').filter({ hasText: 'Phone Bill Customer' }).first().click();
    await page.locator('.customer-profile-history-head button').click();
    const modal = page.locator('.customer-bill-modal');
    await expect(modal).toBeVisible({ timeout: 15000 });
    await expect(modal.locator('.customer-bill-row:not(.customer-bill-row-head)')).toHaveCount(2);
    await expect(modal.locator('.customer-bill-qr')).toBeVisible();
    await expect(modal.locator('.customer-bill-preview')).toHaveCount(mode === 'after' ? 0 : 1);
    const actionBar = modal.locator(mode === 'after' ? '.customer-bill-action-bar' : '.report-receipt-actions');
    await expect(actionBar).toBeVisible();
    await expect(actionBar.locator('button')).toHaveCount(3);
    for (const button of await actionBar.locator('button').all()) { const box = await button.boundingBox(); expect(box && box.width > 0 && box.height >= 44).toBeTruthy(); expect(box.y + box.height).toBeLessThanOrEqual(852); }
    await expect(modal.locator('.customer-bill-net')).toContainText('10');
    const suffix = 'phone-' + width;
    await page.screenshot({ path: path.join(output, mode + '-' + suffix + '-top.png'), fullPage: true });
    await modal.locator('.customer-bill-ledger').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(output, mode + '-' + suffix + '-scrolled.png'), fullPage: true });
    const shareDownloadPromise = page.waitForEvent('download');
    const sharePopupPromise = page.waitForEvent('popup');
    const shareDialogPromise = page.waitForEvent('dialog').then(async dialog => {
      expect(dialog.type()).toBe('alert');
      expect(dialog.message().trim().length).toBeGreaterThan(0);
      await dialog.accept();
      return dialog;
    });
    await actionBar.locator('button').nth(0).click();
    const shareDownload = await shareDownloadPromise;
    expect(shareDownload.suggestedFilename()).toMatch(/\.png$/);
    await shareDialogPromise;
    const sharePopup = await sharePopupPromise;
    await sharePopup.close();
    const imageDownloadPromise = page.waitForEvent('download');
    await actionBar.locator('button').nth(1).click();
    const imageDownload = await imageDownloadPromise;
    expect(imageDownload.suggestedFilename()).toMatch(/\.png$/);
    const pdfPopupPromise = page.waitForEvent('popup');
    await actionBar.locator('button').nth(2).click();
    const pdfPopup = await pdfPopupPromise;
    await pdfPopup.waitForLoadState('domcontentloaded');
    await pdfPopup.setViewportSize({ width, height: 852 });
    await pdfPopup.emulateMedia({ media: 'print' });
    await expect(pdfPopup.locator('tbody tr')).toHaveCount(2);
    await expect(pdfPopup.locator('.qr')).toHaveCount(1);
    const pdfRowBounds = await pdfPopup.locator('tbody tr').first().evaluate(row => ({
      width: row.getBoundingClientRect().width,
      cells: [...row.querySelectorAll('td')].map(cell => {
        const rect = cell.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      }),
    }));
    expect(pdfRowBounds.width).toBeLessThanOrEqual(width + 1);
    expect(pdfRowBounds.cells).toHaveLength(4);
    expect(pdfRowBounds.cells.every(cell => cell.left >= -1 && cell.right <= width + 1 && cell.width > 0)).toBe(true);
    await pdfPopup.screenshot({ path: path.join(output, mode + '-' + suffix + '-pdf.png'), fullPage: true });
    await pdfPopup.close();
    const layout = await modal.evaluate(el => {
      const overlay = el.parentElement;
      const qr = el.querySelector('.customer-bill-qr');
      const buttons = [...el.querySelectorAll('.report-receipt-actions button')];
      const rect = (node) => { const r = node.getBoundingClientRect(); return { top:r.top,bottom:r.bottom,left:r.left,right:r.right }; };
      return {
        modalOverflowX: el.scrollWidth > el.clientWidth + 1,
        rowsOverflowX: [...el.querySelectorAll('.customer-bill-row')].some(row => row.scrollWidth > row.clientWidth + 1),
        overlayHasOwnScroll: overlay.scrollHeight > overlay.clientHeight + 1,
        qrComplete: !!qr && qr.complete && qr.naturalWidth > 0 && qr.getBoundingClientRect().width > 0 && qr.getBoundingClientRect().height > 0,
        rowCount: el.querySelectorAll('.customer-bill-row:not(.customer-bill-row-head)').length,
        dataLabels: [...el.querySelectorAll('.customer-bill-row:not(.customer-bill-row-head) [data-label]')].map(x => x.getAttribute('data-label')),
        buttonRects: buttons.map(rect),
        titleRect: rect(el.querySelector('.report-share-head h2')),
        qrRect: qr ? rect(qr) : null,
        ledgerScrollHeight: el.querySelector('.customer-bill-ledger').scrollHeight,
        ledgerClientHeight: el.querySelector('.customer-bill-ledger').clientHeight,
        ledgerScrollTop: el.querySelector('.customer-bill-ledger').scrollTop,
        actionBarBottom: el.querySelector('.customer-bill-action-bar').getBoundingClientRect().bottom,
      };
    });
    if (mode === 'after') {
      expect(layout.modalOverflowX, JSON.stringify(layout)).toBe(false);
      expect(layout.rowsOverflowX, JSON.stringify(layout)).toBe(false);
      expect(layout.overlayHasOwnScroll, JSON.stringify(layout)).toBe(false);
      expect(layout.qrComplete, JSON.stringify(layout)).toBe(true);
      expect(layout.rowCount).toBe(2);
      expect(layout.dataLabels).toHaveLength(8);
      expect(layout.ledgerScrollHeight).toBeGreaterThan(layout.ledgerClientHeight);
      expect(layout.ledgerScrollTop).toBeGreaterThan(0);
      expect(layout.actionBarBottom).toBeLessThanOrEqual(852);
      expect(layout.buttonRects.every(r => r.left >= 0 && r.right <= width + 1)).toBe(true);
    }
  });
}


test('Customer Bill share sends image and balance/app-link caption directly when file sharing is supported', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 852 });
  await mockBackend(page, true);
  await page.addInitScript(() => {
    localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'direct-share-customer', name: 'Direct Share Customer', phone: '9876543210', entries: [
      { id: 'direct-share-entry', kind: 'given', givenType: 'money', amount: 250, date: '2027-01-02', note: 'Direct share test' }
    ] }]));
    localStorage.setItem('khatapro-upi-id', 'merchant@upi');
    localStorage.setItem('khatapro-upi-name', 'Test Merchant');
    localStorage.setItem('khatapro-language', 'hinglish');
  });
  await page.goto('/');
  await page.locator('button.person').filter({ hasText: 'Direct Share Customer' }).first().click();
  await page.locator('.customer-profile-history-head button').click();
  const modal = page.locator('.customer-bill-modal');
  await expect(modal).toBeVisible();
  const download = page.waitForEvent('download', { timeout: 800 }).then(() => true).catch(() => false);
  await modal.locator('.customer-bill-action-bar button').nth(0).click();
  await expect.poll(() => page.evaluate(() => window.__sharePayload?.fileCount || 0)).toBe(1);
  const payload = await page.evaluate(() => window.__sharePayload);
  expect(payload.text).toContain('Aapko ₹250.00 dene hain');
  expect(payload.text).toContain('https://khatabol-zfvx.onrender.com');
  expect(payload.fileType).toBe('image/png');
  expect(await download).toBe(false);
});

test('Customer Bill due, clear and advance states show QR only for due', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 852 });
  await mockBackend(page);
  await page.addInitScript(() => {
    const cases = [
      { id: 'due', name: 'Due Customer', entries: [{ id: 'due-entry', kind: 'given', amount: 100, date: '2027-01-01', note: 'Credit' }] },
      { id: 'clear', name: 'Clear Customer', entries: [{ id: 'clear-g', kind: 'given', amount: 100, date: '2027-01-01', note: 'Credit' }, { id: 'clear-r', kind: 'received', amount: 100, date: '2027-01-02', note: 'Paid' }] },
      { id: 'advance', name: 'Advance Customer', entries: [{ id: 'advance-r', kind: 'received', amount: 150, date: '2027-01-01', note: 'Extra paid' }] },
    ];
    localStorage.setItem('khatapro-data', JSON.stringify(cases));
    localStorage.setItem('khatapro-upi-id', 'merchant@upi');
    localStorage.setItem('khatapro-upi-name', 'Test Merchant');
    localStorage.setItem('khatapro-language', 'hinglish');
  });
  await page.goto('/');
  for (const item of [
    { name: 'Due Customer', status: 'Aapko ₹100.00 dene hain', qr: true, row: '₹100.00' },
    { name: 'Clear Customer', status: 'Hisaab Clear', qr: false, row: '₹0.00' },
    { name: 'Advance Customer', status: 'Aapka ₹150.00 advance jama hai', qr: false, row: 'Advance ₹150.00' },
  ]) {
    await page.locator('button.person').filter({ hasText: item.name }).first().click();
    await page.locator('.customer-profile-history-head button').click();
    const modal = page.locator('.customer-bill-modal');
    await expect(modal.locator('.customer-bill-status')).toContainText(item.status);
    await expect(modal.locator('.customer-bill-qr')).toHaveCount(item.qr ? 1 : 0);
    await expect(modal.locator('.customer-bill-row:not(.customer-bill-row-head)').last()).toContainText(item.row);
    await page.goto('/');
    await expect(page.locator('button.person')).toHaveCount(3);
  }
});


test('new customer ledger entry persists createdAt without changing legacy records', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 852 });
  await mockBackend(page);
  await page.addInitScript(() => {
    const legacy = { id: 'legacy-no-created-at', kind: 'given', amount: 40, date: '2026-12-31', note: 'Legacy row' };
    localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'created-at-customer', name: 'Created At Customer', entries: [legacy] }]));
    localStorage.setItem('khatapro-language', 'hinglish');
  });
  await page.goto('/');
  await page.locator('button.person').filter({ hasText: 'Created At Customer' }).first().click();
  await page.locator('.customer-profile-add').click();
  await page.getByRole('button', { name: 'Paise diye' }).click();
  await page.locator('.entry-amount-wrap input').fill('25');
  await page.locator('.new-entry-footer button').click();
  await expect.poll(() => page.evaluate(() => {
    const people = JSON.parse(localStorage.getItem('khatapro-data') || '[]');
    const entries = people.find(p => p.id === 'created-at-customer')?.entries || [];
    return entries.length;
  })).toBe(2);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('khatapro-data') || '[]').find(p => p.id === 'created-at-customer').entries);
  expect(saved[0].createdAt).toBeUndefined();
  expect(typeof saved[1].createdAt).toBe('string');
  expect(Number.isFinite(Date.parse(saved[1].createdAt))).toBe(true);
});
