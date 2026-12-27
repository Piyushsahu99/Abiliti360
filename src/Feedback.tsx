import { useState, useEffect, type FormEvent } from "react";
import { Star, Send, Lightbulb, MessageSquareText } from "lucide-react";
import { useMemberProfile } from "./account/useMemberProfile";
import { useLang } from "./language";
import { connected, platformCall } from "./platform";
export const contact = "Piyush.sahu@aitdevents.in";
type Kind = "suggestion" | "review";
type Entry = { type: Kind; message: string; rating: number; updated: number };
export function FeedbackInbox() {
  const [items, set] = useState<Entry[]>(),
    [status, tell] = useState(""),
    [busy, lock] = useState(false);
  async function load() {
    lock(true);
    set(undefined);
    tell("Loading…");
    try {
      set((await platformCall("feedbackInbox")).items);
      tell("");
    } catch {
      tell("Could not load feedback. Try again.");
    } finally {
      lock(false);
    }
  }
  return (
    <section className="identityBox">
      <h3>Private platform feedback</h3>
      <button className="secondary" type="button" disabled={busy} onClick={load}>
        View latest feedback
      </button>
      <p role="status">{status}</p>
      {items && <p>Showing {items.length} of the latest 100 submissions.</p>}
      {items?.map((r, i) => (
        <article key={i}>
          <strong>
            {r.type === "review" ? "Review · " + r.rating + "/5" : "Suggestion"}{" "}
            · {new Date(r.updated * 1000).toLocaleDateString("en-IN")}
          </strong>
          <p>{r.message}</p>
        </article>
      ))}
    </section>
  );
}
export function Feedback({ onMember }: { onMember: (value: boolean) => void }) {
  const { t } = useLang();
  const member = useMemberProfile(connected);
  const signed = typeof member === "object";
  useEffect(() => {
    onMember(signed);
    return () => onMember(false);
  }, [signed, onMember]);
  const [kind, choose] = useState<Kind>("suggestion"),
    [text, write] = useState({ review: "", suggestion: "" }),
    [rating, rate] = useState(0);
  const [saved, set] = useState<Entry[]>([]),
    [message, tell] = useState(""),
    [busy, lock] = useState(false),
    [failed, fail] = useState(false);
  const review = kind === "review",
    current = saved.find((s) => s.type === kind);
  useEffect(() => {
    if (!signed) return;
    let live = true;
    lock(true);
    platformCall("feedbackMine")
      .then(({ items }: { items: Entry[] }) => {
        if (!live) return;
        set(items);
        for (const item of items) {
          write((old) => ({ ...old, [item.type]: item.message }));
          if (item.rating) rate(item.rating);
        }
      })
      .catch(() => {
        if (live) fail(true);
      })
      .finally(() => {
        if (live) lock(false);
      });
    return () => {
      live = false;
    };
  }, [signed]);
  const email = !signed || failed;
  const active = connected && member === "loading";
  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text[kind].trim();
    if (
      body.length < 3 ||
      /@|https?:|www\.|(?:\p{N}[ .()-]*){7}/iu.test(body)
    ) {
      tell(
        t(
          "Write at least three characters without links, phone numbers or email addresses.",
          "कम से कम तीन अक्षर लिखें। लिंक, फ़ोन और ईमेल न डालें।",
        ),
      );
      return;
    }
    if (email) {
      location.href =
        "mailto:" +
        contact +
        "?subject=" +
        encodeURIComponent("Abiliti360 " + kind) +
        "&body=" +
        encodeURIComponent(
          (review ? "Rating " + rating + "/5\n\n" : "") + body,
        );
      tell(
        t(
          "Send the draft in your email app. If it did not open, use the address below.",
          "ईमेल ऐप में ड्राफ़्ट भेजें। ऐप नहीं खुला तो नीचे दिए पते पर भेजें।",
        ),
      );
      return;
    }
    lock(true);
    tell("");
    try {
      const item = await platformCall("feedbackSave", undefined, {
        type: kind,
        rating: review ? rating : 0,
        message: body,
      });
      set([...saved.filter((s) => s.type !== kind), item]);
      tell(
        t(
          "Thank you. Your feedback has been saved privately.",
          "धन्यवाद। आपकी प्रतिक्रिया निजी रूप से सहेजी गई है।",
        ),
      );
    } catch {
      tell(
        t(
          "Could not save. Try again or email us.",
          "सहेज नहीं पाए। फिर कोशिश करें या ईमेल भेजें।",
        ),
      );
    } finally {
      lock(false);
    }
  }
  async function remove() {
    lock(true);
    try {
      await platformCall("feedbackRemove", undefined, { type: kind });
      set(saved.filter((s) => s.type !== kind));
      write({ ...text, [kind]: "" });
      if (review) rate(0);
      tell(t("Feedback removed.", "प्रतिक्रिया हटा दी गई।"));
    } catch {
      tell(
        t(
          "Could not remove feedback. Try again.",
          "हटा नहीं पाए। दोबारा कोशिश करें।",
        ),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section id="feedback" className="homeFeedback">
      <div>
        <span className="micro">
          <MessageSquareText size={19} />
          {t("Suggestions & reviews", "सुझाव और समीक्षा")}
        </span>
        <h2>{t("How can we improve?", "हम क्या बेहतर कर सकते हैं?")}</h2>
        <p>
          {t(
            "Tell us what helped, where you got stuck or which service you’d like to see next.",
            "क्या काम आया, कहाँ दिक्कत हुई या कौन सी नई सेवा चाहिए? हमें बताएँ।",
          )}
        </p>
        <p>
          {active
            ? t("Checking account…", "खाता जाँच रहे हैं…")
            : email
              ? t(
                  "Use the form to draft an email, or sign in to save feedback in the app.",
                  "फ़ॉर्म से ईमेल तैयार करें या लॉग इन करके ऐप में प्रतिक्रिया दें।",
                )
              : t(
                  "Only you and authorised staff can see your feedback. Save one review and one suggestion for up to 180 days. You can edit or remove either.",
                  "सिर्फ़ आप और अधिकृत स्टाफ़ इसे देख सकते हैं। एक समीक्षा और एक सुझाव 180 दिनों तक सहेजें, बदलें या हटाएँ।",
                )}
        </p>
      </div>
      <form onSubmit={send}>
        <fieldset disabled={busy || active}>
          <legend className="sr-only">
            {t("Feedback type", "प्रतिक्रिया का प्रकार")}
          </legend>
          <div className="responseKind">
            {(["suggestion", "review"] as const).map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={k === kind}
                onClick={() => {
                  choose(k);
                  tell("");
                }}
              >
                {k === "review" ? (
                  <>
                    <Star size={18} />
                    {t("Review", "समीक्षा")}
                  </>
                ) : (
                  <>
                    <Lightbulb size={18} />
                    {t("Suggestion", "सुझाव")}
                  </>
                )}
              </button>
            ))}
          </div>
          {review && (
            <fieldset className="rating">
              <legend>{t("Rate your experience", "अपने अनुभव को अंक दें")}</legend>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    required
                    name="stars"
                    aria-label={t(n + " out of 5", "5 में से " + n)}
                    checked={rating === n}
                    onChange={() => {
                      rate(n);
                      tell("");
                    }}
                  />
                  <Star
                    fill={rating >= n ? "currentColor" : "none"}
                    size={18}
                  />
                  {n}
                </label>
              ))}
            </fieldset>
          )}
          <label htmlFor="your-feedback">
            {review
              ? t("Your review", "आपकी समीक्षा")
              : t("Your suggestion", "आपका सुझाव")}
          </label>
          <textarea
            id="your-feedback"
            rows={3}
            required
            maxLength={600}
            aria-describedby="feedback-hint"
            value={text[kind]}
            onChange={(e) => {
              write({ ...text, [kind]: e.target.value });
              tell("");
            }}
            placeholder={
              review
                ? t("I used Abiliti360 to…", "मैंने इस ऐप से…")
                : t("It would help if…", "यह सुविधा मिले तो…")
            }
          />
          <p id="feedback-hint">
            {t(
              "Leave out contact details, medical information and IDs.",
              "संपर्क, पहचान और स्वास्थ्य की जानकारी न दें।",
            )}{" "}
            · {text[kind].length}/600
          </p>
          <div className="actions">
            <button className="primary" type="submit">
              <Send size={17} />
              {email
                ? t("Open email draft", "ईमेल तैयार करें")
                : current
                  ? t("Update feedback", "प्रतिक्रिया बदलें")
                  : t("Send feedback", "प्रतिक्रिया भेजें")}
            </button>
            {current && (
              <button type="button" onClick={remove}>
                {t("Remove feedback", "प्रतिक्रिया हटाएँ")}
              </button>
            )}
          </div>
        </fieldset>
        <p role="status">
          {busy ? t("Saving or loading…", "कृपया प्रतीक्षा करें…") : message}
        </p>
      </form>
    </section>
  );
}

