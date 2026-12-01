import { useEffect, useRef, useState } from "react";
import { PHONE_DISPLAY } from "@/lib/contact";
import { QUOTE_FOCUS } from "@/components/quote/QuoteHeader";

/*
 * "Have a question?": a question box at the foot of the quote.
 *
 * People who open a quote three or four times without deciding usually have
 * one question standing between them and yes. This lets them ask it without
 * leaving the page, and tells us exactly which quote it is about.
 *
 * It promises nothing about how fast an answer comes: only where it will go.
 * The customer is told "we've got your question" only once the server has
 * actually passed it on (see functions/api/quote/question.ts); if it fails
 * they are told so, with the phone number, rather than left waiting.
 */

export type AskResult = "ok" | "too_many" | "reply_to" | "error";

type Props = {
  /** Where we'd reply: the quote's phone, else its email. Editable. */
  defaultReplyTo: string;
  onAsk: (question: string, replyTo: string) => Promise<AskResult>;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isReachable = (s: string): boolean => {
  const digits = s.replace(/\D/g, "");
  return EMAIL_RE.test(s.trim()) || digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
};

const FIELD =
  "block w-full rounded-[10px] border border-[#cdd5df] bg-white px-3.5 py-3 text-[16px] leading-[1.5] text-[#0a1628] placeholder-[#8a95a3] transition-colors focus:border-[#1669AE] focus:outline-none focus:ring-2 focus:ring-[#1669AE]/20";

export const AskQuestion = ({ defaultReplyTo, onAsk }: Props) => {
  const [question, setQuestion] = useState("");
  const [replyTo, setReplyTo] = useState(defaultReplyTo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const done = useRef<HTMLParagraphElement>(null);

  // Move focus to the confirmation, so a screen reader announces it and a
  // keyboard user is not left on a button that no longer exists.
  useEffect(() => {
    if (sentTo) done.current?.focus();
  }, [sentTo]);

  const send = async () => {
    if (busy) return;
    if (question.trim().length < 2) {
      setError("Please type your question.");
      return;
    }
    if (!isReachable(replyTo)) {
      setError("Add a mobile number or an email address so we can reply.");
      return;
    }
    setBusy(true);
    setError("");
    const result = await onAsk(question.trim(), replyTo.trim());
    setBusy(false);
    if (result === "ok") {
      setSentTo(replyTo.trim());
      setQuestion("");
    } else if (result === "reply_to") {
      setError("Add a mobile number or an email address so we can reply.");
    } else if (result === "too_many") {
      setError(`You’ve sent us a few questions already, and we’ll be in touch. You can also call or text ${PHONE_DISPLAY}.`);
    } else {
      setError(`We couldn’t send that just now. Please try again, or call or text ${PHONE_DISPLAY}.`);
    }
  };

  return (
    <section
      id="qp-ask"
      aria-labelledby="qp-ask-title"
      className="mt-12 scroll-mt-6 rounded-[12px] border border-[#e6e9ee] px-[18px] pb-6 pt-6 sm:mt-14 sm:px-6 sm:pb-7 sm:pt-7"
    >
      <h2 id="qp-ask-title" className="text-[19px] font-[550] leading-tight tracking-[-0.02em] text-[#0a1628] sm:text-[21px]">
        Have a question?
      </h2>

      {sentTo ? (
        <div className="mt-3">
          <p ref={done} tabIndex={-1} role="status" className="rounded-[10px] bg-[#f3fbf5] px-4 py-3.5 text-[15px] text-[#176a2c] focus:outline-none">
            <span className="font-semibold">Thanks, we&rsquo;ve got your question.</span> We&rsquo;ll reply to{" "}
            <span className="whitespace-nowrap font-semibold">{sentTo}</span>.
          </p>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className={`mt-2 inline-flex min-h-11 items-center rounded-sm text-[15px] font-semibold text-[#0f4d80] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
          >
            Ask another question
          </button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <p className="mt-1.5 text-[15px] text-[#5b6472]">
            Ask anything about this proposal and we&rsquo;ll get back to you.
          </p>
          <label className="mt-4 block">
            <span className="sr-only">Your question</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setError("");
              }}
              placeholder="Type your question here"
              className={FIELD}
            />
          </label>
          <label className="mt-4 block">
            <span className="text-[14px] font-[550] text-[#0a1628]">We&rsquo;ll reply to</span>
            <input
              value={replyTo}
              onChange={(e) => {
                setReplyTo(e.target.value);
                setError("");
              }}
              autoComplete="tel"
              maxLength={200}
              placeholder="Mobile number or email"
              className={`mt-1.5 ${FIELD}`}
            />
            <span className="mt-1.5 block text-[13px] text-[#6b7280]">
              A mobile number for a text, or an email address.
            </span>
          </label>
          {error && (
            <p role="alert" className="mt-3 text-[14px] text-[#b42318]">
              {error}
            </p>
          )}
          <div className="mt-5 sm:flex sm:justify-end">
            <button
              type="submit"
              disabled={busy}
              className={`flex h-12 w-full items-center justify-center rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${QUOTE_FOCUS}`}
            >
              {busy ? "Sending…" : "Send question"}
            </button>
          </div>
        </form>
      )}

    </section>
  );
};
