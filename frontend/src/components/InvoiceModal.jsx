import { Printer, X } from "lucide-react";
import { formatDateTimeShort, formatINR } from "../api";
function InvoiceModal({ sale, onClose }) {
  if (!sale) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <span className="text-sm font-semibold text-slate-900">Tax Invoice Preview</span>
          <div className="flex items-center gap-2">
            <button
    type="button"
    onClick={() => window.print()}
    className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-800 whitespace-nowrap"
  >
              <Printer className="h-3.5 w-3.5" />
              Print Bill
            </button>
            <button
    type="button"
    onClick={onClose}
    aria-label="Close invoice"
    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
  >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div id="printable-invoice" className="p-6 text-slate-900">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">MediFind AI Pharmacy</h2>
              <p className="mt-0.5 text-xs text-slate-500">Single-Store Retail Dispensing · Tax Invoice</p>
              <p className="text-xs text-slate-500">GSTIN: 29AABCM1234F1Z5 · DL No: KA-BGL-2026-0419</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-semibold text-sky-800">{sale.invoice_number}</p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{formatDateTimeShort(sale.sold_at)}</p>
              <p className="mt-0.5 text-xs text-slate-600">Paid via {sale.payment_method}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
            <div>
              <span className="text-slate-400">Customer: </span>
              <span className="font-medium text-slate-900">{sale.customer_name}</span>
              {sale.customer_phone && <span className="ml-2 font-mono text-slate-500">{sale.customer_phone}</span>}
            </div>
            <span>Items: {sale.items.length}</span>
          </div>

          <table className="mt-4 w-full border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 text-left text-xs font-medium text-slate-500">
                <th className="py-2 pr-2">Medicine</th>
                <th className="py-2 px-2">Slot</th>
                <th className="py-2 px-2 text-right">Qty</th>
                <th className="py-2 px-2 text-right">Rate</th>
                <th className="py-2 pl-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sale.items.map((item, idx) => <tr key={idx}>
                  <td className="py-2.5 pr-2 font-medium text-slate-900">{item.medicine_name}</td>
                  <td className="py-2.5 px-2 font-mono text-xs text-slate-500">{item.slot_id || "\u2014"}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{formatINR(item.unit_price)}</td>
                  <td className="py-2.5 pl-2 text-right font-mono font-medium tabular-nums">
                    {formatINR(item.line_total)}
                  </td>
                </tr>)}
            </tbody>
          </table>

          <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
            <dl className="w-60 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatINR(sale.subtotal)}</dd>
              </div>
              {sale.discount_amount > 0 && <div className="flex justify-between text-teal-700">
                  <dt>Discount</dt>
                  <dd className="font-mono tabular-nums">- {formatINR(sale.discount_amount)}</dd>
                </div>}
              <div className="flex justify-between text-slate-600">
                <dt>GST (5%)</dt>
                <dd className="font-mono tabular-nums">{formatINR(sale.tax_amount)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <dt>Grand Total</dt>
                <dd className="font-mono tabular-nums">{formatINR(sale.total_amount)}</dd>
              </div>
            </dl>
          </div>

          <p className="mt-6 border-t border-slate-100 pt-3 text-center text-xs text-slate-400">
            Thank you for visiting MediFind AI Pharmacy. Please inspect batch and expiry before use.
          </p>
        </div>
      </div>
    </div>;
}
export {
  InvoiceModal
};
