export type BreakInterval = {
  startTime: Date;
  endTime: Date | null;
};

/** Rounds a minute count to the nearest configured increment (e.g. 15 min). */
export function roundToIncrement(minutes: number, incrementMinutes: number): number {
  if (incrementMinutes <= 0) return Math.round(minutes);
  return Math.round(minutes / incrementMinutes) * incrementMinutes;
}

/**
 * Sums meal break duration in minutes. Any break still open (no endTime) is
 * treated as running through `now`, then capped at `capMinutes` — the excess
 * is reported via `hadUncappedOverage` so admins can review a forgotten break.
 */
export function totalBreakMinutes(
  breaks: BreakInterval[],
  capMinutes: number,
  now: Date = new Date()
): { minutes: number; hadOverage: boolean } {
  let minutes = 0;
  let hadOverage = false;

  for (const b of breaks) {
    const end = b.endTime ?? now;
    const durationMinutes = Math.max(0, (end.getTime() - b.startTime.getTime()) / 60000);
    if (durationMinutes > capMinutes) {
      hadOverage = true;
      minutes += capMinutes;
    } else {
      minutes += durationMinutes;
    }
  }

  return { minutes, hadOverage };
}

export type HoursResult = {
  rawMinutes: number;
  breakMinutes: number;
  totalMinutes: number;
  roundedMinutes: number;
  hadBreakOverage: boolean;
};

export function computeShiftHours(params: {
  clockIn: Date;
  clockOut: Date;
  breaks: BreakInterval[];
  mealBreakCapMinutes: number;
  roundingIncrementMinutes: number;
}): HoursResult {
  const { clockIn, clockOut, breaks, mealBreakCapMinutes, roundingIncrementMinutes } = params;

  const rawMinutes = Math.max(0, (clockOut.getTime() - clockIn.getTime()) / 60000);
  const { minutes: breakMinutes, hadOverage } = totalBreakMinutes(
    breaks,
    mealBreakCapMinutes,
    clockOut
  );
  const totalMinutes = Math.max(0, rawMinutes - breakMinutes);
  const roundedMinutes = roundToIncrement(totalMinutes, roundingIncrementMinutes);

  return {
    rawMinutes,
    breakMinutes,
    totalMinutes,
    roundedMinutes,
    hadBreakOverage: hadOverage,
  };
}

export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

export function formatHoursMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function isDailyOvertime(roundedMinutes: number, dailyThresholdHours: number): boolean {
  return minutesToHours(roundedMinutes) > dailyThresholdHours;
}

export function isWeeklyOvertime(
  weekTotalMinutesIncludingThis: number,
  weeklyThresholdHours: number
): boolean {
  return minutesToHours(weekTotalMinutesIncludingThis) > weeklyThresholdHours;
}
