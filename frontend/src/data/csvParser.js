/**
 * 100% Local In-Browser CSV Parser for FundTrack (Zero Network Requests)
 * Supports Chase, Amex, Bank of America, and Generic / Debit-Credit CSVs.
 * Normalizes rows into FundTrack's `analytics_data` format via `recalculateAnalytics`.
 */

import { recalculateAnalytics } from './analyticsEngine.js';

const MASLOW_NAMES = {
  1: 'Survival & Essentials',
  2: 'Safety & Security',
  3: 'Belonging & Lifestyle',
  4: 'Esteem & Prestige',
  5: 'Self-Actualization & Growth',
};

const TRANSFER_EXCLUSION_PATTERNS = [
  'autopay',
  'automatic payment',
  'payment - thank you',
  'payment thank you',
  'online payment',
  'credit card payment',
  'card payment',
  'ach payment',
  'gsbank payment',
  'overdraft protection',
  'online banking transfer',
  'transfer from chk',
  'transfer to chk',
  'transfer from sav',
  'transfer to sav',
  'internal transfer',
  'wire transfer',
  'zelle payment',
  'venmo cashout',
  'direct deposit',
  'payroll',
];

const PHILANTHROPY_KEYWORDS = [
  'metropolitan museum',
  'met museum',
  'moma membership',
  'museum of modern art',
  'guggenheim',
  'whitney museum',
  'natural history museum',
  'brooklyn museum',
  'smithsonian',
  'art foundation',
  'cultural foundation',
  'lincoln center',
  'carnegie hall',
  'wikimedia',
  'npr.org',
  'public radio',
  'american red cross',
  'doctors without borders',
  'nature conservancy',
  'aclu foundation',
  'philanthropy',
  'nonprofit donation',
  'museum membership',
  'patron donation',
];

const PHILANTHROPY_EXCLUDE_KEYWORDS = [
  'gift shop',
  'museum store',
  'design store',
  'bookstore',
  'cafe',
  'coffee',
  'restaurant',
  'dining',
  'bistro',
  'bar',
];

const CATEGORY_RULES = [
  {
    category: 'AI + Tech',
    maslowLevel: 5,
    isDiscretionary: true,
    keywords: [
      'openai', 'chatgpt', 'anthropic', 'claude', 'cursor', 'midjourney',
      'runway', 'elevenlabs', 'modal labs', 'perplexity', 'notion', 'figma',
      'vercel', 'github', 'cloudflare', 'openrouter', 'replicate', 'linear',
      'amazon web services', 'aws', 'google cloud', 'google *g1', 'godaddy',
      'vultr', 'digitalocean', 'capcut', 'apple.com/bill', 'icloud',
    ],
  },
  {
    category: 'Groceries',
    maslowLevel: 1,
    isDiscretionary: false,
    keywords: [
      'whole foods', 'trader joe', 'wegmans', 'aldi', 'kroger', 'safeway',
      'publix', 'costco', 'sprouts', 'erewhon', 'hmart', 'h mart', '99 ranch',
      'instacart', 'freshdirect', 'grocer', 'supermarket', 'market',
    ],
  },
  {
    category: 'Takeouts',
    maslowLevel: 3,
    isDiscretionary: true,
    keywords: [
      'doordash', 'uber eats', 'ubereats', 'grubhub', 'seamless', 'caviar',
      'postmates', 'chipotle', 'sweetgreen', 'cava', 'shake shack', 'panera',
      'panda express', 'mcdonald', 'chick-fil-a', 'starbucks', 'blue bottle',
      'peet', 'dunkin', 'coffee', 'boba', 'cafe', 'bakery', 'bagel',
    ],
  },
  {
    category: 'Dining out',
    maslowLevel: 3,
    isDiscretionary: true,
    keywords: [
      'restaurant', 'bistro', 'osteria', 'trattoria', 'sushi', 'ramen',
      'izakaya', 'steakhouse', 'brasserie', 'tavern', 'grill', 'kitchen',
      'bar ', 'lounge', 'pub', 'resy', 'opentable', 'dining',
    ],
  },
  {
    category: 'Store Bought Food',
    maslowLevel: 1,
    isDiscretionary: false,
    keywords: [
      '7-eleven', 'wawa', 'bodega', 'deli', 'convenience', 'snacks',
    ],
  },
  {
    category: 'Local Travel - Private',
    maslowLevel: 2,
    isDiscretionary: true,
    keywords: [
      'uber ', 'uber*', 'lyft', 'waymo', 'revel', 'taxi', 'cab', 'parking',
      'mta', 'metro', 'transit', 'subway', 'caltrain', 'bart', 'ezpass',
    ],
  },
  {
    category: 'Travel',
    maslowLevel: 4,
    isDiscretionary: true,
    keywords: [
      'airline', 'united', 'delta', 'american air', 'jetblue', 'southwest',
      'alaska air', 'airbnb', 'vrbo', 'hotel', 'marriott', 'hilton', 'hyatt',
      'expedia', 'booking.com', 'amtrak', 'flight', 'resort', 'lounge',
    ],
  },
  {
    category: 'Utility',
    maslowLevel: 1,
    isDiscretionary: false,
    keywords: [
      'coned', 'con edison', 'pg&e', 'pge', 'duke energy', 'verizon',
      'at&t', 't-mobile', 'comcast', 'xfinity', 'spectrum', 'sonic',
      'water', 'electric', 'gas bill', 'internet', 'fiber', 'rent',
    ],
  },
  {
    category: 'Medical',
    maslowLevel: 1,
    isDiscretionary: false,
    keywords: [
      'cvs', 'walgreens', 'duane reade', 'pharmacy', 'hospital', 'clinic',
      'dental', 'dentist', 'optometry', 'therapy', 'one medical', 'quest diag',
      'labcorp', 'urgent care', 'doctor', 'medical',
    ],
  },
  {
    category: 'Health',
    maslowLevel: 2,
    isDiscretionary: true,
    keywords: [
      'equinox', 'soulcycle', 'barry', 'peloton', 'gym', 'fitness', 'yoga',
      'pilates', 'whoop', 'oura', 'vitamin', 'supplement', 'spa', 'massage',
    ],
  },
  {
    category: 'On the looks',
    maslowLevel: 4,
    isDiscretionary: true,
    keywords: [
      'ssense', 'nordstrom', 'saks', 'bloomingdale', 'uniqlo', 'zara',
      'lululemon', 'alo yoga', 'nike', 'adidas', 'cos ', 'aritzia', 'sephora',
      'aesop', 'barber', 'salon', 'hair', 'atelier', 'apparel', 'boutique',
    ],
  },
  {
    category: 'House Keeping',
    maslowLevel: 2,
    isDiscretionary: false,
    keywords: [
      'home depot', 'lowe', 'ikea', 'crate & barrel', 'west elm', 'cb2',
      'container store', 'clean', 'laundry', 'dry clean', 'hardware',
    ],
  },
  {
    category: 'Subscriptions',
    maslowLevel: 3,
    isDiscretionary: true,
    keywords: [
      'spotify', 'netflix', 'hulu', 'disney', 'hbo', 'max', 'youtube',
      'nytimes', 'new york times', 'wsj', 'substack', 'patreon', 'audible',
      'kindle', 'amazon prime', 'membership',
    ],
  },
  {
    category: 'Entertainment',
    maslowLevel: 3,
    isDiscretionary: true,
    keywords: [
      'amc', 'regal', 'cinema', 'theater', 'ticketmaster', 'stubhub',
      'concert', 'steam', 'playstation', 'nintendo', 'xbox', 'bowling',
    ],
  },
];

const BANK_CATEGORY_FALLBACKS = [
  { match: 'grocer', category: 'Groceries', maslowLevel: 1, isDiscretionary: false },
  { match: 'supermarket', category: 'Groceries', maslowLevel: 1, isDiscretionary: false },
  { match: 'food & drink', category: 'Dining out', maslowLevel: 3, isDiscretionary: true },
  { match: 'restaurant', category: 'Dining out', maslowLevel: 3, isDiscretionary: true },
  { match: 'dining', category: 'Dining out', maslowLevel: 3, isDiscretionary: true },
  { match: 'travel', category: 'Travel', maslowLevel: 4, isDiscretionary: true },
  { match: 'airline', category: 'Travel', maslowLevel: 4, isDiscretionary: true },
  { match: 'gas', category: 'Local Travel - Private', maslowLevel: 2, isDiscretionary: true },
  { match: 'transit', category: 'Local Travel - Private', maslowLevel: 2, isDiscretionary: true },
  { match: 'health', category: 'Medical', maslowLevel: 1, isDiscretionary: false },
  { match: 'medical', category: 'Medical', maslowLevel: 1, isDiscretionary: false },
  { match: 'utilit', category: 'Utility', maslowLevel: 1, isDiscretionary: false },
  { match: 'bill', category: 'Utility', maslowLevel: 1, isDiscretionary: false },
  { match: 'entertainment', category: 'Entertainment', maslowLevel: 3, isDiscretionary: true },
  { match: 'shopping', category: 'Shopping', maslowLevel: 3, isDiscretionary: true },
];

/**
 * RFC-4180 compliant CSV parser. Handles UTF-8 BOM, CRLF/LF, quoted commas,
 * quoted newlines, and doubled quotes ("").
 */
export function parseCsvText(text) {
  if (!text || typeof text !== 'string') return [];
  const cleaned = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
}

export function inferAccountFromFilename(filename = '') {
  const base = String(filename || '')
    .split(/[\\/]/)
    .pop()
    .replace(/\.csv$/i, '')
    .trim();
  const low = base.toLowerCase();

  if (low.includes('chase')) {
    if (low.includes('sapphire')) return 'Chase Sapphire';
    if (low.includes('freedom')) return 'Chase Freedom';
    if (low.includes('checking')) return 'Chase Checking';
    return 'Chase Card';
  }
  if (low.includes('amex') || low.includes('american_express') || low.includes('american-express')) {
    if (low.includes('gold')) return 'Amex Gold';
    if (low.includes('plat')) return 'Amex Platinum';
    if (low.includes('blue')) return 'Amex Blue Cash';
    return 'Amex Card';
  }
  if (low.includes('boa') || low.includes('bofa') || low.includes('bank_of_america') || low.includes('bank-of-america')) {
    if (low.includes('checking')) return 'Bank of America Checking';
    return 'Bank of America Card';
  }
  if (low.includes('citi')) return 'Citi Card';
  if (low.includes('capital') || low.includes('capone')) return 'Capital One Card';
  if (low.includes('apple')) return 'Apple Card';
  if (low.includes('bilt')) return 'Bilt Mastercard';
  if (low.includes('mercury')) return 'Mercury IO';
  if (low.includes('ramp')) return 'Ramp Corporate';

  if (!base || base === 'sample' || low.startsWith('activity') || low.startsWith('transactions')) {
    return 'Imported CSV Card';
  }

  const pretty = base
    .replace(/[_-]+/g, ' ')
    .replace(/\b\d{4,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!pretty) return 'Imported CSV Card';
  return pretty.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 32);
}

export function classifyCsvTransaction(payee = '', bankCategory = '') {
  const lowPayee = String(payee || '').toLowerCase();
  const lowCat = String(bankCategory || '').toLowerCase();

  const matchesPhilanthropy = PHILANTHROPY_KEYWORDS.some((kw) => lowPayee.includes(kw));
  const excludedPhilanthropy = PHILANTHROPY_EXCLUDE_KEYWORDS.some((kw) => lowPayee.includes(kw));
  if (matchesPhilanthropy && !excludedPhilanthropy) {
    return {
      category: 'Philanthropy',
      maslowLevel: 5,
      maslowName: MASLOW_NAMES[5],
      isDiscretionary: true,
    };
  }

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lowPayee.includes(kw))) {
      return {
        category: rule.category,
        maslowLevel: rule.maslowLevel,
        maslowName: MASLOW_NAMES[rule.maslowLevel],
        isDiscretionary: rule.isDiscretionary,
      };
    }
  }

  if (lowCat) {
    for (const fb of BANK_CATEGORY_FALLBACKS) {
      if (lowCat.includes(fb.match)) {
        return {
          category: fb.category,
          maslowLevel: fb.maslowLevel,
          maslowName: MASLOW_NAMES[fb.maslowLevel],
          isDiscretionary: fb.isDiscretionary,
        };
      }
    }
  }

  return {
    category: 'Shopping',
    maslowLevel: 3,
    maslowName: MASLOW_NAMES[3],
    isDiscretionary: true,
  };
}

function parseDateValue(raw) {
  const val = String(raw || '').trim();
  if (!val) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  let m = val.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const [, y, mo, d] = m;
    const monthNum = Number(mo);
    const dayNum = Number(d);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${y}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    }
    return null;
  }

  // MM/DD/YYYY or MM/DD/YY (also handles MM-DD-YYYY)
  m = val.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const [, mo, d, rawY] = m;
    const monthNum = Number(mo);
    const dayNum = Number(d);
    const fullYear = rawY.length === 2 ? `20${rawY}` : rawY;
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${fullYear}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    }
  }

  return null;
}

function parseCurrencyNumber(raw) {
  if (raw === null || raw === undefined) return null;
  let str = String(raw).trim();
  if (!str) return null;

  let isAccountingNegative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isAccountingNegative = true;
    str = str.slice(1, -1);
  }

  const cleaned = str.replace(/[$,\s]/g, '');
  if (!cleaned || cleaned === '-') return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return isAccountingNegative ? -Math.abs(num) : num;
}

function isTransferOrPayment(payee = '', typeVal = '', bankCategory = '') {
  const combined = `${payee} ${typeVal} ${bankCategory}`.toLowerCase();
  if (String(typeVal || '').toLowerCase() === 'payment') return true;
  return TRANSFER_EXCLUSION_PATTERNS.some((pat) => combined.includes(pat));
}

function findHeaderRowIndex(rows) {
  const limit = Math.min(rows.length, 15);
  for (let i = 0; i < limit; i++) {
    const joined = rows[i].map((c) => String(c || '').trim().toLowerCase());
    const hasDate = joined.some((c) => c.includes('date'));
    const hasDesc = joined.some(
      (c) =>
        c.includes('description') ||
        c.includes('payee') ||
        c.includes('merchant') ||
        c.includes('appears on your statement as')
    );
    const hasAmount = joined.some(
      (c) => c === 'amount' || c.includes('debit') || c.includes('amount (usd)')
    );
    if (hasDate && hasDesc && hasAmount) {
      return i;
    }
  }
  return 0;
}

/**
 * Parses a single bank CSV text into normalized FundTrack transaction objects.
 */
export function parseBankCsv(csvText, options = {}) {
  const filename = options.filename || 'imported.csv';
  const defaultAccount = options.accountName || inferAccountFromFilename(filename);

  const rows = parseCsvText(csvText);
  if (rows.length < 2) {
    return { transactions: [], skippedCount: 0, detectedFormat: 'Unknown' };
  }

  const headerIdx = findHeaderRowIndex(rows);
  const rawHeaders = rows[headerIdx].map((h) => String(h || '').trim());
  const colIndex = {};
  rawHeaders.forEach((h, idx) => {
    const key = h.toLowerCase();
    if (key && colIndex[key] === undefined) {
      colIndex[key] = idx;
    }
  });

  const getCol = (...names) => {
    for (const n of names) {
      if (colIndex[n] !== undefined) return colIndex[n];
    }
    return -1;
  };

  const dateCol = getCol('transaction date', 'posted date', 'posting date', 'post date', 'date');
  const descCol = getCol('description', 'payee', 'merchant', 'appears on your statement as', 'name');
  const amountCol = getCol('amount', 'amount (usd)');
  const debitCol = getCol('debit', 'withdrawal');
  const creditCol = getCol('credit', 'deposit');
  const categoryCol = getCol('category', 'merchant category');
  const typeCol = getCol('type', 'transaction type');
  const accountCol = getCol('account', 'card', 'card name', 'account name');

  if (dateCol === -1 || descCol === -1 || (amountCol === -1 && debitCol === -1)) {
    return { transactions: [], skippedCount: 0, detectedFormat: 'Unsupported CSV Header' };
  }

  const fnameLower = String(filename).toLowerCase();
  const isAmexColumns =
    colIndex['extended details'] !== undefined ||
    colIndex['appears on your statement as'] !== undefined;
  const isChaseColumns =
    colIndex['transaction date'] !== undefined &&
    colIndex['post date'] !== undefined &&
    colIndex['type'] !== undefined;
  const isBoaColumns =
    colIndex['posted date'] !== undefined && colIndex['payee'] !== undefined;

  const dataRows = rows.slice(headerIdx + 1);

  // Detect sign convention when using a single Amount column
  let positiveAreExpenses = fnameLower.includes('amex') || isAmexColumns;
  if (!positiveAreExpenses && amountCol !== -1 && !isChaseColumns && !isBoaColumns) {
    let posCount = 0;
    let negCount = 0;
    dataRows.forEach((r) => {
      const val = parseCurrencyNumber(r[amountCol]);
      const desc = String(r[descCol] || '');
      const typeV = typeCol !== -1 ? String(r[typeCol] || '') : '';
      if (val === null || val === 0 || isTransferOrPayment(desc, typeV, '')) return;
      if (val > 0) posCount++;
      else negCount++;
    });
    if (posCount > negCount && posCount >= 2) {
      positiveAreExpenses = true;
    }
  }

  const detectedFormat = isAmexColumns || fnameLower.includes('amex')
    ? 'American Express'
    : isChaseColumns || fnameLower.includes('chase')
    ? 'Chase'
    : isBoaColumns || fnameLower.includes('boa') || fnameLower.includes('bofa')
    ? 'Bank of America'
    : debitCol !== -1
    ? 'Debit / Credit CSV'
    : 'Generic Bank CSV';

  const transactions = [];
  let skippedCount = 0;

  dataRows.forEach((r, idx) => {
    const dateStr = parseDateValue(r[dateCol]);
    const rawPayee = String(r[descCol] || '').trim().replace(/\s+/g, ' ');
    if (!dateStr || !rawPayee) return;

    const bankCat = categoryCol !== -1 ? String(r[categoryCol] || '').trim() : '';
    const typeVal = typeCol !== -1 ? String(r[typeCol] || '').trim() : '';

    if (isTransferOrPayment(rawPayee, typeVal, bankCat)) {
      skippedCount++;
      return;
    }

    let spendAmount = null;
    if (amountCol !== -1 && String(r[amountCol] || '').trim() !== '') {
      const rawAmt = parseCurrencyNumber(r[amountCol]);
      if (rawAmt === null || rawAmt === 0) return;
      if (positiveAreExpenses) {
        if (rawAmt < 0) {
          skippedCount++;
          return; // credit / payment / refund on Amex-style export
        }
        spendAmount = rawAmt;
      } else {
        if (rawAmt > 0) {
          skippedCount++;
          return; // deposit / credit / refund on Chase/BoA-style export
        }
        spendAmount = Math.abs(rawAmt);
      }
    } else if (debitCol !== -1) {
      const debitAmt = parseCurrencyNumber(r[debitCol]);
      if (debitAmt !== null && debitAmt !== 0) {
        spendAmount = Math.abs(debitAmt);
      } else if (creditCol !== -1 && parseCurrencyNumber(r[creditCol])) {
        skippedCount++;
        return;
      } else {
        return;
      }
    }

    if (!spendAmount || spendAmount <= 0) return;

    const accountName =
      accountCol !== -1 && String(r[accountCol] || '').trim()
        ? String(r[accountCol]).trim()
        : defaultAccount;

    const classification = classifyCsvTransaction(rawPayee, bankCat);
    const roundedAmt = Math.round(spendAmount * 100) / 100;

    transactions.push({
      id: `csv_${dateStr.replace(/-/g, '')}_${idx}_${Math.round(roundedAmt * 100)}`,
      date: dateStr,
      month: dateStr.slice(0, 7),
      payee: rawPayee,
      legalName: rawPayee,
      category: classification.category,
      maslowLevel: classification.maslowLevel,
      maslowName: classification.maslowName,
      account: accountName,
      amount: roundedAmt,
      isDiscretionary: classification.isDiscretionary,
      rawDescriptor: rawPayee,
      channel: 'Local Browser CSV',
      source: 'local-csv',
    });
  });

  return { transactions, skippedCount, detectedFormat };
}

/**
 * Parses one or more `{ name, content }` CSV files, deduplicates transactions,
 * and compiles a complete FundTrack `analytics_data` payload in-browser.
 */
export function buildAnalyticsDataFromCsvFiles(files = []) {
  const allTxs = [];
  const seenKeys = new Set();
  const detectedFormats = new Set();
  const fileNames = [];
  let skippedCount = 0;

  files.forEach((file, fileIdx) => {
    if (!file || !file.content) return;
    const name = file.name || `upload_${fileIdx + 1}.csv`;
    fileNames.push(name);
    const parsed = parseBankCsv(file.content, { filename: name });
    if (parsed.detectedFormat) {
      detectedFormats.add(parsed.detectedFormat);
    }
    skippedCount += parsed.skippedCount;

    parsed.transactions.forEach((tx, rowIdx) => {
      const dedupeKey = `${tx.date}|${tx.amount.toFixed(2)}|${tx.payee.toLowerCase()}|${tx.account.toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) {
        skippedCount++;
        return;
      }
      seenKeys.add(dedupeKey);
      allTxs.push({
        ...tx,
        id: `csv_${fileIdx}_${rowIdx}_${tx.date.replace(/-/g, '')}`,
      });
    });
  });

  // Sort newest first
  allTxs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const calculated = recalculateAnalytics(allTxs, new Set(), { mode: 'all' }, null);

  return {
    ...calculated,
    allTransactions: allTxs,
    liabilities: [],
    importMeta: {
      fileCount: fileNames.length,
      fileNames,
      detectedFormats: Array.from(detectedFormats),
      txCount: allTxs.length,
      skippedCount,
      monthsCount: calculated.summary?.monthsCount || 0,
      totalSpend: calculated.summary?.totalSpend || 0,
      importedAt: new Date().toISOString(),
    },
  };
}

export const SAMPLE_CSV_CONTENT = `Transaction Date,Post Date,Description,Category,Type,Amount
2026-11-24,2026-11-25,TRADER JOE'S #104,Groceries,Sale,-118.40
2026-11-22,2026-11-23,OPENAI *CHATGPT SUBSCR,Shopping,Sale,-20.00
2026-11-20,2026-11-21,ANTHROPIC CLAUDE PRO,Shopping,Sale,-20.00
2026-11-18,2026-11-19,SWEETGREEN SOHO,Food & Drink,Sale,-17.85
2026-11-15,2026-11-16,CON EDISON BILLPAY,Bills & Utilities,Sale,-132.50
2026-11-12,2026-11-13,UBER *TRIP,Travel,Sale,-34.20
2026-11-08,2026-11-09,WHOLE FOODS MARKET,Groceries,Sale,-146.90
2026-11-03,2026-11-04,AUTOPAY PAYMENT - THANK YOU,,Payment,1250.00
2026-10-28,2026-10-29,METROPOLITAN MUSEUM MEMBERSHIP,Entertainment,Sale,-220.00
2026-10-24,2026-10-25,BLUE BOTTLE COFFEE,Food & Drink,Sale,-7.50
2026-10-20,2026-10-21,OPENAI *CHATGPT SUBSCR,Shopping,Sale,-20.00
2026-10-16,2026-10-17,EQUINOX MEMBERSHIP,Health & Wellness,Sale,-295.00
2026-10-12,2026-10-13,TRADER JOE'S #104,Groceries,Sale,-104.25
2026-10-05,2026-10-06,DELTA AIR LINES,Travel,Sale,-468.00
2026-09-26,2026-09-27,OPENAI *CHATGPT SUBSCR,Shopping,Sale,-20.00
2026-09-21,2026-09-22,CON EDISON BILLPAY,Bills & Utilities,Sale,-128.90
2026-09-14,2026-09-15,TRADER JOE'S #104,Groceries,Sale,-98.60
2026-09-09,2026-09-10,OSTERIA DEL BIO,Food & Drink,Sale,-112.40
`;

/**
 * Generates a realistic zero-PII 3-month synthetic bank statement object
 * for the Interactive Statement Sandbox (both visual PDF preview & draggable payload).
 */
export function generateSyntheticStatement(seed = 1) {
  const parsed = parseBankCsv(SAMPLE_CSV_CONTENT, { filename: 'chase_sapphire_synthetic.csv' });
  const txs = parsed.transactions || [];
  const totalSpend = Math.round(
    txs.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) * 100
  ) / 100;

  return {
    id: `synthetic_stmt_${seed}`,
    filename: 'chase_sapphire_synthetic_statement.csv',
    pdfFilename: 'chase_sapphire_synthetic_statement.pdf',
    accountName: 'Chase Sapphire •••• 0000 (Synthetic)',
    statementPeriod: '2026-09-01 to 2026-11-30',
    txCount: txs.length,
    totalSpend,
    rows: txs.slice(0, 8),
    allRows: txs,
    csvText: SAMPLE_CSV_CONTENT,
  };
}

function escapePdfText(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Pure JS zero-dependency PDF 1.4 generator for synthetic bank statements.
 * Produces a valid `application/pdf` Blob that opens in any PDF viewer.
 */
export function buildSyntheticStatementPdfBlob(statement) {
  const stmt = statement || generateSyntheticStatement();
  const lines = [
    'FUNDTRACK SYNTHETIC BANK STATEMENT (ZERO REAL PII)',
    `Account: Chase Sapphire **** 0000 (Synthetic)`,
    `Statement Period: ${stmt.statementPeriod}`,
    `Transactions: ${stmt.txCount}   Total Consumer Spend: $${stmt.totalSpend.toFixed(2)}`,
    '------------------------------------------------------------------------',
    'DATE        MERCHANT                               CATEGORY         AMOUNT',
  ];

  (stmt.allRows || stmt.rows || []).slice(0, 18).forEach((tx) => {
    const d = String(tx.date || '').padEnd(12, ' ');
    const p = String(tx.payee || '').slice(0, 36).padEnd(38, ' ');
    const c = String(tx.category || '').slice(0, 15).padEnd(16, ' ');
    const a = `$${Number(tx.amount || 0).toFixed(2)}`;
    lines.push(`${d}${p}${c}${a}`);
  });

  const streamOps = ['BT', '/F1 10 Tf', '42 745 Td', '15 TL'];
  lines.forEach((ln, idx) => {
    const safe = escapePdfText(ln);
    streamOps.push(idx === 0 ? `(${safe}) Tj` : `T* (${safe}) Tj`);
  });
  streamOps.push('ET');
  const streamContent = streamOps.join('\n');

  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objs.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}
