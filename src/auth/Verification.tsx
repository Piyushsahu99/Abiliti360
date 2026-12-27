import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useLang } from "../language";
import { platformCall, connected } from "../platform";
export function Verification({ staff = false }: { staff?: boolean }) {
  const { t } = useLang();
  const [state, set] = useState<{
      verified?: boolean;
      code?: string;
      expires?: number;
    }>({}),
    [busy, lock] = useState(!staff),
    [agree, check] = useState(false),
    [code, type] = useState(""),
    [until, date] = useState(""),
    [error, fail] = useState(false);
  async function run(action: string) {
    lock(true);
    fail(false);
    if (staff) set({});
    try {
      const data = await platformCall(
        action,
        undefined,
        action === "identityApprove"
          ? {
              code: code.toLowerCase().replace(/\s/g, ""),
              until,
              checked: agree,
            }
          : action === "identityStart"
            ? { consent: agree }
            : {},
      );
      set((prev) =>
        action === "identityStatus" && !data.verified && prev.code
          ? prev
          : data,
      );
      check(false);
      type("");
      date("");
    } catch {
      // A failed status read is not evidence that an old approval is still valid.
      set((prev) => prev.code ? { code: prev.code, expires: prev.expires } : {});
      fail(true);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (connected && !staff) void run("identityStatus");
  }, [staff]);
  useEffect(() => {
    if (!state.expires) return;
    const timer = setInterval(() => {
      if (Date.now() >= state.expires! * 1000) set({ verified: false });
    }, 1000);
    return () => clearInterval(timer);
  }, [state.expires]);
  if (!connected) return null;
  const expiry = state.expires
    ? new Date(state.expires * 1000).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      }) + " IST"
    : "";
  return (
    <section className="identityBox" aria-labelledby="verifyTitle">
      <h3 id="verifyTitle">
        <ShieldCheck aria-hidden size={20} />
        {t("Disability document review", "दिव्यांगता दस्तावेज़ जाँच")}
      </h3>
      <p role="status">
        {busy
          ? t("Checking…", "जाँच जारी है…")
          : error
            ? t("Current verification status could not be confirmed.", "वर्तमान सत्यापन की पुष्टि नहीं हो सकी।")
            : state.verified
            ? (staff
                ? t("Review recorded. Member can refresh their status. Valid until ", "जाँच दर्ज हुई। सदस्य स्थिति फिर देख सकता है। वैधता ")
                : t("Staff verified until ", "स्टाफ़ द्वारा सत्यापित, अवधि समाप्त ")) + expiry
            : staff
              ? ""
              : state.code
                ? t(
                    "Show this code in person before ",
                    "सामने यह कोड दिखाएँ, समय सीमा ",
                  ) + expiry
                : error
                  ? ""
                  : t("Not verified", "सत्यापित नहीं")}
      </p>
      {error && (
        <p role="alert">
          {t(
            "Check your connection, review code and date. Retry with a fresh code if needed.",
            "इंटरनेट, जाँच कोड और तारीख देखें। ज़रूरत पर नया कोड लें।",
          )}
        </p>
      )}
      {staff ? (
        <>
          <p>
            {t(
              "Only review the member in person. Check a live issued disability credential or original UDID or Railway Divyangjan card against the issuer, its validity and the holder’s photo ID. Never rely on a screenshot. If uncertain, do not approve.",
              "सदस्य की उपस्थिति में जारी डिजिटल दस्तावेज़ या मूल यूडीआईडी या रेलवे दिव्यांगजन कार्ड का जारीकर्ता से सत्यापन करें। वैधता व धारक की फोटो पहचान जाँचें। स्क्रीनशॉट या संदेह होने पर मंज़ूरी न दें।",
            )}
          </p>
          <label>
            {t("Member’s Abiliti360 review code", "सदस्य का Abiliti360 जाँच कोड")}
            <input
              autoComplete="off"
              maxLength={19}
              value={code}
              onChange={(e) => {
                type(e.target.value);
                check(false);
                set({});
              }}
            />
          </label>
          <label>
            {t(
              "Valid through (up to one year for permanent cards)",
              "अंतिम वैध तारीख (स्थायी कार्ड के लिए एक वर्ष तक)",
            )}
            <input
              type="date"
              value={until}
              onChange={(e) => {
                date(e.target.value);
                check(false);
                set({});
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => check(e.target.checked)}
            />{" "}
            {t(
              "I checked the holder, issuing authority and valid disability proof with consent.",
              "मैंने सहमति से धारक, जारीकर्ता और वैध प्रमाण जाँचा है।",
            )}
          </label>
          <button
            type="button"
            className="secondary"
            disabled={
              busy ||
              !agree ||
              !until ||
              !/^([a-f0-9]{16})$/i.test(code.replace(/\s/g, ""))
            }
            onClick={() => run("identityApprove")}
          >
            {t("Confirm in-person review", "प्रत्यक्ष जाँच की पुष्टि करें")}
          </button>
        </>
      ) : (
        <>
          <p>
            {t(
              "Only staff-reviewed accounts receive this private status. Government agencies decide benefits. Guides are open to everyone.",
              "केवल स्टाफ़ की जाँच के बाद यह निजी स्थिति मिलती है। लाभ का निर्णय सरकारी विभाग करते हैं। गाइड सभी के लिए हैं।",
            )}
          </p>
          {!state.verified && !state.code && (
            <>
              <ol className="review-steps">
                <li>
                  {t(
                    "Meet an Abiliti360 moderator with your original UDID or Railway Divyangjan card and photo ID. Never upload or message them.",
                    "मूल यूडीआईडी या रेलवे दिव्यांगजन कार्ड और फोटो पहचान के साथ मॉडरेटर से मिलें। दस्तावेज़ अपलोड या मैसेज न करें।",
                  )}
                </li>
                <li>
                  {t(
                    "Give consent and create a 10-minute code only when the moderator is present.",
                    "मॉडरेटर के सामने ही सहमति दें और 10 मिनट का कोड बनाएँ।",
                  )}
                </li>
                <li>
                  {t(
                    "Show the code in person. After review, choose Refresh status.",
                    "सामने कोड दिखाएँ। जाँच के बाद स्थिति देखें चुनें।",
                  )}
                </li>
              </ol>
              <label>
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => check(e.target.checked)}
                />{" "}
                {t(
                  "I consent to the check and storage of status, review dates and coded account and reviewer references for up to one year. I can remove the status.",
                  "मैं जाँच और एक वर्ष तक स्थिति, तारीखों व सदस्य और समीक्षक के कोडित संदर्भ रखने से सहमत हूँ। मैं स्थिति हटा सकता हूँ।",
                )}
              </label>
              <button
                type="button"
                className="secondary"
                disabled={busy || !agree}
                onClick={() => run("identityStart")}
              >
                {t("Create review code", "जाँच कोड बनाएँ")}
              </button>
            </>
          )}
          {state.code && !error && (
            <strong aria-live="polite">
              {state.code.match(/.{4}/g)?.join(" ")}
            </strong>
          )}
          <div className="actions">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => run("identityStatus")}
            >
              {t("Refresh status", "स्थिति देखें")}
            </button>
            {(state.verified || state.code) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run("identityRemove")}
              >
                {t("Remove status or cancel code", "स्थिति हटाएँ या कोड रद्द करें")}
              </button>
            )}
          </div>
          <Link to="/ai?guide=cards">
            {t(
              "Get help with UDID and railway concessions",
              "यूडीआईडी और रेलवे रियायत में मदद",
            )}
          </Link>
        </>
      )}
    </section>
  );
}

