export const KHATAPRO_APP_LINK = 'https://khatabol-zfvx.onrender.com';
export const KHATAPRO_APP_FOOTER = 'KhataPro free me use karein: ' + KHATAPRO_APP_LINK;

const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

function createdAtValue(entry) {
  if (!entry?.createdAt) return null;
  const value = Date.parse(entry.createdAt);
  return Number.isFinite(value) ? value : null;
}

export function buildCustomerBillModel(person, billNumber, billDate, merchant = {}) {
  const entries = (Array.isArray(person?.entries) ? person.entries : [])
    .map((entry, savedIndex) => ({ entry, savedIndex }))
    .filter(({ entry }) => entry && !entry.deletedAt)
    .sort((a, b) => {
      const dateOrder = String(a.entry.date || '').localeCompare(String(b.entry.date || ''));
      if (dateOrder) return dateOrder;
      const aCreated = createdAtValue(a.entry);
      const bCreated = createdAtValue(b.entry);
      if (aCreated !== null && bCreated !== null && aCreated !== bCreated) return aCreated - bCreated;
      // Legacy entries have no trustworthy time: keep their saved order.
      return a.savedIndex - b.savedIndex;
    })
    .map(({ entry }) => ({ ...entry, amount: roundMoney(entry.amount) }));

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
      detail: String(entry.note || (entry.givenType === 'goods' ? 'Maal udhaar' : isUdhaar ? 'Paise diye' : 'Liya')),
      detailIsDefault: !entry.note,
      detailType: entry.givenType === 'goods' ? 'goods' : isUdhaar ? 'given' : 'received',
      direction: isUdhaar ? 'udhaar' : 'jama',
      amount: entry.amount,
      runningBalance,
      balanceLabel: runningBalance < 0 ? 'advance' : runningBalance > 0 ? 'remaining' : 'clear',
    };
  });

  const finalBalance = roundMoney(totalUdhaar - totalJama);
  const status = finalBalance > 0 ? 'due' : finalBalance < 0 ? 'advance' : 'clear';
  return {
    billNumber,
    billDate,
    merchantName: String(merchant?.name || ''),
    merchantPhone: String(merchant?.phone || ''),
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
  const status = model.status === 'due'
    ? (labels.duePrefix || 'Aapko') + ' ' + money(model.finalBalance) + (labels.dueSuffix ? ' ' + labels.dueSuffix : '')
    : model.status === 'advance'
      ? (labels.advancePrefix || 'Aapka') + ' ' + money(model.finalBalance) + (labels.advanceSuffix ? ' ' + labels.advanceSuffix : '')
      : (labels.clear || 'Hisaab Clear');
  const rowBalance = (row) => row.runningBalance < 0
    ? (labels.advance || 'Advance') + ' ' + money(row.runningBalance)
    : money(row.runningBalance);
  const direction = (row) => row.direction === 'udhaar'
    ? (labels.udhaar || 'Udhaar +') + ' ' + money(row.amount)
    : (labels.jama || 'Jama −') + ' ' + money(row.amount);
  return [
    (labels.merchant || 'Dukandar') + ': ' + model.merchantName,
    model.merchantPhone ? (labels.phone || 'Phone') + ': ' + model.merchantPhone : '',
    (labels.customer || 'Customer') + ': ' + model.customerName,
    (labels.date || 'Date') + ': ' + model.billDate,
    '',
    status,
    '',
    (labels.date || 'Date') + ' | ' + (labels.detail || 'Detail') + ' | ' + (labels.amount || 'Amount') + ' | ' + (labels.remaining || 'Baaki'),
    ...model.rows.map((row) => row.date + ' | ' + row.detail + ' | ' + direction(row) + ' | ' + rowBalance(row)),
    '',
    (labels.totalUdhaar || 'Total Udhaar') + ': ' + money(model.totalUdhaar),
    (labels.totalJama || 'Total Jama') + ': ' + money(model.totalJama),
    (labels.remaining || 'Baaki') + ': ' + (model.finalBalance < 0 ? (labels.advance || 'Advance') + ' ' + money(model.finalBalance) : money(model.finalBalance)),
    model.status === 'clear' ? (labels.clear || 'Hisaab Clear') : '',
    '',
    model.qrAmount > 0 && labels.upiName ? labels.upiName : '',
    model.qrAmount > 0 && labels.merchantUpiName ? labels.merchantUpiName : '',
    '',
    labels.appFooter || KHATAPRO_APP_FOOTER,
  ].filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== '')).join('\n');
}
