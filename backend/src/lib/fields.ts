import { z } from "zod";
import { ApiError } from "./errors";
import { slugify } from "./slug";

export const FIELD_TYPES = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DROPDOWN",
  "RADIO",
  "CHECKBOX",
  "DATE",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  SHORT_TEXT: "Short text",
  LONG_TEXT: "Long text",
  EMAIL: "Email",
  PHONE: "Phone",
  NUMBER: "Number",
  DROPDOWN: "Dropdown",
  RADIO: "Radio",
  CHECKBOX: "Checkbox",
  DATE: "Date",
};

export const SYSTEM_FIELD_TYPES: Record<string, FieldType> = {
  name: "SHORT_TEXT",
  email: "EMAIL",
  phone: "PHONE",
};

const optionsSchema = z.array(z.string().trim().min(1).max(80)).max(20).optional();

export const fieldInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Field label is required.").max(80),
  type: z.enum(FIELD_TYPES),
  systemKey: z.enum(["name", "email", "phone"]).nullable().optional(),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(120).nullable().optional(),
  helpText: z.string().trim().max(200).nullable().optional(),
  options: optionsSchema,
  minLength: z.number().int().min(0).max(5000).nullable().optional(),
  maxLength: z.number().int().min(1).max(5000).nullable().optional(),
  minNumber: z.number().int().min(-1000000).max(1000000).nullable().optional(),
  maxNumber: z.number().int().min(-1000000).max(1000000).nullable().optional(),
});

export type FieldInput = z.infer<typeof fieldInputSchema>;

export type FieldRecord = {
  id: string;
  eventId: string;
  key: string;
  label: string;
  type: string;
  systemKey: string | null;
  required: boolean;
  placeholder: string | null;
  helpText: string | null;
  options: unknown;
  minLength: number | null;
  maxLength: number | null;
  minNumber: number | null;
  maxNumber: number | null;
  position: number;
};

export const DEFAULT_FIELDS: Array<Omit<FieldInput, "id">> = [
  {
    label: "Full name",
    type: "SHORT_TEXT",
    systemKey: "name",
    required: true,
    placeholder: "Your full name",
  },
  {
    label: "Email address",
    type: "EMAIL",
    systemKey: "email",
    required: true,
    placeholder: "you@example.com",
    helpText: "Your ticket and confirmation are sent here.",
  },
  {
    label: "Phone number",
    type: "PHONE",
    systemKey: "phone",
    required: false,
    placeholder: "+1 555 000 0000",
  },
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^[+()\d][\d\s().-]{6,19}$/;

export function normaliseOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export function fieldOptions(field: { options: unknown }): string[] {
  const options = normaliseOptions(field.options);
  if (options.length > 0) return options;
  return [];
}

export function validateFieldValue(
  field: Pick<FieldRecord, "label" | "type" | "required" | "options" | "minLength" | "maxLength" | "minNumber" | "maxNumber">,
  rawValue: unknown,
): string | null {
  const isCheckbox = field.type === "CHECKBOX";
  const options = normaliseOptions(field.options);
  const empty =
    rawValue === undefined ||
    rawValue === null ||
    rawValue === "" ||
    (Array.isArray(rawValue) && rawValue.length === 0) ||
    (isCheckbox && options.length === 0 && rawValue === false);

  if (empty) {
    if (field.required) {
      return isCheckbox && options.length === 0
        ? `${field.label} must be checked.`
        : `${field.label} is required.`;
    }
    return null;
  }

  if (isCheckbox) {
    if (options.length > 0) {
      if (!Array.isArray(rawValue) || rawValue.some((item) => typeof item !== "string")) {
        return `${field.label} is invalid.`;
      }
      if (rawValue.some((item) => !options.includes(item))) {
        return `Choose a valid option for ${field.label}.`;
      }
      return null;
    }
    if (typeof rawValue !== "boolean") return `${field.label} is invalid.`;
    return null;
  }

  const value = typeof rawValue === "string" ? rawValue.trim() : rawValue;
  if (typeof value !== "string") return `${field.label} is invalid.`;
  if (value.length > 5000) return `${field.label} is too long.`;

  switch (field.type) {
    case "EMAIL":
      return emailPattern.test(value) ? null : "Enter a valid email address.";
    case "PHONE":
      return phonePattern.test(value) ? null : "Enter a valid phone number.";
    case "NUMBER": {
      const number = Number(value);
      if (!Number.isFinite(number)) return `${field.label} must be a number.`;
      if (field.minNumber !== null && field.minNumber !== undefined && number < field.minNumber) {
        return `${field.label} must be at least ${field.minNumber}.`;
      }
      if (field.maxNumber !== null && field.maxNumber !== undefined && number > field.maxNumber) {
        return `${field.label} must be at most ${field.maxNumber}.`;
      }
      return null;
    }
    case "DROPDOWN":
    case "RADIO":
      return options.includes(value) ? null : `Choose a valid option for ${field.label}.`;
    case "DATE": {
      const parsed = new Date(`${value}T00:00:00Z`);
      return Number.isNaN(parsed.getTime()) ? `Enter a valid date for ${field.label}.` : null;
    }
    default: {
      if (field.minLength !== null && field.minLength !== undefined && value.length < field.minLength) {
        return `${field.label} must be at least ${field.minLength} characters.`;
      }
      if (field.maxLength !== null && field.maxLength !== undefined && value.length > field.maxLength) {
        return `${field.label} must be at most ${field.maxLength} characters.`;
      }
      if (value.length > 1000) return `${field.label} is too long.`;
      return null;
    }
  }
}

export type ValidatedAnswers = {
  answers: Record<string, string | string[] | boolean>;
  name: string;
  email: string;
  phone: string | null;
};

export function validateAnswers(fields: FieldRecord[], rawAnswers: unknown): ValidatedAnswers {
  if (typeof rawAnswers !== "object" || rawAnswers === null || Array.isArray(rawAnswers)) {
    throw new ApiError(400, "The registration answers are invalid.");
  }
  const answers: Record<string, string | string[] | boolean> = {};
  for (const field of fields) {
    const value = (rawAnswers as Record<string, unknown>)[field.id];
    const error = validateFieldValue(field, value);
    if (error) throw new ApiError(400, error, { [field.id]: [error] });

    if (field.type === "CHECKBOX" && normaliseOptions(field.options).length > 0) {
      answers[field.id] = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    } else if (field.type === "CHECKBOX") {
      answers[field.id] = Boolean(value);
    } else {
      answers[field.id] = value === undefined || value === null ? "" : String(value).trim();
    }
  }

  const bySystemKey = (key: string) => fields.find((field) => field.systemKey === key);
  const nameField = bySystemKey("name");
  const emailField = bySystemKey("email");
  const phoneField = bySystemKey("phone");
  if (!nameField || !emailField) {
    throw new ApiError(500, "This event's registration form is missing its required name or email field.");
  }

  return {
    answers,
    name: String(answers[nameField.id] ?? "").trim(),
    email: String(answers[emailField.id] ?? "").trim().toLowerCase(),
    phone: phoneField ? String(answers[phoneField.id] ?? "").trim() || null : null,
  };
}

export function uniqueFieldKey(label: string, taken: Set<string>): string {
  const base = slugify(label, 40).replace(/-/g, "_") || "field";
  let key = base;
  let suffix = 2;
  while (taken.has(key)) {
    key = `${base}_${suffix}`;
    suffix += 1;
  }
  taken.add(key);
  return key;
}
