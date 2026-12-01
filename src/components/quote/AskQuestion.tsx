import { useEffect, useRef, useState } from "react";
import { EMAIL_HREF, PHONE_DISPLAY, PHONE_HREF, SMS_HREF } from "@/lib/contact";
import { QUOTE_FOCUS } from "@/components/quote/QuoteHeader";

/*
 * The question panel at the foot of the quote.
 *
 * People who open a quote three or four times without deciding usually have
 * one question standing between them and yes. This lets them ask it without
 * leaving the page, and tells us exactly which quote it is about: the
 * proposal number, the customer and the address travel with it, and the
 * customer never has to type or see any of that here.
 *
 * HOW WE REPLY is a three-way choice (Text, Call, Email) with one field that
 * follows it, filled in from the quote. Switching keeps both values, so
 * nothing typed is lost. The field's hint is a promise: whatever is entered
 * is used to answer the question and for nothing else. The server only emails
 * it to the owner (functions/api/quote/question.ts); it is never added to any
 * list.
 *
 * It promises nothing about how fast an answer comes: only how. The customer
 * is told "we've got your question" only once the server has actually passed
 * it on; if it fails they are told so, with the phone number, and keep what
 * they typed.
 */

export type ReplyMethod = "text" | "call" | "email";
export type AskResult = "ok" | "too_many" | "reply_to" | "error";

type Props = {
  /** The quote's phone and email, to fill the field in. Either may be blank. */
  defaultPhone: string;
  defaultEmail: string;
  onAsk: (question: string, method: ReplyMethod, contact: string) => Promise<AskResult>;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isPhone = (s: string): boolean => {
  const d = s.replace(/\D/g, "");
  return d.length === 10 || (d.length === 11 && d.startsWith("1"));
};

const METHODS: Array<{ key: ReplyMethod; label: string }> = [
  { key: "text", label: "Text" },
  { key: "call", label: "Call" },
  { key: "email", label: "Email" },
];

const FIELD =
  "block w-full rounded-[10px] border border-[#cdd9e5] bg-white px-3.5 text-[16px] text-[#0a1628] placeholder-[#6b7787] transition-[border-color,box-shadow] focus:border-[#1669AE] focus:outline-none focus:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]";
const LINK = `-my-3 inline-block rounded-sm py-3 font-semibold text-[#0a1628] underline decoration-[#c3cad4] decoration-1 underline-offset-[3px] hover:decoration-[#0a1628] ${QUOTE_FOCUS}`;

type FieldSpec = {
  type: string;
  inputMode: "tel" | "email";
  autoComplete: string;
  label: string;
  placeholder: string;
  invalid: string;
  done: string;
};
const FIELD_FOR: Record<ReplyMethod, FieldSpec> = {
  text: {
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
    label: "Mobile number to text",
    placeholder: "Mobile number",
    invalid: "Add a mobile number so we can text you back.",
    done: "We’ll text you at",
  },
  call: {
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
    label: "Phone number to call",
    placeholder: "Phone number",
    invalid: "Add a phone number so we can call you back.",
    done: "We’ll call you at",
  },
  email: {
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    label: "Email address to reply to",
    placeholder: "Email address",
    invalid: "Add an email address so we can reply.",
    done: "We’ll email you at",
  },
};

export const AskQuestion = ({ defaultPhone, defaultEmail, onAsk }: Props) => {
  const [question, setQuestion] = useState("");
  // No phone on the quote: start on Email.
  const [method, setMethod] = useState<ReplyMethod>(defaultPhone ? "text" : "email");
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ method: ReplyMethod; contact: string } | null>(null);
  const done = useRef<HTMLParagraphElement>(null);

  const contact = method === "email" ? email : phone;
  const f = FIELD_FOR[method];

  // Announce the confirmation, and keep keyboard users off a button that no
  // longer exists.
  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);

  const send = async () => {
    if (busy) return;
    if (question.trim().length < 2) {
      setError("Please type your question.");
      return;
    }
    if (method === "email" ? !EMAIL_RE.test(email.trim()) : !isPhone(phone)) {
      setError(f.invalid);
      return;
    }
    setBusy(true);
    setError("");
    const result = await onAsk(question.trim(), method, contact.trim());
    setBusy(false);
    if (result === "ok") {
      setSent({ method, contact: contact.trim() });
      setQuestion("");
    } else if (result === "reply_to") {
      setError(f.invalid);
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
      className="mt-16 scroll-mt-6 rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc] px-[18px] pb-[22px] pt-6 text-[#0a1628] sm:mt-20 sm:px-8 sm:pb-[26px] sm:pt-8"
    >
      <h2 id="qp-ask-title" className="sr-only">
        Have a question?
      </h2>

      {sent ? (
        <div>
          <p
            ref={done}
            tabIndex={-1}
            role="status"
            className="rounded-[10px] border border-[#cfeadb] bg-[#f3fbf5] px-4 py-3.5 text-[15px] text-[#176a2c] focus:outline-none"
          >
            <span className="font-semibold">Thanks, we&rsquo;ve got your question.</span>{" "}
            {FIELD_FOR[sent.method].done} <span className="whitespace-nowrap font-semibold">{sent.contact}</span>.
          </p>
          <button
            type="button"
            onClick={() => setSent(null)}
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
          <label className="block">
            <span className="sr-only">Your question</span>
            <textarea
              value={question}
              maxLength={2000}
              onChange={(e) => {
                setQuestion(e.target.value);
                setError("");
              }}
              placeholder={"Ask us anything about this proposal, your pool or our business. We’re here to help."}
              className={`${FIELD} h-[112px] resize-none py-3 leading-[1.5] sm:h-[104px]`}
            />
          </label>

          <fieldset className="mt-[18px]">
            <legend className="text-[14px] font-[550]">How should we reply?</legend>
            {/* Native radios: arrow keys move between them, as a radio group should. */}
            <div className="mt-2 flex w-full rounded-[10px] border border-[#d3e0ec] bg-[#e4edf5] p-[3px] sm:inline-flex sm:w-auto">
              {METHODS.map((m) => (
                <label
                  key={m.key}
                  className="relative flex-1 cursor-pointer rounded-[7px] py-[9px] text-center text-[15px] font-medium text-[#5b6472] transition-colors before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] has-[:checked]:bg-white has-[:checked]:font-semibold has-[:checked]:text-[#0a1628] has-[:checked]:shadow-[0_1px_2px_rgba(10,22,40,0.12)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-[#1669AE] sm:flex-none sm:px-4 sm:py-1.5 sm:text-[14px] sm:before:-inset-y-1.5"
                >
                  <input
                    type="radio"
                    name="qp-reply"
                    value={m.key}
                    checked={method === m.key}
                    onChange={() => {
                      setMethod(m.key);
                      setError("");
                    }}
                    className="sr-only"
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>

          {/* From 640px the field and Send share a row, top and bottom aligned;
              on a phone they stack, with Send full width under the hint. */}
          <div className="mt-[10px] sm:grid sm:grid-cols-[minmax(0,340px)_1fr] sm:gap-x-4">
            <label className="block sm:col-start-1 sm:row-start-1">
              <span className="sr-only">{f.label}</span>
              <input
                type={f.type}
                inputMode={f.inputMode}
                autoComplete={f.autoComplete}
                maxLength={200}
                value={contact}
                placeholder={f.placeholder}
                onChange={(e) => {
                  if (method === "email") setEmail(e.target.value);
                  else setPhone(e.target.value);
                  setError("");
                }}
                className={`${FIELD} h-[50px]`}
              />
            </label>
            <p className="mt-1.5 text-[13px] text-[#5b6472] sm:col-start-1 sm:row-start-2">
              We&rsquo;ll only use it to answer your question.
            </p>
            {error && (
              <p role="alert" className="mt-2 text-[14px] text-[#b42318] sm:col-span-2 sm:col-start-1 sm:row-start-3">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className={`mt-4 flex h-[50px] w-full items-center justify-center rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#1669AE] sm:col-start-2 sm:row-start-1 sm:mt-0 sm:w-auto sm:justify-self-end ${QUOTE_FOCUS}`}
            >
              {busy ? "Sending…" : "Send question"}
            </button>
          </div>
        </form>
      )}

      <p className="mt-[22px] border-t border-[#d6e3ef] pt-[18px] text-left text-[14.5px] text-[#5b6472] sm:mt-[26px] sm:pt-5">
        Prefer to talk?{" "}
        <a href={PHONE_HREF} className={LINK}>
          Call
        </a>{" "}
        or{" "}
        <a href={SMS_HREF} className={LINK}>
          text
        </a>{" "}
        <span className="whitespace-nowrap tabular-nums">{PHONE_DISPLAY}</span>, or{" "}
        <a href={EMAIL_HREF} className={LINK}>
          email us
        </a>
        .
      </p>
    </section>
  );
};
