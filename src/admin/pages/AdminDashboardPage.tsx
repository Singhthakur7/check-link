import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  ShoppingBag,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getOrderStatusLabel } from '../../components/ui/CommonUI';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatDateTime, toJsDate } from '../../utils/format';
import { useAdminData } from '../AdminLayout';

export function AdminDashboardPage() {
  const { products, orders, customers, settings } = useAdminData();

  useDocumentSeo({ title: `Admin Dashboard — ${settings.storeName}` });

  const stats = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'returned');
    const totalSales = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const todaySales = validOrders
      .filter((o) => toJsDate(o.createdAt).getTime() >= startOfToday)
      .reduce((s, o) => s + (o.total || 0), 0);
    const monthlySales = validOrders
      .filter((o) => toJsDate(o.createdAt).getTime() >= startOfMonth)
      .reduce((s, o) => s + (o.total || 0), 0);

    const lowStockProducts = products.filter((p) => p.stock <= 5);
    const pendingOrders = orders.filter((o) =>
      ['placed', 'confirmed', 'processing', 'packed'].includes(o.status)
    );
    const inTransitOrders = orders.filter((o) =>
      ['shipped', 'out_for_delivery'].includes(o.status)
    );
    const deliveredOrders = orders.filter((o) => o.status === 'delivered');
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled');

    // Last 7 days daily sales chart from real orders
    const dailyMap = new Map<string, { day: string; sales: number; orders: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        day: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        sales: 0,
        orders: 0,
      });
    }
    validOrders.forEach((o) => {
      const key = toJsDate(o.createdAt).toISOString().slice(0, 10);
      const bucket = dailyMap.get(key);
      if (bucket) {
        bucket.sales += o.total || 0;
        bucket.orders += 1;
      }
    });

    // Status distribution
    const statusCounts = [
      { status: 'Pending', count: pendingOrders.length },
      {
        status: 'In Transit',
        count: orders.filter((o) => ['shipped', 'out_for_delivery'].includes(o.status)).length,
      },
      { status: 'Delivered', count: deliveredOrders.length },
      { status: 'Cancelled', count: cancelledOrders.length },
    ];

    // Top-selling products from real orders
    const productSalesMap = new Map<
      string,
      { productId: string; name: string; sku: string; units: number; revenue: number }
    >();
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const prev = productSalesMap.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          sku: item.sku,
          units: 0,
          revenue: 0,
        };
        prev.units += item.quantity;
        prev.revenue += item.lineTotal;
        productSalesMap.set(item.productId, prev);
      });
    });
    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalOrders: orders.length,
      totalSales,
      todaySales,
      monthlySales,
      totalCustomers: customers.length,
      totalProducts: products.length,
      lowStockProducts,
      pendingCount: pendingOrders.length,
      inTransitCount: inTransitOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      dailyChart: Array.from(dailyMap.values()),
      statusCounts,
      topProducts,
    };
  }, [orders, products, customers]);

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(stats.totalSales, settings.currencySymbol),
      sub: `Today: ${formatCurrency(stats.todaySales, settings.currencySymbol)}`,
      icon: IndianRupee,
    },
    {
      label: 'Monthly Sales',
      value: formatCurrency(stats.monthlySales, settings.currencySymbol),
      sub: `${stats.totalOrders} total orders`,
      icon: ShoppingBag,
    },
    {
      label: 'Pending Fulfillment',
      value: String(stats.pendingCount),
      sub: `${stats.deliveredCount} delivered · ${stats.cancelledCount} cancelled`,
      icon: Clock,
    },
    {
      label: 'Customers',
      value: String(stats.totalCustomers),
      sub: `${stats.totalProducts} catalog products`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Executive Dashboard</h1>
          <p className="text-sm text-zinc-600">
            Live metrics streamed directly from Firebase Firestore
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59]"
          >
            <Truck className="w-3.5 h-3.5" />
            Orders &amp; Live Tracking
          </Link>
          <Link
            to="/admin/products"
            className="px-4 py-2 text-xs font-semibold bg-white border border-zinc-300 text-[#0A0A0B] rounded-lg hover:bg-zinc-50"
          >
            Manage Products
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-zinc-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-zinc-500 mb-3">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-[#0A0A0B] tabular-nums">{card.value}</p>
              <p className="text-xs text-zinc-500 mt-1 tabular-nums">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Secondary Status Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/orders"
          className="bg-white border border-zinc-200 hover:border-[#0F766E] rounded-xl p-4 flex items-center justify-between transition-colors"
        >
          <div>
            <p className="text-xs text-zinc-500">Shipped / In Transit</p>
            <p className="text-lg font-bold text-[#9F2089] tabular-nums">{stats.inTransitCount}</p>
          </div>
          <Truck className="w-5 h-5 text-[#9F2089]" />
        </Link>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Delivered Orders</p>
            <p className="text-lg font-bold text-emerald-700 tabular-nums">{stats.deliveredCount}</p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Cancelled Orders</p>
            <p className="text-lg font-bold text-red-700 tabular-nums">{stats.cancelledCount}</p>
          </div>
          <XCircle className="w-5 h-5 text-red-600" />
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Low-Stock Alerts (≤5)</p>
            <p className="text-lg font-bold text-amber-700 tabular-nums">
              {stats.lowStockProducts.length}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-amber-600" />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#0A0A0B] mb-1">7-Day Sales Revenue</h2>
          <p className="text-xs text-zinc-500 mb-5">Computed live from non-cancelled orders</p>
          {orders.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-lg">
              No orders placed yet — revenue chart populates automatically as orders arrive.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.dailyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#71717a" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#71717a" />
                  <Tooltip
                    formatter={(val: unknown) => [
                      formatCurrency(Number(val) || 0, settings.currencySymbol),
                      'Revenue',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#0A0A0B"
                    fill="#0A0A0B"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5">
          <h2 className="text-sm font-bold text-[#0A0A0B] mb-1">Order Pipeline</h2>
          <p className="text-xs text-zinc-500 mb-5">Current status distribution</p>
          {orders.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-lg">
              No order statistics yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.statusCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} stroke="#71717a" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#71717a" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0A0A0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Orders & Top Products + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A0A0B]">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0B] hover:underline"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No orders recorded yet. Every new customer order placed on the storefront appears here
              automatically in real time with full tracking controls.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order ID</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Courier &amp; Tracking ID</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <Link
                          to="/admin/orders"
                          className="font-mono font-semibold text-[#0F766E] hover:underline block"
                        >
                          {o.orderNumber}
                        </Link>
                        <span className="text-[11px] text-zinc-500">{formatDateTime(o.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3 text-zinc-700">
                        <p className="font-semibold text-[#0A0A0B]">{o.customerName}</p>
                        <p className="text-[11px] text-zinc-500 font-mono">{o.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3">
                        {o.trackingNumber ? (
                          <div>
                            <p className="font-semibold text-[#0A0A0B]">
                              {o.shippingProvider || 'Courier'}
                            </p>
                            <p className="font-mono text-[11px] text-[#0F766E]">{o.trackingNumber}</p>
                          </div>
                        ) : (
                          <Link
                            to="/admin/orders"
                            className="text-[11px] font-semibold text-[#9F2089] hover:underline"
                          >
                            + Add Tracking ID
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0A0A0B]">
                        {getOrderStatusLabel(o.status)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0A0A0B]">
                        {formatCurrency(o.total, settings.currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#0A0A0B] mb-3">Top-Selling Products</h2>
            {stats.topProducts.length === 0 ? (
              <p className="text-xs text-zinc-500">No completed item sales yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.topProducts.map((tp) => (
                  <div key={tp.productId} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0A0A0B] truncate">{tp.name}</p>
                      <p className="text-zinc-500 tabular-nums">{tp.units} units sold</p>
                    </div>
                    <span className="font-bold text-[#0A0A0B] tabular-nums shrink-0">
                      {formatCurrency(tp.revenue, settings.currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#0A0A0B] mb-3">Low-Stock Inventory</h2>
            {stats.lowStockProducts.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">
                All active products have healthy stock levels (&gt; 5 units).
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.lowStockProducts.slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs">
                    <span className="text-zinc-700 truncate pr-2">{p.name}</span>
                    <span className="font-mono font-bold text-red-700 shrink-0 tabular-nums">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
