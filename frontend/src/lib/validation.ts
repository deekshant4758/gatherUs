import type { FormField } from "./types";

export function fieldOptions(field: Pick<FormField, "options">): string[] {
  return Array.isArray(field.options)
    ? field.options.filter((option): option is string => typeof option === "string" && option.trim().length > 0)
    : [];
}

export function initialValue(field: FormField): string | boolean | string[] {
  if (field.type === "CHECKBOX") {
    return fieldOptions(field).length > 0 ? [] : false;
  }
  return "";
}

export function buildInitialValues(fields: FormField[]): Record<string, string | boolean | string[]> {
  const values: Record<string, string | boolean | string[]> = {};
  for (const field of fields) values[field.id] = initialValue(field);
  return values;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^[+()\d][\d\s().-]{6,19}$/;

export function validateAnswer(field: FormField, value: unknown): string | null {
  const options = fieldOptions(field);
  const isCheckbox = field.type === "CHECKBOX";
  const empty =
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0) ||
    (isCheckbox && options.length === 0 && value === false);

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
      if (!Array.isArray(value)) return `${field.label} is invalid.`;
      if (value.some((item) => !options.includes(String(item)))) return `Choose a valid option for ${field.label}.`;
      return null;
    }
    return typeof value === "boolean" ? null : `${field.label} is invalid.`;
  }

  const text = String(value).trim();
  if (text.length > 5000) return `${field.label} is too long.`;

  switch (field.type) {
    case "EMAIL":
      return emailPattern.test(text) ? null : "Enter a valid email address.";
    case "PHONE":
      return phonePattern.test(text) ? null : "Enter a valid phone number.";
    case "NUMBER": {
      const number = Number(text);
      if (!Number.isFinite(number)) return `${field.label} must be a number.`;
      if (field.minNumber !== null && number < field.minNumber) return `${field.label} must be at least ${field.minNumber}.`;
      if (field.maxNumber !== null && number > field.maxNumber) return `${field.label} must be at most ${field.maxNumber}.`;
      return null;
    }
    case "DROPDOWN":
    case "RADIO":
      return options.includes(text) ? null : `Choose a valid option for ${field.label}.`;
    case "DATE":
      return Number.isNaN(new Date(`${text}T00:00:00Z`).getTime())
        ? `Enter a valid date for ${field.label}.`
        : null;
    default:
      if (field.minLength !== null && text.length < field.minLength) {
        return `${field.label} must be at least ${field.minLength} characters.`;
      }
      if (field.maxLength !== null && text.length > field.maxLength) {
        return `${field.label} must be at most ${field.maxLength} characters.`;
      }
      return null;
  }
}

export function validateFields(
  fields: FormField[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const error = validateAnswer(field, values[field.id]);
    if (error) errors[field.id] = error;
  }
  return errors;
}
