import { useMemo, useState } from 'react';
import { format, parseISO, differenceInMinutes } from 'date-fns';
import { CalendarDays, Check, Clock, Moon, Sun, SunMedium, CalendarX } from 'lucide-react';
import { cn, formatDate } from '@/utils';
import type { TimeSlot } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/common/EmptyState';

type Period = 'all' | 'morning' | 'afternoon' | 'evening';

const PERIOD_META: Record<Exclude<Period, 'all'>, { label: string; icon: typeof Sun }> = {
  morning: { label: 'Morning', icon: Sun },
  afternoon: { label: 'Afternoon', icon: SunMedium },
  evening: { label: 'Evening', icon: Moon },
};

function parseSlotInstant(isoOrHHmm: string, dateFallback: string): Date {
  if (isoOrHHmm.includes('T')) return parseISO(isoOrHHmm);
  return parseISO(`${dateFallback}T${isoOrHHmm}:00`);
}

export function slotDisplayTime(isoOrHHmm: string, dateFallback?: string): string {
  try {
    const d = parseSlotInstant(isoOrHHmm, dateFallback ?? '1970-01-01');
    return format(d, 'hh:mm a');
  } catch {
    return isoOrHHmm;
  }
}

/** Server expects HH:mm */
export function slotApiTime(isoOrHHmm: string, dateFallback?: string): string {
  if (/^\d{2}:\d{2}$/.test(isoOrHHmm)) return isoOrHHmm;
  try {
    return format(parseSlotInstant(isoOrHHmm, dateFallback ?? '1970-01-01'), 'HH:mm');
  } catch {
    return isoOrHHmm.slice(0, 5);
  }
}

function slotPeriod(isoOrHHmm: string, dateFallback: string): Exclude<Period, 'all'> {
  const hour = parseSlotInstant(isoOrHHmm, dateFallback).getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function slotDurationLabel(start: string, end: string, date: string): string {
  try {
    const mins = differenceInMinutes(
      parseSlotInstant(end, date),
      parseSlotInstant(start, date),
    );
    if (mins <= 0) return '';
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  } catch {
    return '';
  }
}

interface AvailableSlotsPickerProps {
  selectedDate: string;
  slots?: TimeSlot[];
  isLoading: boolean;
  selectedSlotId: string;
  onSelectSlot: (slotId: string) => void;
  onPickAnotherDate: () => void;
}

export default function AvailableSlotsPicker({
  selectedDate,
  slots,
  isLoading,
  selectedSlotId,
  onSelectSlot,
  onPickAnotherDate,
}: AvailableSlotsPickerProps) {
  const [period, setPeriod] = useState<Period>('all');

  const availableSlots = useMemo(
    () => (slots ?? []).filter((s) => s.isAvailable),
    [slots],
  );

  const filteredSlots = useMemo(() => {
    if (period === 'all') return availableSlots;
    return availableSlots.filter((s) => slotPeriod(s.startTime, selectedDate) === period);
  }, [availableSlots, period, selectedDate]);

  const grouped = useMemo(() => {
    const order: Exclude<Period, 'all'>[] = ['morning', 'afternoon', 'evening'];
    const map = new Map<Exclude<Period, 'all'>, TimeSlot[]>();
    for (const key of order) map.set(key, []);
    for (const slot of filteredSlots) {
      map.get(slotPeriod(slot.startTime, selectedDate))!.push(slot);
    }
    return order
      .map((key) => ({ key, slots: map.get(key)! }))
      .filter((g) => g.slots.length > 0);
  }, [filteredSlots, selectedDate]);

  const periodCounts = useMemo(() => {
    const counts = { morning: 0, afternoon: 0, evening: 0 };
    for (const slot of availableSlots) {
      counts[slotPeriod(slot.startTime, selectedDate)] += 1;
    }
    return counts;
  }, [availableSlots, selectedDate]);

  const selectedSlot = availableSlots.find((s) => s.id === selectedSlotId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-[72px] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-gradient-to-br from-primary/5 via-background to-muted/40 p-4">
        <div className="flex gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Selected day</p>
            <p className="truncate text-base font-semibold text-foreground">{formatDate(selectedDate, 'EEEE, d MMMM yyyy')}</p>
            <p className="mt-1 text-xs text-muted-foreground">Times shown in your local timezone</p>
          </div>
        </div>
        <Badge variant="secondary" className="shrink-0 tabular-nums">
          {availableSlots.length} open
        </Badge>
      </div>

      {!availableSlots.length ? (
        <EmptyState
          icon={CalendarX}
          title="No openings this day"
          description="Try another date — the doctor may be off, fully booked, or outside working hours."
          className="py-10"
        >
          <Button type="button" variant="outline" size="sm" onClick={onPickAnotherDate}>
            Choose a different date
          </Button>
        </EmptyState>
      ) : (
        <>
          <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <TabsList className="grid h-auto w-full grid-cols-4 gap-1 p-1">
              <TabsTrigger value="all" className="text-xs sm:text-sm py-2">
                All ({availableSlots.length})
              </TabsTrigger>
              {(Object.keys(PERIOD_META) as Exclude<Period, 'all'>[]).map((key) => (
                <TabsTrigger key={key} value={key} className="text-xs sm:text-sm py-2" disabled={periodCounts[key] === 0}>
                  {PERIOD_META[key].label} ({periodCounts[key]})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <ScrollArea className="max-h-[min(340px,50vh)] pr-3">
            <div className="space-y-5 pb-1">
              {period === 'all' ? (
                grouped.map(({ key, slots: groupSlots }) => {
                  const Icon = PERIOD_META[key].icon;
                  return (
                    <section key={key} className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <Icon className="h-3.5 w-3.5" />
                        {PERIOD_META[key].label}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {groupSlots.map((slot) => (
                          <SlotCard
                            key={slot.id}
                            slot={slot}
                            date={selectedDate}
                            selected={selectedSlotId === slot.id}
                            onSelect={() => onSelectSlot(slot.id)}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })
              ) : filteredSlots.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {filteredSlots.map((slot) => (
                    <SlotCard
                      key={slot.id}
                      slot={slot}
                      date={selectedDate}
                      selected={selectedSlotId === slot.id}
                      onSelect={() => onSelectSlot(slot.id)}
                    />
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No slots in this part of the day. Try &quot;All&quot; or another date.
                </p>
              )}
            </div>
          </ScrollArea>
        </>
      )}

      {selectedSlot && (
        <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">Your time</p>
            <p className="text-sm font-semibold text-foreground">
              {slotDisplayTime(selectedSlot.startTime, selectedDate)}
              <span className="mx-1.5 font-normal text-muted-foreground">→</span>
              {slotDisplayTime(selectedSlot.endTime, selectedDate)}
            </p>
          </div>
          <Badge variant="outline" className="hidden sm:inline-flex gap-1 shrink-0">
            <Clock className="h-3 w-3" />
            {slotDurationLabel(selectedSlot.startTime, selectedSlot.endTime, selectedDate) || 'Slot'}
          </Badge>
        </div>
      )}
    </div>
  );
}

function SlotCard({
  slot,
  date,
  selected,
  onSelect,
}: {
  slot: TimeSlot;
  date: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const duration = slotDurationLabel(slot.startTime, slot.endTime, date);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col items-start rounded-xl border px-3 py-3 text-left transition-all',
        'hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        selected
          ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40'
          : 'border-border bg-card',
      )}
    >
      {selected && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="h-3 w-3" />
        </span>
      )}
      <span className={cn('text-base font-semibold tabular-nums', selected && 'text-primary')}>
        {slotDisplayTime(slot.startTime, date)}
      </span>
      <span className="mt-0.5 text-xs text-muted-foreground">
        until {slotDisplayTime(slot.endTime, date)}
      </span>
      {duration && (
        <span className="mt-2 inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground group-hover:bg-background">
          {duration}
        </span>
      )}
    </button>
  );
}
