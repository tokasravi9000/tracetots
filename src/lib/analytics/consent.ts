/**
 * Analytics consent (Google Tag Manager with Google consent mode). Client-safe.
 * Analytics stays off until the visitor clicks "Allow"; advertising is always off.
 */
export const GTM_ID = "GTM-PR32MBTJ";
export const CONSENT_KEY = "tt-cookie-consent";
export type Consent = "granted" | "denied";

/** Runs in <head>: sets the consent defaults from a saved choice, then loads the tag (always in that order). */
export const CONSENT_BOOT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
var c=null;try{c=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})}catch(e){}
gtag('consent','default',{analytics_storage:c==='granted'?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});
gtag('js',new Date());
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';document.head.appendChild(s);`;

const listeners = new Set<() => void>();

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function subscribeConsent(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** Saves the choice and tells the Google tag straight away. */
export function setConsent(value: Consent | null) {
  try {
    if (value) localStorage.setItem(CONSENT_KEY, value);
    else localStorage.removeItem(CONSENT_KEY);
  } catch {}
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("consent", "update", { analytics_storage: value === "granted" ? "granted" : "denied" });
  listeners.forEach((l) => l());
}
