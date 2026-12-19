import { Search, X } from "lucide-react";
import { IconButton, Input } from "../../design/components";

export interface SearchInputProps {
  /** Visually hidden accessible label. */
  label: string;
  /** Controlled search string. */
  value: string;
  /** Callback invoked on text changes or clear button click. */
  onChange: (value: string) => void;
  /** Placeholder text inside the input. */
  placeholder?: string;
  /** Label for the clear icon button. Defaults to `"Clear search"`. */
  clearLabel?: string;
  /** Optional container layout classes. */
  containerClassName?: string;
}

/**
 * Shared toolbar search input with leading magnifying glass, hidden accessible label,
 * and trailing clear button.
 */
export function SearchInput({
  label,
  value,
  onChange,
  placeholder = "Search...",
  clearLabel = "Clear search",
  containerClassName = "flex-1 min-w-[14rem] max-w-sm",
}: SearchInputProps) {
  return (
    <Input
      label={label}
      hideLabel
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      leadingIcon={<Search size={15} />}
      containerClassName={containerClassName}
      trailingSlot={
        value ? (
          <IconButton
            icon={<X size={14} />}
            label={clearLabel}
            onClick={() => onChange("")}
          />
        ) : undefined
      }
    />
  );
}
