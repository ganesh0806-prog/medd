import { useEffect, useState } from "react";
import { api, formatDateShort, formatINR } from "../api";
function ExpiryPage({ refreshKey, onRemoveExpired, onLocateSlot }) {
  const [expired, setExpired] = useState([]);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api.getAlerts().then((res) => {
      setExpired(res.expired);
      setExpiringSoon(res.expiring_soon);
    }).finally(() => setLoading(false));
  }, [refreshKey]);
  return <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">Expiry Management</h2>
        <p className="mt-1 text-xs text-slate-500">
          Expired batches are automatically blocked from billing on the server. Remove expired units from shelf stock to keep counts accurate.
        </p>
        <div className="mt-4 flex flex-wrap gap-8 border-t border-slate-100 pt-4 text-sm tabular-nums">
          <div>
            <span className="text-xs text-slate-500">Expired Batches</span>
            <p className="font-mono text-2xl font-semibold text-red-700">{expired.length}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Expiring Within 30 Days</span>
            <p className="font-mono text-2xl font-semibold text-amber-700">{expiringSoon.length}</p>
          </div>
        </div>
      </div>

      {
    /* Expired Section */
  }
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-red-700">Expired Medicines (Sale Blocked)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5">Medicine</th>
                <th className="px-3 py-2.5">Slot</th>
                <th className="px-3 py-2.5">Batch</th>
                <th className="px-3 py-2.5">Expired On</th>
                <th className="px-3 py-2.5 text-right">Qty on Shelf</th>
                <th className="px-3 py-2.5 text-right">Stock Value</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    Checking expiry dates...
                  </td>
                </tr> : expired.length === 0 ? <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    No expired medicines currently in inventory.
                  </td>
                </tr> : expired.map((med) => <tr key={med.id} className="hover:bg-red-50/40">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{med.name}</div>
                      <div className="text-xs text-slate-500">{med.brand}</div>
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
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{med.batch_number}</td>
                    <td className="px-3 py-3 text-xs font-medium text-red-700 tabular-nums">
                      {formatDateShort(med.expiry_date)} ({Math.abs(med.days_to_expiry)}d ago)
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {med.quantity}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {formatINR(med.quantity * med.unit_price)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
    type="button"
    disabled={med.quantity === 0}
    onClick={() => onRemoveExpired(med)}
    className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
  >
                        {med.quantity === 0 ? "Cleared" : "Remove Batch"}
                      </button>
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {
    /* Expiring Soon Section */
  }
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-amber-700">Expiring Within 30 Days</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5">Medicine</th>
                <th className="px-3 py-2.5">Slot</th>
                <th className="px-3 py-2.5">Batch</th>
                <th className="px-3 py-2.5">Expiry Date</th>
                <th className="px-3 py-2.5 text-right">Days Left</th>
                <th className="px-5 py-2.5 text-right">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expiringSoon.length === 0 ? <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                    No medicines expiring within the next 30 days.
                  </td>
                </tr> : expiringSoon.map((med) => <tr key={med.id} className="hover:bg-amber-50/40">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{med.name}</div>
                      <div className="text-xs text-slate-500">{med.brand} · {med.supplier_name}</div>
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
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{med.batch_number}</td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-slate-700">
                      {formatDateShort(med.expiry_date)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-amber-700">
                      {med.days_to_expiry} days
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                      {med.quantity}
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>;
}
export {
  ExpiryPage
};
