import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, MapPin, PackagePlus, Search, ShoppingCart } from "lucide-react";
import { api, formatDateShort, formatINR } from "../api";
import { BarcodeDisplay } from "../components/BarcodeDisplay";
import { expiryLabel, stockLabel } from "../components/StatusText";
function BarcodeScannerPage({
  refreshKey,
  onLocateSlot,
  onAdjustStock,
  onAddToCart
}) {
  const [manualCode, setManualCode] = useState("");
  const [sampleMeds, setSampleMeds] = useState([]);
  const [found, setFound] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const scannerRef = useRef(null);
  useEffect(() => {
    api.getMedicines().then((res) => setSampleMeds(res.medicines.slice(0, 6))).catch(() => {
    });
  }, [refreshKey]);
  useEffect(() => {
    if (found?.barcode_value) {
      api.lookupBarcode(found.barcode_value).then((res) => {
        setFound(res.medicine);
        setSimilar(res.similar);
      }).catch(() => {
      });
    }
  }, [refreshKey]);
  useEffect(() => {
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {
        });
      }
    };
  }, []);
  async function lookupCode(code) {
    const cleaned = code.trim();
    if (!cleaned) return;
    setError(null);
    setManualCode(cleaned);
    try {
      const res = await api.lookupBarcode(cleaned);
      setFound(res.medicine);
      setSimilar(res.similar);
    } catch (err) {
      setFound(null);
      setSimilar([]);
      setError(err instanceof Error ? err.message : "Barcode not found.");
    }
  }
  async function startCamera() {
    setCameraError(null);
    setError(null);
    try {
      const html5Qr = new Html5Qrcode("medifind-barcode-reader");
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 260, height: 120 } },
        (decodedText) => {
          lookupCode(decodedText);
          stopCamera();
        },
        () => {
        }
      );
      setScanning(true);
    } catch (err) {
      setCameraError(
        err instanceof Error ? `Camera unavailable (${err.message}). Use manual barcode entry below.` : "Camera permission denied. Use manual barcode entry below."
      );
      setScanning(false);
    }
  }
  async function stopCamera() {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop().catch(() => {
      });
    }
    setScanning(false);
  }
  function handleManualSubmit(e) {
    e.preventDefault();
    lookupCode(manualCode);
  }
  return <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {
    /* Left: Camera & Manual Entry */
  }
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Barcode Scanner</h2>
            <p className="mt-1 text-xs text-slate-500">
              Scan EAN-13 or Code128 packaging barcodes via camera or type the code manually to locate and update stock.
            </p>
          </div>

          <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-950">
            <div id="medifind-barcode-reader" className={scanning ? "min-h-[240px] w-full" : "hidden"} />
            {!scanning && <div className="flex h-48 flex-col items-center justify-center gap-3 px-4 text-center text-slate-300">
                <Camera className="h-8 w-8 text-teal-400" />
                <p className="text-xs text-slate-400">
                  Camera scanner is idle. Start the camera or enter a barcode manually.
                </p>
              </div>}
          </div>

          <div className="flex items-center gap-2">
            {!scanning ? <button
    type="button"
    onClick={startCamera}
    className="inline-flex items-center gap-2 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 whitespace-nowrap"
  >
                <Camera className="h-4 w-4" />
                Start Camera Scan
              </button> : <button
    type="button"
    onClick={stopCamera}
    className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
  >
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </button>}
          </div>

          {cameraError && <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {cameraError}
            </div>}

          <form onSubmit={handleManualSubmit} className="border-t border-slate-200 pt-4">
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Manual Barcode Entry</label>
            <div className="flex gap-2">
              <input
    type="text"
    value={manualCode}
    onChange={(e) => setManualCode(e.target.value)}
    placeholder="e.g., 8901234000018"
    className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
  />
              <button
    type="submit"
    className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap"
  >
                <Search className="h-4 w-4" />
                Lookup
              </button>
            </div>
          </form>

          {error && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>}

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">Test with existing store barcodes</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {sampleMeds.map((med) => <button
    key={med.id}
    type="button"
    onClick={() => med.barcode_value && lookupCode(med.barcode_value)}
    className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-sky-400 hover:bg-sky-50"
  >
                  <span className="truncate font-medium text-slate-800">{med.name}</span>
                  <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-500">
                    {med.barcode_value}
                  </span>
                </button>)}
            </div>
          </div>
        </div>

        {
    /* Right: Scanned Medicine Details */
  }
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-slate-900">Identified Medicine</h3>
          {!found ? <div className="flex h-64 items-center justify-center text-center text-sm text-slate-400">
              Scan or enter a barcode to inspect shelf location, batch expiry, and stock actions.
            </div> : <div className="mt-4 space-y-5">
              <div className="border-b border-slate-200 pb-4">
                <p className="font-mono text-xs font-semibold text-sky-700">
                  Rack {found.rack_number} · Row {found.row_label} · Col {found.col_number} · Slot {found.slot_id}
                </p>
                <h4 className="mt-1 text-xl font-semibold text-slate-900">{found.name}</h4>
                <p className="text-sm text-slate-500">
                  {found.brand} · {found.generic_name} · {found.category}
                </p>
              </div>

              {found.barcode_value && <BarcodeDisplay value={found.barcode_value} height={46} width={1.8} className="w-full" />}

              <dl className="grid grid-cols-2 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-400">Available Stock</dt>
                  <dd className={`font-mono font-semibold tabular-nums ${stockLabel(found).className}`}>
                    {found.quantity} units · {stockLabel(found).text}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Unit Price</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatINR(found.unit_price)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Batch Number</dt>
                  <dd className="font-mono text-slate-800">{found.batch_number}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Expiry Date</dt>
                  <dd className={`font-mono tabular-nums ${expiryLabel(found).className}`}>
                    {formatDateShort(found.expiry_date)} ({expiryLabel(found).text})
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
    type="button"
    onClick={() => found.slot_id && onLocateSlot(found.slot_id)}
    className="inline-flex items-center gap-1.5 rounded-md border border-sky-700 px-3.5 py-2 text-xs font-medium text-sky-700 hover:bg-sky-50"
  >
                  <MapPin className="h-3.5 w-3.5" />
                  Open Rack Slot
                </button>
                <button
    type="button"
    onClick={() => onAdjustStock(found)}
    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
  >
                  <PackagePlus className="h-3.5 w-3.5" />
                  Restock / Adjust
                </button>
                <button
    type="button"
    onClick={() => onAddToCart(found)}
    disabled={found.expiry_status === "expired" || found.quantity === 0}
    className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
  >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  {found.expiry_status === "expired" ? "Expired \u2014 Blocked" : "Add to Bill"}
                </button>
              </div>

              {similar.length > 0 && <div className="border-t border-slate-200 pt-4">
                  <p className="mb-2 text-xs font-medium text-slate-500">Catalog-similar medicines (TF-IDF)</p>
                  <div className="space-y-2">
                    {similar.map((s) => <div key={s.id} className="flex items-center justify-between text-xs">
                        <span className="text-slate-700">
                          {s.name} · <span className="font-mono text-slate-500">{s.slot_id}</span>
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums">{formatINR(s.unit_price)}</span>
                      </div>)}
                  </div>
                </div>}
            </div>}
        </div>
      </div>
    </div>;
}
export {
  BarcodeScannerPage
};
