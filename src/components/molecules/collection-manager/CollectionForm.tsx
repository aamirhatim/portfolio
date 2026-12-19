import { FormEvent } from "react";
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
 */
export interface FieldConfig {
  /** Key name in the Firestore document (supports one level of dot notation). */
  name: string;
  /** Human-readable label shown in the form. */
  label: string;
  /** Input control type rendered for this field. */
  type: "string" | "number" | "boolean" | "array" | "textarea" | "select";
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
  return (
    <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/30 p-5 sm:p-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="ds-font-serif text-xl sm:text-2xl font-semibold tracking-tight text-(--ds-ink-primary) m-0">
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

      <form onSubmit={onSave} className="flex flex-col gap-4">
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
            const selectOptions = (field.options ?? []).map((opt) => ({
              value: opt,
              label: opt,
            }));
            return (
              <Select
                key={field.name}
                label={field.label}
                hint={field.hint}
                options={selectOptions}
                value={(rawValue as string) || (field.options?.[0] ?? "")}
                onChange={(event) => onFieldChange(field.name, event.target.value, field.type)}
                required={field.required ?? true}
                disabled={isSaving}
              />
            );
          }

          return (
            <Input
              key={field.name}
              type={field.type === "number" ? "number" : "text"}
              label={field.label}
              hint={field.hint}
              value={(rawValue as string | number | undefined) ?? (field.type === "number" ? 0 : "")}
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
