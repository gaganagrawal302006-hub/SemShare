import * as React from "react";

import { cn } from "@/lib/utils";

interface SearchableTextareaProps extends Omit<React.ComponentProps<"textarea">, "value" | "onChange"> {
  value: string;
  options: string[];
  onValueChange: (value: string) => void;
  emptyMessage?: string;
}

/** A textarea that offers optional, keyboard-accessible suggestions while typing. */
export function SearchableTextarea({
  value,
  options,
  onValueChange,
  emptyMessage = "No matching suggestions. Keep typing your own description.",
  className,
  onFocus,
  onKeyDown,
  ...textareaProps
}: SearchableTextareaProps) {
  const listId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const filtered = React.useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    if (query.length < 2) return [];
    const unique = [...new Set(options.filter(Boolean))];
    return unique
      .filter((option) => option.toLocaleLowerCase().includes(query))
      .slice(0, 8);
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
      <textarea
        {...textareaProps}
        className={cn(
          "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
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
      {open && !textareaProps.disabled && filtered.length > 0 ? (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          <ul id={listId} role="listbox" aria-label="Description suggestions">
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
        </div>
      ) : null}
      {open && !textareaProps.disabled && value.trim().length >= 2 && filtered.length === 0 && options.length > 0 ? (
        <p className="absolute z-50 mt-1 rounded-md border bg-popover px-3 py-2 text-xs text-muted-foreground shadow-md" role="status">
          {emptyMessage}
        </p>
      ) : null}
    </div>
  );
}
