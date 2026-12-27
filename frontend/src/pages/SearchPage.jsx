import { useEffect, useState } from "react";
import { MapPin, Search, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { api, formatDateShort, formatINR } from "../api";
import { BarcodeDisplay } from "../components/BarcodeDisplay";
import { expiryLabel, stockLabel } from "../components/StatusText";
const SAMPLE_QUERIES = [
  "Dolo 650",
  "Acetaminophen tablet",
  "antibiotic capsule",
  "cough syrup",
  "vitamin D3 capsule",
  "proton pump inhibitor",
  "allergy antihistamine",
  "wound antiseptic"
];
function SearchPage({ onLocateSlot, onAddToCart }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedForRecs, setSelectedForRecs] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);
  async function runSearch(searchText) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchMedicines(searchText, 18);
      setResults(res.results);
      setMeta({
        algorithm: res.algorithm,
        corpus_size: res.corpus_size,
        disclaimer: res.disclaimer
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      runSearch(query);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);
  async function loadRecommendations(med) {
    setSelectedForRecs(med);
    setLoadingRecs(true);
    try {
      const res = await api.getRecommendations(med.id);
      setRecommendations(res.recommendations);
    } catch {
      setRecommendations([]);
    } finally {
      setLoadingRecs(false);
    }
  }
  return <div className="space-y-6">
      {
    /* Search Bar Section */
  }
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="max-w-3xl">
          <h2 className="text-lg font-semibold text-slate-900">AI Medicine Search & Recommendations</h2>
          <p className="mt-1 text-sm text-slate-500">
            Search the store inventory by name, brand, generic salt, category, dosage form, or catalog description using TF-IDF vectorization and cosine similarity.
          </p>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
    type="text"
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    placeholder="Try: Dolo 650, antibiotic capsule, pantoprazole, allergy syrup..."
    className="w-full rounded-md border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:outline-none"
  />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick lookup:</span>
            {SAMPLE_QUERIES.map((sample) => <button
    key={sample}
    type="button"
    onClick={() => setQuery(sample)}
    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 whitespace-nowrap"
  >
                {sample}
              </button>)}
          </div>

          <p className="mt-3 text-xs text-slate-400">
            {meta ? `${meta.algorithm} \xB7 ${meta.corpus_size} catalog records indexed. ${meta.disclaimer}` : "For inventory discovery and shelf location only. Does not diagnose diseases or prescribe medicines."}
          </p>
        </div>
      </div>

      {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {
    /* Search Results Column */
  }
        <div className="space-y-3 xl:col-span-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {loading ? "Computing cosine similarity..." : query.trim() ? `${results.length} matching records for "${query.trim()}"` : `Showing ${results.length} medicines from store catalog`}
            </span>
          </div>

          {!loading && results.length === 0 ? <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No matching medicines in store inventory</p>
              <p className="mt-1 text-xs text-slate-500">
                Try searching with a generic ingredient, category name, or brand spelling.
              </p>
            </div> : <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {results.map((med) => {
    const stk = stockLabel(med);
    const exp = expiryLabel(med);
    const pct = med.similarity_score ? Math.round(med.similarity_score * 100) : 0;
    const cannotSell = med.expiry_status === "expired" || med.quantity === 0;
    return <div key={med.id} className="p-5 transition-colors hover:bg-slate-50/60">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <h3 className="text-base font-semibold text-slate-900">{med.name}</h3>
                          <span className="text-xs text-slate-500">
                            {med.brand} · {med.generic_name} · {med.strength}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {med.category} · {med.dosage_form} · {med.manufacturer}
                          {med.requires_prescription ? " \xB7 Rx required" : " \xB7 OTC"}
                        </p>

                        <p className="mt-2 text-sm leading-relaxed text-slate-600">{med.description}</p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
                          <span className="font-mono font-semibold text-sky-800">
                            Rack {med.rack_number} · Row {med.row_label} · Col {med.col_number} · Slot {med.slot_id}
                          </span>
                          <span className={stk.className}>
                            {stk.text} ({med.quantity})
                          </span>
                          <span className={exp.className}>
                            {exp.text} ({formatDateShort(med.expiry_date)})
                          </span>
                          <span className="font-mono font-semibold text-slate-900">{formatINR(med.unit_price)}</span>
                        </div>

                        {query.trim() && med.similarity_score !== void 0 && med.similarity_score > 0 && <p className="mt-2 text-xs text-teal-800 tabular-nums">
                            Cosine similarity: <span className="font-mono font-semibold">{med.similarity_score.toFixed(4)}</span> ({pct}%)
                            {med.matched_terms && med.matched_terms.length > 0 && <span className="text-slate-500"> · Matched terms: {med.matched_terms.join(", ")}</span>}
                          </p>}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                        <button
      type="button"
      onClick={() => med.slot_id && onLocateSlot(med.slot_id)}
      disabled={!med.slot_id}
      className="inline-flex items-center gap-1.5 rounded-md border border-sky-700 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50 whitespace-nowrap disabled:opacity-50"
    >
                          <MapPin className="h-3.5 w-3.5" />
                          Locate {med.slot_id || "Slot"}
                        </button>
                        <button
      type="button"
      onClick={() => loadRecommendations(med)}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
    >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Similar Items
                        </button>
                        <button
      type="button"
      onClick={() => onAddToCart(med)}
      disabled={cannotSell}
      className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap disabled:cursor-not-allowed disabled:bg-slate-300"
    >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {med.expiry_status === "expired" ? "Expired" : med.quantity === 0 ? "No Stock" : "Add to Bill"}
                        </button>
                      </div>
                    </div>
                  </div>;
  })}
            </div>}
        </div>

        {
    /* Right Side: TF-IDF Similar Medicine Recommendations */
  }
        <div className="xl:col-span-1">
          <div className="sticky top-20 rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-base font-semibold text-slate-900">Similar Inventory Matches</h3>
            {!selectedForRecs ? <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Select <span className="font-medium text-slate-700">Similar Items</span> on any search result to compute catalog-level cosine similarity recommendations from the live SQLite database.
              </p> : <div className="mt-3 space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <p className="text-xs text-slate-500">Reference Medicine</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{selectedForRecs.name}</p>
                  <p className="text-xs text-slate-500">
                    {selectedForRecs.brand} · Slot <span className="font-mono">{selectedForRecs.slot_id}</span>
                  </p>
                  {selectedForRecs.barcode_value && <div className="mt-3">
                      <BarcodeDisplay value={selectedForRecs.barcode_value} height={32} width={1.3} />
                    </div>}
                </div>

                {loadingRecs ? <p className="text-xs text-slate-500">Ranking similar catalog entries...</p> : recommendations.length === 0 ? <p className="text-xs text-slate-500">No closely similar items found.</p> : <div className="divide-y divide-slate-100">
                    {recommendations.map((rec) => <div key={rec.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{rec.name}</p>
                            <p className="text-xs text-slate-500">
                              {rec.brand} · <span className="font-mono">{rec.slot_id}</span>
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-medium text-teal-700 tabular-nums">
                            {rec.similarity_score ? `${Math.round(rec.similarity_score * 100)}%` : "\u2014"}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-slate-500 tabular-nums">
                            Qty {rec.quantity} · {formatINR(rec.unit_price)}
                          </span>
                          {rec.slot_id && <button
    type="button"
    onClick={() => onLocateSlot(rec.slot_id)}
    className="font-medium text-sky-700 hover:underline"
  >
                              Locate
                            </button>}
                        </div>
                      </div>)}
                  </div>}
              </div>}
          </div>
        </div>
      </div>
    </div>;
}
export {
  SearchPage
};
