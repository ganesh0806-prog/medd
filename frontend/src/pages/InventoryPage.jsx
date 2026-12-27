import { useEffect, useState } from "react";
import { Edit2, PackagePlus, Plus, Trash2 } from "lucide-react";
import { api, formatDateShort, formatDateTimeShort, formatINR, MEDICINE_CATEGORIES } from "../api";
import { expiryLabel, stockLabel } from "../components/StatusText";
function InventoryPage({
  refreshKey,
  onAddNew,
  onEdit,
  onAdjust,
  onLocateSlot,
  onChanged
}) {
  const [tab, setTab] = useState("catalog");
  const [medicines, setMedicines] = useState([]);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([api.getMedicines({ category, status, q: search }), api.getMovements(40)]).then(([mRes, movRes]) => {
      setMedicines(mRes.medicines);
      setMovements(movRes.movements);
    }).catch((err) => setError(err instanceof Error ? err.message : "Failed to load inventory.")).finally(() => setLoading(false));
  }, [refreshKey, category, status, search]);
  async function handleDelete(med) {
    setError(null);
    try {
      await api.deleteMedicine(med.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete medicine.");
    }
  }
  return <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Inventory Management</h2>
          <p className="text-xs text-slate-500">
            Track prices, quantities, manufacturing dates, expiry dates, barcodes, and stock movements
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            <button
    type="button"
    onClick={() => setTab("catalog")}
    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${tab === "catalog" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
              Medicines ({medicines.length})
            </button>
            <button
    type="button"
    onClick={() => setTab("movements")}
    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${tab === "movements" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
              Stock Movements
            </button>
          </div>
          <button
    type="button"
    onClick={onAddNew}
    className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-800 whitespace-nowrap"
  >
            <Plus className="h-3.5 w-3.5" />
            Add Medicine
          </button>
        </div>
      </div>

      {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>}

      {tab === "catalog" ? <div className="rounded-lg border border-slate-200 bg-white">
          <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 md:grid-cols-4">
            <input
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Filter by name, brand, slot, barcode..."
    className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none md:col-span-2"
  />
            <select
    value={category}
    onChange={(e) => setCategory(e.target.value)}
    className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
              <option value="All">All Categories</option>
              {MEDICINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
    value={status}
    onChange={(e) => setStatus(e.target.value)}
    className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
              <option value="all">All Statuses</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="expiring_soon">Expiring Within 30 Days</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Medicine & Brand</th>
                  <th className="px-3 py-3">Slot & Barcode</th>
                  <th className="px-3 py-3 text-right">Price</th>
                  <th className="px-3 py-3 text-right">Qty</th>
                  <th className="px-3 py-3">Mfg / Expiry</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                      Loading inventory records...
                    </td>
                  </tr> : medicines.length === 0 ? <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                      No medicines match the selected filters.
                    </td>
                  </tr> : medicines.map((med) => {
    const stk = stockLabel(med);
    const exp = expiryLabel(med);
    return <tr key={med.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{med.name}</div>
                          <div className="text-xs text-slate-500">
                            {med.brand} · {med.generic_name} · {med.category}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <button
      type="button"
      onClick={() => med.slot_id && onLocateSlot(med.slot_id)}
      className="font-mono text-xs font-semibold text-sky-700 hover:underline"
    >
                            {med.slot_id || "Unassigned"}
                          </button>
                          <div className="font-mono text-[11px] text-slate-400">{med.barcode_value || "\u2014"}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                          {formatINR(med.unit_price)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span className={`font-mono text-xs font-semibold tabular-nums ${med.quantity === 0 ? "text-red-700" : med.quantity <= med.reorder_level ? "text-amber-700" : "text-slate-900"}`}>
                            {med.quantity}
                          </span>
                          <div className="font-mono text-[11px] text-slate-400 tabular-nums">Min {med.reorder_level}</div>
                        </td>
                        <td className="px-3 py-3 text-xs tabular-nums">
                          <div className="text-slate-500">{formatDateShort(med.mfg_date)}</div>
                          <div className={exp.className}>{formatDateShort(med.expiry_date)}</div>
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className={stk.className}>{stk.text}</div>
                          {med.expiry_status !== "valid" && <div className={exp.className}>{exp.text}</div>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
      type="button"
      onClick={() => onAdjust(med)}
      title="Update stock"
      className="rounded p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
    >
                              <PackagePlus className="h-4 w-4" />
                            </button>
                            <button
      type="button"
      onClick={() => onEdit(med)}
      title="Edit medicine"
      className="rounded p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
    >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
      type="button"
      onClick={() => handleDelete(med)}
      title="Delete medicine"
      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
    >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>;
  })}
              </tbody>
            </table>
          </div>
        </div> : <div className="rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-3 py-3">Medicine</th>
                  <th className="px-3 py-3">Movement</th>
                  <th className="px-3 py-3 text-right">Change</th>
                  <th className="px-3 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((mov) => <tr key={mov.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums">
                      {formatDateTimeShort(mov.created_at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-medium text-slate-900">{mov.medicine_name}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">{mov.slot_id || ""}</span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-600">{mov.movement_type}</td>
                    <td
    className={`px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums ${mov.quantity_change > 0 ? "text-emerald-700" : "text-red-700"}`}
  >
                      {mov.quantity_change > 0 ? `+${mov.quantity_change}` : mov.quantity_change}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {mov.previous_qty} → {mov.new_qty}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{mov.reference_note || "\u2014"}</td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </div>}
    </div>;
}
export {
  InventoryPage
};
