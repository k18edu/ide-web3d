import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { CaretDown, Check } from "@phosphor-icons/react";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectMenuProps = {
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
};

// The popover is portaled to the body so it escapes overflow-clipped
// toolbars (e.g. the preview viewport/zoom bar, which is overflow-x-auto).
type Anchor = { left: number; top: number; width: number };

export function SelectMenu({ value, options, onValueChange, ariaLabel, className = "" }: SelectMenuProps) {
  const [isOpen, setOpen] = useState(false);
  const [activeValue, setActiveValue] = useState(value);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const selected = options.find((option) => option.value === value) ?? options[0];

  const measure = () => {
    const rect = root.current?.getBoundingClientRect();
    if (rect) setAnchor({ left: rect.left, top: rect.bottom, width: rect.width });
  };

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (root.current?.contains(target) || popover.current?.contains(target)) return;
      setOpen(false);
    };
    // Track the trigger while open: scrolling or resizing a clipped container
    // would otherwise leave the portaled popover detached from its anchor.
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    window.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [isOpen]);

  const enabledOptions = options.filter((option) => !option.disabled);
  const currentActiveValue = isOpen ? activeValue : value;
  const moveActive = (direction: 1 | -1) => {
    const index = Math.max(
      0,
      enabledOptions.findIndex((option) => option.value === currentActiveValue),
    );
    const next = enabledOptions[(index + direction + enabledOptions.length) % enabledOptions.length];
    if (next) setActiveValue(next.value);
  };
  const select = (nextValue: string) => {
    onValueChange(nextValue);
    setActiveValue(nextValue);
    setOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        measure();
        setActiveValue(value);
        setOpen(true);
      }
      moveActive(event.key === "ArrowDown" ? 1 : -1);
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!isOpen) {
        measure();
        setActiveValue(value);
        setOpen(true);
      }
      const next = event.key === "Home" ? enabledOptions[0] : enabledOptions.at(-1);
      if (next) setActiveValue(next.value);
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (isOpen) select(currentActiveValue);
      else {
        measure();
        setActiveValue(value);
        setOpen(true);
      }
    }
    if (event.key === "Escape") setOpen(false);
  };

  return (
    <div className={`select-menu ${className}`} ref={root}>
      <button
        type="button"
        className="select-menu-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-activedescendant={isOpen ? `${listboxId}-${currentActiveValue}` : undefined}
        onClick={() => {
          if (!isOpen) setActiveValue(value);
          measure();
          setOpen((open) => !open);
        }}
        onKeyDown={onKeyDown}
      >
        <span className="truncate">{selected?.label}</span>
        <span className={`select-menu-chevron ${isOpen ? "is-open" : ""}`} aria-hidden="true">
          <CaretDown size={11} weight="bold" />
        </span>
      </button>
      {isOpen &&
        anchor &&
        createPortal(
          <div
            id={listboxId}
            ref={popover}
            className="select-menu-popover"
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: "fixed",
              top: `${anchor.top + 4}px`,
              left: `${anchor.left}px`,
              minWidth: `${anchor.width}px`,
              zIndex: 80,
            }}
          >
            {options.map((option) => (
              <button
                key={option.value}
                id={`${listboxId}-${option.value}`}
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={`select-menu-option ${option.value === currentActiveValue ? "is-active" : ""}`}
                disabled={option.disabled}
                onMouseEnter={() => setActiveValue(option.value)}
                onClick={() => select(option.value)}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && (
                  <span className="select-menu-check" aria-hidden="true">
                    <Check size={11} weight="bold" />
                  </span>
                )}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
