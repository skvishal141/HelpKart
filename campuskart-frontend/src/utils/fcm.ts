import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://helpkart-1.onrender.com"
).replace(/\/+$/, "");

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;
const TOKEN_STORAGE_KEY = "helpkart_fcm_token";

function getFirebaseApp() {
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
}

export async function enablePushNotifications(
  jwt: string
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSupported())) {
    return {
      ok: false,
      message: "Notifications require Chrome/Android or iOS Home Screen app.",
    };
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      message: "Permission denied. Enable notifications in browser settings.",
    };
  }
  const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
    scope: "/firebase-cloud-messaging-push-scope",
  });
  const messaging = getMessaging(getFirebaseApp());
  const fcmToken = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: reg,
  });
  if (!fcmToken) {
    return { ok: false, message: "Could not obtain device notification token." };
  }
  const res = await fetch(`${API_BASE}/api/push/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({ token: fcmToken }),
  });
  if (!res.ok) {
    return { ok: false, message: "Failed to save device token on server." };
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, fcmToken);
  return { ok: true, message: "Notifications enabled on this device." };
}

export async function unregisterPushNotifications(jwt?: string | null) {
  const saved = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!saved) return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  await fetch(`${API_BASE}/api/push/unregister`, {
    method: "POST",
    headers,
    body: JSON.stringify({ token: saved }),
  }).catch(() => {});
}

export async function listenForegroundMessages(
  onReceive: (title: string, body: string) => void
) {
  if (!(await isSupported())) return () => {};
  const messaging = getMessaging(getFirebaseApp());
  return onMessage(messaging, (payload) => {
    const title = payload.data?.title || "HelpKart";
    const body = payload.data?.body || "";
    onReceive(title, body);
  });
}
