import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface DeadlineDatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD or ''
  onChange: (nextValue: string) => void;
  placeholder?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISO(iso: string): Date | null {
  if (!iso) return null;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatReadable(iso: string): string {
  const parsed = parseISO(iso);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DeadlineDatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
}: DeadlineDatePickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => toISO(today), [today]);

  const initialMonth = useMemo(() => {
    const parsed = parseISO(value);
    return parsed
      ? new Date(parsed.getFullYear(), parsed.getMonth(), 1)
      : new Date(today.getFullYear(), today.getMonth(), 1);
  }, [value, today]);

  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(initialMonth);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { iso: string; day: number; inCurrentMonth: boolean }[] = [];
    // Previous month trailing days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      cells.push({
        iso: toISO(new Date(year, month - 1, d)),
        day: d,
        inCurrentMonth: false,
      });
    }
    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toISO(new Date(year, month, d)),
        day: d,
        inCurrentMonth: true,
      });
    }
    // Fill to 35 or 42 cells
    const totalNeeded = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalNeeded) {
      cells.push({
        iso: toISO(new Date(year, month + 1, nextDay)),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay++;
    }
    return cells;
  }, [viewMonth]);

  const applyOffsetDays = (days: number) => {
    const target = new Date(today);
    target.setDate(target.getDate() + days);
    const iso = toISO(target);
    onChange(iso);
    setViewMonth(new Date(target.getFullYear(), target.getMonth(), 1));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex w-full items-center justify-between rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm transition-colors hover:border-[#c5a09b] focus:border-[#aa2630] focus:outline-none cursor-pointer"
      >
        <span className={value ? 'text-[#281a1c]' : 'text-[#705b5d]/65'}>
          {value ? formatReadable(value) : placeholder}
        </span>
        <CalendarIcon
          className="h-4 w-4 text-[#705b5d] shrink-0"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose application deadline"
          className="absolute right-0 bottom-full z-50 mb-2 w-72 rounded-2xl border border-[#e8dcd7] bg-white p-4 shadow-[0_20px_48px_-16px_rgba(40,26,28,0.24)]"
        >
          {/* Month Header */}
          <div className="flex items-center justify-between mb-3">
            <span className="font-display text-sm font-bold text-[#281a1c]">
              {MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="rounded-lg p-1.5 text-[#514042] hover:bg-[#f8f2f0] hover:text-[#281a1c] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="rounded-lg p-1.5 text-[#514042] hover:bg-[#f8f2f0] hover:text-[#281a1c] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="text-[10px] font-semibold uppercase tracking-wider text-[#705b5d]"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = todayISO === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={`h-8 w-8 mx-auto rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#aa2630] text-white font-semibold'
                      : isToday
                        ? 'border border-[#c5a09b] bg-[#f8f2f0] text-[#281a1c] font-semibold'
                        : cell.inCurrentMonth
                          ? 'text-[#281a1c] hover:bg-[#f8f2f0]'
                          : 'text-[#705b5d]/45 hover:bg-[#f8f2f0]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Quick Presets + Clear */}
          <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-[#eee5e2] pt-3">
            <div className="flex items-center gap-1.5">
              {[
                { label: '+7d', days: 7 },
                { label: '+14d', days: 14 },
                { label: '+30d', days: 30 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyOffsetDays(preset.days)}
                  className="rounded-md border border-[#eee5e2] bg-[#fcf9f7] px-2 py-1 text-[11px] font-medium text-[#514042] hover:border-[#c5a09b] hover:text-[#281a1c] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-[11px] font-semibold text-[#aa2630] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
