/**
 * The admin's shell pieces: the shared header and the default card. Colours,
 * the columns and the containers come from adminTheme.ts, so these follow the
 * shared admin standards.
 */
import { House, LogOut } from 'lucide-react';
import {
  ADMIN_BUTTON_OUTLINE,
  ADMIN_COLUMN,
  ADMIN_FOCUS,
  ADMIN_WIDE_COLUMN,
  CONTAINER,
} from './adminTheme';

/** The default container: white, 1px border, 12px radius, no shadow at rest. */
export const cardClass = CONTAINER.default;

/** Which width the header's content takes: always the width of the page under it. */
export type AdminHeaderWidth = 'column' | 'wide' | 'full';

const HEADER_WIDTH: Record<AdminHeaderWidth, string> = {
  column: ADMIN_COLUMN,
  wide: ADMIN_WIDE_COLUMN,
  // The Lead Finder's app shell, whose own top bar pads 16px, then 20px.
  full: 'w-full px-4 sm:px-5',
};

// 44px on a phone (the tap target), 40px from 640px. Home and Lock share it.
const headerButton = `${ADMIN_BUTTON_OUTLINE} h-11 text-[14px] sm:h-10`;

/**
 * The one header on every admin screen: the wave mark and stacked wordmark,
 * "Admin" beside them so it's never mistaken for the public site, then Home
 * and Lock. Home (and the logo) go back to the tools page, so neither shows
 * there. Lock lives here only; a page's own actions stay in its title row.
 */
export const AdminHeader = ({
  onHome,
  onLock,
  width = 'column',
}: {
  /** Back to the tools page. Leave out on the tools page itself. */
  onHome?: () => void;
  onLock: () => void;
  width?: AdminHeaderWidth;
}) => {
  const brand = (
    <>
      <img src="/icon-mark.svg" alt="" aria-hidden="true" width={37} height={24} className="h-7 w-auto shrink-0 md:h-[30px]" />
      {/* The wordmark gives way on the narrowest phones, where it cannot share
          one row with the buttons (measured: it needs 385px beside Home and
          Lock, 335px beside Lock alone); the mark and "Admin" always stay. */}
      <span
        className={`${onHome ? 'hidden min-[390px]:flex' : 'hidden min-[340px]:flex'} shrink-0 flex-col whitespace-nowrap font-brand font-bold uppercase text-[#0a1628]`}
      >
        <span className="text-[15px] leading-none tracking-[0.02em] md:text-[16px]">Suncoast</span>
        <span className="mt-[3px] text-[9px] leading-none tracking-[0.405em] md:mt-[3.25px] md:text-[9.6px]">
          Pool Pros
        </span>
      </span>
    </>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-[#e3e8ef] bg-white">
      <div className={`${HEADER_WIDTH[width]} flex h-16 items-center justify-between gap-3`}>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {onHome ? (
            <button
              type="button"
              onClick={onHome}
              aria-label="Suncoast Pool Pros, admin home"
              className={`-m-1 flex shrink-0 items-center gap-2 rounded-[8px] p-1 sm:gap-3 ${ADMIN_FOCUS}`}
            >
              {brand}
            </button>
          ) : (
            <span className="flex shrink-0 items-center gap-2 sm:gap-3">{brand}</span>
          )}
          <span className="h-6 w-px shrink-0 bg-[#e3e8ef] sm:ml-1" aria-hidden="true" />
          <span className="whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.14em] text-[#5b6676]">
            Admin
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onHome && (
            <button type="button" onClick={onHome} className={`${headerButton} w-11 px-0 sm:w-auto sm:px-3.5`}>
              <House className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Home</span>
            </button>
          )}
          <button type="button" onClick={onLock} className={`${headerButton} px-3 sm:px-3.5`}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> Lock
          </button>
        </div>
      </div>
    </header>
  );
};
