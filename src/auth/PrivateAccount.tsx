import { FeedbackInbox } from "../Feedback";
import {
  clearPracticeSession,
  deletePracticeAccount,
} from "../explore/Progress";
import { Verification } from "./Verification";
import { useCopy } from "../copy";
import { disconnect, connected, platformCall } from "../platform";
import { useLang } from "../language";
import Horizon from "../Horizon";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import * as auth from "./client";
import { ProviderLogin } from "./ProviderLogin";
import { fields, reading, readProfile } from "./profile";
import "./auth.css";

const labels = {
  login: "Sign in",
  register: "Create account",
  verify: "Verify email",
  forgot: "Send reset code",
  reset: "Reset password",
};
type Step = keyof typeof labels;

export default function PrivateAccount({ staff }: { staff: boolean }) {
  const copy = useCopy();

  const { t } = useLang();

  const [step, setStep] = useState<Step>(() =>
    !staff && new URLSearchParams(location.search).get("mode") === "register"
      ? "register"
      : "login",
  );
  const [visible, reveal] = useState(false);
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<auth.User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [busy, setBusy] = useState(auth.enabled);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const change = (next: Step, message = "") => {
    setNotice(message);
    setError("");
    reveal(false);
    setStep(next);
    heading.current?.focus();
  };
  async function restore() {
    const account = await auth.current();
    if (auth.redirectFailed() && !account)
      setError(
        t(
          "Provider sign-in was cancelled or could not finish. Try again or sign in with email.",
          "लॉग इन रद्द हुआ या पूरा नहीं हो सका। फिर कोशिश करें या ईमेल से लॉग इन करें।",
        ),
      );
    setUser(account);
    setRole(staff && account ? await auth.staffAccess() : null);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (
        name === "UserUnAuthenticatedException" ||
        (user && name === "NotAuthorizedException")
      ) {
        setUser(null);
        setRole(null);
        setRemoving(false);
        change("login", "Session expired. Please sign in again.");
      } else if (
        name === "CodeMismatchException" ||
        name === "ExpiredCodeException"
      )
        setError("Check your code or request a new one.");
      else if (
        name === "LimitExceededException" ||
        name === "TooManyRequestsException"
      )
        setError("Please wait before trying again.");
      else if (name === "InvalidPasswordException")
        setError(
          "Use at least 12 characters with an uppercase letter, a lowercase letter, a number and a symbol such as ! or @.",
        );
      else if (name === "CodeDeliveryFailureException")
        setError(
          "We could not send the email code. Check your address and request another code later.",
        );
      else if (name === "NetworkError")
        setError(
          "Could not reach the account service. Check your connection and try again.",
        );
      else
        setError(
          "Could not complete this step. Check your details and connection, then try again.",
        );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!auth.enabled) return;
    void run(restore);
    // Hide private details on a page restored from browser history.
    const resume = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, []);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const code = String(data.get("code") || "").trim();
    const password = String(data.get("password") || "");
    const address = email.trim();
    if (!user && newPassword && /^[a-zA-Z0-9]+$/.test(password)) {
      setNotice("");
      setError("Add a symbol such as ! or @ to your password.");
      form.querySelector<HTMLInputElement>('input[name="password"]')?.focus();
      return;
    }
    void run(async () => {
      if (user) {
        if (removing) {
          if (data.get("confirm") !== "DELETE")
            return setError("Type DELETE to confirm.");
          if (connected) await deletePracticeAccount();
          await disconnect().catch(() => {});
          if (connected) {
            await platformCall("feedbackClear");
            await platformCall("trustRemove");
            await platformCall("identityRemove");
          }
          await auth.deleteUser();
          setUser(null);
          setRole(null);
          setEmail("");
          setRemoving(false);
          return change(
            "login",
            "Your account was deleted. Local demo data stays in this browser.",
          );
        }
        const profile = readProfile(
          JSON.stringify({
            ...Object.fromEntries(data),
            reminders: data.has("reminders"),
            autoRead: data.has("autoRead"),
          }),
        );
        if (!profile || JSON.stringify(profile).length > 1800)
          return setError("Enter a display name and keep your entries short.");
        await auth.save(profile);
        setUser({ ...user, profile });
        setNotice("Private profile saved.");
      } else if (step === "register") {
        const result = await auth.register(address, password);
        change(
          result.isSignUpComplete ? "login" : "verify",
          "Check your email for a verification code.",
        );
      } else if (step === "verify") {
        await auth.verify(address, code);
        change("login", "Email verified. Sign in to continue.");
      } else if (step === "forgot") {
        await auth.requestReset(address);
        change(
          "reset",
          "If your account is eligible, check your email for a reset code.",
        );
      } else if (step === "reset") {
        await auth.reset(address, code, password);
        change("login", "Password updated. Sign in again.");
      } else {
        if (!(await auth.login(address, password)))
          return change("verify", "Verify your email before signing in.");
        form.reset();
        await restore();
        heading.current?.focus();
      }
    });
  }
  const editing = user && !staff && !removing;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (notice || error) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [notice, error]);
  const newPassword = step === "register" || step === "reset";
  const codeNeeded = step === "verify" || step === "reset";
  return (
    <section
      className={
        user ? "private-account member-editor" : "private-account entry-layout"
      }
    >
      {!user && (
        <div className="entry-art">
          <div className="eyebrow">
            <span />
            Abiliti360
          </div>
          <h2>
            {t("A little help.", "थोड़ी सी मदद।")}
            <br />
            <em>{t("More possibilities.", "कई संभावनाएँ।")}</em>
          </h2>
          <p>
            {t(
              "Join a discussion, find a volunteer or plan everyday tasks with someone you trust.",
              "चर्चा में शामिल हों, स्वयंसेवक खोजें या अपनों के साथ रोज़ के काम बाँटें।",
            )}
          </p>
          <Horizon />
        </div>
      )}
      <div className="entry-form">
        <div className="entry-label">
          <ShieldCheck size={18} />
          {staff
            ? t("Staff access", "कर्मचारी लॉग इन")
            : t("Private account", "निजी खाता")}
        </div>
        <h1 ref={heading} tabIndex={-1}>
          {staff
            ? t("Staff access", "कर्मचारी लॉग इन")
            : user
              ? t("Your account", "आपका खाता")
              : !auth.enabled
                ? t("Private account", "निजी खाता")
                : step === "login"
                  ? t("Welcome back", "आपका स्वागत है")
                  : t(
                      labels[step],
                      {
                        login: "लॉग इन",
                        register: "खाता बनाएँ",
                        verify: "ईमेल सत्यापित करें",
                        forgot: "रीसेट कोड भेजें",
                        reset: "पासवर्ड बदलें",
                      }[step],
                    )}
        </h1>
        {user && (
          <div className="actions">
            <Link className="secondary" to="/dashboard">
              {t("Go to dashboard", "डैशबोर्ड खोलें")} <ArrowRight size={17} />
            </Link>
            <Link className="primary" to="/community">
              {t("Open community", "समुदाय खोलें")}
            </Link>
          </div>
        )}
        {!auth.enabled ? (
          <div className="account-panel">
            <h2>{copy("Accounts are not connected yet")}</h2>
            <p>
              {copy("This preview has no sign-in service. Your")}{" "}
              <Link to="/profile">{copy("demo profile")}</Link>{" "}
              {copy("stays in this browser. No credentials are needed.")}
            </p>
          </div>
        ) : (
          <>
            {!editing && (
              <>
                <p role="status">
                  {busy ? t("Please wait…", "कृपया प्रतीक्षा करें…") : copy(notice)}
                </p>
                <p role="alert">{copy(error)}</p>
              </>
            )}
            {!user && busy && !email ? null : (
              <form
                className="account-panel"
                onSubmit={submit}
                onChange={() => {
                  if (editing) {
                    setNotice("");
                    setError("");
                  }
                }}
                key={user ? String(removing) : step}
              >
                <fieldset disabled={busy}>
                  {!user ? (
                    <>
                      {!staff && (step === "login" || step === "register") && (
                        <ProviderLogin />
                      )}
                      {step === "login" && (
                        <p>
                          {t(
                            "Sign in to view your profile and join the conversation.",
                            "अपनी प्रोफ़ाइल देखने और चर्चा में शामिल होने के लिए लॉग इन करें।",
                          )}
                        </p>
                      )}
                      <label>
                        {t("Email", "ईमेल")}
                        <input
                          placeholder="you@example.com"
                          autoComplete="username"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          maxLength={254}
                        />
                      </label>
                      {codeNeeded && (
                        <label>
                          {t("Email code", "ईमेल पर मिला कोड")}
                          <input
                            name="code"
                            autoComplete="one-time-code"
                            inputMode="numeric"
                            required
                            pattern="[0-9]{6}"
                          />
                        </label>
                      )}
                      {(newPassword || step === "login") && (
                        <div className="password-field">
                          <label htmlFor="account-password">
                            {newPassword
                              ? t("New password", "नया पासवर्ड")
                              : t("Password", "पासवर्ड")}
                          </label>
                          <div>
                            <input
                              id="account-password"
                              type={visible ? "text" : "password"}
                              name="password"
                              required
                              autoComplete={
                                newPassword
                                  ? "new-password"
                                  : "current-password"
                              }
                              minLength={newPassword ? 12 : 1}
                              maxLength={256}
                              aria-describedby={
                                newPassword ? "policy" : undefined
                              }
                            />
                            <button
                              type="button"
                              aria-label={
                                visible
                                  ? t("Hide password", "पासवर्ड छिपाएँ")
                                  : t("Show password", "पासवर्ड दिखाएँ")
                              }
                              onClick={() => reveal(!visible)}
                            >
                              {visible ? (
                                <EyeOff size={20} />
                              ) : (
                                <Eye size={20} />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                      {newPassword && (
                        <p id="policy">
                          {t(
                            "Use at least 12 characters with upper and lower case letters, a number and a symbol such as ! or @.",
                            "कम से कम 12 अक्षर रखें। अंग्रेज़ी के बड़े और छोटे अक्षर, एक अंक और ! या @ जैसे चिह्न का उपयोग करें।",
                          )}
                        </p>
                      )}
                      {step === "register" && (
                        <label>
                          <input required type="checkbox" />{" "}
                          {t(
                            "I agree to store my email and private profile in Amazon Cognito in the United States. I can delete my account here.",
                            "मैं अपना ईमेल और निजी प्रोफ़ाइल अमेरिका में Amazon Cognito में रखने को सहमत हूँ। मैं यहाँ अपना खाता हटा सकता हूँ।",
                          )}
                        </label>
                      )}
                      <button className="primary">
                        {t(
                          labels[step],
                          {
                            login: "लॉग इन",
                            register: "खाता बनाएँ",
                            verify: "ईमेल सत्यापित करें",
                            forgot: "रीसेट कोड भेजें",
                            reset: "पासवर्ड बदलें",
                          }[step],
                        )}
                      </button>
                      <div className="actions">
                        {step === "login" ? (
                          <>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("register")}
                            >
                              {t("Create account", "खाता बनाएँ")}
                            </button>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("verify")}
                            >
                              {t("Verify email", "ईमेल सत्यापित करें")}
                            </button>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("forgot")}
                            >
                              {t("Forgot password?", "पासवर्ड भूल गए?")}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => change("login")}
                          >
                            {t("Back to sign in", "लॉग इन पर लौटें")}
                          </button>
                        )}
                        {codeNeeded && (
                          <button
                            type="button"
                            className="secondary"
                            onClick={(event) => {
                              if (
                                !event.currentTarget.form
                                  ?.querySelector<HTMLInputElement>(
                                    "input[type=email]",
                                  )
                                  ?.reportValidity()
                              )
                                return;
                              void run(async () => {
                                if (step === "verify")
                                  await auth.resend(email.trim());
                                else await auth.requestReset(email.trim());
                                setNotice("Check your email for a new code.");
                              });
                            }}
                          >
                            {copy("Send another code")}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p>
                        {copy("Signed in as")} {user.email}
                      </p>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() =>
                          void run(async () => {
                            await disconnect().catch(() => {});
                            await auth.signOut();
                            clearPracticeSession();
                            setUser(null);
                            setRole(null);
                            setRemoving(false);
                            setEmail("");
                            change("login", "Signed out.");
                          })
                        }
                      >
                        {t("Sign out", "लॉग आउट")}
                      </button>
                      {staff ? (
                        <>
                          {!busy && !error && (
                            <h2>
                              {role
                                ? role + " access confirmed"
                                : copy("Staff access denied")}
                            </h2>
                          )}
                          {role && <Verification staff />}
                          {role && connected && <FeedbackInbox />}
                          <Link to="/account">{copy("Return to account")}</Link>
                        </>
                      ) : removing ? (
                        <>
                          <h2>{copy("Delete account permanently")}</h2>
                          <p>
                            {copy(
                              "This removes your sign-in and private profile. Close your organization in the Organization Portal first. End sharing in Caregiver Support before deletion. Volunteer profiles, assistance history, equipment records, organization listings, event listings, venue reports and community submissions stay separate. Remove events and reports under My submissions before deletion. Pause volunteering and listings, close assistance requests and finish any active rentals first. Remove any unwanted submissions in Community → My activity before deleting your account. Local demo data stays in this browser.",
                            )}
                          </p>
                          <label>
                            {copy("Type DELETE to confirm")}
                            <input
                              name="confirm"
                              required
                              pattern="DELETE"
                              autoComplete="off"
                            />
                          </label>
                          <button className="primary">
                            {copy("Permanently delete account")}
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setRemoving(false);
                              setError("");
                            }}
                          >
                            {copy("Cancel")}
                          </button>
                        </>
                      ) : (
                        <>
                          <h2>
                            {user.profile
                              ? copy("Edit private profile")
                              : copy("Set up your private profile")}
                          </h2>
                          <p>
                            {copy("Community member")}
                            {user.groups.length
                              ? " · " + user.groups.join(" · ")
                              : ""}
                          </p>
                          <p>
                            {copy(
                              "Only a display name is required. Use an alias. Leave out addresses, medical information and identity documents.",
                            )}
                          </p>
                          {(Object.keys(fields) as (keyof typeof fields)[]).map(
                            (key) => (
                              <label key={key}>
                                {copy(fields[key])}
                                <input
                                  name={key}
                                  required={key === "nickname"}
                                  maxLength={60}
                                  defaultValue={user.profile?.[key] || ""}
                                />
                              </label>
                            ),
                          )}
                          <label>
                            {copy("Preferred reading mode")}
                            <select
                              name="reading"
                              defaultValue={user.profile?.reading}
                            >
                              {reading.map((value) => (
                                <option key={value} value={value}>
                                  {copy(value)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <p>
                            {copy(
                              "This saves a preference. Change this device’s appearance under",
                            )}{" "}
                            <Link to="/settings">
                              {copy("Accessibility settings")}
                            </Link>
                            .
                          </p>
                          <label>
                            <input
                              type="checkbox"
                              name="reminders"
                              defaultChecked={user.profile?.reminders}
                            />{" "}
                            {copy(
                              "Allow future opportunity reminders. No messages are sent today.",
                            )}
                          </label>
                          <fieldset className="identityBox">
                            <legend>
                              {t("Voice assistant", "आवाज़ सहायक")}
                            </legend>
                            <label>
                              {t("Speech language", "आवाज़ की भाषा")}
                              <select
                                name="voiceLanguage"
                                defaultValue={
                                  user.profile?.voiceLanguage || "auto"
                                }
                              >
                                <option value="auto">
                                  {t("Follow interface", "इंटरफ़ेस के अनुसार")}
                                </option>
                                <option value="hi">हिन्दी</option>
                                <option value="en">English</option>
                              </select>
                            </label>
                            <label>
                              {t("Reading speed", "पढ़ने की गति")}
                              <select
                                name="voiceRate"
                                defaultValue={
                                  user.profile?.voiceRate || "normal"
                                }
                              >
                                <option value="slow">
                                  {t("Slow", "धीमी")}
                                </option>
                                <option value="normal">
                                  {t("Normal", "सामान्य")}
                                </option>
                                <option value="fast">{t("Fast", "तेज़")}</option>
                              </select>
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                name="autoRead"
                                defaultChecked={user.profile?.autoRead}
                              />{" "}
                              {t(
                                "Read typed search results aloud too",
                                "टाइप की हुई खोज के जवाब भी सुनाएँ",
                              )}
                            </label>
                            <Link to="/ai">
                              {t("Open voice assistant", "आवाज़ सहायक खोलें")}
                            </Link>
                          </fieldset>
                          <button className="primary">
                            {copy("Save private profile")}
                          </button>
                          <div ref={feedback}>
                            <div role="status">
                              {busy
                                ? t("Please wait…", "कृपया प्रतीक्षा करें…")
                                : copy(notice)}
                            </div>
                            <div role="alert">{copy(error)}</div>
                          </div>
                          <Verification />
                          <Link to="/dashboard">
                            {copy("View my dashboard")}
                          </Link>
                          <div className="actions">
                            <Link to="/assistance">
                              {copy("Request assistance")}
                            </Link>
                            <Link to="/volunteers">
                              {copy("Volunteer network")}
                            </Link>
                          </div>
                          <div className="actions">
                            <Link to="/staff">
                              {copy("Check staff access")}
                            </Link>
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => {
                                setRemoving(true);
                                setNotice("");
                                heading.current?.focus();
                              }}
                            >
                              {copy("Delete account")}
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </fieldset>
              </form>
            )}
            {error && (
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => void run(restore)}
              >
                {copy("Check session again")}
              </button>
            )}
          </>
        )}
        {!user && (
          <div className="guest-exit">
            <Link to="/dashboard">
              {t("Explore without signing in", "बिना लॉग इन देखिए")}{" "}
              <ArrowRight size={17} />
            </Link>
            <p>
              {t(
                "On a shared device? Sign out when you finish.",
                "साझा डिवाइस पर काम पूरा होने के बाद लॉग आउट करें।",
              )}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
