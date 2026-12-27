import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api, DOSAGE_FORMS, MEDICINE_CATEGORIES } from "../api";
function MedicineFormModal({
  open,
  medicine,
  defaultSlotId,
  onClose,
  onSaved
}) {
  const isEdit = Boolean(medicine);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [genericName, setGenericName] = useState("");
  const [category, setCategory] = useState(MEDICINE_CATEGORIES[0]);
  const [dosageForm, setDosageForm] = useState(DOSAGE_FORMS[0]);
  const [strength, setStrength] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [requiresRx, setRequiresRx] = useState(false);
  const [slotId, setSlotId] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [quantity, setQuantity] = useState("50");
  const [reorderLevel, setReorderLevel] = useState("20");
  const [mfgDate, setMfgDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [supplierName, setSupplierName] = useState("MedLife Distributors Bengaluru");
  const [barcodeValue, setBarcodeValue] = useState("");
  const [description, setDescription] = useState("");
  useEffect(() => {
    if (!open) return;
    setError(null);
    api.getAvailableSlots().then((res) => {
      setAvailableSlots(res.slots);
      if (!medicine) {
        const preferred = defaultSlotId || res.slots[0]?.slot_id || "";
        setSlotId(preferred);
      }
    }).catch(() => setAvailableSlots([]));
    const today = /* @__PURE__ */ new Date();
    const defaultMfg = new Date(today);
    defaultMfg.setUTCDate(defaultMfg.getUTCDate() - 60);
    const defaultExp = new Date(today);
    defaultExp.setUTCDate(defaultExp.getUTCDate() + 365);
    if (medicine) {
      setName(medicine.name);
      setBrand(medicine.brand);
      setGenericName(medicine.generic_name);
      setCategory(medicine.category);
      setDosageForm(medicine.dosage_form);
      setStrength(medicine.strength);
      setManufacturer(medicine.manufacturer);
      setUnitPrice(String(medicine.unit_price));
      setRequiresRx(Boolean(medicine.requires_prescription));
      setSlotId(medicine.slot_id || "");
      setBatchNumber(medicine.batch_number);
      setQuantity(String(medicine.quantity));
      setReorderLevel(String(medicine.reorder_level));
      setMfgDate(medicine.mfg_date);
      setExpiryDate(medicine.expiry_date);
      setSupplierName(medicine.supplier_name);
      setBarcodeValue(medicine.barcode_value || "");
      setDescription(medicine.description);
    } else {
      setName("");
      setBrand("");
      setGenericName("");
      setCategory(MEDICINE_CATEGORIES[0]);
      setDosageForm(DOSAGE_FORMS[0]);
      setStrength("");
      setManufacturer("");
      setUnitPrice("");
      setRequiresRx(false);
      setSlotId(defaultSlotId || "");
      setBatchNumber("");
      setQuantity("50");
      setReorderLevel("20");
      setMfgDate(defaultMfg.toISOString().slice(0, 10));
      setExpiryDate(defaultExp.toISOString().slice(0, 10));
      setSupplierName("MedLife Distributors Bengaluru");
      setBarcodeValue("");
      setDescription("");
    }
  }, [open, medicine, defaultSlotId]);
  if (!open) return null;
  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim(),
        generic_name: genericName.trim(),
        category,
        dosage_form: dosageForm,
        strength: strength.trim() || "Standard",
        manufacturer: manufacturer.trim() || "General Pharma",
        unit_price: Number(unitPrice),
        requires_prescription: requiresRx,
        slot_id: slotId,
        batch_number: batchNumber.trim() || void 0,
        quantity: Number(quantity),
        reorder_level: Number(reorderLevel),
        mfg_date: mfgDate,
        expiry_date: expiryDate,
        supplier_name: supplierName.trim() || "Local Wholesale",
        barcode_value: barcodeValue.trim() || void 0,
        description: description.trim() || `${name} (${genericName}) stored in ${category} section.`
      };
      const res = medicine ? await api.updateMedicine(medicine.id, payload) : await api.createMedicine(payload);
      onSaved(res.medicine);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save medicine.");
    } finally {
      setSaving(false);
    }
  }
  const slotOptions = medicine?.slot_id ? [
    { slot_id: medicine.slot_id, rack_number: medicine.rack_number || "", row_label: "", col_number: "", section_label: "Current slot" },
    ...availableSlots.filter((s) => s.slot_id !== medicine.slot_id)
  ] : availableSlots;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="medicine-form-title"
    className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl"
  >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <h2 id="medicine-form-title" className="text-lg font-semibold text-slate-900">
            {isEdit ? "Edit Medicine" : "Add New Medicine"}
          </h2>
          <button
    type="button"
    onClick={onClose}
    aria-label="Close modal"
    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
  >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Medicine Name *</label>
              <input
    required
    value={name}
    onChange={(e) => setName(e.target.value)}
    placeholder="e.g., Paracetamol 650"
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Brand Name *</label>
              <input
    required
    value={brand}
    onChange={(e) => setBrand(e.target.value)}
    placeholder="e.g., Dolo 650"
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Generic Name *</label>
              <input
    required
    value={genericName}
    onChange={(e) => setGenericName(e.target.value)}
    placeholder="e.g., Acetaminophen"
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Category *</label>
              <select
    value={category}
    onChange={(e) => setCategory(e.target.value)}
    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
                {MEDICINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Dosage Form</label>
              <select
    value={dosageForm}
    onChange={(e) => setDosageForm(e.target.value)}
    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
                {DOSAGE_FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Strength</label>
              <input
    value={strength}
    onChange={(e) => setStrength(e.target.value)}
    placeholder="e.g., 650 mg"
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Manufacturer</label>
              <input
    value={manufacturer}
    onChange={(e) => setManufacturer(e.target.value)}
    placeholder="e.g., Micro Labs Ltd"
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Unit Price (INR) *</label>
              <input
    required
    type="number"
    step="0.01"
    min="0.01"
    value={unitPrice}
    onChange={(e) => setUnitPrice(e.target.value)}
    placeholder="34.00"
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Rack Slot *</label>
              <select
    required
    value={slotId}
    onChange={(e) => setSlotId(e.target.value)}
    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
                {slotOptions.map((s) => <option key={s.slot_id} value={s.slot_id}>
                    {s.slot_id} — {s.section_label}
                  </option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Barcode (auto if blank)</label>
              <input
    value={barcodeValue}
    onChange={(e) => setBarcodeValue(e.target.value)}
    placeholder="8901234000999"
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Batch Number</label>
              <input
    value={batchNumber}
    onChange={(e) => setBatchNumber(e.target.value)}
    placeholder="Auto-generated if blank"
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Supplier</label>
              <input
    value={supplierName}
    onChange={(e) => setSupplierName(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            {!isEdit && <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">Opening Stock *</label>
                <input
    required
    type="number"
    min="0"
    step="1"
    value={quantity}
    onChange={(e) => setQuantity(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
  />
              </div>}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Low-Stock Reorder Level *</label>
              <input
    required
    type="number"
    min="0"
    step="1"
    value={reorderLevel}
    onChange={(e) => setReorderLevel(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Manufacturing Date *</label>
              <input
    required
    type="date"
    value={mfgDate}
    onChange={(e) => setMfgDate(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Expiry Date *</label>
              <input
    required
    type="date"
    value={expiryDate}
    onChange={(e) => setExpiryDate(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Catalog Description (used by TF-IDF search)
            </label>
            <textarea
    rows={2}
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    placeholder="Formulation details, packaging, and shelf inventory notes..."
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
    type="checkbox"
    checked={requiresRx}
    onChange={(e) => setRequiresRx(e.target.checked)}
    className="h-4 w-4 rounded border-slate-300 accent-sky-700"
  />
            Requires prescription verification before dispensing
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
    type="button"
    onClick={onClose}
    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
  >
              Cancel
            </button>
            <button
    type="submit"
    disabled={saving}
    className="rounded-md bg-sky-700 px-5 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-60 whitespace-nowrap"
  >
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Medicine"}
            </button>
          </div>
        </form>
      </div>
    </div>;
}
export {
  MedicineFormModal
};
