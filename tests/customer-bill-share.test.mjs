import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomerBillModel, formatCustomerBillText, KHATAPRO_APP_FOOTER, KHATAPRO_APP_LINK } from '../src/customer-bill.mjs';

test('Customer Bill WhatsApp text ends with the separate KhataPro app link', () => {
  const model = buildCustomerBillModel({
    name: 'Test Customer',
    phone: '9876543210',
    entries: [{ id: 'given-1', kind: 'given', amount: 500, date: '2027-01-02', note: 'Goods' }],
  }, 'KP-TEST-001', '2027-01-02');
  const text = formatCustomerBillText(model);
  assert.ok(text.includes('KhataPro — Customer Bill'));
  assert.equal(text.split(KHATAPRO_APP_FOOTER).length - 1, 1);
  assert.ok(text.endsWith(KHATAPRO_APP_FOOTER));
  assert.ok(text.includes(KHATAPRO_APP_LINK));
  assert.doesNotMatch(text, /upi:\/\/pay/i);
});
