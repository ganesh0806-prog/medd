function stockLabel(med) {
  if (med.stock_status === "out_of_stock") {
    return { text: "Out of stock", className: "text-red-700 font-medium" };
  }
  if (med.stock_status === "low_stock") {
    return { text: "Low stock", className: "text-amber-700 font-medium" };
  }
  return { text: "In stock", className: "text-emerald-700 font-medium" };
}
function expiryLabel(med) {
  if (med.expiry_status === "expired") {
    return { text: `Expired ${Math.abs(med.days_to_expiry)}d ago`, className: "text-red-700 font-medium" };
  }
  if (med.expiry_status === "expiring_soon") {
    return { text: `Expires in ${med.days_to_expiry}d`, className: "text-amber-700 font-medium" };
  }
  return { text: "Valid batch", className: "text-slate-600" };
}
export {
  expiryLabel,
  stockLabel
};
