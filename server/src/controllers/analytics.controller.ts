import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import * as analyticsService from "../services/analytics.service";
import * as exportService from "../services/export.service";
import { ORDER_EXPORT_COLUMNS } from "../services/export.service";
import { writeOrdersExcelStream } from "../utils/export.utils";
import { logger } from "../utils/logger";
import { normalizeDateRangeQuery } from "../utils/dateRange.utils";

const EXCEL_MIME_TYPE =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const getQueryString = (value: unknown): string | undefined =>
    typeof value === "string" ? value : undefined;

const buildExportFilename = (scope: string, status: string): string => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const statusSlug = status === "all" ? "all-statuses" : status.toLowerCase();
    return `order_report_${scope}_${statusSlug}_${dateStamp}.xlsx`;
};

/**
 * @desc Get comprehensive dashboard statistics
 * @route GET /api/v1/admin/analytics/dashboard
 */
export const getDashboardOverview = asyncHandler(async (req: Request, res: Response) => {
    const dateRange = normalizeDateRangeQuery({
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        tzOffsetMinutes: req.query.tzOffsetMinutes,
    });

    const [stats, salesTrend] = await Promise.all([
        analyticsService.getDashboardStats(dateRange),
        analyticsService.getMonthlySalesTrend(dateRange),
    ]);

    res.status(200).json({
        success: true,
        message: "Dashboard statistics retrieved successfully",
        data: {
            ...stats,
            salesTrend,
        },
    });
});

/**
 * @desc Export Formatted Excel (.xlsx) Order Report using Streaming Architecture
 * @route GET /api/v1/admin/analytics/export-orders
 */
export const exportOrderReport = asyncHandler(async (req: Request, res: Response) => {
    const { filters, rows, closeCursor } = exportService.getOrderExportSource({
        startDate: getQueryString(req.query.startDate),
        endDate: getQueryString(req.query.endDate),
        scope: getQueryString(req.query.scope),
        status: getQueryString(req.query.status),
        paymentStatus: getQueryString(req.query.paymentStatus),
        paymentMethod: getQueryString(req.query.paymentMethod),
        settlementStatus: getQueryString(req.query.settlementStatus),
    });

    const filename = buildExportFilename(filters.scope, filters.status);

    res.setHeader("Content-Type", EXCEL_MIME_TYPE);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Cache-Control", "no-store");

    // Stream: MongoDB Cursor -> Row Formatter -> ExcelJS WorkbookWriter -> HTTP Response
    try {
        await writeOrdersExcelStream(res, ORDER_EXPORT_COLUMNS, rows, {
            sheetName: "Orders Report",
            creator: "LaptopVerse",
            shouldAbort: () => res.destroyed || res.writableEnded,
        });
    } catch (error) {
        await closeCursor().catch(() => {});

        const isClientDisconnect = res.destroyed;
        if (!isClientDisconnect) {
            logger.error({ err: error, filters }, "Order Excel export stream failed");
        }

        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                message: "Error generating Excel export report",
            });
        } else if (!res.writableEnded) {
            res.end();
        }
    }
});
