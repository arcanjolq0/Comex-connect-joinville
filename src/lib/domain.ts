export const applicationStatuses = [
  "SENT",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED_BY_STUDENT",
] as const;

export type ApplicationStatusValue = (typeof applicationStatuses)[number];

const recruiterTransitions: Readonly<
  Record<ApplicationStatusValue, readonly ApplicationStatusValue[]>
> = {
  SENT: ["IN_REVIEW", "SHORTLISTED", "INTERVIEW", "APPROVED", "REJECTED"],
  IN_REVIEW: ["SHORTLISTED", "INTERVIEW", "APPROVED", "REJECTED"],
  SHORTLISTED: ["IN_REVIEW", "INTERVIEW", "APPROVED", "REJECTED"],
  INTERVIEW: ["IN_REVIEW", "SHORTLISTED", "APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
  CANCELLED_BY_STUDENT: [],
};

const studentCancellableStatuses = new Set<ApplicationStatusValue>([
  "SENT",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
]);

export function nextRecruiterApplicationStatuses(
  current: ApplicationStatusValue,
) {
  return recruiterTransitions[current];
}

export function canRecruiterTransitionApplication(
  from: ApplicationStatusValue,
  to: ApplicationStatusValue,
) {
  return recruiterTransitions[from].includes(to);
}

export function canStudentCancelApplication(status: ApplicationStatusValue) {
  return studentCancellableStatuses.has(status);
}

export function normalizeCnpj(value: string) {
  return value.replace(/\D/g, "");
}

function calculateCnpjDigit(base: string, weights: readonly number[]) {
  const total = base
    .split("")
    .reduce((sum, digit, index) => sum + Number(digit) * weights[index], 0);
  const remainder = total % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function isValidCnpj(value: string) {
  const digits = normalizeCnpj(value);

  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
    return false;
  }

  const firstDigit = calculateCnpjDigit(
    digits.slice(0, 12),
    [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  );
  const secondDigit = calculateCnpjDigit(
    `${digits.slice(0, 12)}${firstDigit}`,
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  );

  return digits.endsWith(`${firstDigit}${secondDigit}`);
}

export function isBeforeClosingDate(closesAt: Date | null, now = new Date()) {
  return closesAt === null || closesAt.getTime() > now.getTime();
}

export function parseClosingDate(
  value: string,
  timeZone = "America/Sao_Paulo",
) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return new Date(Number.NaN);
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));

  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return new Date(Number.NaN);
  }

  const targetWallClock = Date.UTC(year, month - 1, day, 23, 59, 59, 999);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  let utcTimestamp = targetWallClock;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date(utcTimestamp))
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)]),
    );
    const representedWallClock = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
      999,
    );

    utcTimestamp += targetWallClock - representedWallClock;
  }

  return new Date(utcTimestamp);
}
