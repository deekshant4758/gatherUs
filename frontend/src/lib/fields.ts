import type { FieldType } from "./types";

export const FIELD_LABELS: Record<FieldType, string> = {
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

export const FIELD_TYPES = Object.entries(FIELD_LABELS).map(([value, label]) => ({
  value: value as FieldType,
  label,
}));

export type FieldPreset = {
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  minNumber?: number;
  maxNumber?: number;
  placeholder?: string;
};

export const FIELD_PRESETS: FieldPreset[] = [
  { label: "College / university", type: "SHORT_TEXT", placeholder: "Where do you study?" },
  { label: "Course / branch", type: "SHORT_TEXT", placeholder: "Computer science, design…" },
  {
    label: "Year of study",
    type: "DROPDOWN",
    options: ["First year", "Second year", "Third year", "Final year", "Graduate", "Not a student"],
  },
  { label: "Company", type: "SHORT_TEXT", placeholder: "Where do you work?" },
  { label: "Designation", type: "SHORT_TEXT", placeholder: "Product manager, engineer…" },
  { label: "Age", type: "NUMBER", minNumber: 13, maxNumber: 100 },
  {
    label: "Gender",
    type: "RADIO",
    options: ["Female", "Male", "Non-binary", "Prefer not to say"],
  },
  { label: "Address", type: "LONG_TEXT", placeholder: "Your address" },
  { label: "T-shirt size", type: "DROPDOWN", options: ["Small", "Medium", "Large", "XL"] },
];
