import { AppError } from "./error.utils";

export type TrendGranularity = "hour" | "day" | "month";

export interface IDateRangeQueryInput {
    startDate?: unknown;
    endDate?: unknown;
    tzOffsetMinutes?: unknown;
}

export interface INormalizedDateRange {
    startDate?: Date;
    endDate?: Date;
    timezone: string;
    tzOffsetMinutes: number;
    hasFilter: boolean;
    createdAtMatch?: {
        $gte?: Date;
        $lte?: Date;
    };
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_TZ_OFFSET_MINUTES = -12 * 60; // UTC-12:00
const MAX_TZ_OFFSET_MINUTES = 14 * 60; // UTC+14:00
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Formats a validated UTC offset in minutes (e.g. 390 for Myanmar UTC+06:30)
 * into a MongoDB-compatible ISO 8601 offset string ("+06:30", "-05:00", "+00:00").
 */
export const formatMongoTimezoneOffset = (offsetMinutes: number): string => {
    if (
        !Number.isInteger(offsetMinutes) ||
        offsetMinutes < MIN_TZ_OFFSET_MINUTES ||
        offsetMinutes > MAX_TZ_OFFSET_MINUTES
    ) {
        throw new AppError("Invalid tzOffsetMinutes parameter", 400);
    }

    const sign = offsetMinutes >= 0 ? "+" : "-";
    const absMinutes = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absMinutes / 60)).padStart(2, "0");
    const minutes = String(absMinutes % 60).padStart(2, "0");

    return `${sign}${hours}:${minutes}`;
};

const parseTimezoneOffsetMinutes = (raw: unknown): number => {
    if (raw === undefined || raw === null || raw === "") {
        return 0;
    }

    if (typeof raw !== "string" && typeof raw !== "number") {
        throw new AppError("Invalid tzOffsetMinutes parameter", 400);
    }

    const trimmed = String(raw).trim();
    if (!trimmed) return 0;

    const parsed = Number(trimmed);
    if (
        !Number.isInteger(parsed) ||
        parsed < MIN_TZ_OFFSET_MINUTES ||
        parsed > MAX_TZ_OFFSET_MINUTES
    ) {
        throw new AppError("Invalid tzOffsetMinutes parameter", 400);
    }

    return parsed === 0 ? 0 : parsed;
};

/**
 * Parses either a calendar date (`YYYY-MM-DD`) or a full ISO 8601 timestamp
 * into a validated `Date` boundary.
 */
export const parseDateBoundary = (
    rawValue: string,
    fieldName: "startDate" | "endDate",
    boundary: "start" | "end",
    tzOffsetMinutes = 0
): Date => {
    const trimmed = rawValue.trim();
    const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);

    if (dateOnlyMatch) {
        const year = Number(dateOnlyMatch[1]);
        const month = Number(dateOnlyMatch[2]);
        const day = Number(dateOnlyMatch[3]);

        const utcProbe =
            boundary === "start"
                ? new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
                : new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));

        if (
            utcProbe.getUTCFullYear() !== year ||
            utcProbe.getUTCMonth() !== month - 1 ||
            utcProbe.getUTCDate() !== day
        ) {
            throw new AppError(`Invalid ${fieldName} date format`, 400);
        }

        return new Date(utcProbe.getTime() - tzOffsetMinutes * MS_PER_MINUTE);
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
        throw new AppError(`Invalid ${fieldName} date format`, 400);
    }

    return parsed;
};

const parseOptionalDateParam = (
    raw: unknown,
    fieldName: "startDate" | "endDate",
    boundary: "start" | "end",
    tzOffsetMinutes: number
): Date | undefined => {
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw !== "string") {
        throw new AppError(`Invalid ${fieldName} date format`, 400);
    }
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    return parseDateBoundary(trimmed, fieldName, boundary, tzOffsetMinutes);
};

/**
 * Normalizes and validates optional `startDate`, `endDate`, and `tzOffsetMinutes`
 * query parameters for admin analytics endpoints.
 */
export const normalizeDateRangeQuery = (
    input: IDateRangeQueryInput = {}
): INormalizedDateRange => {
    const tzOffsetMinutes = parseTimezoneOffsetMinutes(input.tzOffsetMinutes);
    const timezone = formatMongoTimezoneOffset(tzOffsetMinutes);

    const startDate = parseOptionalDateParam(
        input.startDate,
        "startDate",
        "start",
        tzOffsetMinutes
    );
    const endDate = parseOptionalDateParam(
        input.endDate,
        "endDate",
        "end",
        tzOffsetMinutes
    );

    if (startDate && endDate && startDate > endDate) {
        throw new AppError("startDate cannot be after endDate", 400);
    }

    const hasFilter = Boolean(startDate || endDate);
    const createdAtMatch = hasFilter
        ? {
              ...(startDate ? { $gte: startDate } : {}),
              ...(endDate ? { $lte: endDate } : {}),
          }
        : undefined;

    return {
        startDate,
        endDate,
        timezone,
        tzOffsetMinutes,
        hasFilter,
        createdAtMatch,
    };
};

/**
 * Selects the clearest chart bucket size for an active date range:
 * - <= ~1.5 days (single-day presets like "Today"): hourly buckets (24 points)
 * - <= 92 days ("Last 7 Days", "This Month", quarter): daily buckets
 * - > 92 days or open-ended "Until X": monthly buckets
 */
export const resolveTrendGranularity = (
    range: INormalizedDateRange,
    referenceNow: Date = new Date()
): TrendGranularity => {
    if (!range.startDate) {
        return "month";
    }

    const effectiveEnd = range.endDate ?? referenceNow;
    const spanMs = Math.max(0, effectiveEnd.getTime() - range.startDate.getTime());
    const spanDays = spanMs / MS_PER_DAY;

    if (spanDays <= 1.5) {
        return "hour";
    }
    if (spanDays <= 92) {
        return "day";
    }
    return "month";
};

export const getMongoTrendDateFormat = (
    granularity: TrendGranularity
): "%Y-%m-%dT%H" | "%Y-%m-%d" | "%Y-%m" => {
    switch (granularity) {
        case "hour":
            return "%Y-%m-%dT%H";
        case "day":
            return "%Y-%m-%d";
        case "month":
            return "%Y-%m";
    }
};
