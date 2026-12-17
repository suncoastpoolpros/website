import { CalendarDays, ChevronDown, X } from "lucide-react";
import { QUOTE_FOCUS } from "@/components/quote/QuoteHeader";

/**
 * "How soon would you like us to start?" as a date PICKER, not a text box.
 *
 * An empty native date input on iOS is a blank white box, the same as the text
 * field beside it, so nothing said "tap here for a calendar". The visible
 * control is a calendar icon, "Choose a date" (or the date chosen) and a
 * chevron; the real input sits over it, invisible, so a tap still opens the
 * phone's own date picker. Desktop Chrome only opens its calendar from the
 * input's icon, hence showPicker() on click.
 */
export const StartDatePicker = ({
  id,
  value,
  min,
  onChange,
}: {
  id: string;
  value: string;
  min: string;
  onChange: (v: string) => void;
}) => {
  // "2026-12-07" read as a LOCAL date: new Date("2026-12-07") is UTC midnight,
  // which in Florida is the evening before.
  const label = (() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return "";
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  })();
  return (
    <div className="relative mt-1 h-12 rounded-xl border border-[#cbd5e1] bg-white transition-[border-color,box-shadow] hover:border-[#9fb3c8] focus-within:border-[#1669AE] focus-within:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]">
      <div aria-hidden="true" className="pointer-events-none flex h-full items-center gap-3 pl-3 pr-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eaf3fb] text-[#1669AE]">
          <CalendarDays className="h-[18px] w-[18px]" />
        </span>
        <span className={`min-w-0 flex-1 truncate text-[16px] ${label ? "font-medium text-[#0a1628]" : "text-[#5b6676]"}`}>
          {label || "Choose a date"}
        </span>
        {!label && <ChevronDown className="h-4 w-4 shrink-0 text-[#6b7280]" />}
      </div>
      {/* 16px, though invisible: iOS zooms the page into a focused field under 16px. */}
      <input
        id={id}
        type="date"
        value={value}
        // A start date in the past isn't a preference, it's a typo.
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            // Not supported, or already open: the input's own behaviour stands.
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-xl text-[16px] opacity-0"
      />
      {label && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear the start date"
          className={`absolute right-1.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f1f5f9] hover:text-[#0a1628] ${QUOTE_FOCUS}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

