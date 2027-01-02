import { chat, memberChatReady } from "../chat/api";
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
import { Link, useNavigate } from "react-router-dom";
import * as auth from "./client";
import { ProviderLogin } from "./ProviderLogin";
import { safeContinue, takeProviderContinue } from "./continueTo";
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
  const navigate = useNavigate();
  const pendingHome = useRef(false);
  const [continueTo] = useState(() => staff ? "/" : safeContinue(new URLSearchParams(location.search).get("next")));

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
  const [sessionUnavailable, setSessionUnavailable] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const [confirmation, confirm] = useState("");
  const deleteTitle = useRef<HTMLHeadingElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const deleting = useRef(false);
  const [cleanupVersion, resetReview] = useState(0);
  useEffect(() => {
    if (removing) deleteTitle.current?.focus();
  }, [removing]);
  function cancelDeletion() {
    if (deleting.current) return;
    setRemoving(false);
    confirm("");
    setError("");
    requestAnimationFrame(() => deleteButton.current?.focus());
  }
  const heading = useRef<HTMLHeadingElement>(null);
  const change = (next: Step, message = "") => {
    setNotice(message);
    setError("");
    reveal(false);
    setStep(next);
    heading.current?.focus();
  };
  async function restore() {
    // Do not retain a previous staff grant while checking a new session or role.
    setRole(null);
    let account: auth.User | null;
    try {
      account = await auth.current();
    } catch (error) {
      setSessionUnavailable(true);
      setUser(null);
      setRole(null);
      throw error;
    }
    setSessionUnavailable(false);
    if (auth.redirectFailed() && !account)
      setError(
        t(
          "Provider sign-in was cancelled or could not finish. Try again or sign in with email.",
          "लॉग इन रद्द हुआ या पूरा नहीं हो सका। फिर कोशिश करें या ईमेल से लॉग इन करें।",
        ),
      );
    setUser(account);
    setRole(staff && account ? await auth.staffAccess() : null);
    const providerReturn = auth.consumeProviderReturn();
    const providerTarget = providerReturn ? takeProviderContinue() : "/";
    if (!staff && account && (pendingHome.current || providerReturn || continueTo !== "/")) {
      pendingHome.current = false;
      navigate(continueTo !== "/" ? continueTo : providerTarget, { replace: true });
    }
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
        setSessionUnavailable(false);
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
      else if (name === "NotAuthorizedException" && step === "login")
        setError(
          t(
            "Check your email and Abiliti360 password. If you joined with Google, use Continue with Google.",
            "ईमेल और Abiliti360 पासवर्ड जाँचें। अगर Google से जुड़े थे तो Google से लॉग इन करें।",
          ),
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
    if (busy || deleting.current) return;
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
          if (form.id !== "remove-member" || confirmation.trim() !== "DELETE")
            return;
          deleting.current = true;
          try {
            const results = await Promise.allSettled([
              disconnect().catch(() => {}),
              ...(memberChatReady ? [chat.erase(user.email)] : []),
              ...(connected
                ? [
                    deletePracticeAccount(),
                    platformCall("feedbackClear"),
                    platformCall("trustRemove"),
                    platformCall("identityRemove"),
                    platformCall("profilePhotoRemove"),
                  ]
                : []),
            ]);
            if (results.some((r) => r.status === "rejected")) {
              resetReview((v) => v + 1);
              return setError(
                t(
                  "Deletion stopped before removing your sign-in. Some records may already be cleared. Check your connection and retry.",
                  "लॉग इन हटाने से पहले प्रक्रिया रुक गई। कुछ रिकॉर्ड हट चुके हो सकते हैं। कनेक्शन जाँचकर फिर कोशिश करें।",
                ),
              );
            }
            try {
              await auth.deleteUser();
            } catch (err) {
              resetReview((v) => v + 1);
              if (
                err instanceof Error &&
                [
                  "UserUnAuthenticatedException",
                  "NotAuthorizedException",
                ].includes(err.name)
              )
                throw err;
              return setError(
                t(
                  "Records cleared. We could not confirm account deletion. Check your sign-in before retrying.",
                  "रिकॉर्ड हट गए। खाता हटने की पुष्टि नहीं हुई। दोबारा कोशिश से पहले लॉग इन जाँचें।",
                ),
              );
            }
          } finally {
            deleting.current = false;
            confirm("");
          }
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
        setNotice("Profile saved.");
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
        pendingHome.current = true;
        await restore();
        heading.current?.focus();
      }
    });
  }
  const editing = user && !staff && !removing;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!removing && (notice || error))
      feedback.current?.scrollIntoView({ block: "nearest" });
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
          {staff ? t("Staff access", "कर्मचारी लॉग इन") : t("Account", "खाता")}
        </div>
        <h1 ref={heading} tabIndex={-1}>
          {staff
            ? t("Staff access", "कर्मचारी लॉग इन")
            : user
              ? t("Your account", "आपका खाता")
              : !auth.enabled
                ? t("Account", "खाता")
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
        {user && !removing && (
          <div className="actions">
            {!staff && connected && (
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  document.getElementById("member-details")?.focus()
                }
              >
                {t("Skip to account settings", "खाता सेटिंग पर जाएँ")}
              </button>
            )}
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
            {user && !staff && connected && (
              <div hidden={removing} className="member-check">
                <h2>{t("Divyangjan verification", "दिव्यांगजन सत्यापन")}</h2>
                <p>
                  {t(
                    "You’re signed in. Verification is optional. You can explore equipment and guides now.",
                    "आप लॉग इन हैं। सत्यापन वैकल्पिक है। आप अभी उपकरण और गाइड देख सकते हैं।",
                  )}
                </p>
                <Verification key={cleanupVersion} />
                <Link to="/profile">
                  {t(
                    "Manage profile verification and badge visibility",
                    "प्रोफ़ाइल सत्यापन और बैज देखें",
                  )}
                </Link>
              </div>
            )}
            {user && removing && (
              <form
                id="remove-member"
                className="account-panel removal"
                onSubmit={submit}
                onKeyDown={(e) => {
                  if (e.key === "Escape") cancelDeletion();
                }}
              >
                <h2 ref={deleteTitle} tabIndex={-1}>
                  {copy("Delete account permanently")}
                </h2>
                <p>
                  {copy("Signed in as")} <strong>{user.email}</strong>
                </p>
                <p>
                  {t(
                    "This cannot be undone. Your Google account will remain active.",
                    "इसे वापस नहीं लिया जा सकता। आपका Google खाता सुरक्षित रहेगा।",
                  )}
                </p>
                <p>
                  {t(
                    "Deleting your sign-in and private profile also clears synced practice, feedback and verification. Local demo data and the separate records below remain.",
                    "लॉग इन और निजी प्रोफ़ाइल हटाने पर सिंक किया अभ्यास, प्रतिक्रिया और सत्यापन भी हटेंगे। इस डिवाइस का डेमो डेटा और नीचे दिए अलग रिकॉर्ड रहेंगे।",
                  )}
                </p>
                {memberChatReady && <p>Private conversation histories and requests will be cleared. Pseudonymous safety reports remain for up to 30 days, block references for up to one year.</p>}
                <h3>{t("Before you delete", "हटाने से पहले")}</h3>
                <ol className="review-steps">
                  <li>
                    {t(
                      "Finish rentals, pause equipment listings and volunteering, and close assistance requests. Equipment records, volunteer profiles and request history stay separate.",
                      "किराये पूरे करें, उपकरण लिस्टिंग और स्वयंसेवा रोकें और सहायता अनुरोध बंद करें। उपकरण रिकॉर्ड, स्वयंसेवक प्रोफ़ाइल और सहायता इतिहास अलग रहते हैं।",
                    )}
                  </li>
                  <li>
                    {t(
                      "End sharing in Caregiver Support. Close your organization in the Organization Portal and review its listings.",
                      "देखभालकर्ता सहायता में शेयरिंग बंद करें। संगठन पोर्टल में अपनी लिस्टिंग जाँचें और संगठन बंद करें।",
                    )}
                  </li>
                  <li>
                    {t(
                      "Remove unwanted events and venue reports in My submissions and posts or replies in Community → My posts & replies.",
                      "मेरे सबमिशन से अनचाहे कार्यक्रम और स्थल रिपोर्ट हटाएँ। समुदाय → मेरी पोस्ट और जवाब से पोस्ट और जवाब हटाएँ।",
                    )}
                  </li>
                </ol>
                <fieldset disabled={busy}>
                  <label>
                    {copy("Type DELETE to confirm")}
                    <input
                      name="confirm"
                      required
                      value={confirmation}
                      onChange={(e) => confirm(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </label>
                  <div className="actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={cancelDeletion}
                    >
                      {copy("Cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={confirmation.trim() !== "DELETE"}
                      className="primary"
                    >
                      {copy("Permanently delete account")}
                    </button>
                  </div>
                </fieldset>
                <div role="status">
                  {busy &&
                    t(
                      "Deleting account… Please keep this page open.",
                      "खाता हट रहा है… कृपया पेज खुला रखें।",
                    )}
                </div>
                <div role="alert">{copy(error)}</div>
              </form>
            )}
            {!editing && !removing && (
              <>
                <p role="status">
                  {busy ? t("Please wait…", "कृपया प्रतीक्षा करें…") : copy(notice)}
                </p>
                <p role="alert">{copy(error)}</p>
              </>
            )}
            {sessionUnavailable ? (
              <p role="status">
                {t(
                  "Your session could not be checked. Retry when your connection is stable; you do not need to sign in again unless your session has expired.",
                  "सत्र की जाँच नहीं हो सकी। इंटरनेट ठीक होने पर फिर कोशिश करें।",
                )}
              </p>
            ) : !user && busy && !email ? null : (
              <div hidden={removing} className="account-body">
                <form
                  className="account-panel"
                  onSubmit={submit}
                  onChange={() => {
                    if (editing) {
                      setNotice("");
                      setError("");
                    }
                  }}
                  key={user ? user.email : step}
                >
                  <fieldset disabled={busy}>
                    {!user ? (
                      <>
                        {!staff &&
                          (step === "login" || step === "register") && (
                            <ProviderLogin continueTo={continueTo} />
                          )}
                        {continueTo !== "/" && <p className="entry-resume">{continueTo === "/organizations" ? t("After sign-in, you’ll return to the organization portal.", "लॉग इन के बाद आप संस्था पोर्टल पर लौटेंगे।") : continueTo.startsWith("/equipment") ? t("After sign-in, you’ll return to equipment.", "लॉग इन के बाद आप उपकरण पेज पर लौटेंगे।") : t("Sign in to continue where you left off. Your selected support request will open next.", "जहाँ आपने छोड़ा था, वहीं से जारी रखने के लिए लॉग इन करें।")}</p>}
                        {step === "login" && (
                          <p>
                            {staff
                              ? t("Sign in with an existing staff account. Staff access is assigned separately; creating an account never grants moderation.", "मौजूदा स्टाफ़ खाते से लॉग इन करें। स्टाफ़ अनुमति अलग से मिलती है; नया खाता बनाने से मॉडरेशन अनुमति नहीं मिलती।")
                              : t("Sign in to view your profile and join the conversation.", "अपनी प्रोफ़ाइल देखने और चर्चा में शामिल होने के लिए लॉग इन करें।")}
                            {staff && (
                              <>{" "}<Link to="/account">{t("Use your original Google or email sign-in", "मूल Google या ईमेल लॉग इन का उपयोग करें")}</Link></>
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
                              {!staff && (<button
                                className="secondary"
                                type="button"
                                onClick={() => change("register")}
                              >
                                {t("Create account", "खाता बनाएँ")}
                              </button>
                              )}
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
                        <p id="member-details" tabIndex={-1}>
                          {copy("Signed in as")} {user.email}{" "}
                          <span className="trustMark">
                            <ShieldCheck size={17} aria-hidden />
                            {t("Email verified", "ईमेल सत्यापित")}
                          </span>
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
                            <button type="button" className="secondary" disabled={busy} onClick={() => void run(restore)}>
                              {t("Refresh staff access", "स्टाफ़ अनुमति फिर जाँचें")}
                            </button>
                            {role && !busy && !error && (
                              <>
                                <Link to="/admin">{t("Open moderation dashboard", "समीक्षा डैशबोर्ड खोलें")}</Link>
                                <Verification staff />
                                {connected && <FeedbackInbox />}
                              </>
                            )}
                            <Link to="/account">
                              {copy("Return to account")}
                            </Link>
                          </>
                        ) : (
                          <>
                            <h2>
                              {user.profile
                                ? copy("Edit profile")
                                : copy("Set up your profile")}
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
                            {(
                              Object.keys(fields) as (keyof typeof fields)[]
                            ).map((key) => (
                              <label key={key}>
                                {copy(fields[key])}
                                <input
                                  name={key}
                                  required={key === "nickname"}
                                  maxLength={60}
                                  defaultValue={user.profile?.[key] || ""}
                                />
                              </label>
                            ))}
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
                                  <option value="fast">
                                    {t("Fast", "तेज़")}
                                  </option>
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
                              {copy("Save profile")}
                            </button>
                            <div ref={feedback}>
                              <div role="status">
                                {busy
                                  ? t("Please wait…", "कृपया प्रतीक्षा करें…")
                                  : copy(notice)}
                              </div>
                              <div role="alert">{editing && copy(error)}</div>
                            </div>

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
                                ref={deleteButton}
                                type="button"
                                className="secondary"
                                onClick={() => {
                                  confirm("");
                                  setError("");
                                  setRemoving(true);
                                  setNotice("");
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
              </div>
            )}
            {(error || sessionUnavailable) && !removing && (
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



