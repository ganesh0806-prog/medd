import { useEffect, useState } from "react";
import { Edit2, PackagePlus, Plus, ShoppingCart } from "lucide-react";
import { api, formatDateShort, formatINR } from "../api";
import { BarcodeDisplay } from "../components/BarcodeDisplay";
import { expiryLabel, stockLabel } from "../components/StatusText";
function getSlotStyle(slot, isSelected, isHighlighted) {
  const ring = isSelected ? "ring-2 ring-sky-700 ring-offset-1 border-sky-700" : isHighlighted ? "ring-2 ring-teal-600 ring-offset-1 border-teal-600" : "border-slate-200 hover:border-slate-400";
  if (!slot.medicine) {
    return `bg-slate-50 text-slate-400 ${ring}`;
  }
  if (slot.medicine.expiry_status === "expired") {
    return `bg-red-50 text-red-900 border-red-200 ${ring}`;
  }
  if (slot.medicine.expiry_status === "expiring_soon") {
    return `bg-amber-50 text-amber-900 border-amber-200 ${ring}`;
  }
  if (slot.medicine.quantity === 0) {
    return `bg-slate-100 text-slate-600 border-slate-300 ${ring}`;
  }
  if (slot.medicine.stock_status === "low_stock") {
    return `bg-orange-50 text-orange-900 border-orange-200 ${ring}`;
  }
  return `bg-teal-50/75 text-slate-900 border-teal-200 ${ring}`;
}
function RackLocatorPage({
  refreshKey,
  initialFocus,
  onAddMedicineInSlot,
  onEditMedicine,
  onAdjustStock,
  onAddToCart
}) {
  const [racks, setRacks] = useState([]);
  const [activeRack, setActiveRack] = useState("R1");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [filterText, setFilterText] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api.getRacks().then((res) => {
      setRacks(res.racks);
      if (initialFocus) {
        const rackId = initialFocus.split("-")[0];
        if (res.racks.some((r) => r.rack_number === rackId)) {
          setActiveRack(rackId);
        }
        const matchingSlot = res.racks.flatMap((r) => r.slots).find((s) => s.slot_id === initialFocus);
        if (matchingSlot) {
          setSelectedSlot(matchingSlot);
          return;
        }
      }
      setSelectedSlot((prev) => {
        if (!prev) {
          const firstOccupied = res.racks[0]?.slots.find((s) => s.medicine) ?? res.racks[0]?.slots[0] ?? null;
          return firstOccupied;
        }
        return res.racks.flatMap((r) => r.slots).find((s) => s.slot_id === prev.slot_id) ?? prev;
      });
    }).finally(() => setLoading(false));
  }, [refreshKey, initialFocus]);
  const currentRack = racks.find((r) => r.rack_number === activeRack) ?? racks[0];
  const rows = ["A", "B", "C", "D"];
  const cols = ["01", "02", "03", "04", "05"];
  const q = filterText.trim().toLowerCase();
  function matchesFilter(slot) {
    if (!q || !slot.medicine) return false;
    return slot.slot_id.toLowerCase().includes(q) || slot.medicine.name.toLowerCase().includes(q) || slot.medicine.brand.toLowerCase().includes(q) || slot.medicine.generic_name.toLowerCase().includes(q);
  }
  const matchedAcrossAll = q ? racks.flatMap((r) => r.slots).filter((s) => matchesFilter(s)) : [];
  return <div className="space-y-6">
      {
    /* Top Filter & Rack Selector */
  }
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Physical Rack & Slot Map</h2>
            <p className="text-xs text-slate-500">
              5 store racks · 4 rows (A–D) · 5 columns (01–05) · 100 unique database-backed storage slots
            </p>
          </div>
          <input
    type="text"
    value={filterText}
    onChange={(e) => setFilterText(e.target.value)}
    placeholder="Highlight medicine or slot (e.g., R1-A-03, Crocin)..."
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none lg:w-80"
  />
        </div>

        {
    /* Interactive Rack Switcher Tabs */
  }
        <div className="mt-4 flex flex-wrap gap-2">
          {racks.map((rack) => {
    const hasMatch = q && rack.slots.some((s) => matchesFilter(s));
    const isActive = rack.rack_number === activeRack;
    return <button
      key={rack.rack_number}
      type="button"
      onClick={() => setActiveRack(rack.rack_number)}
      className={`rounded-md border px-3.5 py-2 text-left text-xs transition-colors whitespace-nowrap ${isActive ? "border-sky-700 bg-sky-700 text-white" : hasMatch ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
    >
                <span className="font-mono font-semibold">{rack.rack_number}</span>
                <span className="ml-2 opacity-85">{rack.section_label}</span>
                <span className="ml-2 font-mono opacity-75 tabular-nums">
                  ({rack.occupied}/{rack.total})
                </span>
              </button>;
  })}
        </div>

        {q && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>{matchedAcrossAll.length} matches across all racks:</span>
            {matchedAcrossAll.slice(0, 6).map((s) => <button
    key={s.slot_id}
    type="button"
    onClick={() => {
      setActiveRack(s.rack_number);
      setSelectedSlot(s);
    }}
    className="font-mono font-medium text-sky-700 hover:underline"
  >
                {s.slot_id} ({s.medicine?.name})
              </button>)}
          </div>}
      </div>

      {
    /* Main Split: Interactive Shelf Grid + Right Slot Inspector */
  }
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 xl:col-span-2">
          {loading && !currentRack ? <div className="h-96 animate-pulse rounded bg-slate-100" /> : currentRack ? <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Rack {currentRack.rack_number} — {currentRack.section_label}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-teal-300 bg-teal-100" />
                    In stock
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-orange-300 bg-orange-100" />
                    Low stock
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-100" />
                    Expiring ≤30d
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-red-300 bg-red-100" />
                    Expired
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-slate-200 bg-slate-50" />
                    Empty
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <div className="min-w-[620px] space-y-2.5">
                  <div className="grid grid-cols-[44px_repeat(5,1fr)] gap-2 text-center font-mono text-xs text-slate-400">
                    <span />
                    {cols.map((c) => <span key={c}>Col {c}</span>)}
                  </div>

                  {rows.map((row) => <div key={row} className="grid grid-cols-[44px_repeat(5,1fr)] items-stretch gap-2">
                      <div className="flex items-center justify-center font-mono text-xs font-semibold text-slate-500">
                        Row {row}
                      </div>
                      {cols.map((col) => {
    const slot = currentRack.slots.find((s) => s.row_label === row && s.col_number === col);
    if (!slot) return <div key={col} />;
    const isSelected = selectedSlot?.slot_id === slot.slot_id;
    const isHighlighted = matchesFilter(slot);
    return <button
      key={slot.slot_id}
      type="button"
      onClick={() => setSelectedSlot(slot)}
      className={`flex min-h-[84px] flex-col justify-between rounded-md border p-2.5 text-left transition-all ${getSlotStyle(
        slot,
        isSelected,
        isHighlighted
      )}`}
    >
                            <span className="font-mono text-[11px] font-medium opacity-75">{slot.slot_id}</span>
                            {slot.medicine ? <div className="mt-1">
                                <p className="truncate text-xs font-semibold leading-tight">{slot.medicine.name}</p>
                                <p className="mt-0.5 font-mono text-[11px] tabular-nums opacity-80">
                                  Qty: {slot.medicine.quantity}
                                </p>
                              </div> : <span className="text-[11px] text-slate-400">Empty slot</span>}
                          </button>;
  })}
                    </div>)}
                </div>
              </div>
            </> : null}
        </div>

        {
    /* Slot Inspector Panel */
  }
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          {!selectedSlot ? <div className="py-12 text-center text-sm text-slate-500">
              Click any rack slot to inspect its contents and barcode.
            </div> : !selectedSlot.medicine ? <div className="space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="font-mono text-xs text-slate-500">
                  Rack {selectedSlot.rack_number} · Row {selectedSlot.row_label} · Col {selectedSlot.col_number}
                </p>
                <h3 className="mt-1 font-mono text-xl font-bold text-slate-900">{selectedSlot.slot_id}</h3>
                <p className="mt-1 text-sm text-slate-500">This shelf slot is currently empty and ready to assign.</p>
              </div>
              <button
    type="button"
    onClick={() => onAddMedicineInSlot(selectedSlot.slot_id)}
    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-sky-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-800"
  >
                <Plus className="h-4 w-4" />
                Assign Medicine to {selectedSlot.slot_id}
              </button>
            </div> : <div className="space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="font-mono text-xs text-sky-700 font-medium">
                  Rack {selectedSlot.rack_number} · Row {selectedSlot.row_label} · Col {selectedSlot.col_number} · Slot {selectedSlot.slot_id}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">{selectedSlot.medicine.name}</h3>
                <p className="text-xs text-slate-500">
                  {selectedSlot.medicine.brand} · {selectedSlot.medicine.generic_name}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-400">Category</dt>
                  <dd className="font-medium text-slate-800">{selectedSlot.medicine.category}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Dosage & Strength</dt>
                  <dd className="font-medium text-slate-800">
                    {selectedSlot.medicine.dosage_form} · {selectedSlot.medicine.strength}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Available Stock</dt>
                  <dd className={`font-mono tabular-nums ${stockLabel(selectedSlot.medicine).className}`}>
                    {selectedSlot.medicine.quantity} units ({stockLabel(selectedSlot.medicine).text})
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Unit Price</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatINR(selectedSlot.medicine.unit_price)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Batch Number</dt>
                  <dd className="font-mono text-slate-800">{selectedSlot.medicine.batch_number}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Expiry Date</dt>
                  <dd className={`font-mono tabular-nums ${expiryLabel(selectedSlot.medicine).className}`}>
                    {formatDateShort(selectedSlot.medicine.expiry_date)}
                  </dd>
                </div>
              </dl>

              {selectedSlot.medicine.barcode_value && <div className="pt-2">
                  <p className="mb-1.5 text-xs text-slate-400">Assigned Shelf Barcode</p>
                  <BarcodeDisplay value={selectedSlot.medicine.barcode_value} height={38} width={1.5} className="w-full" />
                </div>}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
    type="button"
    onClick={() => onAdjustStock(selectedSlot.medicine)}
    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
  >
                  <PackagePlus className="h-3.5 w-3.5" />
                  Update Stock
                </button>
                <button
    type="button"
    onClick={() => onEditMedicine(selectedSlot.medicine)}
    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
  >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit Info
                </button>
                <button
    type="button"
    onClick={() => onAddToCart(selectedSlot.medicine)}
    disabled={selectedSlot.medicine.expiry_status === "expired" || selectedSlot.medicine.quantity === 0}
    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
  >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  {selectedSlot.medicine.expiry_status === "expired" ? "Sale Blocked (Expired Batch)" : selectedSlot.medicine.quantity === 0 ? "Out of Stock" : "Add to Billing Cart"}
                </button>
              </div>
            </div>}
        </div>
      </div>
    </div>;
}
export {
  RackLocatorPage
};
