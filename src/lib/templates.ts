export type StepNumber = 1 | 2 | 3 | 4;

export const TOTAL_STEPS = 4;

export type MessageTemplates = Record<StepNumber, string>;

export interface TemplateMeta {
  step: StepNumber;
  code: string;
  title: string;
  description: string;
}

export const TEMPLATE_METADATA: TemplateMeta[] = [
  {
    step: 1,
    code: "MESSAGE 01",
    title: "GREETING",
    description: "Short opening greeting.",
  },
  {
    step: 2,
    code: "MESSAGE 02",
    title: "INTRODUCTION",
    description: "Initial introduction and reason for reaching out.",
  },
  {
    step: 3,
    code: "MESSAGE 03",
    title: "BUSINESS PITCH",
    description: "Personalized website offer referencing {{brand_name}}.",
  },
  {
    step: 4,
    code: "MESSAGE 04",
    title: "PERSONAL INTRODUCTION & OFFER",
    description: "Student background and free sample website design offer.",
  },
];

export const DEFAULT_TEMPLATES: MessageTemplates = {
  1: "Hello Sir",
  2: "Myself Bhadra, I was just reaching out to you to talk about your business website.",
  3: "Since you don't have any website linked with your business {{brand_name}} I was hoping I could build you one😊",
  4: "I am a Computer Science Final Year Student of Cherthala Engineering College and I am currently building websites to increase my experience and portfolio so if you're interested I'd be happy to create a sample design for your business first, completely free, so you can see what your website could look like before making any decision.",
};

export const TEMPLATES_STORAGE_KEY = "afterthought_outreach_templates_v3";

export function renderTemplate(
  template: string,
  brandName: string,
  fallback = "your brand"
): string {
  const cleanBrand = brandName.trim() || fallback;
  return template.replace(/\{\{brand_name\}\}/g, cleanBrand);
}

export function loadTemplatesFromStorage(): MessageTemplates {
  if (typeof window === "undefined") {
    return { ...DEFAULT_TEMPLATES };
  }

  try {
    const raw = window.localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_TEMPLATES };
    }

    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    return {
      1:
        typeof parsed["1"] === "string" && parsed["1"].trim().length > 0
          ? parsed["1"]
          : DEFAULT_TEMPLATES[1],
      2:
        typeof parsed["2"] === "string" && parsed["2"].trim().length > 0
          ? parsed["2"]
          : DEFAULT_TEMPLATES[2],
      3:
        typeof parsed["3"] === "string" && parsed["3"].trim().length > 0
          ? parsed["3"]
          : DEFAULT_TEMPLATES[3],
      4:
        typeof parsed["4"] === "string" && parsed["4"].trim().length > 0
          ? parsed["4"]
          : DEFAULT_TEMPLATES[4],
    };
  } catch {
    return { ...DEFAULT_TEMPLATES };
  }
}

export function saveTemplatesToStorage(templates: MessageTemplates): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(
      TEMPLATES_STORAGE_KEY,
      JSON.stringify(templates)
    );
    return true;
  } catch {
    return false;
  }
}

export function resetTemplatesInStorage(): MessageTemplates {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(TEMPLATES_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
  return { ...DEFAULT_TEMPLATES };
}
