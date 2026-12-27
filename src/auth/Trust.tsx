import { useState, useEffect, useRef } from "react";
import { session } from "./client";
import { Link } from "react-router-dom";
import { Accessibility, BadgeCheck, ShieldCheck, UserRound, Camera } from "lucide-react";
import { useLang } from "../language";
import { platformCall, connected } from "../platform";
type Status = {
  enabled: boolean;
  linked: boolean;
  reviewed: boolean;
  visible: boolean;
  expires: number | null;
  pwdVisible?: boolean;
  reviewExpires?: number | null;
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
  const [sharePwd, setSharePwd] = useState(false);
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
      if (action === "trustSharePwd") await platformCall(action, undefined, {visible: !state?.pwdVisible, consent: sharePwd});
      if (action === "trustRemove") await platformCall(action);
      set(await platformCall("trustStatus"));
      consent(false);
      setSharePwd(false);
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
      if (state.expires! <= Date.now() / 1000 || (!!state.reviewExpires && state.reviewExpires <= Date.now()/1000)) {
        set(undefined);
        void run();
      }
    }, 15000);
    return () => clearInterval(id);
  }, [state]);
  if (!connected) return null;
  return (
    <section className="identityBox profile-trust" aria-labelledby="trust-title">
      <div className="profile-card-heading">
        <span className="profile-icon" aria-hidden><ShieldCheck size={24} /></span>
        <h2 id="trust-title">{t("Profile verification", "प्रोफ़ाइल सत्यापन")}</h2>
      </div>
      <p className="profile-trust-status" role="status">
        {busy ? (
          t("Checking…", "जाँच जारी है…")
        ) : state?.expires ? (
          <>
            <span className="trustMark verifiedBlue">
              {state.reviewed && !state.linked ? <Accessibility aria-hidden size={20}/> : <BadgeCheck aria-hidden size={20}/>} 
              {state.linked
                ? t(
                    "Aadhaar availability verified via DigiLocker",
                    "डिजिलॉकर से ई-आधार उपलब्धता सत्यापित",
                  )
                : t("PwD credential reviewed", "दिव्यांगता प्रमाण की जाँच हुई")}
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
      {state?.reviewed && state.visible && typeof state.pwdVisible === "boolean" && (
        <div className="pwdBadgeControls">
          <p><Accessibility size={20} aria-hidden="true"/> <strong>{t("Optional Divyangjan badge", "वैकल्पिक दिव्यांगजन बैज")}</strong></p>
          <p>{t("This badge discloses that your disability credential was reviewed. It is not a government certificate or entitlement. Your disability type and documents remain private.", "यह बैज बताता है कि आपके दिव्यांगता प्रमाण की जाँच हुई। यह सरकारी प्रमाणपत्र या लाभ की पात्रता नहीं है।")}</p>
          {!state.pwdVisible && <label><input type="checkbox" checked={sharePwd} onChange={e=>setSharePwd(e.target.checked)}/> {t("I choose to display the Divyangjan badge on my public community questions and replies.", "मैं समुदाय के सवालों और जवाबों पर दिव्यांगजन बैज दिखाना चाहता हूँ।")}</label>}
          <button type="button" className="secondary" disabled={busy || (!state.pwdVisible && !sharePwd)} onClick={()=>run("trustSharePwd")}>{state.pwdVisible?t("Hide Divyangjan badge", "दिव्यांगजन बैज छिपाएँ"):t("Show Divyangjan badge", "दिव्यांगजन बैज दिखाएँ")}</button>
        </div>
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
      <div className="actions profile-trust-actions">
        <Link className="secondary" to="/account">{t("Manage in-person review", "प्रत्यक्ष जाँच")}</Link>
        <button className="secondary" type="button" disabled={busy} onClick={() => run()}>
          {t("Refresh verification", "सत्यापन फिर जाँचें")}
        </button>
      </div>
    </section>
  );
}

export function ProfilePhoto() {
  const [photo, set] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const owner = useRef("");
  const alive = useRef(true);
  async function refresh() {
    lock(true);
    fail("");
    try {
      const id = (await session()).tokens?.accessToken.payload.sub;
      if (typeof id !== "string") throw Error();
      owner.current = id;
      const data = await platformCall("profilePhotoGet", undefined, {}, id);
      if (alive.current) {
        set(data.photo || "");
        setReady(true);
      }
    } catch {
      if (alive.current) fail("Profile photo unavailable. Try again.");
    } finally {
      if (alive.current) lock(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    if (connected) void refresh();
    return () => {
      alive.current = false;
    };
  }, []);
  if (!connected) return null;
  async function save(file: File | undefined) {
    if (!file || !owner.current || busy) return;
    const expected = owner.current;
    lock(true);
    fail("");
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10000000)
        throw Error();
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 96, 96);
      const side = Math.min(bitmap.width, bitmap.height);
      ctx.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        96,
        96,
      );
      bitmap.close();
      let image = "";
      for (const quality of [0.8, 0.6, 0.4, 0.2]) {
        image = canvas.toDataURL("image/jpeg", quality);
        if (image.length <= 10000) break;
      }
      if (!alive.current || image.length > 10000) throw Error();
      await platformCall(
        "profilePhotoSave",
        undefined,
        { photo: image },
        expected,
      );
      if (alive.current) set(image);
    } catch {
      if (alive.current)
        fail(
          "Could not save photo. Choose a smaller JPEG, PNG or WebP and try again.",
        );
    } finally {
      if (alive.current) lock(false);
    }
  }
  async function remove() {
    lock(true);
    fail("");
    try {
      await platformCall("profilePhotoRemove", undefined, {}, owner.current);
      if (alive.current) set("");
    } catch {
      if (alive.current) fail("Could not remove photo. Try again.");
    } finally {
      if (alive.current) lock(false);
    }
  }
  return (
    <section className="identityBox profile-photo" aria-label="Profile photo">
      <div className="profile-card-heading">
        <span className="profile-icon" aria-hidden><Camera size={23} /></span>
        <h2>Profile photo</h2>
      </div>
      <div className="profile-avatar">
        {photo ? (
          <img src={photo} alt="Your profile photo" width={96} height={96} />
        ) : <UserRound size={50} aria-hidden />}
      </div>
      <p>
        Optional. Your photo is saved to your account, not published in
        community posts.
      </p>
      {ready ? (
        <>
          <label className="profile-upload">
            Choose profile photo{" "}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                void save(file);
              }}
            />
          </label>
          {photo && (
            <button disabled={busy} type="button" onClick={remove}>
              Remove photo
            </button>
          )}
        </>
      ) : (
        <button disabled={busy} type="button" onClick={refresh}>
          Retry photo
        </button>
      )}
      <p role="status">{busy ? "Updating photo…" : ready && photo ? "Profile photo saved." : ready ? "No photo added." : ""}</p>
      <p role="alert">{error}</p>
    </section>
  );
}



