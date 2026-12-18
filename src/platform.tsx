import { useState, useEffect } from "react";
import { useLang } from "./language";
const endpoint =
  import.meta.env.VITE_PLATFORM_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://nc2qfe0trg.execute-api.us-east-1.amazonaws.com/platform"
    : "");
export const connected =
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/platform$/.test(
    endpoint,
  );
type Stats = { time: number; totals: Record<string, number> };
export class PlatformError extends Error {
  constructor(public status: number) {
    super("Platform request failed");
  }
}
export async function platformCall(
  action: string,
  address?: string,
  extra: Record<string, unknown> = {},
  expectedOwner?: string,
) {
  const { fetchAuthSession } = await import("aws-amplify/auth");
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (
    !connected ||
    !token ||
    (expectedOwner && token.payload.sub !== expectedOwner)
  )
    throw Error();
  const r = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token.toString(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...extra, action, endpoint: address }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new PlatformError(r.status);
  return r.json();
}
export function PlatformStats({ stamp }: { stamp: number }) {
  const { t } = useLang();
  const [stats, show] = useState<Stats>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let current = true;
    if (connected)
      platformCall("stats")
        .then((s) => {
          if (current) {
            show(s);
            fail(false);
          }
        })
        .catch(() => {
          if (current) fail(true);
        });
    return () => {
      current = false;
    };
  }, [stamp]);
  if (!connected) return null;
  return (
    <section>
      <h2>{t("Across Abiliti360", "पूरे प्लेटफ़ॉर्म पर")}</h2>
      {error ? (
        <p role="alert">
          {t(
            "Totals unavailable. Try refreshing.",
            "आँकड़े नहीं मिले। फिर प्रयास करें।",
          )}
        </p>
      ) : stats?.totals ? (
        <>
          <p>
            {t(
              "Current records across member accounts. These counts describe activities, not unique people.",
              "सदस्यों के वर्तमान रिकॉर्ड। ये गतिविधियों की संख्या हैं, अलग-अलग लोगों की नहीं।",
            )}
          </p>
          <div className="metrics">
            {[
              [
                "help",
                "Completed assistance requests",
                "पूरे हुए सहायता अनुरोध",
                "assistance",
              ],
              [
                "returned",
                "Completed equipment loans",
                "पूरे हुए उपकरण ऋण",
                "equipment",
              ],
              [
                "tasks",
                "Completed tasks on active boards",
                "सक्रिय बोर्ड के पूरे काम",
                "caregivers",
              ],
              ["replies", "Published replies", "प्रकाशित जवाब", "community"],
            ].map(([key, en, hi, path]) => (
              <a key={key} href={"/" + path}>
                <strong>{stats.totals[key] ?? "—"}</strong>
                {t(en, hi)}
              </a>
            ))}
          </div>
          <p>
            {t("Updated", "अंतिम अपडेट")}{" "}
            {new Date(stats.time * 1000).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}{" "}
            IST
          </p>
        </>
      ) : (
        <p>{t("Waiting for the next snapshot.", "अगले अपडेट की प्रतीक्षा है।")}</p>
      )}
    </section>
  );
}
const supported = () =>
  window.isSecureContext &&
  "serviceWorker" in navigator &&
  "Notification" in window &&
  "PushManager" in window;
async function existing() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration?.pushManager.getSubscription();
}
export async function disconnect() {
  if (!supported() || !connected) return;
  const sub = await existing();
  if (!sub) return;
  const address = sub.endpoint;
  await sub.unsubscribe();
  await platformCall("unsubscribe", address);
}
export function PushControl() {
  const { t } = useLang();
  const [active, set] = useState(false),
    [busy, lock] = useState(true),
    [feedback, say] = useState("");
  useEffect(() => {
    if (!connected || !supported()) return;
    existing()
      .then(async (sub) => {
        if (sub) set((await platformCall("status", sub.endpoint)).enabled);
      })
      .catch(() => say(t("Unable to check alerts.", "सूचना स्थिति नहीं मिली।")))
      .finally(() => lock(false));
  }, []);
  async function preview() {
    lock(true);
    say("");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      if (!reg || Notification.permission !== "granted") throw Error();
      await reg.showNotification("Abiliti360", {
        body: t(
          "Test notification from this device.",
          "इस डिवाइस की परीक्षण सूचना।",
        ),
        tag: "abiliti360-test",
        icon: "/favicon.ico",
      });
      say(
        t(
          "Local test requested. If nothing appears, check system notification settings. This tests only this device.",
          "इस डिवाइस पर परीक्षण सूचना भेजी गई। अगर कुछ न दिखे तो सिस्टम की सूचना सेटिंग जाँचें। यह केवल डिवाइस की जाँच है।",
        ),
      );
    } catch {
      say(
        t(
          "Test unavailable. Check browser permissions and enable alerts again.",
          "परीक्षण नहीं हुआ। ब्राउज़र की अनुमति जाँचकर सूचनाएँ फिर चालू करें।",
        ),
      );
    } finally {
      lock(false);
    }
  }
  async function remoteTest() {
    lock(true);
    say("");
    try {
      const sub = await existing();
      if (!sub) throw Error();
      const result = await platformCall("testPush", sub.endpoint);
      if (!result.accepted) throw Error();
      say(
        t(
          "Push service accepted the test. Look for an Abiliti360 alert within a minute. Delivery is unconfirmed.",
          "पुश सेवा ने अनुरोध स्वीकार किया। एक मिनट में Abiliti360 की सूचना देखें। डिलीवरी की पुष्टि बाकी है।",
        ),
      );
    } catch (e) {
      say(
        e instanceof PlatformError && e.status === 429
          ? t("Wait one minute between tests.", "दो परीक्षणों के बीच एक मिनट रुकें।")
          : t(
              "Unable to send. Check permissions or enable alerts again.",
              "भेज नहीं पाए। अनुमति जाँचें या सूचनाएँ फिर चालू करें।",
            ),
      );
    } finally {
      lock(false);
    }
  }
  async function change() {
    lock(true);
    say("");
    try {
      if (active) {
        await disconnect();
        set(false);
        say(
          t(
            "Alerts turned off on this device.",
            "इस डिवाइस पर सूचनाएँ बंद हो गई हैं।",
          ),
        );
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") {
        say(
          t(
            "Allow notifications in browser settings first.",
            "पहले ब्राउज़र सेटिंग्स में अनुमति दें।",
          ),
        );
        return;
      }
      const { key } = await platformCall("key");
      await navigator.serviceWorker.register("/updates-sw.js");
      const reg = await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription();
      if (old) await old.unsubscribe();
      const applicationServerKey = Uint8Array.from(
        atob(key.replace(/-/g, "+").replace(/_/g, "/")),
        (c) => c.charCodeAt(0),
      );
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
      try {
        await platformCall("subscribe", sub.endpoint);
      } catch {
        await sub.unsubscribe();
        throw Error();
      }
      set(true);
      say(
        t(
          "Alerts enabled. The first check sets a baseline. Later changes can trigger an alert.",
          "सूचनाएँ चालू हैं। पहली जाँच के बाद होने वाले बदलावों की सूचना मिल सकती है।",
        ),
      );
    } catch {
      say(
        t(
          "Could not update notifications. Check permissions and retry.",
          "अनुमति जाँचें और फिर प्रयास करें।",
        ),
      );
    } finally {
      lock(false);
    }
  }
  if (!connected) return null;
  return (
    <section className="guide">
      <h3>{t("Background alerts", "बैकग्राउंड सूचनाएँ")}</h3>
      {supported() ? (
        <>
          <p>
            {t(
              "Get a generic alert for account changes after the first 15-minute check. One browser per account for up to 90 days. Enabling saves this browser’s push address. Avoid shared devices. Signing out stops alerts here.",
              "पहली 15 मिनट की जाँच के बाद खाते में बदलाव की सामान्य सूचना मिलेगी। एक खाते के एक ब्राउज़र का पुश पता अधिकतम 90 दिन सहेजा जाएगा। साझा डिवाइस पर चालू न करें। लॉग आउट पर सूचनाएँ रुकेंगी।",
            )}
          </p>
          <div className="actions">
            <button
              className="secondary"
              aria-pressed={active}
              disabled={busy}
              onClick={change}
            >
              {active
                ? t("Turn off alerts", "सूचनाएँ बंद करें")
                : t("Enable background alerts", "सूचनाएँ चालू करें")}
            </button>
            {active && (
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={remoteTest}
              >
                {t("Send test from AWS", "AWS से परीक्षण सूचना भेजें")}
              </button>
            )}
            {active && (
              <button
                type="button"
                disabled={busy}
                className="secondary"
                onClick={preview}
              >
                {t("Test on this device", "इस डिवाइस पर जाँचें")}
              </button>
            )}
          </div>
        </>
      ) : (
        <p>
          {t(
            "This browser does not support web push.",
            "यह ब्राउज़र पुश सूचनाएँ नहीं भेज सकता।",
          )}
        </p>
      )}
      <p role="status">{feedback}</p>
    </section>
  );
}
