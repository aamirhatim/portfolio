import { ChangeEvent, useState } from "react";
import { Input } from "../../../design/components";

export interface ArrayInputFieldProps {
  label: string;
  name?: string;
  value?: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
}

const EMPTY_ARRAY: string[] = [];

function parseArray(str: string): string[] {
  return str
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

/**
 * Comma-separated string array editor wrapping the v10 Input atom.
 * Maintains isolated local text state so commas, spaces, and multi-word entries stay intact while typing.
 */
export function ArrayInputField({
  label,
  name,
  value = EMPTY_ARRAY,
  onChange,
  placeholder = "React, TypeScript, Tailwind CSS",
  hint = "Comma-separated values",
  required = false,
  disabled = false,
}: ArrayInputFieldProps) {
  const [prevValue, setPrevValue] = useState<string[]>(value);
  const [text, setText] = useState<string>(() => (Array.isArray(value) ? value.join(", ") : ""));

  // Render-phase prop sync (avoids cascading effect renders in React 19)
  if (value !== prevValue) {
    setPrevValue(value);
    const currentParsed = parseArray(text);
    const isSame =
      Array.isArray(value) &&
      value.length === currentParsed.length &&
      value.every((entry, idx) => entry === currentParsed[idx]);

    if (!isSame) {
      setText(Array.isArray(value) ? value.join(", ") : "");
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextText = event.target.value;
    setText(nextText);
    onChange(parseArray(nextText));
  };

  const handleBlur = () => {
    const parsed = parseArray(text);
    setText(parsed.join(", "));
    onChange(parsed);
  };

  return (
    <Input
      type="text"
      label={label}
      name={name}
      value={text}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      hint={hint}
      required={required}
      disabled={disabled}
    />
  );
}
