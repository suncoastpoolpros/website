/**
 * The admin's shell pieces: the header, the page body and a screen's title
 * block, plus the default card. Colours, the column and the containers come
 * from adminTheme.ts, so these follow the shared admin standards.
 */
import React from 'react';
import { LogOut } from 'lucide-react';
import { ADMIN_BUTTON_OUTLINE, ADMIN_COLUMN, CONTAINER } from './adminTheme';

/** The default container: white, 1px border, 12px radius, no shadow at rest. */
export const cardClass = CONTAINER.default;

/**
 * The homepage header: white, the wave mark and stacked wordmark, a hairline
 * under it. "Admin" sits beside the logo so it's never mistaken for the public
 * site, and the right side holds the screen's actions (Lock).
 */
export const AdminHeader = ({ onLogout }: { onLogout?: () => void }) => (
  <header className="sticky top-0 z-40 border-b border-[#e3e8ef] bg-white">
    <div className={`${ADMIN_COLUMN} flex h-16 items-center justify-between`}>
      <div className="flex items-center gap-3">
        <img src="/icon-mark.svg" alt="" aria-hidden="true" width={37} height={24} className="h-7 w-auto md:h-[30px]" />
        <span className="flex flex-col font-brand font-bold uppercase text-[#0a1628]">
          <span className="text-[15px] leading-none tracking-[0.02em] md:text-[16px]">Suncoast</span>
          <span className="mt-[3px] text-[9px] leading-none tracking-[0.405em] md:mt-[3.25px] md:text-[9.6px]">
            Pool Pros
          </span>
        </span>
        <span className="ml-1 h-6 w-px bg-[#e3e8ef]" aria-hidden="true" />
        <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#5b6676]">Admin</span>
      </div>
      {onLogout && (
        <button type="button" onClick={onLogout} className={`${ADMIN_BUTTON_OUTLINE} h-10 px-3.5 text-[14px]`}>
          <LogOut className="h-4 w-4" /> Lock
        </button>
      )}
    </div>
  </header>
);

/** Page body: the standard column. */
export const AdminBody = ({ children }: { children: React.ReactNode }) => (
  <div className={`${ADMIN_COLUMN} pb-16 pt-8 sm:pt-12`}>{children}</div>
);

/** A screen's title block: section label, h1, one-line lead. */
export const PageHead = ({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) => (
  <div className="mb-8">
    {/* Grey, not the homepage's blue eyebrow: in the admin, blue means clickable. */}
    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#5b6676]">{eyebrow}</p>
    <h1 className="mt-3 text-balance text-[30px] font-[650] leading-[1.12] tracking-[-0.035em] text-[#0a1628] sm:text-[36px]">
      {title}
    </h1>
    {lead && <p className="mt-2 text-pretty text-[16px] leading-[1.6] text-[#5b6676]">{lead}</p>}
  </div>
);
