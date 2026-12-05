"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ChipInputProps = {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  suggestions?: readonly string[];
  normalize?: (value: string) => string;
  max?: number;
  hint?: string;
  emptyText?: string;
};

export function ChipInput({
  label,
  values,
  onChange,
  placeholder,
  suggestions,
  normalize = (v) => v.trim(),
  max = 100,
  hint,
  emptyText,
}: ChipInputProps) {
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const lowerValues = useMemo(() => new Set(values.map((v) => v.toLowerCase())), [values]);
  const full = values.length >= max;

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (!suggestions || !q) return [];
    const starts: string[] = [];
    const contains: string[] = [];
    for (const s of suggestions) {
      if (lowerValues.has(s.toLowerCase())) continue;
      const l = s.toLowerCase();
      if (l.startsWith(q)) starts.push(s);
      else if (l.includes(q)) contains.push(s);
    }
    return [...starts, ...contains].slice(0, 8);
  }, [text, suggestions, lowerValues]);

  const showList = open && matches.length > 0;

  function add(raw: string) {
    const value = normalize(raw);
    setText("");
    setActive(0);
    if (!value || full || lowerValues.has(value.toLowerCase())) return;
    onChange([...values, value]);
  }

  function remove(value: string) {
    onChange(values.filter((v) => v !== value));
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp" && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter" || e.key === ",") {
      if (!text.trim()) return;
      e.preventDefault();
      add(showList ? matches[active] ?? text : text);
    } else if (e.key === "Escape" && showList) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === "Backspace" && !text && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-[13px] font-medium text-ink-soft">
        {label}
      </label>

      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={label}>
          {values.map((value) => (
            <li
              key={value}
              className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-surface-sunken pl-2 pr-0.5 text-[13px] text-ink"
            >
              {value}
              <button
                type="button"
                onClick={() => remove(value)}
                aria-label={`Remove ${value}`}
                className="grid size-6 place-items-center rounded-xs text-ink-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        emptyText && <p className="text-[13px] text-ink-faint">{emptyText}</p>
      )}

      <div className="relative">
        <Plus className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" aria-hidden />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role={suggestions ? "combobox" : undefined}
          aria-autocomplete={suggestions ? "list" : undefined}
          aria-expanded={suggestions ? showList : undefined}
          aria-controls={suggestions ? listId : undefined}
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          aria-describedby={hint ? hintId : undefined}
          autoComplete="off"
          disabled={full}
          placeholder={full ? `Limit of ${max} reached` : placeholder}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          className="h-9 w-full rounded-md border border-line bg-surface pl-8 pr-2.5 text-sm text-ink shadow-card placeholder:text-ink-faint transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus-visible:border-meridian focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-meridian/20 disabled:cursor-not-allowed disabled:opacity-50"
        />
        {suggestions && (
          <ul
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
            hidden={!showList}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-md border border-line bg-surface-raised p-1 shadow-lift scrollbar-thin"
          >
            {matches.map((m, i) => (
              <li
                key={m}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(m);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex h-8 cursor-pointer select-none items-center rounded-sm px-2 text-[13px] text-ink",
                  i === active && "bg-surface-sunken",
                )}
              >
                {m}
              </li>
            ))}
          </ul>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-ink-faint">
          {hint}
        </p>
      )}
    </div>
  );
}
