import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { ArrowRight } from "lucide-react";
import { api, formatDateTimeShort, formatINR } from "../api";
import { expiryLabel, stockLabel } from "../components/StatusText";
function DashboardPage({ refreshKey, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    setLoading(true);
    setError(null);
    api.getDashboard().then((res) => setData(res)).catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard data.")).finally(() => setLoading(false));
  }, [refreshKey]);
  if (loading && !data) {
    return <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white" />)}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white lg:col-span-2" />
          <div className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
      </div>;
  }
  if (error || !data) {
    return <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || "No dashboard metrics available."}
      </div>;
  }
  const { metrics, sales_trend, category_breakdown, rack_occupancy, recent_sales, attention_items } = data;
  const totalAlerts = metrics.low_stock_count + metrics.out_of_stock_count;
  const totalExpiryAlerts = metrics.expired_count + metrics.expiring_soon_count;
  return <div className="space-y-6">
      {
    /* KPI Row — single-elevation flat bordered tiles, zero nested boxes */
  }
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Inventory Catalog</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {metrics.total_medicines}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.total_units.toLocaleString("en-IN")} units · {metrics.occupied_slots}/{metrics.total_slots} slots filled
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatINR(metrics.today_revenue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.today_invoices} invoices today · {formatINR(metrics.total_revenue)} total
          </p>
        </div>

        <button
    type="button"
    onClick={() => onNavigate("lowstock")}
    className="rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-sky-300"
  >
          <p className="text-xs font-medium text-slate-500">Stock Alerts</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">{totalAlerts}</p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.low_stock_count} low stock · {metrics.out_of_stock_count} out of stock
          </p>
        </button>

        <button
    type="button"
    onClick={() => onNavigate("expiry")}
    className="rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-sky-300"
  >
          <p className="text-xs font-medium text-slate-500">Expiry Alerts</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-red-700 tabular-nums">{totalExpiryAlerts}</p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.expired_count} expired · {metrics.expiring_soon_count} within 30 days
          </p>
        </button>
      </div>

      {
    /* Charts Row */
  }
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Daily Sales Revenue</h2>
              <p className="text-xs text-slate-500">Recorded SQLite invoices over the last 10 days</p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Stock value {formatINR(metrics.inventory_value)}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales_trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0369a1" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0369a1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis
    tick={{ fontSize: 11, fill: "#64748b" }}
    axisLine={false}
    tickLine={false}
    tickFormatter={(v) => `\u20B9${v}`}
  />
                <Tooltip
    formatter={(value) => [formatINR(Number(value ?? 0)), "Revenue"]}
    contentStyle={{
      borderRadius: "6px",
      border: "1px solid #cbd5e1",
      fontSize: "12px"
    }}
  />
                <Area type="monotone" dataKey="revenue" stroke="#0369a1" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Stock by Category</h2>
            <p className="text-xs text-slate-500">Available units across store sections</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
    data={category_breakdown.slice(0, 6)}
    layout="vertical"
    margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
  >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis
    type="category"
    dataKey="category"
    width={112}
    tick={{ fontSize: 11, fill: "#334155" }}
    axisLine={false}
    tickLine={false}
  />
                <Tooltip
    formatter={(value) => [`${Number(value ?? 0)} units`, "Stock"]}
    contentStyle={{ borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
  />
                <Bar dataKey="units" fill="#0d9488" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {
    /* Physical Rack Occupancy Strip */
  }
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Five-Rack Occupancy</h2>
            <p className="text-xs text-slate-500">Click any rack to inspect shelf rows and slots</p>
          </div>
          <button
    type="button"
    onClick={() => onNavigate("racks")}
    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
  >
            Open rack locator
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {rack_occupancy.map((rack) => {
    const pct = rack.total_slots > 0 ? Math.round(rack.occupied_slots / rack.total_slots * 100) : 0;
    return <button
      key={rack.rack_number}
      type="button"
      onClick={() => onNavigate("racks", rack.rack_number)}
      className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-teal-500 hover:bg-teal-50/40"
    >
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-sm font-semibold text-slate-900">{rack.rack_number}</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {rack.occupied_slots}/{rack.total_slots}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-600">{rack.section_label}</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
                </div>
              </button>;
  })}
        </div>
      </div>

      {
    /* Bottom Split: Needs Attention & Recent Bills */
  }
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Items Requiring Attention</h2>
            <button
    type="button"
    onClick={() => onNavigate("expiry")}
    className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
  >
              View expiry log
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Medicine</th>
                  <th className="px-3 py-2.5">Slot</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attention_items.length === 0 ? <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                      All medicines are stocked and valid.
                    </td>
                  </tr> : attention_items.map((med) => {
    const exp = expiryLabel(med);
    const stk = stockLabel(med);
    const priority = med.expiry_status !== "valid" ? exp : stk;
    return <tr key={med.id} className="hover:bg-slate-50">
                        <td className="px-5 py-2.5">
                          <div className="font-medium text-slate-900">{med.name}</div>
                          <div className="text-xs text-slate-500">{med.brand}</div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-700">
                          <button
      type="button"
      onClick={() => med.slot_id && onNavigate("racks", med.slot_id)}
      className="hover:text-sky-700 hover:underline"
    >
                            {med.slot_id || "\u2014"}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                          {med.quantity}
                        </td>
                        <td className={`px-5 py-2.5 text-xs ${priority.className}`}>{priority.text}</td>
                      </tr>;
  })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Invoices</h2>
            <button
    type="button"
    onClick={() => onNavigate("sales")}
    className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
  >
              Open billing
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Invoice</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-5 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_sales.map((sale) => <tr key={sale.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5">
                      <div className="font-mono text-xs font-medium text-slate-900">{sale.invoice_number}</div>
                      <div className="text-xs text-slate-500 tabular-nums">{formatDateTimeShort(sale.sold_at)}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-700">{sale.customer_name}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{sale.payment_method}</td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {formatINR(sale.total_amount)}
                    </td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>;
}
export {
  DashboardPage
};
