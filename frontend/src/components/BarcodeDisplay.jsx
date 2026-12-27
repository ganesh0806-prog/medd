import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
function BarcodeDisplay({ value, height = 42, width = 1.6, className = "" }) {
  const svgRef = useRef(null);
  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      const isEan13 = /^\d{13}$/.test(value);
      JsBarcode(svgRef.current, value, {
        format: isEan13 ? "EAN13" : "CODE128",
        width,
        height,
        displayValue: true,
        font: "JetBrains Mono",
        fontSize: 12,
        textMargin: 4,
        margin: 6,
        background: "#ffffff",
        lineColor: "#0f172a"
      });
    } catch {
      try {
        JsBarcode(svgRef.current, value, {
          format: "CODE128",
          width,
          height,
          displayValue: true,
          fontSize: 12,
          margin: 6,
          background: "#ffffff",
          lineColor: "#0f172a"
        });
      } catch {
      }
    }
  }, [value, height, width]);
  return <div className={`inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-2 py-1 ${className}`}>
      <svg ref={svgRef} aria-label={`Barcode ${value}`} />
    </div>;
}
export {
  BarcodeDisplay
};
