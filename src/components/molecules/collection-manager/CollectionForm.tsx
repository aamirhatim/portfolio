import { FormEvent, useEffect, useRef } from "react";
import {
  Badge,
  Button,
  Callout,
  Divider,
  Input,
  Select,
  Switch,
  Textarea,
} from "../../../design/components";
import { getFieldValue } from "../../../lib/fieldUtils";
import { ArrayInputField } from "./ArrayInputField";

/**
 * Dynamic field schema configuration for a Firestore collection document.
 * Default `required` is `true` for `string`, `textarea`, and `select`, and `false` for `number`, `boolean`, and `array`.
 */
export interface FieldConfig {
  /** Key name in the Firestore document (supports one level of dot notation). */
  name: string;
  /** Human-readable label shown in the form. */
  label: string;
  /** Input control type rendered for this field. */
  type: "string" | "number" | "boolean" | "array" | "textarea" | "select" | "url";
  /** Whether the field must be provided before submitting. */
  required?: boolean;
  /** Allowed choices for `'select'` fields. */
  options?: string[];
  /** Optional helper text shown beneath the input. */
  hint?: string;
}

export interface CollectionFormProps {
  currentDocId: string | null;
  fields: FieldConfig[];
  formData: Record<string, unknown>;
  error: string | null;
  isSaving: boolean;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onFieldChange: (fieldName: string, value: unknown, type: FieldConfig["type"]) => void;
}

/**
 * Dynamic schema-driven editorial form for creating and editing Firestore documents.
 * Supports `Cmd/Ctrl+S` quick save and moves focus to the form heading on open.
 */
export function CollectionForm({
  currentDocId,
  fields,
  formData,
  error,
  isSaving,
  onSave,
  onCancel,
  onFieldChange,
}: CollectionFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [currentDocId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!isSaving) {
          formRef.current?.requestSubmit();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSaving]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (isSaving) {
      event.preventDefault();
      return;
    }
    onSave(event);
  };

  return (
    <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/30 p-5 sm:p-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="ds-font-serif text-xl sm:text-2xl font-semibold tracking-tight text-(--ds-ink-primary) m-0 focus:outline-none"
        >
          {currentDocId ? "Edit Document" : "New Document"}
        </h3>
        {currentDocId && (
          <Badge variant="neutral" size="sm">
            {currentDocId}
          </Badge>
        )}
      </header>

      <Divider variant="hairline" />

      {error && (
        <Callout variant="error" title="Could not save document">
          {error}
        </Callout>
      )}

      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4">
        {fields.map((field) => {
          const rawValue = getFieldValue(formData, field.name);

          if (field.type === "textarea") {
            return (
              <Textarea
                key={field.name}
                label={field.label}
                hint={field.hint}
                rows={4}
                value={(rawValue as string) || ""}
                onChange={(event) => onFieldChange(field.name, event.target.value, field.type)}
                required={field.required ?? true}
                disabled={isSaving}
              />
            );
          }

          if (field.type === "boolean") {
            return (
              <div
                key={field.name}
                className="rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-3.5 py-2.5"
              >
                <Switch
                  label={field.label}
                  description={field.hint}
                  checked={Boolean(rawValue)}
                  onChange={(event) => onFieldChange(field.name, event.target.checked, field.type)}
                  disabled={isSaving}
                />
              </div>
            );
          }

          if (field.type === "array") {
            return (
              <ArrayInputField
                key={`${field.name}-${currentDocId ?? "new"}`}
                label={field.label}
                name={field.name}
                hint={field.hint}
                value={Array.isArray(rawValue) ? (rawValue as string[]) : []}
                onChange={(nextArr) => onFieldChange(field.name, nextArr, field.type)}
                required={field.required ?? false}
                disabled={isSaving}
              />
            );
          }

          if (field.type === "select") {
            const currentVal = typeof rawValue === "string" ? rawValue : "";
            const baseOptions = field.options ?? [];
            const hasUnknownValue = Boolean(currentVal) && !baseOptions.includes(currentVal);
            const selectOptions = [
              ...(hasUnknownValue ? [{ value: currentVal, label: `${currentVal} (current)` }] : []),
              ...baseOptions.map((opt) => ({ value: opt, label: opt })),
            ];

            return (
              <Select
                key={field.name}
                label={field.label}
                hint={field.hint}
                options={selectOptions}
                value={currentVal || (baseOptions[0] ?? "")}
                onChange={(event) => onFieldChange(field.name, event.target.value, field.type)}
                required={field.required ?? true}
                disabled={isSaving}
              />
            );
          }

          return (
            <Input
              key={field.name}
              type={
                field.type === "number" ? "number" : field.type === "url" ? "url" : "text"
              }
              label={field.label}
              hint={field.hint}
              value={
                (rawValue as string | number | undefined) ?? (field.type === "number" ? "" : "")
              }
              onChange={(event) => onFieldChange(field.name, event.target.value, field.type)}
              required={field.required ?? field.type !== "number"}
              disabled={isSaving}
            />
          );
        })}

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-(--ds-border-subtle)">
          <Button type="submit" variant="primary" isLoading={isSaving}>
            Save
          </Button>
          <Button type="button" variant="secondary" disabled={isSaving} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
