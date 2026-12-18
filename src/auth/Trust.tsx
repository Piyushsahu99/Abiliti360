import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { useLang } from "../language";
import { platformCall, connected } from "../platform";
type Status = {
  enabled: boolean;
  linked: boolean;
  reviewed: boolean;
  visible: boolean;
  expires: number | null;
};
const key = "abiliti360.locker.state";
const params = new URLSearchParams(location.search);
let callback =
  location.pathname === "/profile" && params.has("state")
    ? { state: params.get("state"), code: params.get("code") }
    : null;
if (callback) {
  history.replaceState(history.state, "", "/profile");
  params.delete("code");
  params.delete("state");
}
export function Trust() {
  const { t } = useLang();
  const [state, set] = useState<Status>();
  const [agree, consent] = useState(false);
  const [busy, lock] = useState(true);
  const [error, fail] = useState(false);
  async function run(action = "trustStatus") {
    lock(true);
    fail(false);
    try {
      if (action === "trustStart") {
        const { url } = await platformCall(action, undefined, {
          consent: agree,
        });
        const u = new URL(url);
        const nonce = u.searchParams.get("state");
        if (
          u.origin !== "https://digilocker.meripehchaan.gov.in" ||
          u.pathname !== "/public/oauth2/1/authorize" ||
          !nonce
        )
          throw Error();
        sessionStorage.setItem(key, nonce);
        location.assign(u.href);
        return;
      }
      if (callback) {
        const data = callback;
        callback = null;
        const nonce = sessionStorage.getItem(key);
        sessionStorage.removeItem(key);
        if (!nonce || nonce !== data.state || !data.code) throw Error();
        await platformCall("trustFinish", undefined, data);
      }
      if (action === "trustShare")
        await platformCall(action, undefined, { visible: !state?.visible });
      if (action === "trustRemove") await platformCall(action);
      set(await platformCall("trustStatus"));
      consent(false);
    } catch {
      fail(true);
      set(undefined);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (connected) void run();
  }, []);
  useEffect(() => {
    if (!state?.expires) return;
    const id = window.setInterval(() => {
      if (state.expires! <= Date.now() / 1000) {
        set(undefined);
        void run();
      }
    }, 15000);
    return () => clearInterval(id);
  }, [state]);
  if (!connected) return null;
  return (
    <section className="identityBox" aria-labelledby="trust-title">
      <h2 id="trust-title">{t("Profile verification", "प्रोफ़ाइल सत्यापन")}</h2>
      <p role="status">
        {busy ? (
          t("Checking…", "जाँच जारी है…")
        ) : state?.expires ? (
          <>
            <span className="trustMark">
              <BadgeCheck aria-hidden size={20} />
              {state.linked
                ? t("DigiLocker account verified", "डिजिलॉकर खाता सत्यापित")
                : t("Staff verified", "स्टाफ़ द्वारा सत्यापित")}
            </span>{" "}
            · {t("Valid until ", "वैधता ")}
            {new Date(state.expires * 1000).toLocaleDateString("en-IN")}
          </>
        ) : error ? (
          ""
        ) : (
          t("Not verified", "सत्यापित नहीं")
        )}
      </p>
      {error && (
        <p role="alert">
          {t(
            "Could not confirm verification. Refresh before trying again.",
            "सत्यापन की पुष्टि नहीं हुई। फिर से जाँचें।",
          )}
        </p>
      )}
      <p>
        {t(
          "A badge confirms an account check. It does not validate a display name, disability, benefit eligibility or advice.",
          "बैज खाते की जाँच दिखाता है। नाम, दिव्यांगता, लाभ की पात्रता या सलाह की पुष्टि नहीं करता।",
        )}
      </p>
      {state?.expires && (
        <>
          <p>
            {t(
              "Sharing shows a generic verified badge on past and future community questions and replies. Your document and verification method stay private.",
              "साझा करने पर पुराने और नए सवालों और जवाबों पर बैज दिखेगा। दस्तावेज़ और जाँच का तरीका निजी रहेंगे।",
            )}
          </p>
          <button
            disabled={busy}
            type="button"
            className="secondary"
            onClick={() => run("trustShare")}
          >
            {state.visible
              ? t("Hide community badge", "कम्युनिटी बैज छिपाएँ")
              : t("Show my community badge", "कम्युनिटी बैज दिखाएँ")}
          </button>
        </>
      )}
      {state?.linked ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => run("trustRemove")}
        >
          {t(
            "Remove DigiLocker status and hide badge",
            "डिजिलॉकर स्थिति हटाएँ और बैज छिपाएँ",
          )}
        </button>
      ) : state?.enabled ? (
        <>
          <label>
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => consent(e.target.checked)}
            />{" "}
            {t(
              "I agree to check my DigiLocker account and eAadhaar availability. The server discards returned personal details and tokens and keeps my status for up to 90 days.",
              "मैं डिजिलॉकर खाते और ई-आधार की उपलब्धता की जाँच के लिए सहमत हूँ। व्यक्तिगत जानकारी और टोकन सहेजे नहीं जाएँगे। स्थिति अधिकतम 90 दिन रहेगी।",
            )}
          </label>
          <button
            type="button"
            disabled={!agree || busy}
            className="primary"
            onClick={() => run("trustStart")}
          >
            {t("Verify with DigiLocker", "डिजिलॉकर से सत्यापन करें")}
          </button>
        </>
      ) : (
        state && (
          <p>
            {t(
              "DigiLocker verification is awaiting partner setup. You can still request an in-person check.",
              "डिजिलॉकर की सुविधा अभी शुरू नहीं हुई है। आप स्टाफ़ से प्रत्यक्ष जाँच करवा सकते हैं।",
            )}
          </p>
        )
      )}
      <div className="actions">
        <Link to="/account">{t("Manage in-person review", "प्रत्यक्ष जाँच")}</Link>
        <button type="button" disabled={busy} onClick={() => run()}>
          {t("Refresh verification", "सत्यापन फिर जाँचें")}
        </button>
      </div>
    </section>
  );
}
