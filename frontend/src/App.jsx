import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  Package,
  Plus,
  ReceiptText,
  ScanBarcode,
  Search,
  ShoppingCart,
  X
} from "lucide-react";
import { InvoiceModal } from "./components/InvoiceModal";
import { MedicineFormModal } from "./components/MedicineFormModal";
import { StockAdjustModal } from "./components/StockAdjustModal";
import { BarcodeScannerPage } from "./pages/BarcodeScannerPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ExpiryPage } from "./pages/ExpiryPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LowStockPage } from "./pages/LowStockPage";
import { RackLocatorPage } from "./pages/RackLocatorPage";
import { SalesPage } from "./pages/SalesPage";
import { SearchPage } from "./pages/SearchPage";
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "search", label: "Medicine Search", icon: Search },
  { key: "racks", label: "Rack Locator", icon: LayoutGrid },
  { key: "inventory", label: "Inventory", icon: Package },
  { key: "scanner", label: "Barcode Scanner", icon: ScanBarcode },
  { key: "sales", label: "Sales & Billing", icon: ReceiptText },
  { key: "expiry", label: "Expiry Alerts", icon: CalendarClock },
  { key: "lowstock", label: "Low Stock", icon: AlertTriangle }
];
const PAGE_TITLES = {
  dashboard: "Dashboard",
  search: "Medicine Search",
  racks: "Rack Locator",
  inventory: "Inventory Management",
  scanner: "Barcode Scanner",
  sales: "Sales & Billing",
  expiry: "Expiry Alerts",
  lowstock: "Low Stock Alerts"
};
function App() {
  const [page, setPage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [rackFocus, setRackFocus] = useState(null);
  const [cart, setCart] = useState([]);
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [defaultSlotId, setDefaultSlotId] = useState(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustMed, setAdjustMed] = useState(null);
  const [adjustType, setAdjustType] = useState("RESTOCK");
  const [activeInvoice, setActiveInvoice] = useState(null);
  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => prev === message ? null : prev);
    }, 3200);
  }
  function triggerRefresh() {
    setRefreshKey((k) => k + 1);
  }
  function navigateTo(nextPage, focus) {
    if (nextPage === "racks" && focus) {
      setRackFocus(focus);
    } else if (nextPage === "racks") {
      setRackFocus(null);
    }
    setPage(nextPage);
    setSidebarOpen(false);
  }
  function openAddMedicine(slotId) {
    setEditingMed(null);
    setDefaultSlotId(slotId || null);
    setFormOpen(true);
  }
  function openEditMedicine(med) {
    setEditingMed(med);
    setDefaultSlotId(null);
    setFormOpen(true);
  }
  function openAdjustStock(med, type = "RESTOCK") {
    setAdjustMed(med);
    setAdjustType(type);
    setAdjustOpen(true);
  }
  function addToCart(med) {
    if (med.expiry_status === "expired") {
      showNotice(`Blocked: ${med.name} is expired and cannot be billed.`);
      return;
    }
    if (med.quantity <= 0) {
      showNotice(`${med.name} is out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.medicine.id === med.id);
      if (existing) {
        if (existing.quantity + 1 > med.quantity) {
          showNotice(`Only ${med.quantity} units available for ${med.name}.`);
          return prev;
        }
        return prev.map((c) => c.medicine.id === med.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { medicine: med, quantity: 1 }];
    });
    showNotice(`Added ${med.name} to billing cart.`);
  }
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  return <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {
    /* Mobile Sidebar Backdrop */
  }
      {sidebarOpen && <div
    className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
    onClick={() => setSidebarOpen(false)}
    aria-hidden="true"
  />}

      {
    /* Fixed 240px Sidebar */
  }
      <aside
    className={`no-print fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
  >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
    type="button"
    onClick={() => navigateTo("dashboard")}
    className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
  >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="#0369A1" />
              <path d="M14 7V21M7 14H21" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="20.5" cy="7.5" r="2.2" fill="#2DD4BF" />
            </svg>
            <span className="font-display text-base font-bold tracking-tight text-slate-900">MediFind AI</span>
          </button>
          <button
    type="button"
    onClick={() => setSidebarOpen(false)}
    aria-label="Close navigation"
    className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
  >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
    const active = page === key;
    return <button
      key={key}
      type="button"
      onClick={() => navigateTo(key)}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${active ? "bg-sky-50 text-sky-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
    >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-sky-700" : "text-slate-400"}`} />
                <span className="truncate">{label}</span>
                {key === "sales" && cartCount > 0 && <span className="ml-auto font-mono text-xs font-semibold text-teal-700 tabular-nums">
                    {cartCount}
                  </span>}
              </button>;
  })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4">
          <p className="text-xs font-medium text-slate-700">Single-Store Pharmacy</p>
          <p className="mt-0.5 text-xs text-slate-400">5 racks · 100 shelf slots</p>
        </div>
      </aside>

      {
    /* Main Content Shell */
  }
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
    type="button"
    onClick={() => setSidebarOpen(true)}
    aria-label="Open navigation"
    className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
  >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">MediFind AI</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <h1 className="truncate font-semibold text-slate-900">{PAGE_TITLES[page]}</h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {page === "sales" ? <button
    type="button"
    onClick={() => openAddMedicine()}
    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
  >
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </button> : <button
    type="button"
    onClick={() => navigateTo("sales")}
    className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-800 whitespace-nowrap shrink-0"
  >
                <ShoppingCart className="h-3.5 w-3.5" />
                {cartCount > 0 ? `Billing Cart (${cartCount})` : "New Bill"}
              </button>}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 p-4 sm:p-6 lg:p-8">
          {notice && <div
    role="status"
    className="no-print mb-4 rounded-md border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900"
  >
              {notice}
            </div>}

          {page === "dashboard" && <DashboardPage refreshKey={refreshKey} onNavigate={navigateTo} />}

          {page === "search" && <SearchPage
    onLocateSlot={(slotId) => navigateTo("racks", slotId)}
    onAddToCart={addToCart}
  />}

          {page === "racks" && <RackLocatorPage
    refreshKey={refreshKey}
    initialFocus={rackFocus}
    onAddMedicineInSlot={(slotId) => openAddMedicine(slotId)}
    onEditMedicine={openEditMedicine}
    onAdjustStock={(med) => openAdjustStock(med, "RESTOCK")}
    onAddToCart={addToCart}
  />}

          {page === "inventory" && <InventoryPage
    refreshKey={refreshKey}
    onAddNew={() => openAddMedicine()}
    onEdit={openEditMedicine}
    onAdjust={(med) => openAdjustStock(med, "RESTOCK")}
    onLocateSlot={(slotId) => navigateTo("racks", slotId)}
    onChanged={() => {
      triggerRefresh();
      showNotice("Inventory updated.");
    }}
  />}

          {page === "scanner" && <BarcodeScannerPage
    refreshKey={refreshKey}
    onLocateSlot={(slotId) => navigateTo("racks", slotId)}
    onAdjustStock={(med) => openAdjustStock(med, "RESTOCK")}
    onAddToCart={addToCart}
  />}

          {page === "sales" && <SalesPage
    refreshKey={refreshKey}
    cart={cart}
    onSetCart={setCart}
    onSaleComplete={(sale) => {
      triggerRefresh();
      setActiveInvoice(sale);
      showNotice(`Invoice ${sale.invoice_number} recorded and stock updated.`);
    }}
    onViewInvoice={(sale) => setActiveInvoice(sale)}
  />}

          {page === "expiry" && <ExpiryPage
    refreshKey={refreshKey}
    onRemoveExpired={(med) => openAdjustStock(med, "EXPIRED_REMOVAL")}
    onLocateSlot={(slotId) => navigateTo("racks", slotId)}
  />}

          {page === "lowstock" && <LowStockPage
    refreshKey={refreshKey}
    onRestock={(med) => openAdjustStock(med, "RESTOCK")}
    onLocateSlot={(slotId) => navigateTo("racks", slotId)}
  />}
        </main>
      </div>

      {
    /* Modals */
  }
      <MedicineFormModal
    open={formOpen}
    medicine={editingMed}
    defaultSlotId={defaultSlotId}
    onClose={() => setFormOpen(false)}
    onSaved={(saved) => {
      triggerRefresh();
      showNotice(`${saved.name} saved at slot ${saved.slot_id || "assigned"}.`);
    }}
  />

      <StockAdjustModal
    open={adjustOpen}
    medicine={adjustMed}
    defaultType={adjustType}
    onClose={() => setAdjustOpen(false)}
    onUpdated={(updated) => {
      triggerRefresh();
      showNotice(`Stock updated for ${updated.name}: ${updated.quantity} units available.`);
    }}
  />

      <InvoiceModal sale={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>;
}
export {
  App as default
};
