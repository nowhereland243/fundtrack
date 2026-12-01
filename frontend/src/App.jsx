import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { FilterBar } from './components/FilterBar';
import { OutlierModal } from './components/OutlierModal';
import { AskAiModal } from './components/AskAiModal';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { MonthlyCheckInModal } from './components/MonthlyCheckInModal';
import { LandingPage } from './components/LandingPage';
import { CsvImportModal } from './components/CsvImportModal';
import { SetupWizardModal } from './components/SetupWizardModal';
import { AiInboxModal } from './components/AiInboxModal';
import { PluginsModal } from './components/PluginsModal';
import { TabList, Tab } from './components/tremor/TabGroup';
import TopographicBackground from './components/TopographicBackground';
import {
  fetchAnalyticsData,
  reclassifyTransaction,
  applyPatchOperationsApi,
  isDemoMode,
} from './data/api';
import { saveCsvDataset, loadCsvDataset, clearCsvDataset } from './data/csvStorage';
import { loadEnabledModules, saveEnabledModules } from './modules/registry';
import { loadPluginPrefs, savePluginPrefs, runPluginsForChapter } from './plugins/pluginHost';
import {
  computeOpenAlerts,
  loadAlertState,
  saveAlertState,
  normalizeMerchantKey,
} from './data/alertsEngine';
import { recalculateAnalytics } from './data/analyticsEngine';
import { buildCardCatalogFromTransactions } from './data/cardCatalog';
import { computePersonaIntelligence } from './data/personaIntelligenceEngine';
import { getInitialTheme, applyTheme } from './data/themes';
import { getInitialCopyTone, saveCopyTone } from './data/onboardingConfig';
import {
  loadLocalProfile,
  saveLocalProfile,
  loadLifeMoments,
  saveLifeMoments,
  loadManualAprs,
  DEMO_LOCAL_PROFILE,
} from './data/localProfile';
import {
  computeMonthPace,
  computeSpendingRhythm,
  computeLittleTaps,
  computePriceHikesAndOverlaps,
  computeOneOffsVsEveryday,
  computeSafetyCushion,
  computePaycheckFlow,
  computeMoneyPulse,
  computeCardPayoffPlan,
} from './data/healthMetricsEngine';

import { OverviewTab } from './tabs/OverviewTab';
import { MonthlyPeaksTab } from './tabs/MonthlyPeaksTab';
import { FoodDeepDiveTab } from './tabs/FoodDeepDiveTab';
import { SubscriptionsTab } from './tabs/SubscriptionsTab';
import { SavingsSimulatorTab } from './tabs/SavingsSimulatorTab';
import { TransactionsTab } from './tabs/TransactionsTab';

import {
  HeartPulse,
  TrendingUp,
  Sparkles,
  CreditCard,
  Compass,
  Receipt,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Upload,
} from 'lucide-react';

const EMPTY_DATA = {
  summary: {},
  months: [],
  allTransactions: [],
  recurringSubscriptions: [],
  liabilities: [],
};

const LEGACY_TAB_MAP = {
  overview: 'pulse',
  peaks: 'cashflow',
  food: 'habits',
  maslow: 'habits',
  subscriptions: 'bills',
  simulator: 'future',
  transactions: 'receipts',
};

const VALID_TABS = new Set(['pulse', 'cashflow', 'habits', 'bills', 'future', 'receipts']);

function normalizeTabId(raw) {
  if (!raw) return 'pulse';
  const mapped = LEGACY_TAB_MAP[raw] || raw;
  return VALID_TABS.has(mapped) ? mapped : 'pulse';
}

export default function App() {
  const [rawData, setRawData] = useState(EMPTY_DATA);
  const [dataSource, setDataSource] = useState(() => (isDemoMode() ? 'demo' : 'live'));
  const [isRefreshing, setIsRefreshing] = useState(true);
  const [localCsvMeta, setLocalCsvMeta] = useState(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isSetupWizardOpen, setIsSetupWizardOpen] = useState(false);
  const [copyTone, setCopyTone] = useState(() => getInitialCopyTone());

  const handleChangeCopyTone = (nextTone) => {
    setCopyTone(saveCopyTone(nextTone));
  };

  // Product Landing vs 6-Page App view (Landing is default only in Demo/Public mode unless deep-linked)
  const [activeView, setActiveView] = useState(() => {
    if (!isDemoMode()) return 'app';
    try {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('view') === 'app' ||
        params.has('tab') ||
        params.has('month') ||
        params.has('start') ||
        params.has('end') ||
        params.has('modal')
      ) {
        return 'app';
      }
    } catch {
      // ignore
    }
    return 'landing';
  });

  // Lifted reclassification overrides so all 6 chapters recalculate in real time
  const [categoryOverrides, setCategoryOverrides] = useState({});
  const [reclassifyStatus, setReclassifyStatus] = useState(null);
  const statusTimerRef = useRef(null);

  // Luxury multi-palette theme state
  const [themeId, setThemeId] = useState(() => getInitialTheme());
  useEffect(() => {
    applyTheme(themeId);
  }, [themeId]);

  // Local-only Phase 6 state (Profile, Life Moments, Card Payoff)
  const [localProfile, setLocalProfile] = useState(() => loadLocalProfile());
  const [lifeMomentIds, setLifeMomentIds] = useState(() => loadLifeMoments());
  const [manualAprs] = useState(() => loadManualAprs());
  const [extraMonthlyPayoff, setExtraMonthlyPayoff] = useState(400);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isAiInboxOpen, setIsAiInboxOpen] = useState(false);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [alertState, setAlertState] = useState(() => loadAlertState());
  const [enabledPlugins, setEnabledPlugins] = useState(() => loadPluginPrefs());
  const [enabledModules, setEnabledModules] = useState(() => loadEnabledModules());
  const [pluginOptions, setPluginOptions] = useState({});

  // Initialize chapter from URL search params (supports legacy tab names)
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return normalizeTabId(params.get('tab'));
    } catch {
      return 'pulse';
    }
  });

  const handleTabChange = (tabId) => {
    const normalized = normalizeTabId(tabId);
    if (normalized === activeTab && activeView === 'app') return;
    setActiveTab(normalized);
    try {
      const url = new URL(window.location);
      url.searchParams.set('view', 'app');
      url.searchParams.set('tab', normalized);
      window.history.pushState({ view: 'app', tab: normalized }, '', url);
    } catch {
      // ignore
    }
  };

  const handleEnterApp = (targetTab = 'pulse') => {
    const normalized = normalizeTabId(targetTab);
    setActiveTab(normalized);
    setActiveView('app');
    try {
      const url = new URL(window.location);
      url.searchParams.set('view', 'app');
      url.searchParams.set('tab', normalized);
      window.history.pushState({ view: 'app', tab: normalized }, '', url);
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReturnToLanding = () => {
    if (!isDemoMode()) return;
    setActiveView('landing');
    try {
      const url = new URL(window.location);
      url.searchParams.delete('view');
      url.searchParams.delete('tab');
      window.history.pushState({ view: 'landing' }, '', url);
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Sync view & active tab on browser Back / Forward (iOS swipe-back & < button)
  useEffect(() => {
    const handlePopState = (e) => {
      if (e?.state && e.state.__fundtrackModal) return;
      try {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        const viewParam = params.get('view');
        const hasAppParams =
          viewParam === 'app' ||
          Boolean(tabParam) ||
          params.has('month') ||
          params.has('start') ||
          params.has('end') ||
          params.has('modal');

        if (!isDemoMode() || hasAppParams) {
          setActiveView('app');
          setActiveTab(normalizeTabId(tabParam));
        } else {
          setActiveView('landing');
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [navTargetMonth, setNavTargetMonth] = useState('');
  const [navTargetCategory, setNavTargetCategory] = useState(null);

  // Filter & Outlier States
  const [dateFilter, setDateFilter] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('month');
      if (m) return { mode: 'month', month: m, label: m };
      const start = params.get('start');
      const end = params.get('end');
      if (start && end) return { mode: 'range', startDate: start, endDate: end, label: `${start} ~ ${end}` };
      return { mode: 'all' };
    } catch {
      return { mode: 'all' };
    }
  });

  const [excludedTxIds, setExcludedTxIds] = useState(new Set());
  const [isOutlierModalOpen, setIsOutlierModalOpen] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('modal') === 'outlier';
    } catch {
      return false;
    }
  });
  const [isAskAiOpen, setIsAskAiOpen] = useState(false);

  // Load analytics data on mount
  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetchAnalyticsData();
      if (res && res.data) {
        setRawData(res.data);
        setDataSource(res.source || (isDemoMode() ? 'demo' : 'live'));
        setLocalCsvMeta(null);
      }
    } catch (e) {
      console.warn('Data load error', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLocalCsvImport = (parsedAnalyticsData, options = {}) => {
    if (!parsedAnalyticsData) return;
    if (options?.rememberOnDevice) {
      saveCsvDataset(parsedAnalyticsData);
    }
    setRawData(parsedAnalyticsData);
    setDataSource('local-csv');
    setLocalCsvMeta(parsedAnalyticsData.importMeta || null);
    setCategoryOverrides({});
    setExcludedTxIds(new Set());
    setDateFilter({ mode: 'all' });
    setNavTargetMonth('');
    setNavTargetCategory(null);
    handleEnterApp('pulse');
  };

  const handleResetToDemo = async () => {
    clearCsvDataset();
    setCategoryOverrides({});
    setExcludedTxIds(new Set());
    setDateFilter({ mode: 'all' });
    setNavTargetMonth('');
    setNavTargetCategory(null);
    setLocalCsvMeta(null);
    await loadData();
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remembered = await loadCsvDataset();
      if (!cancelled && remembered?.analyticsData) {
        setRawData(remembered.analyticsData);
        setDataSource('local-csv');
        setLocalCsvMeta(remembered.analyticsData.importMeta || null);
        setIsRefreshing(false);
        return;
      }
      if (!cancelled) {
        loadData();
      }
    })();
    return () => {
      cancelled = true;
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  // Apply lifted category overrides over raw transactions
  const effectiveTransactions = useMemo(() => {
    const baseTxs = rawData?.allTransactions || [];
    if (!categoryOverrides || Object.keys(categoryOverrides).length === 0) {
      return baseTxs;
    }
    return baseTxs.map((tx) =>
      categoryOverrides[tx.id]
        ? { ...tx, category: categoryOverrides[tx.id] }
        : tx
    );
  }, [rawData, categoryOverrides]);

  // Dynamic Wallet Card Catalog derived from active transaction accounts
  const walletCards = useMemo(() => {
    return buildCardCatalogFromTransactions(effectiveTransactions);
  }, [effectiveTransactions]);

  const allCardNames = useMemo(() => walletCards.map((c) => c.name), [walletCards]);
  const [selectedCardNames, setSelectedCardNames] = useState([]);

  // Keep selectedCardNames synchronized when walletCards loads/changes
  useEffect(() => {
    if (allCardNames.length === 0) {
      setSelectedCardNames([]);
      return;
    }
    setSelectedCardNames((prev) => {
      if (prev.length === 0) return allCardNames;
      const validSet = new Set(allCardNames);
      const retained = prev.filter((name) => validSet.has(name));
      return retained.length > 0 ? retained : allCardNames;
    });
  }, [allCardNames]);

  const handleToggleCard = (cardName) => {
    setSelectedCardNames((prev) => {
      if (allCardNames.length === 0) return [];
      if (prev.length === allCardNames.length) {
        return [cardName];
      }
      if (prev.includes(cardName)) {
        const next = prev.filter((n) => n !== cardName);
        return next.length === 0 ? allCardNames : next;
      }
      return [...prev, cardName];
    });
  };

  const handleSelectAllCards = () => {
    setSelectedCardNames(allCardNames);
  };

  const handleClearAllCards = () => {
    setSelectedCardNames(allCardNames);
  };

  const handleToggleExclude = (txId) => {
    setExcludedTxIds((prev) => {
      const next = new Set(prev);
      if (next.has(txId)) {
        next.delete(txId);
      } else {
        next.add(txId);
      }
      return next;
    });
  };

  const handleSaveProfile = (nextProfile) => {
    const saved = saveLocalProfile(nextProfile);
    setLocalProfile(saved);
  };

  const handleToggleHideAmounts = () => {
    const saved = saveLocalProfile({
      ...localProfile,
      hideAmounts: !localProfile.hideAmounts,
    });
    setLocalProfile(saved);
  };

  const handleSaveCardEntry = (cardEntry) => {
    if (!cardEntry || !cardEntry.account) return;
    const baseCards =
      localProfile.carriedCards && localProfile.carriedCards.length > 0
        ? localProfile.carriedCards
        : isDemoDataset
        ? DEMO_LOCAL_PROFILE.carriedCards
        : [];
    const existingIdx = baseCards.findIndex(
      (c) => c.account.toLowerCase() === cardEntry.account.toLowerCase()
    );
    const nextCards = [...baseCards];
    if (existingIdx >= 0) {
      nextCards[existingIdx] = { ...nextCards[existingIdx], ...cardEntry };
    } else {
      nextCards.push(cardEntry);
    }
    const saved = saveLocalProfile({ ...effectiveProfile, carriedCards: nextCards });
    setLocalProfile(saved);
  };

  const handleSaveCreditPulse = ({ creditLimitTotal }) => {
    const saved = saveLocalProfile({
      ...effectiveProfile,
      creditLimitTotal,
    });
    setLocalProfile(saved);
  };

  const handleToggleLifeMoment = (txId) => {
    const key = String(txId);
    setLifeMomentIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return saveLifeMoments(next);
    });
  };

  // Persistent inline reclassification handler
  const handleReclassifyTransaction = async (
    tx,
    newCategory,
    { applyToPayee = false, persistRule = true } = {}
  ) => {
    if (!tx || !newCategory) return;

    const payee = tx.payee || tx.merchantName || '';
    const matchingIds = [tx.id];
    if (applyToPayee && payee) {
      effectiveTransactions.forEach((item) => {
        const itemPayee = item.payee || item.merchantName || '';
        if (itemPayee === payee && item.id !== tx.id) {
          matchingIds.push(item.id);
        }
      });
    }

    setCategoryOverrides((prev) => {
      const next = { ...prev };
      matchingIds.forEach((id) => {
        next[id] = newCategory;
      });
      return next;
    });

    setReclassifyStatus({
      state: 'saving',
      mode: dataSource === 'live' ? 'live' : 'demo',
      message: `Updating ${payee || 'transaction'} → ${newCategory}...`,
    });

    if (dataSource === 'local-csv') {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      setReclassifyStatus({
        state: 'saved',
        mode: 'demo',
        message: 'Session only (local browser CSV)',
      });
      statusTimerRef.current = setTimeout(() => {
        setReclassifyStatus(null);
      }, 3500);
      return;
    }

    const result = await reclassifyTransaction({
      txId: tx.id,
      payee,
      category: newCategory,
      applyToPayee,
      persistRule,
    });

    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);

    if (result.ok && result.mode === 'live') {
      setReclassifyStatus({
        state: 'saved',
        mode: 'live',
        message: 'Saved to rules',
      });
    } else if (result.ok && result.mode === 'demo') {
      setReclassifyStatus({
        state: 'saved',
        mode: 'demo',
        message: 'Demo session only',
      });
    } else {
      setReclassifyStatus({
        state: 'error',
        mode: 'demo',
        message: 'Session only (rules API offline)',
      });
    }

    statusTimerRef.current = setTimeout(() => {
      setReclassifyStatus(null);
    }, 3500);
  };

  // Full-horizon baseline analytics (always reflects live categoryOverrides)
  const baselineAnalytics = useMemo(() => {
    return recalculateAnalytics(effectiveTransactions, new Set(), { mode: 'all' }, null);
  }, [effectiveTransactions]);

  const fullHorizonRecurringPayees = useMemo(() => {
    return new Set((baselineAnalytics.recurringSubscriptions || []).map((r) => r.payee));
  }, [baselineAnalytics]);

  // Active filtered analytics across all 6 chapters
  const activeData = useMemo(() => {
    const isAllCards = allCardNames.length === 0 || selectedCardNames.length === allCardNames.length;
    const activeCardFilter = isAllCards ? null : selectedCardNames;
    const calculated = recalculateAnalytics(
      effectiveTransactions,
      excludedTxIds,
      dateFilter,
      activeCardFilter,
      fullHorizonRecurringPayees
    );

    return {
      ...rawData,
      ...calculated,
      recurringSubscriptions:
        calculated.recurringSubscriptions !== undefined
          ? calculated.recurringSubscriptions
          : rawData?.recurringSubscriptions || [],
      excludedTxIds,
    };
  }, [rawData, effectiveTransactions, excludedTxIds, dateFilter, selectedCardNames, allCardNames, fullHorizonRecurringPayees]);

  const isDemoDataset =
    dataSource === 'demo' ||
    dataSource === 'demo-fallback' ||
    dataSource === 'auth-required' ||
    dataSource === 'local-csv';

  // In Demo mode, populate synthetic defaults for unconfigured local fields so every v2 module renders 1:1
  const effectiveProfile = useMemo(() => {
    if (!isDemoDataset) return localProfile;
    return {
      monthlyTakeHome: localProfile.monthlyTakeHome ?? DEMO_LOCAL_PROFILE.monthlyTakeHome,
      liquidCash: localProfile.liquidCash ?? DEMO_LOCAL_PROFILE.liquidCash,
      hourlyRate: localProfile.hourlyRate ?? DEMO_LOCAL_PROFILE.hourlyRate,
      hideAmounts: Boolean(localProfile.hideAmounts),
      creditLimitTotal: localProfile.creditLimitTotal ?? DEMO_LOCAL_PROFILE.creditLimitTotal,
      carriedCards:
        localProfile.carriedCards && localProfile.carriedCards.length > 0
          ? localProfile.carriedCards
          : DEMO_LOCAL_PROFILE.carriedCards,
    };
  }, [isDemoDataset, localProfile]);

  const personaIntelligence = useMemo(() => {
    return computePersonaIntelligence(
      activeData.activeTransactions || effectiveTransactions,
      { isDemo: isDemoDataset }
    );
  }, [activeData.activeTransactions, effectiveTransactions, isDemoDataset]);

  const availableMonths = useMemo(() => {
    if (baselineAnalytics.months && baselineAnalytics.months.length > 0) {
      return baselineAnalytics.months.map((m) => m.month);
    }
    return (rawData?.months || []).map((m) => m.month);
  }, [baselineAnalytics, rawData]);

  // Phase 6 Wave 1-3 Health Metrics
  const monthPace = useMemo(
    () =>
      computeMonthPace(
        activeData.activeTransactions || [],
        baselineAnalytics.months || [],
        dateFilter
      ),
    [activeData.activeTransactions, baselineAnalytics.months, dateFilter]
  );

  const spendingRhythm = useMemo(
    () => computeSpendingRhythm(activeData.activeTransactions || [], dateFilter),
    [activeData.activeTransactions, dateFilter]
  );

  const littleTaps = useMemo(
    () =>
      computeLittleTaps(
        activeData.activeTransactions || [],
        activeData.summary?.monthsCount || 1
      ),
    [activeData.activeTransactions, activeData.summary?.monthsCount]
  );

  const priceHikesAndOverlaps = useMemo(
    () =>
      computePriceHikesAndOverlaps(
        effectiveTransactions,
        activeData.recurringSubscriptions || []
      ),
    [effectiveTransactions, activeData.recurringSubscriptions]
  );

  const oneOffsVsEveryday = useMemo(
    () => computeOneOffsVsEveryday(activeData.activeTransactions || [], lifeMomentIds),
    [activeData.activeTransactions, lifeMomentIds]
  );

  const monthlyEssentialBurn = useMemo(() => {
    const monthsCnt = Math.max(1, baselineAnalytics.summary?.monthsCount || 1);
    return (baselineAnalytics.summary?.fixedTotal || 0) / monthsCnt;
  }, [baselineAnalytics.summary]);

  const safetyCushion = useMemo(
    () => computeSafetyCushion(effectiveProfile.liquidCash, monthlyEssentialBurn),
    [effectiveProfile.liquidCash, monthlyEssentialBurn]
  );

  const openAlertsData = useMemo(
    () =>
      computeOpenAlerts(
        {
          allTransactions: effectiveTransactions,
          recurringSubscriptions: baselineAnalytics.recurringSubscriptions || rawData?.recurringSubscriptions || [],
        },
        alertState
      ),
    [effectiveTransactions, baselineAnalytics.recurringSubscriptions, rawData?.recurringSubscriptions, alertState]
  );

  const handleToggleWatchBill = (merchant, expectedAmount = null) => {
    const key = normalizeMerchantKey(merchant);
    if (!key) return;
    setAlertState((prev) => {
      const nextWatched = { ...(prev.watchedBills || {}) };
      if (nextWatched[key]) {
        delete nextWatched[key];
      } else {
        nextWatched[key] = {
          merchant,
          expectedAmount: expectedAmount ?? null,
          action: 'cancel',
          createdAt: new Date().toISOString(),
        };
      }
      return saveAlertState({ ...prev, watchedBills: nextWatched });
    });
  };

  const handleDismissAlert = (alertId) => {
    if (!alertId) return;
    setAlertState((prev) => {
      const dismissed = Array.from(new Set([...(prev.dismissed || []), alertId]));
      return saveAlertState({ ...prev, dismissed });
    });
  };

  const handleInspectAlert = (alert) => {
    if (alert?.category && alert.category !== 'Coverage') {
      setNavTargetCategory(alert.category);
    }
    handleTabChange('receipts');
  };

  const handleTogglePlugin = (pluginId) => {
    setEnabledPlugins((prev) => {
      const next = { ...prev, [pluginId]: !prev[pluginId] };
      return savePluginPrefs(next);
    });
  };

  const handleToggleModule = (moduleId) => {
    setEnabledModules((prev) => {
      const next = { ...prev, [moduleId]: prev[moduleId] === false };
      return saveEnabledModules(next);
    });
  };

  const handleTogglePluginOption = (pluginId, key, value) => {
    setPluginOptions((prev) => ({
      ...prev,
      [pluginId]: {
        ...(prev[pluginId] || {}),
        [key]: value,
      },
    }));
  };

  const habitsPluginRuns = useMemo(
    () =>
      runPluginsForChapter({
        chapter: 'habits',
        enabledPlugins,
        activeData,
        fullHorizonTransactions: effectiveTransactions,
        hideAmounts: effectiveProfile.hideAmounts,
        pluginOptions,
      }),
    [enabledPlugins, activeData, effectiveTransactions, effectiveProfile.hideAmounts, pluginOptions]
  );

  const futurePluginRuns = useMemo(
    () =>
      runPluginsForChapter({
        chapter: 'future',
        enabledPlugins,
        activeData,
        fullHorizonTransactions: effectiveTransactions,
        hideAmounts: effectiveProfile.hideAmounts,
        pluginOptions,
      }),
    [enabledPlugins, activeData, effectiveTransactions, effectiveProfile.hideAmounts, pluginOptions]
  );

  const handleApplyPatchOperations = async (operations) => {
    if (!Array.isArray(operations) || operations.length === 0) {
      throw new Error('No patch operations found.');
    }
    if (dataSource === 'live') {
      const apiRes = await applyPatchOperationsApi(operations);
      if (!apiRes.ok) {
        throw new Error(apiRes.error || 'Failed to persist patch operations to backend.');
      }
    }
    let appliedCount = 0;
    for (const op of operations) {
      const kind = String(op?.op || op?.type || '').toLowerCase();
      if (kind === 'reclassify' && op.category) {
        if (op.tx_id || op.txId) {
          await handleReclassifyTransaction(
            { id: op.tx_id || op.txId, payee: op.payee || '' },
            op.category,
            Boolean(op.apply_to_payee || op.applyToPayee)
          );
          appliedCount += 1;
        }
      } else if (kind === 'tag_life_moment' && (op.tx_id || op.txId)) {
        const id = op.tx_id || op.txId;
        setLifeMomentIds((prev) => {
          const next = new Set(prev);
          if (op.enabled === false) next.delete(id);
          else next.add(id);
          saveLifeMoments(next);
          return next;
        });
        appliedCount += 1;
      } else if (kind === 'watch_next_bill' && (op.merchant || op.payee)) {
        handleToggleWatchBill(op.merchant || op.payee, op.expected_amount ?? op.expectedAmount ?? null);
        appliedCount += 1;
      } else if (kind === 'dismiss_alert' && (op.alert_id || op.alertId)) {
        handleDismissAlert(op.alert_id || op.alertId);
        appliedCount += 1;
      }
    }
    return { appliedCount };
  };

  const paycheckFlow = useMemo(
    () =>
      computePaycheckFlow(
        effectiveProfile.monthlyTakeHome,
        activeData.summary,
        activeData.recurringSubscriptions,
        activeData.summary?.monthsCount || 1
      ),
    [
      effectiveProfile.monthlyTakeHome,
      activeData.summary,
      activeData.recurringSubscriptions,
    ]
  );

  const recurringMonthlyTotal = useMemo(
    () =>
      (activeData.recurringSubscriptions || []).reduce(
        (s, r) => s + (r.cadence === 'annual' ? 0 : Number(r.avgAmount) || 0),
        0
      ),
    [activeData.recurringSubscriptions]
  );

  const moneyPulse = useMemo(
    () =>
      computeMoneyPulse({
        profile: effectiveProfile,
        activeSummary: activeData.summary,
        flexPaceStatus: monthPace?.status || 'calm',
        recurringMonthly: recurringMonthlyTotal,
        hikesCount: priceHikesAndOverlaps.hikes.length,
      }),
    [effectiveProfile, activeData.summary, monthPace?.status, recurringMonthlyTotal, priceHikesAndOverlaps.hikes.length]
  );

  const cardPayoffPlan = useMemo(
    () =>
      computeCardPayoffPlan(
        effectiveTransactions,
        rawData?.liabilities || [],
        manualAprs,
        extraMonthlyPayoff,
        {
          carriedCards: effectiveProfile.carriedCards,
          creditLimitTotal: effectiveProfile.creditLimitTotal,
        }
      ),
    [effectiveTransactions, rawData?.liabilities, manualAprs, extraMonthlyPayoff, effectiveProfile]
  );

  // Default Cashflow target month to peak or latest month once available
  useEffect(() => {
    if (!navTargetMonth && availableMonths.length > 0) {
      const topPeak = [...(baselineAnalytics.months || [])].sort(
        (a, b) => (Number(b.total) || 0) - (Number(a.total) || 0)
      )[0];
      setNavTargetMonth(topPeak?.month || availableMonths[availableMonths.length - 1]);
    }
  }, [availableMonths, baselineAnalytics, navTargetMonth]);

  const handleNavigateToMonth = (month) => {
    setNavTargetMonth(month);
    handleTabChange('cashflow');
  };

  const handleNavigateToTab = (tabId, opts = {}) => {
    const normalized = normalizeTabId(tabId);
    if (opts && opts.category) {
      setNavTargetCategory(opts.category);
    } else if (normalized !== 'receipts') {
      setNavTargetCategory(null);
    }
    handleTabChange(normalized);
  };

  const hasProfileNumbers = Boolean(
    effectiveProfile.monthlyTakeHome ||
      (effectiveProfile.liquidCash !== null && effectiveProfile.liquidCash !== undefined)
  );

  return (
    <div className="min-h-screen text-slate-100 flex flex-col antialiased selection:bg-lime-400 selection:text-neutral-950 relative overflow-x-hidden">
      {/* Dynamic Topographic Elevation Background */}
      <TopographicBackground />

      {activeView === 'landing' && isDemoMode() ? (
        <div className="relative z-10 flex flex-col min-h-screen">
          <LandingPage
            summary={baselineAnalytics?.summary || rawData?.summary}
            themeId={themeId}
            onSelectTheme={setThemeId}
            copyTone={copyTone}
            onChangeCopyTone={handleChangeCopyTone}
            onLaunchDemo={(tab = 'pulse') => handleEnterApp(tab)}
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
            onOpenSetupWizard={() => setIsSetupWizardOpen(true)}
            onOpenPluginsModal={() => setIsPluginsModalOpen(true)}
          />
        </div>
      ) : (
        <div className="relative z-10 flex flex-col min-h-screen">
          {/* Top Navbar */}
          <Navbar
            summary={activeData?.summary}
            onRefresh={dataSource === 'local-csv' ? handleResetToDemo : loadData}
            isRefreshing={isRefreshing}
            dataSource={dataSource}
            onOpenAskAi={() => setIsAskAiOpen(true)}
            onOpenProfileModal={() => setIsProfileModalOpen(true)}
            hasProfileNumbers={hasProfileNumbers}
            themeId={themeId}
            onSelectTheme={setThemeId}
            showHomeLink={isDemoMode()}
            onGoHome={handleReturnToLanding}
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
            onOpenSetupWizard={() => setIsSetupWizardOpen(true)}
            onOpenPluginsModal={() => setIsPluginsModalOpen(true)}
          />

        {/* Subtle Global Save Status Toast */}
        {reclassifyStatus && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl border bg-[#0D1A10]/95 backdrop-blur-xl shadow-2xl flex items-center gap-2.5 text-xs font-mono border-lime-400/40 text-white animate-in fade-in duration-200">
            <span
              className={`w-2 h-2 rounded-full ${
                reclassifyStatus.state === 'error'
                  ? 'bg-amber-400'
                  : reclassifyStatus.mode === 'live'
                  ? 'bg-lime-400'
                  : 'bg-emerald-400'
              }`}
            />
            <span>{reclassifyStatus.message}</span>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 sm:space-y-10">
          {/* Local CSV Privacy Banner */}
          {dataSource === 'local-csv' && (
            <div className="rounded-[24px] border border-lime-400/40 bg-[#132516]/90 backdrop-blur-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
              <div className="flex items-start sm:items-center gap-3">
                <div className="p-2 rounded-xl bg-lime-400/15 border border-lime-400/30 text-lime-400 flex-shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      100% Local in Browser &bull; Never Uploaded
                    </span>
                    {localCsvMeta && (
                      <span className="text-[11px] font-mono text-lime-300">
                        {localCsvMeta.txCount} txs across {localCsvMeta.fileCount}{' '}
                        {localCsvMeta.fileCount === 1 ? 'file' : 'files'} (
                        {localCsvMeta.detectedFormats.join(', ')})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-200/70 mt-0.5">
                    Your CSV data lives only in this browser tab&apos;s memory and vanishes on reload.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsCsvModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-lime-400" />
                  <span>Load Another CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetToDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Demo</span>
                </button>
              </div>
            </div>
          )}

          {/* Clean Metric Strip */}
          <div className="rounded-[28px] sm:rounded-[32px] border border-white/10 bg-[#0D1A10]/95 backdrop-blur-xl p-5 sm:p-7 text-xs text-emerald-100/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xl">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-white text-sm">
                  FundTrack Intelligence
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-white/10 text-emerald-300 border border-white/15 font-mono font-semibold whitespace-nowrap">
                  {availableMonths.length > 0
                    ? `${availableMonths.length}-MONTH CONTINUOUS LEDGER`
                    : 'CONTINUOUS LEDGER'}
                </span>
              </div>
              <p className="text-emerald-200/60 mt-0.5 leading-relaxed text-xs">
                Calm, jargon-free cashflow clarity, habit attribution, and local-first financial forensics.
              </p>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] self-end sm:self-auto flex-shrink-0">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-emerald-300 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-lime-400" />
                <span>
                  {dataSource === 'local-csv'
                    ? 'Local Browser CSV (Zero Upload)'
                    : dataSource === 'demo'
                    ? 'Synthetic Demo Showcase'
                    : dataSource === 'auth-required'
                    ? 'API token required — add it in Settings'
                    : dataSource === 'demo-fallback'
                    ? 'Offline Demo Fallback'
                    : 'Live Actual Sync'}
                </span>
              </div>
            </div>
          </div>

          {/* Horizon & Outlier Filter Bar */}
          <FilterBar
            dateFilter={dateFilter}
            onChangeDateFilter={setDateFilter}
            outlierStats={activeData?.outlierStats}
            onOpenOutlierModal={() => setIsOutlierModalOpen(true)}
            availableMonths={availableMonths}
            summary={activeData?.summary}
            cards={walletCards}
            selectedCardNames={selectedCardNames}
            onToggleCard={handleToggleCard}
            onSelectAllCards={handleSelectAllCards}
            onClearAllCards={handleClearAllCards}
            cardSpendMap={activeData?.cardSpendMap}
            cardTxCountMap={activeData?.cardTxCountMap}
          />

          {/* Sticky 6-Page Story Navigation Bar */}
          <div className="sticky top-16 sm:top-20 z-30 pt-1 pb-1">
            <TabList>
              <Tab
                active={activeTab === 'pulse'}
                onClick={() => handleTabChange('pulse')}
                icon={HeartPulse}
                badge="Today"
              >
                Pulse
              </Tab>

              <Tab
                active={activeTab === 'cashflow'}
                onClick={() => handleTabChange('cashflow')}
                icon={TrendingUp}
                badge="Income & Peaks"
              >
                Cashflow
              </Tab>

              <Tab
                active={activeTab === 'habits'}
                onClick={() => handleTabChange('habits')}
                icon={Sparkles}
                badge="Rhythm & Food"
              >
                Habits
              </Tab>

              <Tab
                active={activeTab === 'bills'}
                onClick={() => handleTabChange('bills')}
                icon={CreditCard}
                badge="Autopay & APR"
              >
                Bills &amp; Cards
              </Tab>

              <Tab
                active={activeTab === 'future'}
                onClick={() => handleTabChange('future')}
                icon={Compass}
                badge="Goals & Identity"
              >
                Future
              </Tab>

              <Tab
                active={activeTab === 'receipts'}
                onClick={() => handleTabChange('receipts')}
                icon={Receipt}
                badge={`${activeData?.activeTransactions?.length || 0} txs`}
              >
                Receipts
              </Tab>
            </TabList>
          </div>

          {/* 6-Chapter Content Display */}
          <div className="transition-all duration-300">
            {activeTab === 'pulse' && (
              <OverviewTab
                data={activeData}
                baselineMonths={baselineAnalytics.months}
                onNavigateToMonth={handleNavigateToMonth}
                onNavigateToTab={handleNavigateToTab}
                monthPace={monthPace}
                moneyPulse={moneyPulse}
                safetyCushion={safetyCushion}
                spendingRhythm={spendingRhythm}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
                onOpenCheckIn={() => setIsCheckInOpen(true)}
                openAlerts={openAlertsData.alerts}
                coverageGaps={openAlertsData.coverage}
                watchedBills={alertState.watchedBills}
                onToggleWatchBill={handleToggleWatchBill}
                onDismissAlert={handleDismissAlert}
                onInspectAlert={handleInspectAlert}
                onOpenAiInbox={() => setIsAiInboxOpen(true)}
                showAlertInbox={enabledModules['alert-inbox'] !== false}
              />
            )}

            {activeTab === 'cashflow' && (
              <MonthlyPeaksTab
                data={activeData}
                initialMonth={navTargetMonth}
                fullHorizonTransactions={effectiveTransactions}
                fullHorizonMonths={availableMonths}
                paycheckFlow={paycheckFlow}
                oneOffsVsEveryday={oneOffsVsEveryday}
                onNavigateToTab={handleNavigateToTab}
                hideAmounts={effectiveProfile.hideAmounts}
                onToggleHideAmounts={handleToggleHideAmounts}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
              />
            )}

            {activeTab === 'habits' && (
              <FoodDeepDiveTab
                data={activeData}
                spendingRhythm={spendingRhythm}
                littleTaps={littleTaps}
                pluginRuns={habitsPluginRuns}
                showSpendingRhythm={enabledModules['spending-rhythm'] !== false}
                pluginOptions={pluginOptions}
                onTogglePluginOption={handleTogglePluginOption}
              />
            )}

            {activeTab === 'bills' && (
              <SubscriptionsTab
                data={activeData}
                priceHikesAndOverlaps={priceHikesAndOverlaps}
                cardPayoffPlan={cardPayoffPlan}
                extraMonthly={extraMonthlyPayoff}
                onChangeExtraMonthly={setExtraMonthlyPayoff}
                walletCards={walletCards}
                onSaveCardEntry={handleSaveCardEntry}
                onSaveCreditPulse={handleSaveCreditPulse}
                openAlerts={openAlertsData.alerts}
                coverageGaps={openAlertsData.coverage}
                watchedBills={alertState.watchedBills}
                onToggleWatchBill={handleToggleWatchBill}
                onDismissAlert={handleDismissAlert}
                onInspectAlert={handleInspectAlert}
                onOpenAiInbox={() => setIsAiInboxOpen(true)}
                showCardPayoff={enabledModules['card-payoff'] !== false}
                showAlertInbox={enabledModules['alert-inbox'] !== false}
              />
            )}

            {activeTab === 'future' && (
              <SavingsSimulatorTab
                data={activeData}
                fullHorizonMonths={baselineAnalytics.months}
                hourlyRate={effectiveProfile.hourlyRate}
                safetyCushion={safetyCushion}
                effectiveTransactions={effectiveTransactions}
                activeMonth={dateFilter.mode === 'month' ? dateFilter.month : undefined}
                isDemo={isDemoDataset}
                personaIntelligence={personaIntelligence}
                pluginRuns={futurePluginRuns}
                showLongHorizon={enabledModules['long-horizon-future'] !== false}
              />
            )}

            {activeTab === 'receipts' && (
              <TransactionsTab
                data={activeData}
                excludedTxIds={excludedTxIds}
                onToggleExclude={handleToggleExclude}
                selectedCardNames={selectedCardNames}
                totalCardCount={walletCards.length}
                onToggleCard={handleToggleCard}
                onSelectAllCards={handleSelectAllCards}
                initialCategory={navTargetCategory}
                categoryOverrides={categoryOverrides}
                onReclassifyTransaction={handleReclassifyTransaction}
                reclassifyStatus={reclassifyStatus}
                lifeMomentIds={lifeMomentIds}
                onToggleLifeMoment={handleToggleLifeMoment}
              />
            )}
          </div>
        </main>

        {/* Local Profile Settings Modal */}
        <ProfileSettingsModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          profile={effectiveProfile}
          onSaveProfile={handleSaveProfile}
        />

        {/* Wins-First 30s Monthly Check-In Modal */}
        <MonthlyCheckInModal
          isOpen={isCheckInOpen}
          onClose={() => setIsCheckInOpen(false)}
          pace={monthPace}
          littleTaps={littleTaps}
          hikesCount={priceHikesAndOverlaps.hikes.length}
          oneOffs={oneOffsVsEveryday}
        />

        {/* Outlier Exclusion Management Modal */}
        <OutlierModal
          isOpen={isOutlierModalOpen}
          onClose={() => setIsOutlierModalOpen(false)}
          candidateOutliers={activeData?.candidateOutliers || []}
          allCandidateOutliers={activeData?.allCandidateOutliers || []}
          dateFilter={dateFilter}
          excludedTxIds={excludedTxIds}
          onToggleExclude={handleToggleExclude}
          onBatchSetExcluded={setExcludedTxIds}
          outlierStats={activeData?.outlierStats || {}}
        />

        {/* Redacted AI Context Exporter Modal */}
        <AskAiModal
          isOpen={isAskAiOpen}
          onClose={() => setIsAskAiOpen(false)}
          activeData={activeData}
          baselineMonths={baselineAnalytics.months}
          dateFilter={dateFilter}
          selectedCardNames={selectedCardNames}
          walletCards={walletCards}
          personaIntelligence={personaIntelligence}
          onOpenAiInbox={() => {
            setIsAskAiOpen(false);
            setIsAiInboxOpen(true);
          }}
        />

        {/* Zero-API-Key AI Inbox & Math Referee Modal */}
        <AiInboxModal
          isOpen={isAiInboxOpen}
          onClose={() => setIsAiInboxOpen(false)}
          analyticsData={baselineAnalytics}
          onApplyPatchOperations={handleApplyPatchOperations}
        />

        {/* Modules & Read-Only Plugins Modal */}
        <PluginsModal
          isOpen={isPluginsModalOpen}
          onClose={() => setIsPluginsModalOpen(false)}
          enabledPlugins={enabledPlugins}
          onTogglePlugin={handleTogglePlugin}
          enabledModules={enabledModules}
          onToggleModule={handleToggleModule}
        />

        {/* Clean English Footer */}
        <footer className="border-t border-white/10 bg-[#08120A]/90 py-8 px-4 sm:px-6 lg:px-8 text-xs text-emerald-200/50 mt-12">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-white text-base tracking-tight font-sans">
                FUNDTRACK
              </span>
              <span>
                &bull; Living Expense Intelligence &bull;{' '}
                {isDemoDataset ? 'Interactive Demo Edition' : 'Self-Hosted Live Edition'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px] text-emerald-300/70">
                Actual Budget Compatible &bull; Local-First Privacy Vault
              </span>
            </div>
          </div>
        </footer>
        </div>
      )}

      {/* Zero-Friction Onboarding Modals (Accessible from Landing & App) */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImportComplete={handleLocalCsvImport}
      />
      <SetupWizardModal
        isOpen={isSetupWizardOpen}
        onClose={() => setIsSetupWizardOpen(false)}
        onOpenCsvModal={() => setIsCsvModalOpen(true)}
        copyTone={copyTone}
        onChangeCopyTone={handleChangeCopyTone}
      />
    </div>
  );
}
