import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { usePageMeta } from '@/lib/usePageMeta';
import { checkSession, logout, type CustomerInfo } from '@/lib/adminApi';
import { AdminKeypad } from '@/components/admin/AdminKeypad';
import { AdminHome } from '@/components/admin/AdminHome';
import { ProposalBuilder } from '@/components/admin/ProposalBuilder';
import { CommercialBuilder } from '@/components/admin/CommercialBuilder';
import { InspectionBuilder } from '@/components/admin/InspectionBuilder';
import { QuotesList } from '@/components/admin/QuotesList';
import { LeadFinder } from '@/components/admin/LeadFinder';
import { AdminHeader, type AdminHeaderWidth } from '@/components/admin/adminKit';
import { LAST_DOC_KEY, type DocKind } from '@/components/admin/docKinds';
import { ADMIN_PAGE } from '@/components/admin/adminTheme';

type AuthState = 'loading' | 'locked' | 'unlocked';

/** The header spans what the page under it spans (see adminTheme.ts). */
const headerWidthFor = (doc: DocKind | null): AdminHeaderWidth =>
  doc === 'inspection' ? 'wide' : doc === 'leads' ? 'full' : 'column';

const readLastDoc = (): DocKind | null => {
  if (typeof window === 'undefined') return null;
  try {
    const v = window.localStorage.getItem(LAST_DOC_KEY);
    return v === 'proposal' || v === 'commercial' || v === 'inspection' || v === 'quotes' || v === 'leads'
      ? v
      : null;
  } catch {
    return null;
  }
};

/**
 * /admin — private document builder. Client-only route (NOT prerendered; not in
 * PRERENDER_ROUTES). On load it asks the server whether the session cookie is
 * valid and shows either the PIN keypad or the builders. The keypad/builder JS
 * holds no secrets — the PIN is checked server-side — so it's safe that the
 * bundle is reachable.
 *
 * Once unlocked the admin picks a document (residential proposal, commercial bid,
 * or first-service report);
 * each builder owns its own autosaved draft.
 */
export const AdminPage = () => {
  usePageMeta({ title: 'Admin · Suncoast Pool Pros', description: '', noindex: true });
  const [auth, setAuth] = useState<AuthState>('loading');
  const [doc, setDoc] = useState<DocKind | null>(readLastDoc);
  /**
   * Customer details carried across when a residential quote turns out to be a
   * commercial property.
   *
   * You can be three fields into a proposal before the address resolves to an
   * association, and starting again in the other builder is exactly the friction
   * that makes an operator carry on filling in the wrong document. Held here
   * rather than written into the commercial draft directly, so an existing
   * commercial draft can never be clobbered by a switch — the receiving builder
   * decides what to accept, and only fills blanks.
   */
  const [handoff, setHandoff] = useState<CustomerInfo | null>(null);

  useEffect(() => {
    let active = true;
    checkSession().then((ok) => {
      if (active) setAuth(ok ? 'unlocked' : 'locked');
    });
    return () => {
      active = false;
    };
  }, []);

  const pickDoc = (kind: DocKind | null) => {
    setDoc(kind);
    // Home sits in a sticky header now, so it can be pressed from far down a
    // builder: every screen starts at its top.
    window.scrollTo(0, 0);
    try {
      if (kind) window.localStorage.setItem(LAST_DOC_KEY, kind);
      else window.localStorage.removeItem(LAST_DOC_KEY);
    } catch {
      /* storage disabled — non-fatal, the picker just won't be remembered */
    }
  };

  /** The session has already ended (the server said 401): show the keypad. */
  const expired = () => setAuth('locked');
  /** Lock: end the session on the server too, so a reload asks for the PIN. */
  const lock = async () => {
    await logout();
    setAuth('locked');
  };

  /** Move to the commercial builder carrying whatever has been typed so far. */
  const switchToCommercial = (customer: CustomerInfo) => {
    setHandoff(customer);
    pickDoc('commercial');
  };
  const backToHome = () => pickDoc(null);

  return (
    // One white page for every admin screen: see adminTheme.ts.
    <main className={ADMIN_PAGE}>
      {auth === 'loading' && (
        <div className="flex min-h-dvh items-center justify-center">
          <LoaderCircle className="h-8 w-8 animate-spin text-sc-blue" />
        </div>
      )}
      {auth === 'locked' && <AdminKeypad onUnlock={() => setAuth('unlocked')} />}
      {auth === 'unlocked' && (
        <AdminHeader onHome={doc ? backToHome : undefined} onLock={lock} width={headerWidthFor(doc)} />
      )}
      {auth === 'unlocked' && doc === null && <AdminHome onPick={pickDoc} />}
      {auth === 'unlocked' && doc === 'proposal' && <ProposalBuilder onCommercial={switchToCommercial} />}
      {auth === 'unlocked' && doc === 'commercial' && (
        <CommercialBuilder
          handoff={handoff}
          onHandoffApplied={() => setHandoff(null)}
          onResidential={() => pickDoc('proposal')}
        />
      )}
      {auth === 'unlocked' && doc === 'inspection' && <InspectionBuilder />}
      {auth === 'unlocked' && doc === 'quotes' && <QuotesList onNewProposal={() => pickDoc('proposal')} />}
      {auth === 'unlocked' && doc === 'leads' && <LeadFinder onSessionExpired={expired} />}
    </main>
  );
};
