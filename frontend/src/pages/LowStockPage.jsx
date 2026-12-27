import { useEffect, useState } from "react";
import { PackagePlus } from "lucide-react";
import { api, formatINR } from "../api";
function LowStockPage({ refreshKey, onRestock, onLocateSlot }) {
  const [lowStock, setLowStock] = useState([]);
  const [outOfStock, setOutOfStock] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api.getAlerts().then((res) => {
      setLowStock(res.low_stock);
      setOutOfStock(res.out_of_stock);
    }).finally(() => setLoading(false));
  }, [refreshKey]);
  const combined = [...outOfStock, ...lowStock];
  return <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">Low Stock & Out-of-Stock Alerts</h2>
        <p className="mt-1 text-xs text-slate-500">
          Medicines at or below their configured reorder threshold are listed below with supplier and shelf details.
        </p>
        <div className="mt-4 flex flex-wrap gap-8 border-t border-slate-100 pt-4 text-sm tabular-nums">
          <div>
            <span className="text-xs text-slate-500">Out of Stock</span>
            <p className="font-mono text-2xl font-semibold text-red-700">{outOfStock.length}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Low Stock</span>
            <p className="font-mono text-2xl font-semibold text-amber-700">{lowStock.length}</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Medicine & Supplier</th>
                <th className="px-3 py-3">Slot</th>
                <th className="px-3 py-3 text-right">Available</th>
                <th className="px-3 py-3 text-right">Reorder At</th>
                <th className="px-3 py-3 text-right">Unit Price</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    Checking stock thresholds...
                  </td>
                </tr> : combined.length === 0 ? <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    All medicines are stocked above their reorder threshold.
                  </td>
                </tr> : combined.map((med) => <tr key={med.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{med.name}</div>
                      <div className="text-xs text-slate-500">
                        {med.brand} · {med.supplier_name}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <button
    type="button"
    onClick={() => med.slot_id && onLocateSlot(med.slot_id)}
    className="font-mono text-xs font-medium text-sky-700 hover:underline"
  >
                        {med.slot_id || "\u2014"}
                      </button>
                    </td>
                    <td
    className={`px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums ${med.quantity === 0 ? "text-red-700" : "text-amber-700"}`}
  >
                      {med.quantity}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {med.reorder_level}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {formatINR(med.unit_price)}
                    </td>
                    <td
    className={`px-3 py-3 text-xs font-medium ${med.quantity === 0 ? "text-red-700" : "text-amber-700"}`}
  >
                      {med.quantity === 0 ? "Out of stock" : "Low stock"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
    type="button"
    onClick={() => onRestock(med)}
    className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
  >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Restock
                      </button>
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>;
}
export {
  LowStockPage
};
