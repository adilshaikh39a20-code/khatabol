import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.env.BILL_CAPTURE_MODE || 'after';
const output = process.env.BILL_CAPTURE_DIR || 'artifacts/customer-bill';
const customerName = 'Shree-Mahalakshmi-Trading-and-Wholesale-Customer-Name-That-Must-Wrap-Without-Hiding-Any-Characters-ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const longNote = 'Customer requested a detailed written explanation for this transaction including product names, delivery information, payment reference, and a complete note that must wrap naturally onto additional lines without truncation or ellipsis.';

async function mockBackend(page) {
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
      date: '2026-' + String(Math.floor(index / 28) + 1).padStart(2, '0') + '-' + String((index % 28) + 1).padStart(2, '0'),
      paymentMode: index % 2 ? 'UPI' : 'Cash',
    };
    if (kind === 'given') entry.givenType = 'money';
    return entry;
  });
}

async function seed(page, language) {
  await page.addInitScript(({ name, entries, lang }) => {
    window.print = () => {}; 
    localStorage.setItem('khatapro-data', JSON.stringify([{ id: 'responsive-customer', name, phone: '9876543210', reminder_paused: true, entries }]));
    localStorage.setItem('khatapro-upi-id', 'merchant@upi');
    localStorage.setItem('khatapro-upi-name', 'KhataPro Payments and Services');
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
  for (const language of ['hinglish', 'ur']) {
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
      await expect(modal.locator('.customer-bill-preview img').first()).toBeVisible();
      const suffix = width + '-' + language;
      await page.screenshot({ path: path.join(output, mode + '-screen-' + suffix + '.png'), fullPage: true });
      const images = modal.locator('.customer-bill-preview img');
      const imageCount = await images.count();
      expect(imageCount).toBeGreaterThan(1);
      if (mode === 'after') {
        expect(await modal.locator('.customer-bill-ledger > h3').innerText()).toBe(customerName);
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
      const popupPromise = page.waitForEvent('popup');
      await page.locator('.report-receipt-actions button').last().click();
      const popup = await popupPromise;
      await popup.waitForLoadState('domcontentloaded');
      await popup.setViewportSize({ width, height: 852 });
      await popup.emulateMedia({ media: 'print' });
      await expect(popup.locator('tbody tr')).toHaveCount(108);
      await expect(popup.locator('.qr')).toHaveCount(1);
      await popup.screenshot({ path: path.join(output, mode + '-pdf-' + suffix + '.png'), fullPage: true });
      if (mode === 'after') {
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
