import { useRef, useState } from 'react';

/*
 * A short choice as buttons, for the city pages' quote forms (Seminole,
 * Treasure Island). The hidden input carries the value under `name` and stays
 * required: an empty submit stops on it like any other field, with our message
 * in place of the browser bubble. Same label style as those forms' fields.
 */

const labelClass = 'mb-1.5 mt-4 block text-[12px] font-semibold text-sc-muted';

export const QuoteSegment = ({
  name,
  label,
  options,
  missingText,
  onChange,
  layout = 'grid',
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  missingText: string;
  /** Called with the new value on every pick (a page can show a follow-up question). */
  onChange?: (value: string) => void;
  /** 'wrap': each button as wide as its label, growing to fill the row and
   *  wrapping when they don't fit (five or more options, or long labels). */
  layout?: 'grid' | 'wrap';
}) => {
  const [value, setValue] = useState('');
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const labelId = `quote-${name}-label`;
  // Three fit one row; four go two by two on phones. From 768px the four are
  // equal while they fit, but a column never gets narrower than its label, so
  // a tight form card (Treasure Island at ~1024px) doesn't break "Not a rental".
  const wrap = layout === 'wrap';
  const cols = wrap
    ? 'flex flex-wrap'
    : options.length === 4
      ? 'grid grid-cols-2 min-[480px]:grid-cols-4 md:grid-cols-[repeat(4,minmax(max-content,1fr))]'
      : 'grid grid-cols-3';
  return (
    <>
      <p id={labelId} className={labelClass}>
        {label}
      </p>
      <div ref={ref} role="group" aria-labelledby={labelId} className={`relative gap-2 ${cols}`}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setValue(o.value);
                setMissing(false);
                onChange?.(o.value);
              }}
              className={`min-h-11 rounded-[10px] py-[11px] text-[14px] font-semibold transition ${wrap ? 'grow whitespace-nowrap px-3.5' : 'px-1'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue ${
                on ? 'bg-sc-navy text-white' : 'text-sc-navy ring-1 ring-inset ring-sc-navy/15 hover:ring-sc-navy/30'
              }`}
            >
              {o.label}
            </button>
          );
        })}
        <input
          name={name}
          value={value}
          onChange={() => {}}
          required
          tabIndex={-1}
          aria-hidden="true"
          onInvalid={(e) => {
            e.preventDefault();
            setMissing(true);
            // Bring focus here only when this is the first field still missing.
            const input = e.currentTarget;
            const first = Array.from(input.form?.elements ?? []).find(
              (el) => !(el as HTMLInputElement).validity?.valid,
            );
            if (first === input) requestAnimationFrame(() => ref.current?.querySelector('button')?.focus());
          }}
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
        />
      </div>
      {missing && (
        <p role="alert" className="mt-2 text-[13px] font-medium text-red-700">
          {missingText}
        </p>
      )}
    </>
  );
};
