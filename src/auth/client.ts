import { Amplify } from "aws-amplify";
import {
  confirmResetPassword,
  confirmSignUp,
  deleteUser,
  fetchAuthSession,
  fetchUserAttributes,
  resendSignUpCode,
  resetPassword,
  signIn,
  signInWithRedirect,
  signOut,
  signUp,
  updateUserAttributes,
} from "aws-amplify/auth";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import "aws-amplify/auth/enable-oauth-listener";
import { sessionStorage, Hub } from "aws-amplify/utils";
import { readProfile, type Profile } from "./profile";

const pool = import.meta.env.VITE_COGNITO_POOL_ID;
const client = import.meta.env.VITE_COGNITO_CLIENT_ID;
const api = import.meta.env.VITE_STAFF_API;
export const enabled = Boolean(pool && client);
const domain = String(import.meta.env.VITE_COGNITO_DOMAIN || "")
  .trim()
  .toLowerCase()
  .replace(/^https:\/\//, "")
  .replace(/\/$/, "");
const requested = String(import.meta.env.VITE_LOGIN_PROVIDERS || "")
  .split(",")
  .map((x) => x.trim().toLowerCase());
const origin = location.origin;
const validDomain =
  /^[a-z0-9][a-z0-9-]{0,62}\.auth\.us-east-1\.amazoncognito\.com$/.test(domain);
export const providers = ["Google", "DigiLocker"] as const;
export type Provider = (typeof providers)[number];
export const available = (name: Provider) =>
  enabled &&
  validDomain &&
  requested.includes(name.toLowerCase()) &&
  (origin === "https://abiliti360.amplify.app" ||
    (import.meta.env.DEV && location.hostname === "127.0.0.1"));
const ready = providers.some(available);
const returning =
  location.pathname === "/account" &&
  /[?&](?:code|error|state)=/.test(location.search);
let failedRedirect = false;
let pendingProviderHome = returning;
export function consumeProviderReturn() {
  const value = pendingProviderHome;
  pendingProviderHome = false;
  return value;
}
function scrub() {
  history.replaceState(history.state, "", "/account");
}
if (returning && ready) {
  const off = Hub.listen("auth", ({ payload }) => {
    if (payload.event === "signInWithRedirect_failure") {
      failedRedirect = true;
      scrub();
      off();
    }
    if (payload.event === "signInWithRedirect") off();
  });
}
export function redirectFailed() {
  if (!returning) return false;
  if (/[?&](?:code|error|state)=/.test(location.search)) {
    scrub();
    failedRedirect = true;
  }
  const value = failedRedirect;
  failedRedirect = false;
  return value;
}
export async function providerLogin(provider: Provider) {
  if (!available(provider)) throw new Error("Provider unavailable");
  return signInWithRedirect({
    provider: provider === "Google" ? "Google" : { custom: "DigiLocker" },
  });
}
if (enabled) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: pool,
        userPoolClientId: client,
        ...(ready
          ? {
              loginWith: {
                oauth: {
                  domain,
                  scopes: ["openid", "email", "aws.cognito.signin.user.admin"],
                  redirectSignIn: [origin + "/account"],
                  redirectSignOut: [origin + "/account"],
                  responseType: "code" as const,
                },
              },
            }
          : {}),
      },
    },
  });
  cognitoUserPoolsTokenProvider.setKeyValueStorage(sessionStorage);
}

// Share only concurrent reads for the same signed-in session. Never cache a profile after completion.
const inFlight = new Map<string, ReturnType<typeof fetchUserAttributes>>();
// Bound the UI wait without cancelling SDK refresh or deleting session tokens.
function withDeadline<T>(request: Promise<T>): Promise<T> {
  let timer: number;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(
      () => reject(new Error("Session check timed out")),
      15000,
    );
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}
export const session = () => withDeadline(fetchAuthSession());

export async function current() {
  const active = await session();
  if (!active.tokens) return null;
  const key = active.tokens.accessToken.toString();
  let request = inFlight.get(key);
  if (!request) {
    request = withDeadline(fetchUserAttributes()).finally(() =>
      inFlight.delete(key),
    );
    inFlight.set(key, request);
  }
  const attrs = await request;
  if (attrs.email_verified === "false") {
    await signOut();
    throw new Error("Unverified email");
  }
  // Missing attributes may be a transient service response. Fail closed without discarding tokens.
  if (!attrs.email || attrs.email_verified !== "true")
    throw new Error("Profile temporarily unavailable");
  const groups = active.tokens.accessToken.payload["cognito:groups"];
  return {
    email: attrs.email,
    profile: readProfile(attrs["custom:memberProfile"]),
    groups: Array.isArray(groups)
      ? groups.filter((g): g is string => typeof g === "string")
      : [],
  };
}
export type User = NonNullable<Awaited<ReturnType<typeof current>>>;
export async function register(username: string, password: string) {
  return signUp({
    username,
    password,
    options: {
      userAttributes: {
        email: username,
        "custom:consent": "private-account-v1",
      },
    },
  });
}
export const verify = (username: string, confirmationCode: string) =>
  confirmSignUp({ username, confirmationCode });
export const resend = (username: string) => resendSignUpCode({ username });
export const requestReset = (username: string) => resetPassword({ username });
export const reset = (
  username: string,
  confirmationCode: string,
  newPassword: string,
) => confirmResetPassword({ username, confirmationCode, newPassword });
export async function login(username: string, password: string) {
  const result = await signIn({ username, password });
  if (!result.isSignedIn && result.nextStep.signInStep !== "CONFIRM_SIGN_UP")
    throw new Error("Additional sign-in step required");
  return result.isSignedIn;
}
export const save = (profile: Profile) =>
  updateUserAttributes({
    userAttributes: { "custom:memberProfile": JSON.stringify(profile) },
  });
export { signOut, deleteUser };

export async function staffAccess() {
  if (
    !/^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com$/.test(api)
  )
    throw new Error("Missing staff API");
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (!token) return null;
  const response = await fetch(api + "/staff", {
    headers: { Authorization: "Bearer " + token.toString() },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (response.status === 403) return null;
  if (!response.ok) throw new Error("Staff check unavailable");
  const { role } = await response.json();
  return role === "Moderator" || role === "Administrator" ? role : null;
}
