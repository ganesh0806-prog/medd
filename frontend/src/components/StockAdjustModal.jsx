import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "../api";
function StockAdjustModal({
  open,
  medicine,
  defaultType = "RESTOCK",
  onClose,
  onUpdated
}) {
  const [movementType, setMovementType] = useState(defaultType);
  const [qty, setQty] = useState("25");
  const [note, setNote] = useState("");
  const [newBatch, setNewBatch] = useState("");
  const [newExpiry, setNewExpiry] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!open || !medicine) return;
    setError(null);
    setMovementType(defaultType);
    if (defaultType === "EXPIRED_REMOVAL") {
      setQty(String(medicine.quantity || 0));
      setNote(`Removed expired batch ${medicine.batch_number}`);
    } else {
      setQty("25");
      setNote("");
    }
    setNewBatch("");
    setNewExpiry("");
  }, [open, medicine, defaultType]);
  if (!open || !medicine) return null;
  const numericQty = Number(qty);
  const delta = movementType === "RESTOCK" ? Math.abs(numericQty) : movementType === "EXPIRED_REMOVAL" ? -Math.abs(numericQty) : numericQty;
  const projected = medicine.quantity + (Number.isFinite(delta) ? delta : 0);
  async function handleSubmit(e) {
    e.preventDefault();
    if (!medicine) return;
    setError(null);
    setSaving(true);
    try {
      const res = await api.adjustStock({
        medicine_id: medicine.id,
        movement_type: movementType,
        quantity_delta: delta,
        reference_note: note.trim() || void 0,
        new_batch_number: newBatch.trim() || void 0,
        new_expiry_date: newExpiry || void 0
      });
      onUpdated(res.medicine);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stock update failed.");
    } finally {
      setSaving(false);
    }
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Update Stock</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="border-b border-slate-100 pb-3">
            <p className="font-semibold text-slate-900">{medicine.name}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {medicine.brand} · Slot <span className="font-mono text-slate-700">{medicine.slot_id || "Unassigned"}</span> · Current stock{" "}
              <span className="font-mono font-medium text-slate-900 tabular-nums">{medicine.quantity}</span> units
            </p>
          </div>

          {error && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>}

          <div className="grid grid-cols-3 gap-1 rounded-md bg-slate-100 p-1">
            {["RESTOCK", "ADJUSTMENT", "EXPIRED_REMOVAL"].map((t) => <button
    key={t}
    type="button"
    onClick={() => {
      setMovementType(t);
      if (t === "EXPIRED_REMOVAL") setQty(String(medicine.quantity));
    }}
    className={`rounded px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${movementType === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
                {t === "RESTOCK" ? "Restock" : t === "ADJUSTMENT" ? "Adjust" : "Remove Exp."}
              </button>)}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              {movementType === "ADJUSTMENT" ? "Quantity Change (use minus to deduct)" : "Units"}
            </label>
            <input
    type="number"
    required
    step="1"
    value={qty}
    onChange={(e) => setQty(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            <p className={`mt-1 text-xs tabular-nums ${projected < 0 ? "text-red-700" : "text-slate-500"}`}>
              New stock balance: <span className="font-mono font-medium">{projected}</span> units
            </p>
          </div>

          {movementType === "RESTOCK" && <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">New Batch (optional)</label>
                <input
    value={newBatch}
    onChange={(e) => setNewBatch(e.target.value)}
    placeholder={medicine.batch_number}
    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
  />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">New Expiry (optional)</label>
                <input
    type="date"
    value={newExpiry}
    onChange={(e) => setNewExpiry(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
  />
              </div>
            </div>}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Reference Note</label>
            <input
    value={note}
    onChange={(e) => setNote(e.target.value)}
    placeholder={movementType === "RESTOCK" ? "e.g., Supplier invoice #408" : "Reason for adjustment"}
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
    type="button"
    onClick={onClose}
    className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
  >
              Cancel
            </button>
            <button
    type="submit"
    disabled={saving || projected < 0 || delta === 0}
    className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
  >
              {saving ? "Updating..." : "Apply Stock Update"}
            </button>
          </div>
        </form>
      </div>
    </div>;
}
export {
  StockAdjustModal
};
