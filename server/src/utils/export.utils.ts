import ExcelJS from "exceljs";
import type { Writable } from "stream";
import type {
    IOrderExportColumnDef,
    OrderExportBadgeColumn,
    OrderExportRow,
} from "../services/export.service";

interface BadgeStyle {
    readonly fillArgb: string;
    readonly fontArgb: string;
}

const EXCEL_THEME = {
    fontName: "Calibri",
    headerFillArgb: "FF1E293B", // Slate 800
    headerFontArgb: "FFFFFFFF", // White
    headerBorderArgb: "FF334155", // Slate 700
    zebraFillArgb: "FFF8FAFC", // Slate 50
    rowFillArgb: "FFFFFFFF", // White
    cellBorderArgb: "FFE2E8F0", // Slate 200
    primaryTextArgb: "FF0F172A", // Slate 900
    orderIdTextArgb: "FF1E3A8A", // Blue 900
    headerRowHeight: 28,
    dataRowHeight: 22,
} as const;

const BADGE_PALETTE = {
    emerald: { fillArgb: "FFDCFCE7", fontArgb: "FF166534" },
    blue: { fillArgb: "FFDBEAFE", fontArgb: "FF1E40AF" },
    amber: { fillArgb: "FFFEF3C7", fontArgb: "FF92400E" },
    orange: { fillArgb: "FFFFEDD5", fontArgb: "FF9A3412" },
    rose: { fillArgb: "FFFEE2E2", fontArgb: "FF991B1B" },
    slate: { fillArgb: "FFF1F5F9", fontArgb: "FF475569" },
} as const satisfies Record<string, BadgeStyle>;

const STATUS_BADGE_STYLES: Readonly<
    Record<OrderExportBadgeColumn, Readonly<Record<string, BadgeStyle>>>
> = {
    "Order Confirmation": {
        Confirmed: BADGE_PALETTE.emerald,
        Pending: BADGE_PALETTE.amber,
        Rejected: BADGE_PALETTE.rose,
    },
    "Order Status": {
        Delivered: BADGE_PALETTE.emerald,
        Shipped: BADGE_PALETTE.blue,
        Processing: BADGE_PALETTE.amber,
        Cancelled: BADGE_PALETTE.rose,
    },
    "Cash Status": {
        "Cash Received": BADGE_PALETTE.emerald,
        "Pending COD": BADGE_PALETTE.orange,
        Unverified: BADGE_PALETTE.slate,
        Cancelled: BADGE_PALETTE.rose,
    },
};

const THIN_CELL_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: EXCEL_THEME.cellBorderArgb } },
    left: { style: "thin", color: { argb: EXCEL_THEME.cellBorderArgb } },
    bottom: { style: "thin", color: { argb: EXCEL_THEME.cellBorderArgb } },
    right: { style: "thin", color: { argb: EXCEL_THEME.cellBorderArgb } },
};

const HEADER_CELL_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: EXCEL_THEME.headerBorderArgb } },
    left: { style: "thin", color: { argb: EXCEL_THEME.headerBorderArgb } },
    bottom: { style: "medium", color: { argb: EXCEL_THEME.headerBorderArgb } },
    right: { style: "thin", color: { argb: EXCEL_THEME.headerBorderArgb } },
};

export interface IExcelExportOptions {
    sheetName?: string;
    creator?: string;
    shouldAbort?: () => boolean;
}

/**
 * Streams order rows into a formatted `.xlsx` workbook directly to the target writable stream
 * using ExcelJS `WorkbookWriter` for constant memory overhead.
 *
 * Included formatting:
 * - Pre-sized column widths (no manual resizing or `###` clipping)
 * - Styled bold dark-slate header row
 * - Frozen top header row
 * - Auto-filter across all columns
 * - Numeric `#,##0` formatting for `Total Price` and `@` text formatting for IDs/phones
 * - Color-coded status badges for `Order Confirmation`, `Order Status`, and `Cash Status`
 */
export const writeOrdersExcelStream = async (
    outputStream: Writable,
    columns: readonly IOrderExportColumnDef[],
    rows: AsyncIterable<OrderExportRow> | Iterable<OrderExportRow>,
    options: IExcelExportOptions = {}
): Promise<number> => {
    const {
        sheetName = "Orders Report",
        creator = "LaptopVerse",
        shouldAbort,
    } = options;

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        stream: outputStream,
        useStyles: true,
        useSharedStrings: true,
    });

    workbook.creator = creator;
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet(sheetName, {
        views: [{ state: "frozen", ySplit: 1, activeCell: "A2" }],
        properties: { defaultRowHeight: EXCEL_THEME.dataRowHeight },
    });

    worksheet.columns = columns.map((col) => ({
        header: col.header,
        key: col.key,
        width: col.width,
        style: col.numFmt ? { numFmt: col.numFmt } : undefined,
    }));

    worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length },
    };

    // Style and commit header row (Row 1)
    const headerRow = worksheet.getRow(1);
    headerRow.height = EXCEL_THEME.headerRowHeight;
    headerRow.eachCell((cell, colNumber) => {
        const colDef = columns[colNumber - 1];
        cell.font = {
            name: EXCEL_THEME.fontName,
            size: 11,
            bold: true,
            color: { argb: EXCEL_THEME.headerFontArgb },
        };
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: EXCEL_THEME.headerFillArgb },
        };
        cell.alignment = {
            vertical: "middle",
            horizontal: colDef?.horizontal ?? "left",
            wrapText: false,
        };
        cell.border = HEADER_CELL_BORDER;
    });
    headerRow.commit();

    let exportedRowCount = 0;

    for await (const rowData of rows) {
        if (shouldAbort?.()) {
            break;
        }

        exportedRowCount += 1;
        const isEvenDataRow = exportedRowCount % 2 === 0;
        const baseFillArgb = isEvenDataRow
            ? EXCEL_THEME.zebraFillArgb
            : EXCEL_THEME.rowFillArgb;

        const row = worksheet.addRow(rowData);
        row.height = EXCEL_THEME.dataRowHeight;

        columns.forEach((colDef, index) => {
            const cell = row.getCell(index + 1);
            const rawValue = rowData[colDef.key];
            const badgeStyle =
                colDef.badgeType && typeof rawValue === "string"
                    ? STATUS_BADGE_STYLES[colDef.badgeType][rawValue]
                    : undefined;

            cell.alignment = {
                vertical: "middle",
                horizontal: colDef.horizontal ?? "left",
                wrapText: Boolean(colDef.wrapText),
            };
            cell.border = THIN_CELL_BORDER;

            if (colDef.numFmt) {
                cell.numFmt = colDef.numFmt;
            }

            if (badgeStyle) {
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: badgeStyle.fillArgb },
                };
                cell.font = {
                    name: EXCEL_THEME.fontName,
                    size: 10,
                    bold: true,
                    color: { argb: badgeStyle.fontArgb },
                };
            } else {
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: baseFillArgb },
                };
                cell.font = {
                    name: EXCEL_THEME.fontName,
                    size: 10,
                    bold: Boolean(colDef.isCurrency || colDef.key === "Order ID"),
                    color: {
                        argb:
                            colDef.key === "Order ID"
                                ? EXCEL_THEME.orderIdTextArgb
                                : EXCEL_THEME.primaryTextArgb,
                    },
                };
            }
        });

        row.commit();
    }

    await worksheet.commit();
    await workbook.commit();

    return exportedRowCount;
};
