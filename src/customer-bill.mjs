export const KHATAPRO_APP_LINK = 'https://khatabol-zfvx.onrender.com';
export const KHATAPRO_APP_FOOTER = 'KhataPro free me use karein: ' + KHATAPRO_APP_LINK;

const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export function buildCustomerBillModel(person, billNumber, billDate) {
  const entries = (Array.isArray(person?.entries) ? person.entries : [])
    .filter((entry) => entry && !entry.deletedAt)
    .map((entry) => ({ ...entry, amount: roundMoney(entry.amount) }))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));

  let runningBalance = 0;
  let totalUdhaar = 0;
  let totalJama = 0;
  const rows = entries.map((entry) => {
    const isUdhaar = entry.kind === 'given';
    if (isUdhaar) {
      totalUdhaar = roundMoney(totalUdhaar + entry.amount);
      runningBalance = roundMoney(runningBalance + entry.amount);
    } else {
      totalJama = roundMoney(totalJama + entry.amount);
      runningBalance = roundMoney(runningBalance - entry.amount);
    }
    return {
      id: String(entry.id || ''),
      date: String(entry.date || ''),
      detail: String(entry.note || (entry.givenType === 'goods' ? 'Maal udhaar' : isUdhaar ? 'Paise diye' : 'Jama')),
      direction: isUdhaar ? 'udhaar' : 'jama',
      amount: entry.amount,
      runningBalance,
    };
  });

  const finalBalance = roundMoney(totalUdhaar - totalJama);
  const status = finalBalance > 0 ? 'due' : finalBalance < 0 ? 'advance' : 'clear';
  return {
    billNumber,
    billDate,
    customerName: String(person?.name || ''),
    customerPhone: String(person?.phone || ''),
    rows,
    totalUdhaar,
    totalJama,
    finalBalance,
    status,
    qrAmount: finalBalance > 0 ? finalBalance : 0,
  };
}

export function formatCustomerBillText(model, labels = {}) {
  const money = (value) => '₹' + Math.abs(value).toLocaleString(labels.numberLocale || 'en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signedMoney = (value) => (value < 0 ? '−' : '') + money(value);
  const direction = (row) => row.direction === 'udhaar' ? (labels.udhaar || '+ Udhaar') : (labels.jama || '− Jama');
  const status = model.status === 'due'
    ? (labels.due || 'Baaki') + ' ' + money(model.finalBalance)
    : model.status === 'advance'
      ? (labels.advance || 'Customer ka advance') + ' ' + money(model.finalBalance)
      : (labels.clear || 'Hisaab Clear');
  return [
    labels.title || 'KhataPro — Customer Bill',
    (labels.billNumber || 'Bill No') + ': ' + model.billNumber,
    (labels.date || 'Date') + ': ' + model.billDate,
    (labels.customer || 'Customer') + ': ' + model.customerName,
    model.customerPhone ? (labels.phone || 'Phone') + ': ' + model.customerPhone : '',
    ...model.rows.map((row) => row.date + ' | ' + row.detail + ' | ' + direction(row) + ' ' + money(row.amount) + ' | ' + (labels.remaining || 'Remaining') + ' ' + signedMoney(row.runningBalance)),
    (labels.totalUdhaar || 'Total Udhaar') + ': ' + money(model.totalUdhaar),
    (labels.totalJama || 'Total Jama') + ': ' + money(model.totalJama),
    status,
    '',
    KHATAPRO_APP_FOOTER,
  ].filter(Boolean).join('\n');
}
