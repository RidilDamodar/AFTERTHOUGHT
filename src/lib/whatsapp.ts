export interface CountryCodeOption {
  code: string;
  country: string;
  label: string;
}

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: "+91", country: "IN", label: "+91 (IN)" },
  { code: "+1", country: "US", label: "+1 (US)" },
  { code: "+44", country: "UK", label: "+44 (UK)" },
  { code: "+971", country: "AE", label: "+971 (AE)" },
  { code: "+61", country: "AU", label: "+61 (AU)" },
  { code: "+65", country: "SG", label: "+65 (SG)" },
  { code: "+49", country: "DE", label: "+49 (DE)" },
];

export interface OutreachValidationResult {
  valid: boolean;
  errors: {
    brandName?: string;
    phone?: string;
  };
  fullNumber?: string;
  formattedDisplay?: string;
}

/**
 * Strips non-digit characters and leading zeros from a local phone number.
 */
export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "").replace(/^0+/, "");
}

/**
 * Validates brand name and WhatsApp phone number before launching wa.me.
 */
export function validateOutreachInputs(
  brandName: string,
  countryCode: string,
  phone: string
): OutreachValidationResult {
  const errors: { brandName?: string; phone?: string } = {};
  const trimmedBrand = brandName.trim();
  const rawDigits = phone.replace(/\D/g, "");
  const cleanLocalDigits = sanitizePhoneDigits(phone);

  if (!trimmedBrand) {
    errors.brandName = "Please enter the target brand name.";
  } else if (trimmedBrand.length < 2) {
    errors.brandName = "Brand name must be at least 2 characters.";
  }

  if (!rawDigits) {
    errors.phone = "Please enter a WhatsApp phone number.";
  } else if (cleanLocalDigits.length < 7 || cleanLocalDigits.length > 15) {
    errors.phone = "Enter a valid phone number (7 to 15 digits without country code).";
  } else if (countryCode === "+91" && cleanLocalDigits.length !== 10) {
    errors.phone = "Indian (+91) mobile numbers must be 10 digits.";
  } else if (/^(\d)\1+$/.test(cleanLocalDigits)) {
    errors.phone = "Please enter a real phone number.";
  }

  if (errors.brandName || errors.phone) {
    return { valid: false, errors };
  }

  const cleanCountryDigits = countryCode.replace(/\D/g, "");
  const fullNumber = `${cleanCountryDigits}${cleanLocalDigits}`;

  return {
    valid: true,
    errors: {},
    fullNumber,
    formattedDisplay: `${countryCode} ${cleanLocalDigits}`,
  };
}

export type WhatsAppLaunchMode = "web" | "desktop";

export const WHATSAPP_MODE_STORAGE_KEY = "afterthought_whatsapp_launch_mode_v1";

export function loadLaunchModeFromStorage(): WhatsAppLaunchMode {
  if (typeof window === "undefined") {
    return "web";
  }
  try {
    const val = window.localStorage.getItem(WHATSAPP_MODE_STORAGE_KEY);
    return val === "desktop" ? "desktop" : "web";
  } catch {
    return "web";
  }
}

export function saveLaunchModeToStorage(mode: WhatsAppLaunchMode): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    window.localStorage.setItem(WHATSAPP_MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds an official WhatsApp Click-to-Chat URL (wa.me) or Desktop protocol URL (whatsapp://)
 * with properly encoded text.
 */
export function buildWhatsAppUrl(
  fullNumber: string,
  message: string,
  mode: WhatsAppLaunchMode = "web"
): string {
  const cleanNumber = fullNumber.replace(/\D/g, "");
  const encodedText = encodeURIComponent(message);
  if (mode === "desktop") {
    return `whatsapp://send?phone=${cleanNumber}&text=${encodedText}`;
  }
  return `https://wa.me/${cleanNumber}?text=${encodedText}`;
}
