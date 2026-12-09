export const GOOGLE_TAG_MANAGER_ID = "GTM-WTFZ6QXB";

/**
 * Google Ads lives entirely in the GTM container (GTM-WTFZ6QXB): the Google tag
 * for AW-18405665580 plus the Contact and Sign-up conversion tags, all triggered
 * by these custom events. Do not fire gtag conversion events here as well — that
 * double counts every submission. Email and phone go out as user_data so enhanced
 * conversions can match the click. The Google tag hashes them.
 */
export const GTM_FORM_SUBMIT_EVENT = "ncl_form_submit";

/** Application submissions only. The GTM conversion trigger listens for this name. */
export const GTM_APPLICATION_EVENT = "qualify_lead";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export type AdsLead = {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
};

type UserProvidedData = {
  email?: string;
  phone_number?: string;
  address?: {
    first_name?: string;
    last_name?: string;
    country: "US";
  };
};

function phoneE164(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

function userProvidedData(lead: AdsLead): UserProvidedData | null {
  const email = lead.email?.trim().toLowerCase();
  const phone = lead.phone ? phoneE164(lead.phone) : null;
  const name = `${lead.firstName ?? ""} ${lead.lastName ?? ""}`.trim().split(/\s+/).filter(Boolean);
  const first = lead.lastName?.trim() ? lead.firstName?.trim() : name[0];
  const last = lead.lastName?.trim() || (name.length > 1 ? name.slice(1).join(" ") : "");
  const data: UserProvidedData = {};
  if (email && email.includes("@")) data.email = email;
  if (phone) data.phone_number = phone;
  if (first || last) {
    data.address = {
      ...(first ? { first_name: first } : {}),
      ...(last ? { last_name: last } : {}),
      country: "US",
    };
  }
  return data.email || data.phone_number ? data : null;
}

/**
 * Gives the Google tag the email and phone before the conversion event.
 * Automatic enhanced conversions stays on. This is the extra in-page code Ads asked for.
 * The Google tag hashes the values. A second conversion event is not sent.
 */
function setEnhancedUserData(lead?: AdsLead) {
  if (!lead) return null;
  const data = userProvidedData(lead);
  if (!data) return null;
  window.dataLayer = window.dataLayer || [];
  function gtag(..._args: unknown[]) {
    window.dataLayer?.push(arguments as unknown as Record<string, unknown>);
  }
  gtag("set", "user_data", data);
  return data;
}

/** Fire after a successful apply, refer, benefits, or tour submit. */
export function trackGoogleAdsContactConversion(lead?: AdsLead) {
  if (typeof window === "undefined") return;
  const userData = setEnhancedUserData(lead);
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: GTM_FORM_SUBMIT_EVENT,
    ...(userData ? { user_data: userData } : {}),
  });
}

/** Fire after a residency application is saved. Referrals, tours, and benefits do not send this. */
export function trackApplicationSubmitted(lead?: AdsLead) {
  if (typeof window === "undefined") return;
  const userData = setEnhancedUserData(lead);
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: GTM_APPLICATION_EVENT,
    ...(userData ? { user_data: userData } : {}),
  });
}
