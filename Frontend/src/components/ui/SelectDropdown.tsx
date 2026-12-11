import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  displayLabel?: string;
}

interface SelectDropdownProps {
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  openUpward?: boolean;
}

export function SelectDropdown({
  id,
  ariaLabel, disabled=false,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  searchable = false,
  searchPlaceholder = 'Search…',
  openUpward = false,
}: SelectDropdownProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    if (searchable) searchInputRef.current?.focus();
    else (containerRef.current?.querySelector<HTMLButtonElement>('[role=option][aria-selected=true]')??containerRef.current?.querySelector<HTMLButtonElement>('[role=option]'))?.focus();
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open, searchable]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(clean) ||
        opt.value.toLowerCase().includes(clean)
    );
  }, [options, query]);

  return (
    <div ref={containerRef} className="relative define-select" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false)}} onKeyDown={e=>{if(open&&e.key==='Escape'){e.stopPropagation();e.preventDefault();setOpen(false);triggerRef.current?.focus();return;}if(e.target===searchInputRef.current&&['Home','End'].includes(e.key))return;if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();if(!open){setOpen(true);return;}const items=Array.from(containerRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')??[]);if(!items.length)return;const index=items.indexOf(document.activeElement as HTMLButtonElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(index+1)%items.length:index<=0?items.length-1:index-1]?.focus();}}>
      <button
        id={id}
        ref={triggerRef}
        aria-label={ariaLabel}
        disabled={disabled}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm transition-colors hover:border-[#c5a09b] focus:border-[#aa2630] focus:outline-none cursor-pointer"
      >
        <span
          className={`truncate ${
            selectedOption ? 'text-[#281a1c]' : 'text-[#705b5d]/65'
          }`}
        >
          {selectedOption
            ? selectedOption.displayLabel ?? selectedOption.label
            : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#705b5d] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#aa2630]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 z-50 w-full min-w-[210px] overflow-hidden rounded-xl border border-[#e8dcd7] bg-white shadow-[0_18px_40px_-14px_rgba(40,26,28,0.22)] ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {searchable && (
            <div className="border-b border-[#eee5e2] p-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#705b5d]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-[#e5d9d4] bg-[#fcf9f7] py-1.5 pl-8 pr-2.5 text-xs text-[#281a1c] placeholder:text-[#705b5d]/60 focus:border-[#aa2630] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[#705b5d]">No matches</p>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false); triggerRef.current?.focus();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#aa2630]/8 font-semibold text-[#aa2630]'
                        : 'font-medium text-[#281a1c] hover:bg-[#f8f2f0]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
