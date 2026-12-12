export type AnalyticsAccount = {
  id: string;
  category: string | null;
  is_cash_bank: boolean | null;
};

export type AnalyticsJournalLine = {
  account_id: string;
  debit: number | null;
  credit: number | null;
};

export type AnalyticsJournal = {
  id: string;
  txn_date: string;
  is_reversal?: boolean;
  journal_lines: AnalyticsJournalLine[];
};

export type AnalyticsMovement = {
  item_id: string;
  qty_delta: number | null;
  ref_id: string | null;
};

export type AnalyticsCatalogItem = {
  id: string;
  name: string;
  sku: string;
  sell_price: number;
  stock: number | null;
  is_active?: boolean | null;
};

export type DailyPoint = {
  date: string;
  label: string;
  omzet: number;
  count: number;
};

export type BucketStat = {
  key: string;
  label: string;
  omzet: number;
  count: number;
};

export type ProductRank = {
  id: string;
  name: string;
  sku: string;
  qtySold: number;
  estRevenue: number;
  stock: number | null;
};

export type DashboardStats = {
  omzet: number;
  hpp: number;
  grossProfit: number;
  marginLabel: string;
  txnCount: number;
  avgTicket: number;
  daily: DailyPoint[];
  bestDay: DailyPoint | null;
  slowestDay: DailyPoint | null;
  weekdays: BucketStat[];
  busiestWeekday: BucketStat | null;
  quietestWeekday: BucketStat | null;
  monthly: BucketStat[];
  bestMonth: BucketStat | null;
  slowestMonth: BucketStat | null;
  topProducts: ProductRank[];
  slowProducts: ProductRank[];
};

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function shortDateLabel(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  return `${day} ${MONTHS_ID[monthIdx] ?? parts[1]}`;
}

function monthLabel(ym: string): string {
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  const monthIdx = Number(parts[1]) - 1;
  return `${MONTHS_ID[monthIdx] ?? parts[1]} ${parts[0]}`;
}

function enumerateDays(from: string, to: string): string[] {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return [];
  const days: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end && days.length < 400) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function buildDashboardStats(input: {
  from: string;
  to: string;
  accounts: AnalyticsAccount[];
  journals: AnalyticsJournal[];
  movements: AnalyticsMovement[];
  catalog: AnalyticsCatalogItem[];
}): DashboardStats {
  const accountMap = new Map<string, AnalyticsAccount>();
  for (const acc of input.accounts) accountMap.set(acc.id, acc);

  let omzet = 0;
  let hpp = 0;
  const journalIds = new Set<string>();
  const dayAgg = new Map<string, { omzet: number; count: number }>();
  const monthAgg = new Map<string, { omzet: number; count: number }>();
  const weekdayAgg = WEEKDAYS_ID.map((label, idx) => ({
    key: String(idx),
    label,
    omzet: 0,
    count: 0,
  }));

  for (const j of input.journals) {
    journalIds.add(j.id);
    let jOmzet = 0;
    let jHpp = 0;
    for (const line of j.journal_lines ?? []) {
      const acc = accountMap.get(line.account_id);
      if (!acc) continue;
      if (acc.category === 'revenue') jOmzet += Number(line.credit ?? 0) - Number(line.debit ?? 0);
      if (acc.category === 'expense') jHpp += Number(line.debit ?? 0) - Number(line.credit ?? 0);
    }
    omzet += jOmzet;
    hpp += jHpp;

    const dateKey = (j.txn_date ?? '').slice(0, 10);
    if (dateKey) {
      const d = dayAgg.get(dateKey) ?? { omzet: 0, count: 0 };
      d.omzet += jOmzet;
      d.count += 1;
      dayAgg.set(dateKey, d);

      const mKey = dateKey.slice(0, 7);
      const m = monthAgg.get(mKey) ?? { omzet: 0, count: 0 };
      m.omzet += jOmzet;
      m.count += 1;
      monthAgg.set(mKey, m);

      const wd = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
      if (!Number.isNaN(wd) && weekdayAgg[wd]) {
        weekdayAgg[wd].omzet += jOmzet;
        weekdayAgg[wd].count += 1;
      }
    }
  }

  const grossProfit = omzet - hpp;
  const txnCount = input.journals.filter(j => !j.is_reversal).length;
  const avgTicket = txnCount > 0 ? Math.round(omzet / txnCount) : 0;
  const marginLabel = omzet > 0 ? ((grossProfit / omzet) * 100).toFixed(1).replace('.', ',') + '%' : '-';

  const allDays = enumerateDays(input.from, input.to);
  const daily: DailyPoint[] = allDays.map((date) => {
    const found = dayAgg.get(date);
    return {
      date,
      label: shortDateLabel(date),
      omzet: found?.omzet ?? 0,
      count: found?.count ?? 0,
    };
  });

  const activeDays = daily.filter((d) => d.count > 0);
  const bestDay =
    activeDays.length > 0
      ? [...activeDays].sort((a, b) => b.omzet - a.omzet || b.count - a.count)[0]
      : null;
  const slowestDay =
    activeDays.length > 0
      ? [...activeDays].sort((a, b) => a.omzet - b.omzet || a.count - b.count)[0]
      : null;

  // Order weekdays Monday -> Sunday for business readability
  const orderedWeekdays = [1, 2, 3, 4, 5, 6, 0].map((idx) => weekdayAgg[idx]);
  const activeWeekdays = orderedWeekdays.filter((w) => w.count > 0);
  const busiestWeekday =
    activeWeekdays.length > 0
      ? [...activeWeekdays].sort((a, b) => b.omzet - a.omzet || b.count - a.count)[0]
      : null;
  const quietestWeekday =
    activeWeekdays.length > 0
      ? [...activeWeekdays].sort((a, b) => a.omzet - b.omzet || a.count - b.count)[0]
      : null;

  const monthly: BucketStat[] = Array.from(monthAgg.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => ({
      key,
      label: monthLabel(key),
      omzet: val.omzet,
      count: val.count,
    }));
  const bestMonth =
    monthly.length > 0 ? [...monthly].sort((a, b) => b.omzet - a.omzet || b.count - a.count)[0] : null;
  const slowestMonth =
    monthly.length > 0 ? [...monthly].sort((a, b) => a.omzet - b.omzet || a.count - b.count)[0] : null;

  const qtyByItem = new Map<string, number>();
  for (const mv of input.movements) {
    if (!mv.ref_id || !journalIds.has(mv.ref_id)) continue;
    const sold = -Number(mv.qty_delta ?? 0);
    qtyByItem.set(mv.item_id, (qtyByItem.get(mv.item_id) ?? 0) + sold);
  }

  const activeCatalog = input.catalog.filter((item) => item.is_active !== false);
  const ranked: ProductRank[] = activeCatalog.map((item) => {
    const qtySold = qtyByItem.get(item.id) ?? 0;
    return {
      id: item.id,
      name: item.name,
      sku: item.sku,
      qtySold,
      estRevenue: Math.round(qtySold * Number(item.sell_price ?? 0)),
      stock: item.stock,
    };
  });

  const topProducts = [...ranked]
    .filter((p) => p.qtySold > 0)
    .sort((a, b) => b.qtySold - a.qtySold || b.estRevenue - a.estRevenue)
    .slice(0, 5);

  const slowProducts = [...ranked]
    .sort((a, b) => a.qtySold - b.qtySold || a.estRevenue - b.estRevenue || a.name.localeCompare(b.name))
    .slice(0, 5);

  return {
    omzet,
    hpp,
    grossProfit,
    marginLabel,
    txnCount,
    avgTicket,
    daily,
    bestDay,
    slowestDay,
    weekdays: orderedWeekdays,
    busiestWeekday,
    quietestWeekday,
    monthly,
    bestMonth,
    slowestMonth,
    topProducts,
    slowProducts,
  };
}
