import React, { useState, useMemo, useEffect } from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import TopographicMap from '../components/TopographicMap';
import DynamicVirtualCard from '../components/DynamicVirtualCard';
import DisputeModal from '../components/DisputeModal';
import RawJsonModal from '../components/RawJsonModal';
import { resolveMerchantDossier } from '../data/merchantResolver';
import { buildCsv } from '../data/csvExport';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Download,
  Filter,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Check,
  MapPin,
  ExternalLink,
  Code2,
  AlertTriangle,
  X,
  CreditCard,
  Building2,
  Utensils,
  PawPrint,
  Zap,
  Gamepad2,
  Mail,
  Car,
  Coffee,
  ShoppingBag,
  Plane,
  FileSpreadsheet,
  Plus,
  ChevronDown,
  ChevronUp,
  CheckCheck
} from 'lucide-react';

// Circular brand avatar mapper mirroring Mercury's Image 2
const getMerchantAvatar = (category, payee = '') => {
  const cat = (category || '').toLowerCase();
  const name = (payee || '').toLowerCase();

  // MTA / Subway / Transit (Official NYC Subway MTA Blue)
  if (name.includes('mta') || name.includes('omny') || name.includes('subway') || cat.includes('public')) {
    return { bg: 'bg-[#0039A6] text-white', label: 'MTA', isText: true };
  }
  // Lyft / Rideshare (Magenta like Mercury)
  if (name.includes('lyft')) {
    return { bg: 'bg-[#FF00BF] text-white', label: 'lyft', isText: true };
  }
  // Uber / Rides / Transit (Vivid green like Mercury)
  if (name.includes('uber') || cat.includes('ride') || name.includes('taxi')) {
    return { bg: 'bg-[#06C167] text-white', icon: Car };
  }
  // Chipotle / Fogo / BBQ / Restaurants (Crimson like Mercury)
  if (name.includes('chipotle')) {
    return { bg: 'bg-[#A81D24] text-white', label: 'chipotle', isText: true };
  }
  if (name.includes('fogo') || name.includes('bbq') || cat.includes('dining')) {
    return { bg: 'bg-[#18181B] text-white', icon: Utensils };
  }
  if (cat.includes('food') || cat.includes('takeout') || cat.includes('delivery')) {
    return { bg: 'bg-[#F97316] text-white', icon: Utensils };
  }
  // Blue Bottle / Artisan Coffee (Pale cyan like Mercury)
  if (name.includes('blue bottle') || name.includes('bottle')) {
    return { bg: 'bg-[#E0F2FE] text-[#0284C7]', icon: Coffee };
  }
  if (cat.includes('coffee') || name.includes('starbucks')) {
    return { bg: 'bg-[#047857] text-white', icon: Coffee };
  }
  // Software / Tech (Figma, Shopify, AWS, Apple)
  if (name.includes('figma') || name.includes('apple') || name.includes('google') || cat.includes('software')) {
    return { bg: 'bg-[#18181B] text-[#A855F7]', icon: Code2 };
  }
  if (name.includes('shopify')) {
    return { bg: 'bg-[#008060] text-white', icon: ShoppingBag };
  }
  // Groceries / Supermarket (Whole Foods, Trader Joe's, Weee!)
  if (cat.includes('grocer') || name.includes('whole foods') || name.includes('trader') || name.includes('weee')) {
    return { bg: 'bg-[#059669] text-white', icon: ShoppingBag };
  }
  // Travel / Airlines (United, Delta, Flight, Airbnb)
  if (cat.includes('vacation') || cat.includes('flight') || cat.includes('air') || name.includes('united') || name.includes('delta') || name.includes('airbnb')) {
    return { bg: 'bg-[#002244] text-white', icon: Plane };
  }
  // Utilities / Telecom (Verizon, ConEd, Electric)
  if (cat.includes('util') || name.includes('verizon') || name.includes('fios') || name.includes('power')) {
    return { bg: 'bg-[#4338CA] text-white', icon: Zap };
  }
  // Banking / Finance
  if (cat.includes('bank') || cat.includes('finance') || name.includes('chase') || name.includes('federal') || name.includes('credit')) {
    return { bg: 'bg-[#1E3A8A] text-white', icon: Building2 };
  }
  // Veterinarians / Pets
  if (cat.includes('vet') || name.includes('vet') || cat.includes('pet')) {
    return { bg: 'bg-[#0284C7] text-white', icon: PawPrint };
  }
  // Games / Apps
  if (cat.includes('game') || cat.includes('app') || name.includes('travel town')) {
    return { bg: 'bg-[#06B6D4] text-white', icon: Gamepad2 };
  }
  return { bg: 'bg-[#334155] text-white', icon: ShoppingBag };
};

const BASE_CATEGORY_OPTIONS = [
  'Groceries',
  'Takeouts',
  'Dining out',
  'Store Bought Food',
  'AI + Tech',
  'On the looks',
  'Vacation',
  'Daily Travel - Public',
  'Local Travel - Private',
  'Health',
  'Medical',
  'Utility',
  'House Keeping',
  'Shopping',
  'Gifting',
  'Philanthropy',
  'Professional Services',
  'Electronic',
  'Subscriptions',
];

export function TransactionsTab({
  data,
  excludedTxIds = new Set(),
  onToggleExclude,
  selectedCardNames = [],
  totalCardCount = 0,
  onToggleCard,
  onSelectAllCards,
  initialCategory = null,
  categoryOverrides = {},
  onReclassifyTransaction,
  reclassifyStatus = null,
  lifeMomentIds = new Set(),
  onToggleLifeMoment,
}) {
  const allTxs = data?.activeTransactions || data?.allTransactions || [];
  const months = data?.months || [];

  const [lastEditedTxId, setLastEditedTxId] = useState(null);
  const [applyToPayee, setApplyToPayee] = useState(false);

  const categorySelectOptions = useMemo(() => {
    const set = new Set(BASE_CATEGORY_OPTIONS);
    allTxs.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    Object.values(categoryOverrides).forEach((c) => {
      if (c) set.add(c);
    });
    return Array.from(set);
  }, [allTxs, categoryOverrides]);

  const handleCategoryChange = (tx, newCategory, e) => {
    if (e) e.stopPropagation();
    if (onReclassifyTransaction) {
      onReclassifyTransaction(tx, newCategory, {
        applyToPayee,
        persistRule: true,
      });
    }
    setLastEditedTxId(tx.id);
    setTimeout(() => {
      setLastEditedTxId(null);
    }, 2000);
  };

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
      setPage(1);
      setFeedPage(1);
    }
  }, [initialCategory]);
  const [selectedType, setSelectedType] = useState('all'); // 'all' | 'discretionary' | 'fixed' | 'excluded' | 'large'
  const [selectedMaslow, setSelectedMaslow] = useState('all'); // 'all' | '1' | '2' | '3' | '4' | '5'
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc'); // default to newest first
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [feedPage, setFeedPage] = useState(1);
  const [feedPageSize, setFeedPageSize] = useState(15);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [mobileExpandedTxId, setMobileExpandedTxId] = useState(null);

  // Merchant Inspector State (support URL deep link via ?tx=... or ?inspect=...)
  const [inspectedTx, setInspectedTx] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const txId = params.get('tx');
      if (txId) {
        const found = allTxs.find((t) => t.id === txId);
        if (found) return found;
      }
      const inspectQuery = params.get('inspect');
      if (inspectQuery) {
        const found = allTxs.find((t) => (t.payee || t.merchantName || '').toLowerCase().includes(inspectQuery.toLowerCase()));
        if (found) return found;
      }
    } catch {}
    return allTxs[0] || null;
  });

  const selectTransaction = (tx) => {
    setInspectedTx(tx);
    try {
      const url = new URL(window.location);
      url.searchParams.set('tx', tx.id);
      window.history.replaceState({}, '', url);
    } catch {}
  };

  // Keep inspectedTx synced when allTxs changes (e.g. user filtered time range)
  useEffect(() => {
    if (inspectedTx && allTxs.some((t) => t.id === inspectedTx.id)) {
      return;
    }
    setInspectedTx(allTxs[0] || null);
  }, [allTxs]);

  const [dossierMode, setDossierMode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('mode') === 'raw' ? 'raw' : 'enriched';
    } catch {
      return 'enriched';
    }
  });
  const [isDisputeOpen, setIsDisputeOpen] = useState(false);
  const [isJsonOpen, setIsJsonOpen] = useState(false);

  // Extract unique categories (including overrides)
  const categories = useMemo(() => {
    const set = new Set(allTxs.map((t) => categoryOverrides[t.id] || t.category));
    return Array.from(set).sort();
  }, [allTxs, categoryOverrides]);

  // Filter and sort transactions
  const filteredTxs = useMemo(() => {
    return allTxs
      .filter((t) => {
        const cat = categoryOverrides[t.id] || t.category;

        // Search term
        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          const matchPayee = (t.payee || t.merchantName || '').toLowerCase().includes(term);
          const matchCat = (cat || '').toLowerCase().includes(term);
          const matchDesc = (t.rawDescriptor || '').toLowerCase().includes(term);
          if (!matchPayee && !matchCat && !matchDesc) return false;
        }

        // Category
        if (selectedCategory !== 'all' && cat !== selectedCategory) {
          return false;
        }

        // Spending Type
        if (selectedType === 'discretionary' && !t.isDiscretionary) return false;
        if (selectedType === 'fixed' && t.isDiscretionary) return false;
        if (selectedType === 'excluded' && !excludedTxIds.has(t.id)) return false;
        if (selectedType === 'large' && Number(t.amount) < 1000) return false;

        // Maslow Level
        if (selectedMaslow !== 'all' && String(t.maslowLevel) !== selectedMaslow) {
          return false;
        }

        // Month
        if (selectedMonth !== 'all' && (t.month || t.date.slice(0, 7)) !== selectedMonth) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'amount_desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
        if (sortBy === 'amount_asc') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
        if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        return 0;
      });
  }, [allTxs, searchTerm, selectedCategory, selectedType, selectedMaslow, selectedMonth, sortBy, excludedTxIds, categoryOverrides]);

  // Total matching stats
  const matchingSum = useMemo(() => {
    return filteredTxs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  }, [filteredTxs]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
    setFeedPage(1);
  }, [searchTerm, selectedCategory, selectedType, selectedMaslow, selectedMonth, sortBy, pageSize, feedPageSize]);

  // Feed pagination slice (for primary Accounting feed)
  const totalFeedPages = Math.ceil(filteredTxs.length / feedPageSize) || 1;
  const paginatedFeedTxs = filteredTxs.slice((feedPage - 1) * feedPageSize, feedPage * feedPageSize);

  // Pagination slice (for bottom table)
  const totalPages = Math.ceil(filteredTxs.length / pageSize) || 1;
  const paginatedTxs = filteredTxs.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedType('all');
    setSelectedMaslow('all');
    setSelectedMonth('all');
    setSortBy('date_desc');
  };

  // CSV Export function
  const handleExportCSV = () => {
    const headers = ['ID', 'Date', 'Payee', 'Category', 'MaslowLevel', 'Account', 'Amount', 'IsDiscretionary', 'IsExcluded'];
    const rows = filteredTxs.map((t) => [
      t.id,
      t.date,
      t.payee || t.merchantName || '',
      categoryOverrides[t.id] || t.category,
      t.maslowLevel,
      t.account || '',
      t.amount,
      t.isDiscretionary ? 'Yes' : 'No',
      excludedTxIds.has(t.id) ? 'Yes' : 'No',
    ]);
    const csvContent = buildCsv(headers, rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `fundtrack_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Derive rich dynamic dossier for inspected transaction
  const rawInspectedTx = inspectedTx || allTxs[0];
  const activeDossier = useMemo(() => {
    return resolveMerchantDossier(rawInspectedTx, categoryOverrides);
  }, [rawInspectedTx, categoryOverrides]);

  const renderInspectorPanel = ({ isMobileInline = false } = {}) => {
    if (!activeDossier) return null;
    return (
      <div className="space-y-4 sm:space-y-5">
        {isMobileInline && (
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <span className="text-[11px] font-mono uppercase tracking-wider text-lime-300 font-bold">
              Transaction Details
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMobileExpandedTxId(null);
              }}
              aria-label="Close transaction details"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-mono text-white cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5 text-lime-400" />
              <span>Close</span>
            </button>
          </div>
        )}

        {/* 1. Dynamic Virtual Card */}
        <DynamicVirtualCard transaction={activeDossier} />

        {/* 2. Forensic Detail Panel */}
        {dossierMode === 'enriched' ? (
          <div className="space-y-4 pt-1">
            <TopographicMap transaction={activeDossier} />

            <button
              type="button"
              onClick={() => setIsDisputeOpen(true)}
              className="w-full py-3 px-5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white tracking-normal transition shadow-sm text-center cursor-pointer font-sans"
            >
              Dispute transaction
            </button>

            <div className="space-y-2.5 pt-2 text-xs">
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Merchant Name</span>
                <span className="font-semibold text-white text-right tracking-tight truncate">{activeDossier.merchantName}</span>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Category</span>
                <span className="font-semibold text-lime-400 text-right tracking-tight">{activeDossier.category}</span>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Physical Location</span>
                <span className="font-medium text-white text-right tracking-tight">{activeDossier.address}</span>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Phone Number</span>
                <a href={`tel:${activeDossier.phone}`} className="font-mono text-lime-400 hover:underline">
                  {activeDossier.phone}
                </a>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Official Website</span>
                <a
                  href={`https://${activeDossier.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-lime-400 hover:underline flex items-center gap-1 font-mono font-medium truncate"
                >
                  <span className="truncate">{activeDossier.website}</span>
                  <ExternalLink className="w-3 h-3 text-emerald-400/60 shrink-0" />
                </a>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-white/10">
                <span className="text-emerald-200/50 font-normal shrink-0">Channel</span>
                <span className="font-medium text-white text-right">{activeDossier.channel}</span>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <span className="text-emerald-200/50 font-normal shrink-0">Payment Rails</span>
                <span className="font-medium text-white font-mono text-right">{activeDossier.account}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-200/60 font-mono">
              <span className="text-lime-400 font-semibold flex items-center gap-1">
                <CheckCheck className="w-3.5 h-3.5" />
                Confidence: {activeDossier.matchScore}%
              </span>
              <button
                type="button"
                onClick={() => setIsJsonOpen(true)}
                className="underline text-emerald-300 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Code2 className="w-3 h-3" />
                <span>View JSON</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 font-mono text-xs pt-1">
            <div className="rounded-2xl border border-white/10 bg-[#08120A] p-5 space-y-3 shadow-inner">
              <div className="flex justify-between items-start gap-2">
                <span className="text-emerald-200/50 uppercase tracking-wider text-[10px] shrink-0">DESCRIPTOR:</span>
                <span className="font-bold text-lime-400 text-right break-all">{activeDossier.rawDescriptor}</span>
              </div>
              <div className="flex justify-between items-start gap-2 pt-2.5 border-t border-white/10">
                <span className="text-emerald-200/50 uppercase tracking-wider text-[10px] shrink-0">MCC:</span>
                <span className="font-medium text-slate-200 text-right">{activeDossier.mcc}</span>
              </div>
            </div>

            <hr className="my-2 border-white/10" />

            <div className="space-y-2.5 font-sans text-xs">
              <div className="flex justify-between py-1.5 border-b border-white/10">
                <span className="text-emerald-200/50">City</span>
                <span className="font-bold text-white font-mono">{activeDossier.city.toUpperCase()}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/10">
                <span className="text-emerald-200/50">Region</span>
                <span className="font-bold text-white font-mono">{activeDossier.region.toUpperCase()}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/10">
                <span className="text-emerald-200/50">Coordinates</span>
                <span className="font-mono text-lime-400">{activeDossier.lat.toFixed(4)}, {activeDossier.lng.toFixed(4)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-emerald-200/50">Country</span>
                <span className="font-bold text-white font-mono">{activeDossier.country.toUpperCase()}</span>
              </div>
            </div>

            <div className="p-4 bg-[#08120A] rounded-2xl border border-white/10 text-xs font-sans text-emerald-200/70 flex items-center justify-between">
              <span>
                Authorized: <strong className="font-mono text-white">{activeDossier.account}</strong>
              </span>
              <span>
                Latency: <strong className="font-mono text-lime-400">{activeDossier.authLatencyMs}ms</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsJsonOpen(true)}
              className="w-full py-3 rounded-xl bg-white/10 text-white font-mono text-xs hover:bg-white/20 transition flex items-center justify-center gap-2 shadow-sm cursor-pointer border border-white/10"
            >
              <Code2 className="w-4 h-4 text-lime-400" />
              <span>Inspect ISO-8583 JSON Response</span>
            </button>
          </div>
        )}

        {isMobileInline && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileExpandedTxId(null);
            }}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ChevronUp className="w-4 h-4 text-lime-400" />
            <span>Collapse Details</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-10">
      
      {/* 1. HERO ACCOUNTING & FORENSIC SUITE (Mercury Layout + Dark Luxury Forest Styling) */}
      <div className="bg-[#0D1A10]/95 backdrop-blur-2xl text-white rounded-[28px] sm:rounded-[36px] p-4 sm:p-8 lg:p-10 shadow-2xl border border-white/10 transition-all space-y-6 sm:space-y-8 relative overflow-hidden">
        
        {/* Top Mercury Command Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 pb-5 sm:pb-6 border-b border-white/10">
          {/* Left: Mercury Command Search Bar */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-emerald-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search or jump to transactions, descriptors, MCC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-14 py-3 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-normal text-white placeholder-emerald-200/40 focus:outline-none focus:border-lime-400 focus:bg-white/10 shadow-inner transition-all font-sans"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
              <kbd className="text-[11px] font-mono font-medium text-emerald-300 bg-white/10 px-2 py-0.5 rounded-lg border border-white/15 shadow-xs">
                ⌘ K
              </kbd>
            </div>
          </div>

          {/* Right: Actions & Mode Switcher */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 w-full md:w-auto self-start md:self-auto">
            {/* Mercury CSV Action Button */}
            <button
              onClick={handleExportCSV}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] sm:text-xs font-semibold text-emerald-200 hover:text-white tracking-tight transition shadow-sm flex items-center gap-1.5 cursor-pointer font-sans whitespace-nowrap flex-shrink-0"
              title="Export ledger as standard CSV"
            >
              <Download className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
              <span>Export CSV</span>
            </button>

            {/* Mode Switcher: Enriched vs Raw (Segmented Control) */}
            <div className="flex items-center flex-nowrap bg-[#08120A] p-1 rounded-2xl border border-white/10 flex-shrink-0">
              <button
                onClick={() => setDossierMode('enriched')}
                className={`px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-xl transition cursor-pointer flex items-center gap-1 whitespace-nowrap flex-shrink-0 ${
                  dossierMode === 'enriched'
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                    : 'text-emerald-200/60 hover:text-white'
                }`}
              >
                <span>⚡ Enriched</span>
              </button>
              <button
                onClick={() => setDossierMode('raw')}
                className={`px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-mono font-medium rounded-xl transition cursor-pointer flex items-center gap-1 whitespace-nowrap flex-shrink-0 ${
                  dossierMode === 'raw'
                    ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                    : 'text-emerald-200/60 hover:text-white'
                }`}
              >
                <span>🔍 Raw Rails</span>
              </button>
            </div>
          </div>
        </div>

        {/* Title & Filter Chips Row (Mercury Accounting Header) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white font-sans">
                Accounting
              </h2>
              {reclassifyStatus && (
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-mono font-semibold border transition-all whitespace-nowrap ${
                    reclassifyStatus.state === 'error'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                      : reclassifyStatus.mode === 'live'
                      ? 'bg-lime-400/15 text-lime-300 border-lime-400/40'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  }`}
                >
                  {reclassifyStatus.message}
                </span>
              )}
            </div>
            <div className="text-xs text-emerald-200/60 font-mono">
              Showing {filteredTxs.length > 0 ? (feedPage - 1) * feedPageSize + 1 : 0}–{Math.min(feedPage * feedPageSize, filteredTxs.length)} of {filteredTxs.length} verified transactions &bull; Dual-stream forensic verification
            </div>
          </div>

          {/* Mercury Filter Chips (single-row swipeable horizontal strip on mobile) */}
          <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar md:flex-wrap gap-2 pt-4 -mx-1 px-1">
            <button
              onClick={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
                isFilterDrawerOpen || selectedCategory !== 'all' || selectedType !== 'all' || selectedMaslow !== 'all'
                  ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 text-emerald-200 border border-white/10'
              }`}
            >
              <Filter className={`w-3 h-3 flex-shrink-0 ${isFilterDrawerOpen || selectedCategory !== 'all' || selectedType !== 'all' || selectedMaslow !== 'all' ? 'text-neutral-950' : 'text-lime-400'}`} />
              <span>{isFilterDrawerOpen ? 'Close Filter Drawer' : 'Filter Feed'}</span>
              {(selectedCategory !== 'all' || selectedType !== 'all' || selectedMaslow !== 'all') && (
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-950 ml-0.5 flex-shrink-0" />
              )}
            </button>

            {selectedCategory !== 'all' && (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-lime-500/10 text-lime-300 border border-lime-500/20 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0">
                <span>Cat: {selectedCategory}</span>
                <button onClick={() => setSelectedCategory('all')} className="hover:text-white cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            <button
              onClick={onSelectAllCards}
              title={
                totalCardCount > 0 && selectedCardNames.length === totalCardCount
                  ? `All ${totalCardCount} cards active`
                  : `Click to reset all ${totalCardCount} cards`
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 font-mono cursor-pointer transition whitespace-nowrap flex-shrink-0 ${
                totalCardCount > 0 && selectedCardNames.length === totalCardCount
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/20'
                  : 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm'
              }`}
            >
              <span>
                {totalCardCount > 0 && selectedCardNames.length === totalCardCount
                  ? `Cards: All (${totalCardCount})`
                  : `Cards: ${selectedCardNames.length}/${totalCardCount} Active`}
              </span>
              {totalCardCount > 0 && selectedCardNames.length < totalCardCount && (
                <span className="text-[10px] ml-1 bg-neutral-950/40 text-neutral-950 font-bold px-1.5 py-0.5 rounded whitespace-nowrap">
                  Reset
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setApplyToPayee((prev) => !prev)}
              title="When enabled, changing a transaction category also updates all transactions from the same payee"
              className={`px-3 py-1.5 rounded-full text-xs font-mono border transition cursor-pointer whitespace-nowrap flex-shrink-0 ${
                applyToPayee
                  ? 'bg-lime-400/15 text-lime-300 border-lime-400/40 font-semibold'
                  : 'bg-white/5 text-emerald-200/60 border-white/10 hover:text-white'
              }`}
            >
              {applyToPayee ? 'Rule Scope: All Matching Payee' : 'Rule Scope: Single Tx'}
            </button>

            <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-lime-500/10 text-lime-300 border border-lime-500/20 flex items-center gap-1.5 font-mono whitespace-nowrap flex-shrink-0">
              <span>{months.length > 1 ? `${months.length} Months Active` : (months[0]?.month || 'Active Horizon')}</span>
            </span>

            {selectedType !== 'all' && (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0">
                <span>Type: {selectedType}</span>
                <button onClick={() => setSelectedType('all')} className="hover:text-white cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {selectedMaslow !== 'all' && (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex items-center gap-1.5 font-mono whitespace-nowrap flex-shrink-0">
                <span>Layer: L{selectedMaslow}</span>
                <button onClick={() => setSelectedMaslow('all')} className="hover:text-white cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {excludedTxIds.size > 0 && (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/10 text-slate-300 border border-white/15 flex items-center gap-1.5 font-mono whitespace-nowrap flex-shrink-0">
                <span>{excludedTxIds.size} Outliers Excluded</span>
              </span>
            )}

            {(searchTerm || selectedCategory !== 'all' || selectedType !== 'all' || selectedMaslow !== 'all') && (
              <button
                onClick={resetFilters}
                className="text-xs text-emerald-400 hover:text-white underline ml-1 font-mono cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Collapsible Filter Drawer */}
          {isFilterDrawerOpen && (
            <div className="mt-4 p-5 rounded-2xl bg-[#08120A] border border-white/15 space-y-4 shadow-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                {/* Category Select */}
                <div>
                  <label className="block text-emerald-200/60 uppercase tracking-wider text-[10px] font-mono mb-1.5">Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-[#0D1A10] border border-white/15 text-xs rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-lime-400 cursor-pointer"
                  >
                    <option value="all">All Categories ({categories.length})</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Spend Type Select */}
                <div>
                  <label className="block text-emerald-200/60 uppercase tracking-wider text-[10px] font-mono mb-1.5">Spend Type</label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full bg-[#0D1A10] border border-white/15 text-xs rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-lime-400 cursor-pointer"
                  >
                    <option value="all">All Spend Types</option>
                    <option value="discretionary">Discretionary Only</option>
                    <option value="fixed">Fixed Essentials Only</option>
                    <option value="excluded">Excluded Outliers</option>
                    <option value="large">Spends &gt; $1,000</option>
                  </select>
                </div>

                {/* Maslow Layer */}
                <div>
                  <label className="block text-emerald-200/60 uppercase tracking-wider text-[10px] font-mono mb-1.5">Maslow Stratum</label>
                  <select
                    value={selectedMaslow}
                    onChange={(e) => setSelectedMaslow(e.target.value)}
                    className="w-full bg-[#0D1A10] border border-white/15 text-xs rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-lime-400 cursor-pointer"
                  >
                    <option value="all">All Tiers (L1 – L5)</option>
                    <option value="1">Layer 1: Physiological</option>
                    <option value="2">Layer 2: Safety & Health</option>
                    <option value="3">Layer 3: Social & Belonging</option>
                    <option value="4">Layer 4: Esteem & Identity</option>
                    <option value="5">Layer 5: Self-Actualization</option>
                  </select>
                </div>

                {/* Sort Order */}
                <div>
                  <label className="block text-emerald-200/60 uppercase tracking-wider text-[10px] font-mono mb-1.5">Sort Sequence</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full bg-[#0D1A10] border border-white/15 text-xs rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-lime-400 cursor-pointer font-mono"
                  >
                    <option value="date_desc">Date: Newest First ↓</option>
                    <option value="date_asc">Date: Oldest First ↑</option>
                    <option value="amount_desc">Amount: High to Low ↓</option>
                    <option value="amount_asc">Amount: Low to High ↑</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Card Body: 2-Column Split (Mercury List + Virtual Card / Forensic Panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pt-2">
          
          {/* Left Column: Mercury Accounting Transaction Feed (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Table Header Row */}
            <div className="flex items-center justify-between text-xs font-mono text-emerald-200/50 px-4 pb-2 border-b border-white/10 uppercase tracking-wider">
              <div className="flex items-center gap-6">
                <span className="w-14">Date</span>
                <span>To / From</span>
              </div>
              <div className="flex items-center gap-10">
                <span className="hidden sm:inline">Category</span>
                <span className="text-right">Amount</span>
              </div>
            </div>

            {/* List of Transactions */}
            <div className="space-y-2.5">
              {paginatedFeedTxs.length === 0 ? (
                <div className="py-16 px-4 text-center rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 font-mono">
                  <div className="text-emerald-300 text-sm">No transactions match active filter criteria</div>
                  <button
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-xl bg-lime-400/10 text-lime-400 hover:bg-lime-400/20 text-xs font-sans transition cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                paginatedFeedTxs.map((tx) => {
                  const isSelected = activeDossier?.id === tx.id;
                  const isMobileExpanded = mobileExpandedTxId === tx.id;
                  const effectiveCat = categoryOverrides[tx.id] || tx.category;
                  const avatar = getMerchantAvatar(effectiveCat, tx.payee || tx.merchantName);
                  const AvatarIcon = avatar.icon;
                  const displayName = tx.payee || tx.merchantName || 'Merchant';
                  const isRecentlyEdited = lastEditedTxId === tx.id;

                  const handleRowClick = () => {
                    selectTransaction(tx);
                    setMobileExpandedTxId((prev) => (prev === tx.id ? null : tx.id));
                  };

                  // Formatted date for clear, unambiguous transaction timeline
                  const formattedDate = new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

                  if (dossierMode === 'raw') {
                    // Raw Bank Rails View
                    return (
                      <div key={tx.id}>
                        <div
                          onClick={handleRowClick}
                          className={`p-4 rounded-2xl flex items-center justify-between cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#142617] border border-lime-400/60 shadow-lg ring-1 ring-lime-400/40 text-white'
                              : 'bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-lime-400/10 text-lime-400 flex items-center justify-center shrink-0 font-bold border border-lime-400/20">
                              <CreditCard className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-mono font-bold text-xs text-white tracking-tight truncate">
                                {tx.rawDescriptor || `${displayName.toUpperCase().slice(0, 16)}*POS`}
                              </div>
                              <div className="text-[11px] font-mono text-emerald-200/50 mt-0.5">
                                {tx.date} &bull; MCC {tx.mccCode || '7399'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 pl-3">
                            <div className="font-mono font-bold text-sm text-lime-400">
                              -${Number(tx.amount).toFixed(2)}
                            </div>
                            <span className="lg:hidden text-emerald-300/70">
                              {isMobileExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                          </div>
                        </div>

                        {isMobileExpanded && (
                          <div className="lg:hidden mt-2 mb-1 p-3.5 rounded-2xl bg-[#0D1C11]/95 border border-lime-400/35 shadow-2xl space-y-4">
                            {renderInspectorPanel({ isMobileInline: true })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Enriched Mercury View
                  return (
                    <div key={tx.id}>
                      <div
                        onClick={handleRowClick}
                        className={`p-3 sm:p-4 rounded-2xl flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#142617] text-white shadow-xl border border-lime-400/60 ring-1 ring-lime-400/40'
                            : 'bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-slate-100'
                        }`}
                      >
                        {/* Left: Date + Avatar + Merchant + Subtitle */}
                        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                          {/* Date Column - Always display formatted date for clear row-level clarity */}
                          <div className={`w-11 sm:w-14 shrink-0 text-[11px] sm:text-xs font-mono whitespace-nowrap ${isSelected ? 'text-lime-300 font-semibold' : 'text-emerald-200/70'}`}>
                            {formattedDate}
                          </div>

                          {/* Circular Brand Avatar */}
                          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm font-bold text-xs ${avatar.bg}`}>
                            {avatar.isText ? (
                              <span className="text-[10px] tracking-tighter uppercase font-black">{avatar.label.slice(0, 3)}</span>
                            ) : (
                              <AvatarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                            )}
                          </div>

                          {/* Merchant Name & Cardholder */}
                          <div className="min-w-0 pr-1 sm:pr-2">
                            <div className={`font-semibold text-xs sm:text-sm tracking-tight truncate ${isSelected ? 'text-white' : 'text-slate-100'}`}>
                              {displayName}
                            </div>
                            <div className={`text-[11px] sm:text-xs truncate font-mono mt-0.5 ${isSelected ? 'text-emerald-200/80' : 'text-emerald-200/50'}`}>
                              {tx.account || 'Primary Account'} &bull; {tx.date}
                            </div>
                          </div>
                        </div>

                        {/* Right: Life Moment Tag, Category Selector & Amount */}
                        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 pl-2">
                          {onToggleLifeMoment && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLifeMoment(tx.id);
                              }}
                              title="Tag as a one-off Life Moment so it separates from everyday baseline"
                              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono border transition-colors cursor-pointer ${
                                lifeMomentIds.has(String(tx.id))
                                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-300 font-bold'
                                  : 'bg-white/5 border-white/10 text-emerald-200/60 hover:text-white'
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>{lifeMomentIds.has(String(tx.id)) ? 'Life Moment' : 'Tag Moment'}</span>
                            </button>
                          )}
                          {/* Interactive Category Selector */}
                          <div className="relative hidden sm:inline-block" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={effectiveCat}
                              onChange={(e) => handleCategoryChange(tx, e.target.value, e)}
                              title="Click to reclassify category"
                              className={`appearance-none text-xs rounded-xl pl-3 pr-7 py-1.5 font-medium border cursor-pointer focus:outline-none transition-all ${
                                isRecentlyEdited
                                  ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-md ring-2 ring-lime-400/50'
                                  : isSelected
                                  ? 'bg-white/10 hover:bg-white/15 border-white/20 text-emerald-200 focus:border-lime-400'
                                  : 'bg-black/30 hover:bg-black/50 border-white/10 text-emerald-100/90 focus:border-lime-400'
                              }`}
                            >
                              {categorySelectOptions.map((c) => (
                                <option key={c} value={c} className="bg-[#0B180E] text-white">
                                  {c}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-emerald-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
                          </div>

                          <div className={`font-mono font-bold text-sm tracking-tight ${isSelected ? 'text-lime-300' : 'text-white'}`}>
                            -${Number(tx.amount).toFixed(2)}
                          </div>
                          <span className="lg:hidden text-emerald-300/70">
                            {isMobileExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </span>
                        </div>
                      </div>

                      {isMobileExpanded && (
                        <div className="lg:hidden mt-2 mb-1 p-3.5 rounded-2xl bg-[#0D1C11]/95 border border-lime-400/35 shadow-2xl space-y-4">
                          {renderInspectorPanel({ isMobileInline: true })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Accounting Feed Pagination Controls */}
            {filteredTxs.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-white/10 text-xs font-mono text-emerald-200/60 gap-3">
                <div>
                  Showing {(feedPage - 1) * feedPageSize + 1}–{Math.min(feedPage * feedPageSize, filteredTxs.length)} of {filteredTxs.length} transactions
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {/* Rows per page */}
                  <div className="flex items-center gap-1 mr-1 sm:mr-2 text-[11px]">
                    <span className="text-emerald-200/40">Rows:</span>
                    {[10, 15, 25, 50].map((size) => (
                      <button
                        key={size}
                        onClick={() => setFeedPageSize(size)}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                          feedPageSize === size
                            ? 'bg-lime-400 text-neutral-950 font-bold shadow-xs'
                            : 'bg-white/5 text-emerald-200/70 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setFeedPage((p) => Math.max(p - 1, 1))}
                    disabled={feedPage <= 1}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer flex-shrink-0"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-2.5 py-1 bg-white/5 rounded-lg border border-white/10 text-white font-bold text-xs whitespace-nowrap flex-shrink-0">
                    Page {feedPage} of {totalFeedPages}
                  </span>

                  <button
                    onClick={() => setFeedPage((p) => Math.min(p + 1, totalFeedPages))}
                    disabled={feedPage >= totalFeedPages}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer flex-shrink-0"
                    title="Next Page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Dynamic Virtual Card & Forensic Inspector (5 cols, Sticky on Desktop Only) */}
          <div className="hidden lg:block lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            {renderInspectorPanel({ isMobileInline: false })}
          </div>
        </div>
      </div>

      {/* 2. COMPREHENSIVE TRANSACTION LEDGER & FILTER ENGINE */}
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0D1A10]/95 border border-white/10 p-6 sm:p-7 rounded-[28px] sm:rounded-[32px] backdrop-blur-xl shadow-2xl">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2.5">
              <FileSpreadsheet className="w-6 h-6 text-lime-400" />
              <span>Comprehensive Transaction Ledger</span>
            </h2>
            <p className="text-xs sm:text-sm text-emerald-200/70 mt-1 leading-relaxed">
              Sub-millisecond query over all transactions &bull; Click any row to inspect in the forensic card above.
            </p>
          </div>

          {/* Live Filter Metric */}
          <div className="flex items-center gap-3 bg-[#08120A] border border-white/15 px-4 py-2.5 rounded-2xl text-xs font-mono">
            <span className="text-emerald-200/60">Matching:</span>
            <span className="text-white font-bold">{filteredTxs.length} txs</span>
            <span className="text-white/30">|</span>
            <span className="text-lime-400 font-bold">
              ${matchingSum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Filter Toolbar Card */}
        <div className="bg-[#0D1A10]/95 border border-white/10 rounded-[24px] sm:rounded-[32px] p-4 sm:p-7 shadow-2xl backdrop-blur-xl space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* 1. Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search merchant, category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#08120A] border border-white/15 text-xs rounded-xl pl-10 pr-3 py-3 text-white placeholder-emerald-200/40 focus:outline-none focus:border-lime-400 font-mono tracking-tight"
              />
            </div>

            {/* 2. Category Select */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-[#08120A] border border-white/15 text-xs rounded-xl px-3.5 py-3 text-emerald-100 focus:outline-none focus:border-lime-400 cursor-pointer"
              >
                <option value="all">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Type Select */}
            <div>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full bg-[#08120A] border border-white/15 text-xs rounded-xl px-3.5 py-3 text-emerald-100 focus:outline-none focus:border-lime-400 cursor-pointer"
              >
                <option value="all">Spend Type: All</option>
                <option value="discretionary">Discretionary Only</option>
                <option value="fixed">Fixed Essentials Only</option>
                <option value="excluded">★ Excluded Outliers ({excludedTxIds.size} txs)</option>
                <option value="large">★ Spends &gt; $1,000 Only</option>
              </select>
            </div>

            {/* 4. Month Select */}
            <div>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full bg-[#08120A] border border-white/15 text-xs rounded-xl px-3.5 py-3 text-emerald-100 focus:outline-none focus:border-lime-400 cursor-pointer font-mono"
              >
                <option value="all">All Months ({months.length})</option>
                {months.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.month}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Sort By select */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full bg-[#08120A] border border-white/15 text-xs rounded-xl px-3.5 py-3 text-emerald-100 focus:outline-none focus:border-lime-400 cursor-pointer font-mono"
              >
                <option value="date_desc">Date: Newest First ↓</option>
                <option value="date_asc">Date: Oldest First ↑</option>
                <option value="amount_desc">Amount: High to Low ↓</option>
                <option value="amount_asc">Amount: Low to High ↑</option>
              </select>
            </div>
          </div>

          {/* Second Row: Maslow Stratum Pills & Reset (single-row swipeable rail on mobile) */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 font-mono w-full sm:w-auto py-0.5">
              <span className="text-emerald-200/60 mr-1 uppercase text-[11px] tracking-wider whitespace-nowrap flex-shrink-0">Stratum:</span>
              {['all', '1', '2', '3', '4', '5'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedMaslow(lvl)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                    selectedMaslow === lvl
                      ? 'bg-lime-400 text-neutral-950 font-bold shadow-sm'
                      : 'bg-white/5 text-emerald-100/70 hover:text-white border border-white/5'
                  }`}
                >
                  {lvl === 'all' ? 'All Tiers' : `Layer ${lvl}`}
                </button>
              ))}
            </div>

            <button
              onClick={resetFilters}
              className="flex items-center gap-1.5 text-xs font-mono text-emerald-200/70 hover:text-white px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-[#0D1A10]/95 border border-white/10 rounded-[28px] sm:rounded-[32px] overflow-hidden shadow-2xl backdrop-blur-xl">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="bg-[#08120A] border-b border-white/10 text-emerald-200/50 font-mono uppercase tracking-[0.14em] text-[11px]">
                  <th className="py-4.5 pl-6 font-semibold">Date</th>
                  <th className="py-4.5 font-semibold">To / From (Merchant)</th>
                  <th className="py-4.5 font-semibold">Category</th>
                  <th className="py-4.5 font-semibold">Tier</th>
                  <th className="py-4.5 font-semibold text-right pr-4">Amount</th>
                  <th className="py-4.5 font-semibold text-center pr-6">Outlier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginatedTxs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-emerald-200/50 font-mono text-sm">
                      No transactions match the current filter criteria
                    </td>
                  </tr>
                ) : (
                  paginatedTxs.map((tx) => {
                    const isExcluded = excludedTxIds.has(tx.id);
                    const isInspected = activeDossier?.id === tx.id;
                    const displayName = tx.payee || tx.merchantName || 'Merchant';
                    const effectiveCat = categoryOverrides[tx.id] || tx.category;
                    const avatar = getMerchantAvatar(effectiveCat, displayName);
                    const AvatarIcon = avatar.icon;
                    const isRecentlyEdited = lastEditedTxId === tx.id;

                    return (
                      <tr
                        key={tx.id}
                        onClick={() => {
                          selectTransaction(tx);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`cursor-pointer transition-colors group ${
                          isInspected
                            ? 'bg-lime-400/20 text-white font-medium ring-1 ring-lime-400/30'
                            : isExcluded
                            ? 'opacity-40 line-through bg-black/20'
                            : 'hover:bg-white/5'
                        }`}
                      >
                        {/* Date */}
                        <td className="py-4 pl-6 font-mono text-emerald-200/70 text-xs">
                          {tx.date}
                        </td>

                        {/* Merchant with Circular Avatar */}
                        <td className="py-4">
                          <div className="flex items-center gap-3 max-w-sm truncate">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-2xs font-bold text-xs ${avatar.bg}`}>
                              {avatar.isText ? (
                                <span className="text-[9px] tracking-tighter uppercase font-black">{avatar.label.slice(0, 3)}</span>
                              ) : (
                                <AvatarIcon className="w-4 h-4" />
                              )}
                            </div>
                            <div className="truncate">
                              <span className="font-semibold text-white group-hover:text-lime-300 transition-colors truncate block text-sm tracking-tight">
                                {displayName}
                              </span>
                              {tx.account && (
                                <span className="text-[10px] font-mono text-emerald-400/60 hidden sm:inline truncate">
                                  {tx.account}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Category (Interactive Dropdown in Table) */}
                        <td className="py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-block">
                            <select
                              value={effectiveCat}
                              onChange={(e) => handleCategoryChange(tx, e.target.value, e)}
                              title="Click to reclassify category"
                              className={`appearance-none text-xs rounded-lg pl-2.5 pr-6 py-1 font-medium border cursor-pointer focus:outline-none transition-all ${
                                isRecentlyEdited
                                  ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm ring-1 ring-lime-400/50'
                                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-emerald-200 focus:border-lime-400'
                              }`}
                            >
                              {categorySelectOptions.map((c) => (
                                <option key={c} value={c} className="bg-[#0B180E] text-white">
                                  {c}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-3 h-3 text-emerald-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-70" />
                          </div>
                        </td>

                        {/* Tier */}
                        <td className="py-4">
                          <Badge
                            color={tx.maslowLevel === 5 ? 'lime' : tx.maslowLevel === 4 ? 'emerald' : 'slate'}
                            size="xs"
                          >
                            L{tx.maslowLevel}
                          </Badge>
                        </td>

                        {/* Amount */}
                        <td className="py-4 text-right pr-4 font-mono font-bold text-white text-sm">
                          -${Number(tx.amount).toFixed(2)}
                        </td>

                        {/* Outlier Exclusion Toggle */}
                        <td className="py-4 text-center pr-6" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => onToggleExclude && onToggleExclude(tx.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer border ${
                              isExcluded
                                ? 'bg-amber-400/20 text-amber-300 border-amber-400/40 hover:bg-amber-400/30'
                                : 'bg-white/5 text-emerald-200/50 border-white/10 hover:text-white hover:border-white/20'
                            }`}
                          >
                            {isExcluded ? 'Excluded' : 'Exclude'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-5 border-t border-white/10 bg-[#08120A] text-xs font-mono text-emerald-200/60 gap-4">
            <div>
              Showing {filteredTxs.length > 0 ? (page - 1) * pageSize + 1 : 0} to{' '}
              {Math.min(page * pageSize, filteredTxs.length)} of {filteredTxs.length} transactions
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page <= 1}
                className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-3 py-1 bg-white/5 rounded-xl border border-white/10 text-white font-bold">
                Page {page} of {totalPages}
              </span>

              <button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page >= totalPages}
                className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DisputeModal
        isOpen={isDisputeOpen}
        onClose={() => setIsDisputeOpen(false)}
        transaction={rawInspectedTx}
      />

      <RawJsonModal
        isOpen={isJsonOpen}
        onClose={() => setIsJsonOpen(false)}
        transaction={activeDossier}
        data={activeDossier}
      />
    </div>
  );
}
