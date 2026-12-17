import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchableInputProps extends Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> {
  value: string;
  options: string[];
  onValueChange: (value: string) => void;
  emptyMessage?: string;
}

/**
 * Accessible searchable input with optional suggestions.
 * Typing is always allowed; selecting a suggestion is optional.
 */
export function SearchableInput({
  value,
  options,
  onValueChange,
  emptyMessage = "No matching options. You can keep typing your own value.",
  className,
  onFocus,
  onBlur,
  onKeyDown,
  ...inputProps
}: SearchableInputProps) {
  const listId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const filtered = React.useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    const unique = [...new Map(
      options
        .map((option) => option.trim())
        .filter(Boolean)
        .map((option) => [option.toLocaleLowerCase().replace(/\s+/g, " "), option]),
    ).values()];
    return (query
      ? unique.filter((option) => option.toLocaleLowerCase().includes(query))
      : unique
    ).slice(0, 50);
  }, [options, value]);

  React.useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const choose = (option: string) => {
    onValueChange(option);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <Input
        {...inputProps}
        className={className}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && filtered.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
        onFocus={(event) => {
          setOpen(true);
          onFocus?.(event);
        }}
        onBlur={onBlur}
        onChange={(event) => {
          onValueChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "ArrowDown" && filtered.length) {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((index) => (index + 1) % filtered.length);
          } else if (event.key === "ArrowUp" && filtered.length) {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((index) => (index <= 0 ? filtered.length - 1 : index - 1));
          } else if (event.key === "Enter" && open && activeIndex >= 0) {
            event.preventDefault();
            choose(filtered[activeIndex]);
          } else if (event.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
      />
      {open && !inputProps.disabled && (
        <div
          className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          role="presentation"
        >
          {filtered.length ? (
            <ul id={listId} role="listbox" aria-label={inputProps["aria-label"] ?? inputProps.placeholder ?? "Suggestions"}>
              {filtered.map((option, index) => (
                <li
                  id={`${listId}-option-${index}`}
                  key={option}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={cn(
                    "cursor-pointer rounded-sm px-3 py-2 text-sm",
                    index === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent/60",
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  {option}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-2 text-xs text-muted-foreground" role="status">{emptyMessage}</p>
          )}
        </div>
      )}
    </div>
  );
}
