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
  signOut,
  signUp,
  updateUserAttributes,
} from "aws-amplify/auth";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { sessionStorage } from "aws-amplify/utils";
import { readProfile, type Profile } from "./profile";

const pool = import.meta.env.VITE_COGNITO_POOL_ID;
const client = import.meta.env.VITE_COGNITO_CLIENT_ID;
const api = import.meta.env.VITE_STAFF_API;
export const enabled = Boolean(pool && client);
if (enabled) {
  Amplify.configure({
    Auth: { Cognito: { userPoolId: pool, userPoolClientId: client } },
  });
  cognitoUserPoolsTokenProvider.setKeyValueStorage(sessionStorage);
}

export async function current() {
  const session = await fetchAuthSession();
  if (!session.tokens) return null;
  const attrs = await fetchUserAttributes();
  if (!attrs.email || attrs.email_verified !== "true") {
    await signOut();
    throw new Error("Unverified email");
  }
  const groups = session.tokens.accessToken.payload["cognito:groups"];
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
    redirect: "error",
  });
  if (response.status === 403) return null;
  if (!response.ok) throw new Error("Staff check unavailable");
  const { role } = await response.json();
  return role === "Moderator" || role === "Administrator" ? role : null;
}
