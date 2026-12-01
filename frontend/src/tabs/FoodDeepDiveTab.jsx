import React from 'react';
import { Card, Metric, Text, Title, Subtitle } from '../components/tremor/Card';
import { Badge } from '../components/tremor/Badge';
import { DonutChart } from '../components/tremor/DonutChart';
import { BarChart } from '../components/tremor/BarChart';
import { BarList } from '../components/tremor/BarList';
import { SpendingRhythmCard } from '../components/SpendingRhythmCard';
import { LittleTapsCard } from '../components/LittleTapsCard';
import { ScopeBadge } from '../components/ScopeBadge';
import { PluginCardSlot } from '../components/PluginCardSlot';
import {
  Utensils,
  ShoppingBag,
  Bike,
  Coffee,
  Sparkles,
  HeartHandshake,
  TrendingUp,
  Apple,
} from 'lucide-react';

export function FoodDeepDiveTab({
  data,
  spendingRhythm,
  littleTaps,
  pluginRuns = [],
  showSpendingRhythm = true,
  pluginOptions = {},
  onTogglePluginOption,
}) {
  const food = data?.foodBreakdown || {};
  const items = food.items || [];
  const months = data?.months || [];
  const allTxs = data?.activeTransactions || data?.allTransactions || [];
  const dailySeries = data?.dailySpendSeries || [];
  const isSingleMonth = months.length === 1 && dailySeries.length > 0;

  // Dynamic food amounts from active filter
  const groceriesAmount = food.groceries !== undefined ? food.groceries : 0;
  const takeoutsAmount = food.takeouts !== undefined ? food.takeouts : 0;
  const diningAmount = food.diningOut !== undefined ? food.diningOut : 0;
  const storeBoughtAmount = food.storeBought !== undefined ? food.storeBought : 0;
  const totalFood = food.total !== undefined ? food.total : (groceriesAmount + takeoutsAmount + diningAmount + storeBoughtAmount);

  const totalSpend = data?.summary?.totalSpend || 0;
  const foodPctOfTotal = totalSpend > 0 ? Math.min(((totalFood / totalSpend) * 100), 100).toFixed(1) : (food.pctOfLifetimeSpend || '0.0');

  const safeGroceriesPct = totalFood > 0 ? Math.min(Math.max(Number(((groceriesAmount / totalFood) * 100).toFixed(1)), 0), 100) : 0;
  const safeTakeoutsPct = totalFood > 0 ? Math.min(Math.max(Number(((takeoutsAmount / totalFood) * 100).toFixed(1)), 0), 100) : 0;
  const safeDiningPct = totalFood > 0 ? Math.min(Math.max(Number(((diningAmount / totalFood) * 100).toFixed(1)), 0), 100) : 0;
  const safeStoreBoughtPct = totalFood > 0 ? Math.min(Math.max(Number(((storeBoughtAmount / totalFood) * 100).toFixed(1)), 0), 100) : 0;

  const groceriesPct = safeGroceriesPct.toFixed(1);
  const takeoutsPct = safeTakeoutsPct.toFixed(1);
  const diningPct = safeDiningPct.toFixed(1);
  const storeBoughtPct = safeStoreBoughtPct.toFixed(1);

  // Dynamic cooking ratio constrained strictly to [0, 100]%
  const homeCookRatio = groceriesPct;
  const deliveryRatio = takeoutsPct;
  const diningAndTakeoutsRatio = Math.max(0, 100 - safeGroceriesPct).toFixed(1);

  // Prepare monthly food series for BarChart
  const monthlyFoodData = months.map((m) => ({
    month: m.month,
    Groceries: m.food?.Groceries || 0,
    Takeouts: m.food?.Takeouts || 0,
    DiningOut: m.food?.['Dining out'] || 0,
    StoreBought: m.food?.['Store Bought Food'] || 0,
    total: m.foodTotal || 0,
  }));

  // Filter transactions related to food for active merchant ranking
  const foodCategories = ['Groceries', 'Takeouts', 'Dining out', 'Store Bought Food'];
  const foodTxs = allTxs.filter((t) => foodCategories.includes(t.category));

  // Aggregate top food merchants
  const foodMerchantMap = {};
  foodTxs.forEach((t) => {
    if (!foodMerchantMap[t.payee]) {
      foodMerchantMap[t.payee] = {
        name: t.payee,
        value: 0,
        category: t.category,
        count: 0,
      };
    }
    foodMerchantMap[t.payee].value += Number(t.amount) || 0;
    foodMerchantMap[t.payee].count += 1;
  });

  const topFoodMerchants = Object.values(foodMerchantMap)
    .sort((a, b) => b.value - a.value)
    .slice(0, 10)
    .map((m) => ({
      name: m.name,
      value: m.value,
      subtitle: `${m.category} · ${m.count} txs`,
      color: m.category === 'Groceries' ? 'emerald' : m.category === 'Takeouts' ? 'amber' : 'rose',
    }));

  // Donut chart data - completely dynamic, never empty if totalFood > 0
  const donutData = (items && items.length > 0
    ? items.map((item) => ({
        name: item.name.split(' ')[0],
        fullName: item.name,
        amount: item.amount,
        pct: item.pct,
      }))
    : [
        { name: 'Groceries', fullName: 'Groceries (Supermarkets)', amount: groceriesAmount, pct: groceriesPct },
        { name: 'Takeouts', fullName: 'Takeouts & Delivery', amount: takeoutsAmount, pct: takeoutsPct },
        { name: 'Dining Out', fullName: 'Dining Out (Bistros)', amount: diningAmount, pct: diningPct },
        { name: 'Store-Bought', fullName: 'Store-Bought Food', amount: storeBoughtAmount, pct: storeBoughtPct },
      ]
  ).filter((item) => Number(item.amount) > 0);

  return (
    <div className="space-y-6">
      {/* Wave 1 Habits Modules: Spending Rhythm + Little Taps */}
      {showSpendingRhythm && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <SpendingRhythmCard rhythm={spendingRhythm} />
          <LittleTapsCard littleTaps={littleTaps} />
        </div>
      )}

      {/* Header Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Utensils className="w-6 h-6 text-emerald-400 flex-shrink-0" />
              <span>Food &amp; Dining Habits: Groceries vs Delivery vs Dining Out</span>
            </h2>
            <ScopeBadge scope="FILTERED PERIOD" />
          </div>
          <p className="text-xs sm:text-sm text-emerald-200/70 mt-1">
            Total food outlay <span className="text-emerald-400 font-mono font-semibold">${totalFood.toLocaleString()}</span>, representing <span className="text-white font-mono font-semibold">{foodPctOfTotal}%</span> of overall living expenses.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl text-xs flex-shrink-0 self-start md:self-auto max-w-full">
          <span className="text-emerald-200/60 font-mono truncate">Home Cooking Index:</span>
          <span className="font-mono font-bold text-lime-400 text-sm whitespace-nowrap flex-shrink-0">
            {homeCookRatio}% Exceptional
          </span>
        </div>
      </div>

      {/* 4 Core Food Category Cards - 2 cols on narrow/tablet/small laptops, 4 cols on wide screens */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Groceries */}
        <Card decoration="top" decorationColor="emerald" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-semibold font-sans tracking-tight text-white truncate">Groceries</span>
            <Badge color="emerald" size="xs" className="flex-shrink-0 whitespace-nowrap">Home · {groceriesPct}%</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${groceriesAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            Whole Foods, Trader Joe's, Weee!
          </Subtitle>
          <div className="mt-3 pt-2 border-t border-white/10 text-[11px] text-emerald-400/90 font-mono">
            High-frequency home cooking forms the primary budgetary shield
          </div>
        </Card>

        {/* Takeouts */}
        <Card decoration="top" decorationColor="amber" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-semibold font-sans tracking-tight text-white truncate">Takeouts &amp; Delivery</span>
            <Badge color="amber" size="xs" className="flex-shrink-0 whitespace-nowrap">Takeouts · {takeoutsPct}%</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${takeoutsAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            Uber Eats, DoorDash, artisan delivery
          </Subtitle>
          <div className="mt-3 pt-2 border-t border-white/10 text-[11px] text-amber-400/90 font-mono">
            Convenient fuel during high-intensity work sprints with service fees
          </div>
        </Card>

        {/* Dining Out */}
        <Card decoration="top" decorationColor="rose" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-semibold font-sans tracking-tight text-white truncate">Dining Out (Bistros)</span>
            <Badge color="rose" size="xs" className="flex-shrink-0 whitespace-nowrap">Bistros · {diningPct}%</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${diningAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            Bistros, tasting menus, weekend social meals
          </Subtitle>
          <div className="mt-3 pt-2 border-t border-white/10 text-[11px] text-rose-300 font-mono">
            Highly disciplined frequency, reserved for intentional social gatherings
          </div>
        </Card>

        {/* Store Bought Food */}
        <Card decoration="top" decorationColor="lime" showContour={true} className="p-5 sm:p-6 lg:p-6 xl:p-7">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-semibold font-sans tracking-tight text-white truncate">Store-Bought Food</span>
            <Badge color="lime" size="xs" className="flex-shrink-0 whitespace-nowrap">Artisan · {storeBoughtPct}%</Badge>
          </div>
          <Metric className="mt-2 text-white">
            ${storeBoughtAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </Metric>
          <Subtitle>
            Artisan tea, specialty coffee roasters &amp; bakeries
          </Subtitle>
          <div className="mt-3 pt-2 border-t border-white/10 text-[11px] text-lime-300/90 font-mono">
            High-quality breakfast and daytime workspace nourishment
          </div>
        </Card>
      </div>

      {/* Food Ratio Visualizer & Habit Assessment */}
      <Card showContour={true} className="border-white/10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 max-w-lg">
            <h4 className="text-base font-semibold text-white flex items-center gap-2">
              <Apple className="w-5 h-5 text-emerald-400" />
              Nutritional Discipline: Home Cooking vs Delivery
            </h4>
            <p className="text-xs text-emerald-200/70 leading-relaxed">
              Within total food outlays, fresh groceries account for <strong className="text-emerald-400">{homeCookRatio}%</strong> and delivery accounts for <strong className="text-amber-400">{deliveryRatio}%</strong>.
              This demonstrates exceptional cooking self-discipline, successfully avoiding the high-cost delivery dependency trap typical of modern urban professionals.
            </p>
          </div>

          {/* Progress Bar Comparison */}
          <div className="w-full md:w-80 space-y-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-emerald-400 font-semibold">Groceries {homeCookRatio}%</span>
              <span className="text-amber-400 font-semibold">Takeouts &amp; Dining {diningAndTakeoutsRatio}%</span>
            </div>
            <div className="h-3 w-full bg-white/10 rounded-full overflow-hidden flex shadow-inner">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${homeCookRatio}%` }}
                title={`Groceries: $${groceriesAmount.toLocaleString()}`}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-500"
                style={{ width: `${deliveryRatio}%` }}
                title={`Takeouts: $${takeoutsAmount.toLocaleString()}`}
              />
              <div
                className="bg-rose-500 h-full transition-all duration-500"
                style={{ width: `${((diningAmount / totalFood) * 100).toFixed(1)}%` }}
                title={`Dining Out: $${diningAmount.toLocaleString()}`}
              />
              <div
                className="bg-lime-400 h-full transition-all duration-500"
                style={{ width: `${((storeBoughtAmount / totalFood) * 100).toFixed(1)}%` }}
                title={`Store-Bought: $${storeBoughtAmount.toLocaleString()}`}
              />
            </div>
            <div className="grid grid-cols-2 sm:flex sm:justify-between gap-1.5 text-[10px] text-emerald-200/50 font-mono">
              <span className="whitespace-nowrap">Groceries ${Math.round(groceriesAmount).toLocaleString()}</span>
              <span className="whitespace-nowrap">Takeouts ${Math.round(takeoutsAmount).toLocaleString()}</span>
              <span className="whitespace-nowrap">Dining ${Math.round(diningAmount).toLocaleString()}</span>
              <span className="whitespace-nowrap">Store-Bought ${Math.round(storeBoughtAmount).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Two Column Grid: Donut Chart & Monthly Stacked Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Donut Chart */}
        <Card showContour={true}>
          <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="min-w-0">
              <Title>Food Expenditure Allocation</Title>
              <Subtitle>Proportion of the 4 culinary sub-categories</Subtitle>
            </div>
            <Badge color="emerald" className="whitespace-nowrap flex-shrink-0">{months.length > 1 ? `${months.length} Months` : (months[0]?.month || 'Active Horizon')}</Badge>
          </div>
          <div className="mt-4">
            <DonutChart
              data={donutData}
              category="amount"
              index="name"
              centerLabel="Total Food"
            />
          </div>
        </Card>

        {/* Right: Top Food Merchants BarList */}
        <Card showContour={true}>
          <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="min-w-0">
              <Title>Top 10 Food &amp; Beverage Merchants</Title>
              <Subtitle>Ranking of supermarkets, delivery platforms &amp; bistros</Subtitle>
            </div>
            <Badge color="lime" className="whitespace-nowrap flex-shrink-0">Merchant Ranking</Badge>
          </div>
          <div className="mt-4">
            <BarList data={topFoodMerchants} color="emerald" showPercentage />
          </div>
        </Card>
      </div>

      {/* 22-Month Food Trend Stacked BarChart */}
      <Card showContour={true}>
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <Title>
              <TrendingUp className="w-4 h-4 text-emerald-400 inline mr-1" />
              {months.length > 1 ? `${months.length}-Month` : (months[0]?.month || 'Monthly')} Food Composition &amp; Evolution (Stacked Bar)
            </Title>
            <Subtitle>
              Monthly interplay between fresh groceries and takeout deliveries. Hover over any bar to inspect channel breakdown.
            </Subtitle>
          </div>
        </div>

        <div className="mt-4">
          <BarChart
            data={isSingleMonth ? dailySeries : monthlyFoodData}
            index={isSingleMonth ? 'dayLabel' : 'month'}
            categories={['Groceries', 'Takeouts', 'DiningOut', 'StoreBought']}
            categoryLabels={{
              Groceries: 'Groceries',
              Takeouts: 'Takeouts',
              DiningOut: 'Dining Out',
              StoreBought: 'Store-Bought',
            }}
            colors={['#A3E635', '#4ADE80', '#2DD4BF', '#38BDF8']}
            height={260}
            stacked={true}
          />
        </div>
      </Card>

      <PluginCardSlot
        pluginRuns={pluginRuns}
        pluginOptions={pluginOptions}
        onTogglePluginOption={onTogglePluginOption}
      />
    </div>
  );
}