import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { formatCurrency, toJsDate } from '../../utils/format';
import { useAdminData } from '../AdminLayout';

export function AdminAnalyticsPage() {
  const { orders, products, customers, settings } = useAdminData();

  useDocumentSeo({ title: `Analytics — ${settings.storeName} Admin` });

  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'returned');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const aov = validOrders.length > 0 ? Math.round(revenue / validOrders.length) : 0;
    const codOrders = validOrders.filter((o) => o.paymentMethod === 'cod').length;
    const codShare = validOrders.length > 0 ? Math.round((codOrders / validOrders.length) * 100) : null;

    // Monthly Revenue (last 6 months from real orders)
    const now = new Date();
    const monthsMap = new Map<string, { month: string; revenue: number; orders: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthsMap.set(key, {
        month: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        revenue: 0,
        orders: 0,
      });
    }
    validOrders.forEach((o) => {
      const dt = toJsDate(o.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthsMap.get(key);
      if (bucket) {
        bucket.revenue += o.total;
        bucket.orders += 1;
      }
    });

    // Product performance
    const prodPerf = new Map<string, { name: string; sku: string; units: number; revenue: number }>();
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const cur = prodPerf.get(item.productId) || {
          name: item.name,
          sku: item.sku,
          units: 0,
          revenue: 0,
        };
        cur.units += item.quantity;
        cur.revenue += item.lineTotal;
        prodPerf.set(item.productId, cur);
      });
    });

    return {
      revenue,
      orderCount: orders.length,
      validOrderCount: validOrders.length,
      aov,
      codShare,
      monthlySeries: Array.from(monthsMap.values()),
      productPerformance: Array.from(prodPerf.values()).sort((a, b) => b.revenue - a.revenue),
    };
  }, [orders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Store Analytics</h1>
        <p className="text-sm text-zinc-600">
          Real-time revenue, order value, and SKU performance computed exclusively from Firebase data
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Net Revenue</p>
          <p className="text-2xl font-bold text-[#0A0A0B] tabular-nums mt-1">
            {formatCurrency(analytics.revenue, settings.currencySymbol)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">{analytics.validOrderCount} active/delivered orders</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Average Order Value (AOV)</p>
          <p className="text-2xl font-bold text-[#0A0A0B] tabular-nums mt-1">
            {analytics.validOrderCount > 0
              ? formatCurrency(analytics.aov, settings.currencySymbol)
              : '—'}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {analytics.validOrderCount > 0 ? 'Based on verified orders' : 'Awaiting first order'}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">COD Share</p>
          <p className="text-2xl font-bold text-[#0A0A0B] tabular-nums mt-1">
            {analytics.codShare !== null ? `${analytics.codShare}%` : '—'}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {analytics.codShare !== null ? 'Of non-cancelled orders' : 'Unavailable until orders exist'}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">Catalog &amp; Accounts</p>
          <p className="text-2xl font-bold text-[#0A0A0B] tabular-nums mt-1">
            {products.length} / {customers.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Products / Registered customers</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#0A0A0B] mb-4">Monthly Revenue (Last 6 Months)</h2>
          {analytics.validOrderCount === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-lg">
              No order revenue data recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#71717a" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#71717a" />
                  <Tooltip
                    formatter={(val: unknown) => [
                      formatCurrency(Number(val) || 0, settings.currencySymbol),
                      'Revenue',
                    ]}
                  />
                  <Bar dataKey="revenue" fill="#0A0A0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#0A0A0B] mb-4">Monthly Order Volume</h2>
          {analytics.validOrderCount === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-lg">
              No order volume recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#71717a" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#71717a" />
                  <Tooltip />
                  <Line type="monotone" dataKey="orders" stroke="#0A0A0B" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200">
          <h2 className="text-sm font-bold text-[#0A0A0B]">Product Performance Breakdown</h2>
        </div>
        {analytics.productPerformance.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            Product performance metrics will populate automatically once customer orders are placed.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">SKU</th>
                  <th className="px-4 py-3 font-semibold text-right">Units Sold</th>
                  <th className="px-4 py-3 font-semibold text-right">Gross Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {analytics.productPerformance.map((p) => (
                  <tr key={p.sku}>
                    <td className="px-4 py-3 font-semibold text-[#0A0A0B]">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-zinc-600">{p.sku}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{p.units}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatCurrency(p.revenue, settings.currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
