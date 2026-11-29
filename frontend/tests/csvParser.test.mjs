import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCsvText,
  inferAccountFromFilename,
  classifyCsvTransaction,
  parseBankCsv,
  buildAnalyticsDataFromCsvFiles,
  generateSyntheticStatement,
  buildSyntheticStatementPdfBlob,
  SAMPLE_CSV_CONTENT,
} from '../src/data/csvParser.js';

test('parseCsvText handles BOM, CRLF, quoted commas, and escaped quotes', () => {
  const raw = '\uFEFFDate,Description,Amount\r\n2026-11-01,"Joe ""The Chef"", LLC",-42.50\r\n2026-11-02,Trader Joes,-88.10\r\n';
  const rows = parseCsvText(raw);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], ['Date', 'Description', 'Amount']);
  assert.deepEqual(rows[1], ['2026-11-01', 'Joe "The Chef", LLC', '-42.50']);
  assert.deepEqual(rows[2], ['2026-11-02', 'Trader Joes', '-88.10']);
});

test('inferAccountFromFilename maps issuer keywords cleanly', () => {
  assert.equal(inferAccountFromFilename('chase_sapphire_2026.csv'), 'Chase Sapphire');
  assert.equal(inferAccountFromFilename('Amex_Gold_Activity.csv'), 'Amex Gold');
  assert.equal(inferAccountFromFilename('boa_checking_export.csv'), 'Bank of America Checking');
  assert.equal(inferAccountFromFilename('activity.csv'), 'Imported CSV Card');
});

test('classifyCsvTransaction handles Philanthropy vs gift shop exclusions and AI + Tech', () => {
  const met = classifyCsvTransaction('METROPOLITAN MUSEUM MEMBERSHIP', 'Entertainment');
  assert.equal(met.category, 'Philanthropy');
  assert.equal(met.maslowLevel, 5);

  const giftShop = classifyCsvTransaction('METROPOLITAN MUSEUM GIFT SHOP', 'Shopping');
  assert.notEqual(giftShop.category, 'Philanthropy');

  const openai = classifyCsvTransaction('OPENAI *CHATGPT SUBSCR', 'Shopping');
  assert.equal(openai.category, 'AI + Tech');

  const groceries = classifyCsvTransaction("TRADER JOE'S #104", 'Groceries');
  assert.equal(groceries.category, 'Groceries');
  assert.equal(groceries.isDiscretionary, false);
});

test('parseBankCsv parses Chase CSV and skips autopay/credits', () => {
  const res = parseBankCsv(SAMPLE_CSV_CONTENT, { filename: 'chase_sapphire.csv' });
  assert.equal(res.detectedFormat, 'Chase');
  assert.equal(res.transactions.length, 17);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.transactions[0].account, 'Chase Sapphire');
  assert.ok(res.transactions.every((tx) => tx.amount > 0));
});

test('parseBankCsv parses Amex positive-expense CSV and skips negative payment credits', () => {
  const amexCsv = [
    'Date,Description,Amount,Extended Details,Appears On Your Statement As',
    '11/10/2026,BLUE BOTTLE COFFEE,$6.75,Coffee,BLUE BOTTLE',
    '11/12/2026,WHOLE FOODS MARKET,$120.40,Groceries,WHOLE FOODS',
    '11/15/2026,MOBILE PAYMENT - THANK YOU,-500.00,Payment,PAYMENT',
  ].join('\n');

  const res = parseBankCsv(amexCsv, { filename: 'amex_gold.csv' });
  assert.equal(res.detectedFormat, 'American Express');
  assert.equal(res.transactions.length, 2);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.transactions[0].date, '2026-11-10');
  assert.equal(res.transactions[0].amount, 6.75);
  assert.equal(res.transactions[1].category, 'Groceries');
});

test('parseBankCsv skips Bank of America leading summary metadata lines', () => {
  const boaCsv = [
    'Description,,Summary Amt.',
    'Beginning balance as of 10/01/2026,,5000.00',
    'Total credits,,2000.00',
    '',
    'Posted Date,Payee,Address,Amount',
    '10/05/2026,CON EDISON BILLPAY,NEW YORK NY,-115.20',
    '10/06/2026,Online Banking transfer to SAV 1234,,-500.00',
  ].join('\n');

  const res = parseBankCsv(boaCsv, { filename: 'boa_checking.csv' });
  assert.equal(res.detectedFormat, 'Bank of America');
  assert.equal(res.transactions.length, 1);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.transactions[0].category, 'Utility');
});

test('parseBankCsv supports generic Debit/Credit columns', () => {
  const genericCsv = [
    'Date,Merchant,Debit,Credit,Category',
    '2026-09-01,SWEETGREEN SOHO,18.50,,Dining',
    '2026-09-02,PAYROLL DEPOSIT,,3200.00,Income',
  ].join('\n');

  const res = parseBankCsv(genericCsv, { filename: 'my_bank.csv' });
  assert.equal(res.transactions.length, 1);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.transactions[0].amount, 18.5);
});

test('buildAnalyticsDataFromCsvFiles deduplicates across files and builds full analytics', () => {
  const data = buildAnalyticsDataFromCsvFiles([
    { name: 'chase_sapphire.csv', content: SAMPLE_CSV_CONTENT },
    { name: 'chase_sapphire_dup.csv', content: SAMPLE_CSV_CONTENT },
  ]);

  assert.equal(data.importMeta.fileCount, 2);
  assert.equal(data.importMeta.txCount, 17);
  assert.equal(data.summary.txCount, 17);
  assert.equal(data.summary.monthsCount, 3);
  assert.ok(data.summary.totalSpend > 1800);
  assert.ok(Array.isArray(data.months) && data.months.length === 3);
  assert.ok(Array.isArray(data.recurringSubscriptions));
});

test('generateSyntheticStatement and buildSyntheticStatementPdfBlob produce valid PDF 1.4', async () => {
  const stmt = generateSyntheticStatement(42);
  assert.equal(stmt.txCount, 17);
  assert.ok(stmt.totalSpend > 1800);
  assert.ok(stmt.accountName.includes('Synthetic'));

  const pdfBlob = buildSyntheticStatementPdfBlob(stmt);
  assert.equal(pdfBlob.type, 'application/pdf');
  const pdfText = await pdfBlob.text();
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('FUNDTRACK SYNTHETIC BANK STATEMENT'));
  assert.ok(pdfText.trim().endsWith('%%EOF'));
});
