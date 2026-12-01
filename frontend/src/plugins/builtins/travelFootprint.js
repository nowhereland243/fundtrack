import { definePlugin } from '../../../../sdk/plugin-sdk/index.js';

const AIRLINE_HOTEL_RE = /\b(airline|airlines|delta|united|american air|jetblue|emirates|lufthansa|ana|hotel|marriott|hilton|hyatt|airbnb|vrbo|resort|booking\.com|expedia)\b/i;
const TRAVEL_CAT_RE = /\b(travel|flights|lodging|transit|rideshare)\b/i;

export const travelFootprintPlugin = definePlugin({
  manifest: {
    id: 'travel-footprint',
    name: 'Travel & Away-From-Home Spend',
    version: '1.0.0',
    description:
      'Separates travel & lodging from everyday local burn, with an option to exclude flights and hotels.',
    chapter: 'habits',
    permissions: ['read:transactions'],
  },
  compute(ctx, options = {}) {
    const excludeAirAndHotels = Boolean(options.excludeAirAndHotels);
    const txs = ctx.activeTransactions || [];

    let travelTotal = 0;
    let travelExAirHotel = 0;
    let everydayTotal = 0;
    const travelDates = new Set();
    const everydayDates = new Set();
    const merchantTotals = new Map();

    for (const tx of txs) {
      const amt = Number(tx.amount || 0);
      const isTravel = TRAVEL_CAT_RE.test(tx.category) || AIRLINE_HOTEL_RE.test(tx.payee);
      const isAirHotel = AIRLINE_HOTEL_RE.test(tx.payee);

      if (isTravel) {
        travelTotal += amt;
        if (tx.date) travelDates.add(tx.date);
        if (!isAirHotel) {
          travelExAirHotel += amt;
        }
        if (!excludeAirAndHotels || !isAirHotel) {
          merchantTotals.set(tx.payee, (merchantTotals.get(tx.payee) || 0) + amt);
        }
      } else {
        everydayTotal += amt;
        if (tx.date) everydayDates.add(tx.date);
      }
    }

    const activeTravelTotal = excludeAirAndHotels ? travelExAirHotel : travelTotal;
    const travelDailyAvg = travelDates.size > 0 ? activeTravelTotal / travelDates.size : 0;
    const everydayDailyAvg = everydayDates.size > 0 ? everydayTotal / everydayDates.size : 0;

    const topMerchants = [...merchantTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, amount]) => ({ name, amount: Math.round(amount * 100) / 100 }));

    return {
      headline: `$${Math.round(activeTravelTotal).toLocaleString('en-US')} travel spend across ${travelDates.size} active travel day(s)`,
      metrics: [
        { label: excludeAirAndHotels ? 'Travel (Excl. Air/Hotel)' : 'Total Travel', value: `$${Math.round(activeTravelTotal).toLocaleString('en-US')}` },
        { label: 'Travel Daily Avg', value: `$${Math.round(travelDailyAvg).toLocaleString('en-US')}/day` },
        { label: 'Everyday Daily Avg', value: `$${Math.round(everydayDailyAvg).toLocaleString('en-US')}/day` },
      ],
      topMerchants,
    };
  },
});
