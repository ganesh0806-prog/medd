import { useEffect, useState } from "react";
import { Minus, Plus, Printer, Trash2 } from "lucide-react";
import { api, formatDateShort, formatDateTimeShort, formatINR } from "../api";
function SalesPage({
  refreshKey,
  cart,
  onSetCart,
  onSaleComplete,
  onViewInvoice
}) {
  const [tab, setTab] = useState("pos");
  const [medicines, setMedicines] = useState([]);
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    Promise.all([api.getMedicines(), api.getSales()]).then(([mRes, sRes]) => {
      setMedicines(mRes.medicines);
      setSales(sRes.sales);
    }).catch(() => {
    });
  }, [refreshKey]);
  const filteredMeds = medicines.filter((m) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return m.name.toLowerCase().includes(q) || m.brand.toLowerCase().includes(q) || m.generic_name.toLowerCase().includes(q) || (m.slot_id ?? "").toLowerCase().includes(q) || (m.barcode_value ?? "").toLowerCase().includes(q);
  });
  function addItem(med) {
    setError(null);
    if (med.expiry_status === "expired") {
      setError(`Sale blocked: "${med.name}" expired on ${formatDateShort(med.expiry_date)}.`);
      return;
    }
    if (med.quantity <= 0) {
      setError(`"${med.name}" is out of stock.`);
      return;
    }
    onSetCart((prev) => {
      const existing = prev.find((c) => c.medicine.id === med.id);
      if (existing) {
        if (existing.quantity + 1 > med.quantity) {
          setError(`Cannot exceed available stock (${med.quantity}) for "${med.name}".`);
          return prev;
        }
        return prev.map((c) => c.medicine.id === med.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { medicine: med, quantity: 1 }];
    });
  }
  function updateQty(medId, delta) {
    setError(null);
    onSetCart(
      (prev) => prev.map((c) => {
        if (c.medicine.id !== medId) return c;
        const next = c.quantity + delta;
        if (next > c.medicine.quantity) {
          setError(`Only ${c.medicine.quantity} units available for "${c.medicine.name}".`);
          return c;
        }
        return next <= 0 ? null : { ...c, quantity: next };
      }).filter((x) => x !== null)
    );
  }
  const subtotal = cart.reduce((acc, c) => acc + c.medicine.unit_price * c.quantity, 0);
  const discPct = Math.min(50, Math.max(0, Number(discountPercent) || 0));
  const discountAmount = subtotal * discPct / 100;
  const taxAmount = (subtotal - discountAmount) * 0.05;
  const totalAmount = subtotal - discountAmount + taxAmount;
  async function handleCheckout(e) {
    e.preventDefault();
    if (cart.length === 0) {
      setError("Add at least one medicine to create an invoice.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createSale({
        customer_name: customerName.trim() || "Walk-in Customer",
        customer_phone: customerPhone.trim() || void 0,
        payment_method: paymentMethod,
        discount_percent: discPct,
        items: cart.map((c) => ({ medicine_id: c.medicine.id, quantity: c.quantity }))
      });
      onSetCart([]);
      setCustomerName("Walk-in Customer");
      setCustomerPhone("");
      setDiscountPercent("0");
      onSaleComplete(res.sale);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setSubmitting(false);
    }
  }
  return <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Sales & Billing</h2>
          <p className="text-xs text-slate-500">
            Automatically deducts stock, logs movements, enforces expiry protection, and prints GST invoices
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
          <button
    type="button"
    onClick={() => setTab("pos")}
    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${tab === "pos" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
            New Bill ({cart.reduce((a, b) => a + b.quantity, 0)})
          </button>
          <button
    type="button"
    onClick={() => setTab("history")}
    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${tab === "history" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
            Sales History ({sales.length})
          </button>
        </div>
      </div>

      {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>}

      {tab === "pos" ? <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {
    /* Medicine Picker */
  }
          <div className="rounded-lg border border-slate-200 bg-white xl:col-span-2">
            <div className="border-b border-slate-200 p-4">
              <input
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Search medicines by name, brand, slot ID, or barcode..."
    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
            </div>
            <div className="max-h-[540px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50">
                  <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                    <th className="px-4 py-2.5">Medicine</th>
                    <th className="px-3 py-2.5">Slot</th>
                    <th className="px-3 py-2.5 text-right">Stock</th>
                    <th className="px-3 py-2.5 text-right">Rate</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMeds.map((med) => {
    const blocked = med.expiry_status === "expired" || med.quantity === 0;
    return <tr key={med.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{med.name}</div>
                          <div className="text-xs text-slate-500">
                            {med.brand} · Exp {formatDateShort(med.expiry_date)}
                            {med.expiry_status === "expired" && <span className="ml-1.5 font-medium text-red-700">· Expired</span>}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{med.slot_id || "\u2014"}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                          {med.quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                          {formatINR(med.unit_price)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
      type="button"
      onClick={() => addItem(med)}
      disabled={blocked}
      className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
    >
                            {med.expiry_status === "expired" ? "Blocked" : med.quantity === 0 ? "Empty" : "Add"}
                          </button>
                        </td>
                      </tr>;
  })}
                </tbody>
              </table>
            </div>
          </div>

          {
    /* Billing Cart Panel */
  }
          <form onSubmit={handleCheckout} className="flex flex-col rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-base font-semibold text-slate-900">Current Bill</h3>

            <div className="mt-4 grid grid-cols-1 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Customer Name</label>
                <input
    value={customerName}
    onChange={(e) => setCustomerName(e.target.value)}
    className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Phone</label>
                  <input
    value={customerPhone}
    onChange={(e) => setCustomerPhone(e.target.value)}
    placeholder="Optional"
    className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Payment</label>
                  <select
    value={paymentMethod}
    onChange={(e) => setPaymentMethod(e.target.value)}
    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4 flex-1 divide-y divide-slate-100 border-y border-slate-200 py-2">
              {cart.length === 0 ? <p className="py-10 text-center text-xs text-slate-400">
                  No items in bill yet. Click Add next to any valid medicine.
                </p> : cart.map((item) => <div key={item.medicine.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.medicine.name}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatINR(item.medicine.unit_price)} × {item.quantity} ={" "}
                        {formatINR(item.medicine.unit_price * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
    type="button"
    onClick={() => updateQty(item.medicine.id, -1)}
    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
  >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs tabular-nums">{item.quantity}</span>
                      <button
    type="button"
    onClick={() => updateQty(item.medicine.id, 1)}
    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
  >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
    type="button"
    onClick={() => onSetCart((prev) => prev.filter((c) => c.medicine.id !== item.medicine.id))}
    className="ml-1 rounded p-1 text-slate-400 hover:text-red-700"
  >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>)}
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="text-slate-600">Discount (%)</label>
                <input
    type="number"
    min="0"
    max="50"
    step="1"
    value={discountPercent}
    onChange={(e) => setDiscountPercent(e.target.value)}
    className="w-20 rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs tabular-nums"
  />
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && <div className="flex justify-between text-teal-700">
                  <span>Discount ({discPct}%)</span>
                  <span className="font-mono tabular-nums">- {formatINR(discountAmount)}</span>
                </div>}
              <div className="flex justify-between text-slate-600">
                <span>GST (5%)</span>
                <span className="font-mono tabular-nums">{formatINR(taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatINR(totalAmount)}</span>
              </div>
            </div>

            <button
    type="submit"
    disabled={submitting || cart.length === 0}
    className="mt-5 w-full rounded-md bg-sky-700 py-2.5 text-sm font-medium text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300"
  >
              {submitting ? "Generating Invoice..." : "Complete Sale & Print Bill"}
            </button>
          </form>
        </div> : <div className="rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-3 py-3">Date & Time</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Payment</th>
                  <th className="px-3 py-3 text-right">Items</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => <tr key={sale.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-sky-800">{sale.invoice_number}</td>
                    <td className="px-3 py-3 text-xs text-slate-500 tabular-nums">
                      {formatDateTimeShort(sale.sold_at)}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-800">{sale.customer_name}</td>
                    <td className="px-3 py-3 text-xs text-slate-600">{sale.payment_method}</td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {sale.items.length}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {formatINR(sale.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
    type="button"
    onClick={() => onViewInvoice(sale)}
    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
  >
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </button>
                    </td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </div>}
    </div>;
}
export {
  SalesPage
};
