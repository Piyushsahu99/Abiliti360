import Horizon from "../Horizon";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import * as auth from "./client";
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
            A little help.
            <br />
            <em>More possibilities.</em>
          </h2>
          <p>
            Join a discussion, find a volunteer or plan everyday tasks with
            someone you trust.
          </p>
          <Horizon />
        </div>
      )}
      <div className="entry-form">
        <div className="entry-label">
          <ShieldCheck size={18} />
          {staff ? "Staff access" : "Private account"}
        </div>
        <h1 ref={heading} tabIndex={-1}>
          {staff
            ? "Staff access"
            : user
              ? "Your account"
              : !auth.enabled
                ? "Private account"
                : step === "login"
                  ? "Welcome back"
                  : labels[step]}
        </h1>
        {user && (
          <div className="actions">
            <Link className="secondary" to="/dashboard">
              Go to dashboard <ArrowRight size={17} />
            </Link>
            <Link className="primary" to="/community">
              Open community
            </Link>
          </div>
        )}
        {!auth.enabled ? (
          <div className="account-panel">
            <h2>Accounts are not connected yet</h2>
            <p>
              This preview has no sign-in service. Your{" "}
              <Link to="/profile">demo profile</Link> stays in this browser. No
              credentials are needed.
            </p>
          </div>
        ) : (
          <>
            {!editing && (
              <>
                <p role="status">{busy ? "Please wait…" : notice}</p>
                <p role="alert">{error}</p>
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
                      {step === "login" && (
                        <p>
                          Sign in to view your profile and join the
                          conversation.
                        </p>
                      )}
                      <label>
                        Email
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
                          Email code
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
                            {newPassword ? "New password" : "Password"}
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
                                visible ? "Hide password" : "Show password"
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
                          Use at least 12 characters with upper and lower case
                          letters, a number and a symbol such as ! or @.
                        </p>
                      )}
                      {step === "register" && (
                        <label>
                          <input required type="checkbox" /> I agree to store my
                          email and private profile in Amazon Cognito in the
                          United States. I can delete my account here.
                        </label>
                      )}
                      <button className="primary">{labels[step]}</button>
                      <div className="actions">
                        {step === "login" ? (
                          <>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("register")}
                            >
                              Create account
                            </button>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("verify")}
                            >
                              Verify email
                            </button>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => change("forgot")}
                            >
                              Forgot password?
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => change("login")}
                          >
                            Back to sign in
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
                            Send another code
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p>Signed in as {user.email}</p>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() =>
                          void run(async () => {
                            await auth.signOut();
                            setUser(null);
                            setRole(null);
                            setRemoving(false);
                            setEmail("");
                            change("login", "Signed out.");
                          })
                        }
                      >
                        Sign out
                      </button>
                      {staff ? (
                        <>
                          {!busy && !error && (
                            <h2>
                              {role
                                ? role + " access confirmed"
                                : "Staff access denied"}
                            </h2>
                          )}
                          <Link to="/account">Return to account</Link>
                        </>
                      ) : removing ? (
                        <>
                          <h2>Delete account permanently</h2>
                          <p>
                            This removes your sign-in and private profile. Close
                            your organization in the Organization Portal first.
                            End sharing in Caregiver Support before deletion.
                            Volunteer profiles, assistance history, equipment
                            records, organization listings, event listings,
                            venue reports and community submissions stay
                            separate. Remove events and reports under My
                            submissions before deletion. Pause volunteering and
                            listings, close assistance requests and finish any
                            active rentals first. Remove any unwanted
                            submissions in Community → My activity before
                            deleting your account. Local demo data stays in this
                            browser.
                          </p>
                          <label>
                            Type DELETE to confirm
                            <input
                              name="confirm"
                              required
                              pattern="DELETE"
                              autoComplete="off"
                            />
                          </label>
                          <button className="primary">
                            Permanently delete account
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setRemoving(false);
                              setError("");
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <h2>
                            {user.profile
                              ? "Edit private profile"
                              : "Set up your private profile"}
                          </h2>
                          <p>
                            Community member
                            {user.groups.length
                              ? " · " + user.groups.join(" · ")
                              : ""}
                          </p>
                          <p>
                            Only a display name is required. Use an alias. Leave
                            out addresses, medical information and identity
                            documents.
                          </p>
                          {(Object.keys(fields) as (keyof typeof fields)[]).map(
                            (key) => (
                              <label key={key}>
                                {fields[key]}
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
                            Preferred reading mode
                            <select
                              name="reading"
                              defaultValue={user.profile?.reading}
                            >
                              {reading.map((value) => (
                                <option key={value}>{value}</option>
                              ))}
                            </select>
                          </label>
                          <p>
                            This saves a preference. Change this device’s
                            appearance under{" "}
                            <Link to="/settings">Accessibility settings</Link>.
                          </p>
                          <label>
                            <input
                              type="checkbox"
                              name="reminders"
                              defaultChecked={user.profile?.reminders}
                            />{" "}
                            Allow future opportunity reminders. No messages are
                            sent today.
                          </label>
                          <button className="primary">
                            Save private profile
                          </button>
                          <div ref={feedback}>
                            <div role="status">
                              {busy ? "Please wait…" : notice}
                            </div>
                            <div role="alert">{error}</div>
                          </div>
                          <Link to="/dashboard">View my dashboard</Link>
                          <div className="actions">
                            <Link to="/assistance">Request assistance</Link>
                            <Link to="/volunteers">Volunteer network</Link>
                          </div>
                          <div className="actions">
                            <Link to="/staff">Check staff access</Link>
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => {
                                setRemoving(true);
                                setNotice("");
                                heading.current?.focus();
                              }}
                            >
                              Delete account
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
                Check session again
              </button>
            )}
          </>
        )}
        {!user && (
          <div className="guest-exit">
            <Link to="/dashboard">
              Explore without signing in <ArrowRight size={17} />
            </Link>
            <p>On a shared device? Sign out when you finish.</p>
          </div>
        )}
      </div>
    </section>
  );
}
