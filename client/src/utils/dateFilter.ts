import { format } from "date-fns";

export type DatePreset = "all" | "today" | "7d" | "month" | "custom";

export interface DateRangeValue {
    startDate: string;
    endDate: string;
}

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad2 = (value: number): string => String(value).padStart(2, "0");

/**
 * Formats a Date into a local YYYY-MM-DD string suitable for <input type="date">.
 */
export const formatLocalDateInput = (date: Date): string =>
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/**
 * Parses a YYYY-MM-DD string into local calendar parts if and only if it represents a real date.
 */
const parseLocalDateParts = (
    value: string
): { year: number; month: number; day: number } | null => {
    const match = DATE_INPUT_PATTERN.exec(value.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const probe = new Date(year, month - 1, day);
    if (
        probe.getFullYear() !== year ||
        probe.getMonth() !== month - 1 ||
        probe.getDate() !== day
    ) {
        return null;
    }

    return { year, month, day };
};

/**
 * Parses a YYYY-MM-DD string into a local midnight `Date` if valid, otherwise `null`.
 */
export const parseLocalDate = (value: string): Date | null => {
    const parts = parseLocalDateParts(value);
    if (!parts) return null;
    return new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0);
};

/**
 * Returns the browser's current UTC offset in minutes (e.g. +390 for UTC+06:30).
 */
export const getLocalUtcOffsetMinutes = (referenceDate: Date = new Date()): number => {
    const offset = -referenceDate.getTimezoneOffset();
    return offset === 0 ? 0 : offset;
};

/**
 * Checks whether a string is a valid YYYY-MM-DD calendar date.
 */
export const isValidDateInput = (value: string | null | undefined): value is string => {
    if (!value) return false;
    return parseLocalDateParts(value) !== null;
};

/**
 * Sanitizes a raw URL date parameter into a valid YYYY-MM-DD string or "".
 */
export const sanitizeDateParam = (value: string | null): string =>
    isValidDateInput(value) ? value.trim() : "";

/**
 * Returns the local YYYY-MM-DD start/end bounds for a quick preset.
 */
export const getPresetDateRange = (
    preset: Exclude<DatePreset, "custom">,
    referenceDate: Date = new Date()
): DateRangeValue => {
    if (preset === "all") {
        return { startDate: "", endDate: "" };
    }

    const today = new Date(
        referenceDate.getFullYear(),
        referenceDate.getMonth(),
        referenceDate.getDate()
    );
    const endDate = formatLocalDateInput(today);

    if (preset === "today") {
        return { startDate: endDate, endDate };
    }

    if (preset === "7d") {
        const start = new Date(today);
        start.setDate(start.getDate() - 6);
        return { startDate: formatLocalDateInput(start), endDate };
    }

    // "month": 1st day of the current month through today
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: formatLocalDateInput(monthStart), endDate };
};

/**
 * Determines which quick preset matches the active startDate / endDate pair.
 */
export const detectDatePreset = (
    startDate: string,
    endDate: string,
    referenceDate: Date = new Date()
): DatePreset => {
    if (!startDate && !endDate) return "all";

    const presets: Array<Exclude<DatePreset, "all" | "custom">> = [
        "today",
        "7d",
        "month",
    ];
    for (const preset of presets) {
        const range = getPresetDateRange(preset, referenceDate);
        if (range.startDate === startDate && range.endDate === endDate) {
            return preset;
        }
    }

    return "custom";
};

/**
 * Converts a local YYYY-MM-DD date string to the ISO UTC timestamp of local 00:00:00.000.
 */
export const toLocalStartOfDayIso = (dateStr: string): string | undefined => {
    const parts = parseLocalDateParts(dateStr);
    if (!parts) return undefined;
    return new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0).toISOString();
};

/**
 * Converts a local YYYY-MM-DD date string to the ISO UTC timestamp of local 23:59:59.999.
 */
export const toLocalEndOfDayIso = (dateStr: string): string | undefined => {
    const parts = parseLocalDateParts(dateStr);
    if (!parts) return undefined;
    return new Date(parts.year, parts.month - 1, parts.day, 23, 59, 59, 999).toISOString();
};

/**
 * Formats an active date range into a compact human-readable label for summary strips.
 */
export const formatDateRangeLabel = (
    startDate: string,
    endDate: string,
    referenceDate: Date = new Date()
): string | undefined => {
    if (!startDate && !endDate) return undefined;

    const preset = detectDatePreset(startDate, endDate, referenceDate);
    if (preset === "today") return "Today";
    if (preset === "7d") return "Last 7 Days";
    if (preset === "month") return "This Month";

    const startParts = startDate ? parseLocalDateParts(startDate) : null;
    const endParts = endDate ? parseLocalDateParts(endDate) : null;

    const startObj = startParts
        ? new Date(startParts.year, startParts.month - 1, startParts.day)
        : null;
    const endObj = endParts
        ? new Date(endParts.year, endParts.month - 1, endParts.day)
        : null;

    if (startObj && endObj) {
        if (startDate === endDate) {
            return format(startObj, "MMM d, yyyy");
        }
        const sameYear = startObj.getFullYear() === endObj.getFullYear();
        return `${format(startObj, sameYear ? "MMM d" : "MMM d, yyyy")} – ${format(
            endObj,
            "MMM d, yyyy"
        )}`;
    }

    if (startObj) return `From ${format(startObj, "MMM d, yyyy")}`;
    if (endObj) return `Until ${format(endObj, "MMM d, yyyy")}`;
    return undefined;
};
