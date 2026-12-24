import { useEffect, useState } from "react";
import { Landmark } from "lucide-react";
import { useLang } from "../language";
import { available, providers, providerLogin, type Provider } from "./client";

export function ProviderLogin() {
  const { t } = useLang();
  const [selected, choose] = useState<Provider>(),
    [busy, lock] = useState(false),
    [error, fail] = useState(false);
  const active = providers.filter(available);
  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) lock(false);
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  if (!active.length)
    return (
      <p className="providerConsent">
        {t(
          "Google sign-in is unavailable. Use your Abiliti360 password with your email address, or create an account. Never enter your Google password here.",
          "Google से लॉग इन अभी उपलब्ध नहीं है। अपने ईमेल और Abiliti360 के पासवर्ड का उपयोग करें या नया खाता बनाएँ। यहाँ Google का पासवर्ड न डालें।",
        )}
      </p>
    );
  async function start(name: Provider) {
    if (!available(name) || busy) return;
    lock(true);
    fail(false);
    try {
      await providerLogin(name);
    } catch {
      fail(true);
      lock(false);
    }
  }
  return (
    <div className="loginProviders">
      {active.map((name) => (
        <button
          key={name}
          type="button"
          className="secondary"
          disabled={busy}
          aria-pressed={selected === name}
          onClick={() => {
            choose(name);
            fail(false);
          }}
        >
          {name === "Google" ? (
            <span aria-hidden="true" className="googleInitial">
              G
            </span>
          ) : (
            <Landmark size={19} aria-hidden />
          )}
          {t("Continue with " + name, name + " से लॉग इन करें")}
        </button>
      ))}
      {selected && (
        <div className="providerConsent">
          <p>
            {t(
              "By continuing, you agree to store your verified email and private profile in Amazon Cognito in the United States. A new sign-in method may create a separate account. Use your original method to keep your saved records.",
              "आगे बढ़कर आप अपना सत्यापित ईमेल और निजी प्रोफ़ाइल अमेरिका में Amazon Cognito पर रखने की सहमति देते हैं। नए तरीके से अलग खाता बन सकता है। अपने पुराने रिकॉर्ड के लिए पहले वाला तरीका चुनें।",
            )}
          </p>
          {selected === "DigiLocker" && (
            <p>
              {t(
                "Signing in does not verify a disability or grant a badge.",
                "लॉग इन से दिव्यांगता की पुष्टि या बैज नहीं मिलता।",
              )}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => start(selected)}
            >
              {busy
                ? t("Connecting…", "कनेक्ट हो रहा है…")
                : t(
                    "Agree and continue to " + selected,
                    "सहमत हूँ, " + selected + " खोलें",
                  )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                choose(undefined);
                fail(false);
              }}
            >
              {t("Cancel", "रद्द करें")}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert">
          {t(
            "Sign-in could not start. Try again or use email.",
            "लॉग इन शुरू नहीं हो सका। फिर कोशिश करें या ईमेल का उपयोग करें।",
          )}
        </p>
      )}
      <div className="emailRule">
        {t("Continue with email", "ईमेल से जारी रखें")}
      </div>
    </div>
  );
}
