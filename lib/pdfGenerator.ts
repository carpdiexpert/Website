import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import checklist from "@/lib/checklist";
import newCarChecklist from "@/lib/new-car-checklist";

// ------------------ HELPERS ------------------

export const calculateRange = (
    checklistResults: any,
    start: number,
    end: number
) => {
    let ok = 0;
    let total = 0;

    for (let i = start; i <= end; i++) {
        const val = checklistResults?.[i.toString()];

        // Skip missing IDs, NA (-1), and object values (like A-E tyres)
        if (
            val === undefined ||
            Number(val) === -1 ||
            typeof val === "object"
        ) {
            continue;
        }

        total++;

        if (Number(val) === 1) {
            ok++;
        }
    }

    return total === 0 ? 0 : Math.round((ok / total) * 100);
};

export const drawWatermark = (doc: jsPDF) => {
    doc.saveGraphicsState();

    doc.setTextColor(148, 163, 184);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(48);

    (doc as any).setGState(
        new (doc as any).GState({
            opacity: 0.06,
        })
    );

    doc.text("CarPDIExpert", 105, 152, {
        align: "center",
        angle: 45,
    });

    doc.restoreGraphicsState();
};

// ============================================================
// THEME PALETTE (MATCHING REFERENCE UI)
// ============================================================

const THEME = {
    navy: [15, 76, 129] as [number, number, number],          // #0F4C81 Primary section header blue
    navyDark: [11, 58, 99] as [number, number, number],       // #0B3A63 Deep blue accent
    softBlueBg: [232, 241, 250] as [number, number, number],  // #E8F1FA Section sub-banner / badge bg
    softBlueText: [15, 76, 129] as [number, number, number],  // #0F4C81
    labelBg: [248, 250, 252] as [number, number, number],     // #F8FAFC Muted label cell bg
    rowAltBg: [248, 250, 252] as [number, number, number],    // #F8FAFC Zebra row bg
    cardBg: [248, 250, 252] as [number, number, number],      // #F8FAFC Summary card bg
    border: [226, 232, 240] as [number, number, number],      // #E2E8F0 Clean hairline border
    textDark: [15, 23, 42] as [number, number, number],       // #0F172A Primary dark text
    textMuted: [100, 116, 139] as [number, number, number],   // #64748B Muted uppercase label text
    textSubtle: [148, 163, 184] as [number, number, number],  // #94A3B8 Subtle dash / secondary text
    okBorder: [22, 163, 74] as [number, number, number],      // #16A34A Green top accent / border
    okBg: [220, 252, 231] as [number, number, number],        // #DCFCE7 Soft green pill fill
    okText: [21, 128, 61] as [number, number, number],        // #15803D Green text
    notOkBorder: [220, 38, 38] as [number, number, number],   // #DC2626 Red top accent / border
    notOkBg: [254, 226, 226] as [number, number, number],     // #FEE2E2 Soft red pill fill
    notOkText: [185, 28, 28] as [number, number, number],     // #B91C1C Red text
    naBg: [241, 245, 249] as [number, number, number],        // #F1F5F9 Neutral grey pill fill
    naText: [100, 116, 139] as [number, number, number],      // #64748B Neutral grey text
    gold: [219, 153, 10] as [number, number, number],         // #DB990A Accent highlight
    white: [255, 255, 255] as [number, number, number],
};

// ============================================================
// REPORT HEADER - CLEAN MODERN HEADER BAR
// ============================================================

const drawReportHeader = (
    doc: jsPDF,
    inspectionNumber: string
) => {
    const pageWidth = 210;
    const marginX = 12;

    doc.setFillColor(...THEME.navy);
    doc.rect(marginX, 6, pageWidth - marginX * 2, 8.5, "F");

    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.15);
    doc.line(68, 6, 68, 14.5);
    doc.line(144, 6, 144, 14.5);

    doc.setTextColor(...THEME.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("CarPDIExpert", marginX + 3, 11.6);

    doc.setFontSize(8.5);
    doc.text("PRE-DELIVERY INSPECTION REPORT", 106, 11.6, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(inspectionNumber || "-", pageWidth - marginX - 3, 11.6, { align: "right" });
};

// ============================================================
// SECTION BANNER HELPER (FULL-WIDTH NAVY BAR LIKE REFERENCE)
// ============================================================

const drawSectionBanner = (
    doc: jsPDF,
    title: string,
    y: number,
    marginX = 12
): number => {
    const width = 210 - marginX * 2;
    const height = 7.5;

    doc.setFillColor(...THEME.navy);
    doc.rect(marginX, y, width, height, "F");

    doc.setTextColor(...THEME.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(title, marginX + 3.5, y + 5.1);

    return y + height;
};

// ============================================================
// KEY-VALUE 2-COLUMN GRID HELPER (MATCHING CUSTOMER/VEHICLE/INFO CARDS)
// ============================================================

const drawKeyValueGrid = (
    doc: jsPDF,
    startY: number,
    rows: Array<[string, string, string, string]>,
    marginX = 12
): number => {
    autoTable(doc, {
        startY,
        margin: { left: marginX, right: marginX },
        theme: "grid",
        tableLineColor: THEME.border,
        tableLineWidth: 0.2,
        styles: {
            font: "helvetica",
            fontSize: 8.2,
            cellPadding: { top: 2.6, bottom: 2.6, left: 3.5, right: 3.5 },
            lineColor: THEME.border,
            lineWidth: 0.2,
            valign: "middle",
            textColor: THEME.textDark,
        },
        columnStyles: {
            0: {
                cellWidth: 40,
                fillColor: THEME.labelBg,
                textColor: THEME.textMuted,
                fontStyle: "bold",
                fontSize: 7.2,
            },
            1: {
                cellWidth: 53,
                fillColor: THEME.white,
                textColor: THEME.textDark,
                fontStyle: "bold",
                fontSize: 8.3,
            },
            2: {
                cellWidth: 40,
                fillColor: THEME.labelBg,
                textColor: THEME.textMuted,
                fontStyle: "bold",
                fontSize: 7.2,
            },
            3: {
                cellWidth: 53,
                fillColor: THEME.white,
                textColor: THEME.textDark,
                fontStyle: "bold",
                fontSize: 8.3,
            },
        },
        body: rows.map(([l1, v1, l2, v2]) => [
            l1 ? l1.toUpperCase() : "",
            v1 || (l1 ? "-" : ""),
            l2 ? l2.toUpperCase() : "",
            v2 || (l2 ? "-" : ""),
        ]),
    });

    return (doc as any).lastAutoTable.finalY;
};

// ------------------ MAIN BUILDER ------------------

export const buildPDF = async ({
    doc,
    report,
    isCustomer = false,
    includeAISummary = false,
}: {
    doc: jsPDF;
    report: any;
    isCustomer?: boolean;
    includeAISummary?: boolean;
}) => {
    const meta = isCustomer ? report.meta : report;
    const booking = meta?.booking || report?.booking || {};
    const reportId =
        report.reportId ||
        meta.reportId ||
        report.id ||
        "";

    const shortReportId = String(reportId)
        .slice(0, 8)
        .toUpperCase();

    const inspectionNumber = reportId
        ? `INS-${shortReportId}-${String(
            new Date().getMonth() + 1
        ).padStart(2, "0")}-${new Date().getFullYear()}`
        : "-";

    // Extract fuel and transmission cleanly for separate Vehicle Details fields
    const rawVehicleTypes = meta.vehicleTypes ?? report.vehicleTypes;
    const selectedVehicleTypes: string[] = Array.isArray(rawVehicleTypes)
        ? rawVehicleTypes.map((value: unknown) => String(value).trim()).filter(Boolean)
        : typeof rawVehicleTypes === "string"
            ? rawVehicleTypes.split(/[,+]/).map((value: string) => value.trim()).filter(Boolean)
            : [];

    const legacyVehicleType = String(meta.vehicleType ?? report.vehicleType ?? "").trim();
    const allVehicleSelections = [
        ...selectedVehicleTypes,
        ...legacyVehicleType.split(/[,+]/).map((value: string) => value.trim()).filter(Boolean),
    ];
    const normalizedSelections = allVehicleSelections.map((value) => value.toLowerCase());

    const detectedFuel = ["petrol", "diesel", "cng", "ev", "hybrid"].find((fuel) =>
        normalizedSelections.includes(fuel)
    );
    const fuelDisplay =
        meta.fuelType ||
        report.fuelType ||
        (detectedFuel
            ? detectedFuel === "cng" || detectedFuel === "ev"
                ? detectedFuel.toUpperCase()
                : `${detectedFuel.charAt(0).toUpperCase()}${detectedFuel.slice(1)}`
            : legacyVehicleType && !/automatic|manual/i.test(legacyVehicleType)
                ? legacyVehicleType
                : "-");

    const isAutomatic =
        normalizedSelections.some(
            (value) => value === "automatic" || value.includes("automatic transmission")
        ) || /\bautomatic\b/i.test(legacyVehicleType);
    const isManual =
        normalizedSelections.some(
            (value) => value === "manual" || value === "mannual" || value.includes("manual transmission")
        ) || /\bmann?ual\b/i.test(legacyVehicleType);

    const transmissionDisplay =
        meta.transmission ||
        report.transmission ||
        (isAutomatic ? "Automatic" : isManual ? "Manual" : "-");

    // Checklist results & comments
    const results = report.checklistResults || {};
    const checklistComments = report?.checklistComments || {};

    const getRawChecklistValue = (id: string) => {
        return results?.[id];
    };

    const getChecklistValue = (id: string): number => {
        const raw = getRawChecklistValue(id);

        if (
            typeof raw === "object" &&
            raw !== null &&
            !Array.isArray(raw)
        ) {
            return Number(
                (raw as any).value ??
                (raw as any).status ??
                (raw as any).result ??
                1
            );
        }

        return Number(raw ?? 1);
    };

    // Clean remark extractor (strips boilerplate prefixes so remarks look crisp like the reference UI)
    const getCleanRemarkText = (id: string, value: number): string => {
        const savedRemark = checklistComments?.[id];
        const raw = getRawChecklistValue(id);
        const rawComment =
            typeof raw === "object" && raw !== null
                ? ((raw as any).comment ??
                    (raw as any).finding ??
                    (raw as any).remarks ??
                    (raw as any).remark ??
                    "")
                : "";

        const fallbackComment =
            report?.comments?.[id] ||
            report?.meta?.comments?.[id] ||
            rawComment ||
            "";

        const source =
            savedRemark !== undefined &&
            savedRemark !== null &&
            String(savedRemark).trim()
                ? String(savedRemark).trim()
                : String(fallbackComment ?? "").trim();

        if (!source || value === -1) return "-";

        const cleaned = source
            .replace(/^Condition Verified\s*-\s*Findings\s*-\s*/i, "")
            .replace(/^Condition Verified\s*-\s*/i, "")
            .replace(/^Condition Verified$/i, "")
            .replace(/^PASSED$/i, "")
            .replace(/^ISSUE\s*-\s*/i, "")
            .replace(/^ISSUE$/i, "")
            .replace(/^Not Applicable$/i, "")
            .trim();

        return cleaned || "-";
    };

    // ============================================================
    // GRADING COUNTS: ONLY THE 399 CHECKPOINTS (EXCLUDE TYRES A-E)
    // Total Checkpoints = 399 - NA
    // OK = 399 - NA - Not OK
    // Not OK = 399 - OK - NA
    // NA = count of -1 among 1..399
    // ============================================================
    const BASE_CHECKPOINTS = 399;
    let naCount = 0;
    let notOkCount = 0;

    for (let i = 1; i <= BASE_CHECKPOINTS; i++) {
        const id = i.toString();
        const raw = getRawChecklistValue(id);

        if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
            const val = getChecklistValue(id);
            if (val === -1) naCount++;
            else if (val === 0) notOkCount++;
            continue;
        }

        const val = getChecklistValue(id);
        if (val === -1) {
            naCount++;
        } else if (val === 0) {
            notOkCount++;
        }
    }

    const totalCheckpoints = Math.max(0, BASE_CHECKPOINTS - naCount);
    const okCount = Math.max(0, BASE_CHECKPOINTS - naCount - notOkCount);
    const verifiedNotOkCount = Math.max(0, BASE_CHECKPOINTS - okCount - naCount);

    const score =
        totalCheckpoints <= 0
            ? 0
            : Math.round((okCount / totalCheckpoints) * 100);

    // ============================================================
    // PAGE 1 - COVER PAGE
    // ============================================================

    const img = new Image();
    img.src = "/pdi-cover.jpg";

    await new Promise<void>((res) => {
        img.onload = () => res();
        img.onerror = () => res();
    });

    if (img.complete && img.naturalWidth > 0) {
        doc.addImage(img, "JPEG", 0, 0, 210, 297);
    }

    drawWatermark(doc);

    // ============================================================
    // PAGE 2 - EXECUTIVE OVERVIEW (MATCHING REFERENCE SCREENSHOT UI)
    // ============================================================

    doc.addPage();
    drawWatermark(doc);

    const marginX = 12;
    const contentWidth = 210 - marginX * 2;
    let cursorY = 13;

    // Document Title + Subtitle with green status dot
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15.5);
    doc.setTextColor(...THEME.textDark);
    doc.text("Pre-Delivery Inspection Report", marginX, cursorY);

    // Report ID badge on top right
    if (inspectionNumber !== "-") {
        doc.setFillColor(...THEME.softBlueBg);
        doc.roundedRect(210 - marginX - 44, cursorY - 4.8, 44, 6.2, 1.5, 1.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(...THEME.navy);
        doc.text(inspectionNumber, 210 - marginX - 22, cursorY - 0.7, { align: "center" });
    }

    cursorY += 4.5;
    doc.setFillColor(...THEME.okBorder);
    doc.circle(marginX + 1.3, cursorY - 1, 1.1, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...THEME.textMuted);
    doc.text("Professional Vehicle Inspection Report", marginX + 4, cursorY);

    cursorY += 3.5;
    doc.setDrawColor(...THEME.border);
    doc.setLineWidth(0.3);
    doc.line(marginX, cursorY, 210 - marginX, cursorY);

    cursorY += 5;

    // ------------------------------------------------------------
    // 1. CUSTOMER DETAILS (CITY FROM BOOKINGS: city, DEALER / SELLER REMOVED)
    // ------------------------------------------------------------
    const rawSlug = String(meta.citySlug || report.citySlug || booking.citySlug || "").trim();
    const formattedSlug = rawSlug
        ? rawSlug
              .split("-")
              .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
              .join(" ")
        : "";

    const cityDisplay =
        meta.city ||
        report.city ||
        booking.city ||
        meta.location ||
        report.location ||
        booking.location ||
        formattedSlug ||
        "-";

    cursorY = drawSectionBanner(doc, "Customer Details", cursorY, marginX);
    cursorY = drawKeyValueGrid(
        doc,
        cursorY,
        [
            [
                "Customer Name",
                meta.name || booking.name || "-",
                "Phone",
                meta.mobile || report.mobile || booking.mobile || meta.phone || "-",
            ],
            [
                "City",
                cityDisplay,
                "",
                "",
            ],
        ],
        marginX
    );

    cursorY += 5;

    // ------------------------------------------------------------
    // 2. VEHICLE DETAILS (VARIANT REMOVED)
    // ------------------------------------------------------------
    cursorY = drawSectionBanner(doc, "Vehicle Details", cursorY, marginX);
    cursorY = drawKeyValueGrid(
        doc,
        cursorY,
        [
            [
                "Brand",
                meta.brand || booking.carBrand || "-",
                "Model",
                meta.model || booking.carModel || "-",
            ],
            [
                "Fuel Type",
                fuelDisplay,
                "Transmission",
                transmissionDisplay,
            ],
            [
                "Year / Mfg",
                `${meta.month || ""} ${meta.year || ""}`.trim() || "-",
                "Odometer",
                meta.odometer ? `${meta.odometer}` : "-",
            ],
            [
                "VIN / Chassis",
                meta.vin || "-",
                "Vehicle Type",
                legacyVehicleType || fuelDisplay || "-",
            ],
        ],
        marginX
    );

    cursorY += 5;

    // ------------------------------------------------------------
    // 3. INSPECTION INFORMATION (PACKAGE USES inspectionLabel, TIME SLOT USES slot)
    // ------------------------------------------------------------
    const reportStatusLabel =
        String(report.status || "").trim() ||
        (report.approved ? "Approved" : "Completed");

    const packageDisplay =
        meta.inspectionLabel ||
        report.inspectionLabel ||
        booking.inspectionLabel ||
        meta.package ||
        report.package ||
        "Standard PDI";

    const timeSlotDisplay =
        meta.slot ||
        report.slot ||
        booking.slot ||
        meta.timeSlot ||
        report.timeSlot ||
        booking.timeSlot ||
        "-";

    cursorY = drawSectionBanner(doc, "Inspection Information", cursorY, marginX);
    cursorY = drawKeyValueGrid(
        doc,
        cursorY,
        [
            [
                "Inspection Type",
                "Pre-Delivery Inspection (PDI)",
                "Package",
                packageDisplay,
            ],
            [
                "Inspection Date",
                meta.date || booking.date || "-",
                "Time Slot",
                timeSlotDisplay,
            ],
            [
                "Inspector",
                meta.inspector || booking.inspectorName || meta.assignedTo || "-",
                "Result / Score",
                `${reportStatusLabel} (${score}% Health)`,
            ],
        ],
        marginX
    );

    cursorY += 5;

    // ------------------------------------------------------------
    // 4. INSPECTION SUMMARY (399 POINTS - NA; TYRES A-E EXCLUDED)
    // ------------------------------------------------------------
    cursorY = drawSectionBanner(doc, "Inspection Summary", cursorY, marginX);
    cursorY += 2.5;

    const kpiGap = 3;
    const totalBoxW = 56;
    const okBoxW = 56;
    const notOkBoxW = 42;
    const naBoxW = contentWidth - totalBoxW - okBoxW - notOkBoxW - kpiGap * 3;
    const kpiH = 22;

    const kpiCards = [
        {
            x: marginX,
            w: totalBoxW,
            value: String(totalCheckpoints),
            label: "TOTAL CHECKPOINTS",
            accentColor: THEME.navy,
            valueColor: THEME.navy,
        },
        {
            x: marginX + totalBoxW + kpiGap,
            w: okBoxW,
            value: String(okCount),
            label: "OK",
            accentColor: THEME.okBorder,
            valueColor: THEME.textDark,
        },
        {
            x: marginX + totalBoxW + okBoxW + kpiGap * 2,
            w: notOkBoxW,
            value: String(verifiedNotOkCount),
            label: "NOT OK",
            accentColor: THEME.notOkBorder,
            valueColor: THEME.textDark,
        },
        {
            x: marginX + totalBoxW + okBoxW + notOkBoxW + kpiGap * 3,
            w: naBoxW,
            value: String(naCount),
            label: "N/A",
            accentColor: THEME.textSubtle,
            valueColor: THEME.textDark,
        },
    ];

    kpiCards.forEach((card) => {
        doc.setFillColor(...THEME.cardBg);
        doc.setDrawColor(...THEME.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(card.x, cursorY, card.w, kpiH, 1.5, 1.5, "FD");

        doc.setFillColor(...card.accentColor);
        doc.rect(card.x, cursorY, card.w, 1.3, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(...card.valueColor);
        doc.text(card.value, card.x + card.w / 2, cursorY + 11.5, { align: "center" });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.3);
        doc.setTextColor(...THEME.textMuted);
        doc.text(card.label, card.x + card.w / 2, cursorY + 17.5, { align: "center" });
    });

    cursorY += kpiH + 5;

    // ------------------------------------------------------------
    // 5. SYSTEM-WISE HEALTH BREAKDOWN BAR
    // ------------------------------------------------------------
    const systemScores = [
        { label: "Engine", val: calculateRange(results, 1, 107) },
        { label: "Transmission", val: calculateRange(results, 108, 136) },
        { label: "Exterior Body", val: calculateRange(results, 137, 294) },
        { label: "Interior & Safety", val: calculateRange(results, 295, 349) },
        { label: "Brakes & Susp.", val: calculateRange(results, 350, 392) },
        { label: "Wheels & Tyres", val: calculateRange(results, 393, 399) },
    ];

    const sysGap = 2.2;
    const sysCardW = (contentWidth - sysGap * (systemScores.length - 1)) / systemScores.length;
    const sysCardH = 15;

    systemScores.forEach((sys, idx) => {
        const sx = marginX + idx * (sysCardW + sysGap);
        doc.setFillColor(...THEME.white);
        doc.setDrawColor(...THEME.border);
        doc.setLineWidth(0.2);
        doc.roundedRect(sx, cursorY, sysCardW, sysCardH, 1.2, 1.2, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6);
        doc.setTextColor(...THEME.textMuted);
        doc.text(sys.label.toUpperCase(), sx + sysCardW / 2, cursorY + 5.5, {
            align: "center",
            maxWidth: sysCardW - 2,
        });

        const scoreColor =
            sys.val >= 85
                ? THEME.okText
                : sys.val >= 65
                    ? THEME.navy
                    : THEME.notOkText;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...scoreColor);
        doc.text(`${sys.val}%`, sx + sysCardW / 2, cursorY + 12, { align: "center" });
    });

    cursorY += sysCardH + 6;

    // ============================================================
    // 6. PDI ISSUES SUMMARY (CONTINUOUS NUMBERED POINTS, NO TABLE)
    // ============================================================

    const issuePoints: string[] = [];
    const checkpointLookup: Array<{ id: string; text: string }> = [];

    checklist.forEach((section) => {
        section.items.forEach((item: any, index: number) => {
            const id =
                typeof item === "object" && item.label
                    ? String(item.label)
                    : String(section.startNo + index);

            const text = String(
                typeof item === "object" ? item.text : item
            ).trim();

            if (text) {
                checkpointLookup.push({ id, text });
            }

            if (typeof item === "object" && item.type === "TYRE") {
                return;
            }

            const val = getChecklistValue(id);

            if (val === 0) {
                const remark = getCleanRemarkText(id, val);
                issuePoints.push(
                    remark !== "-"
                        ? `${text} - ${remark}`
                        : text
                );
            }
        });
    });

    const inspectorComments =
        report.inspectorComments ||
        report.meta?.inspectorComments ||
        [];

    const normalizeInspectorComment = (value: unknown): string => {
        const raw = String(value ?? "").trim();
        if (!raw) return "";

        if (/^\d{1,4}(?:\s|[.)-])/.test(raw)) {
            return raw.replace(/^(\d{1,4})\s+/, "$1\u00A0");
        }

        const matches = checkpointLookup
            .filter(({ text }) => raw.toLowerCase().startsWith(text.toLowerCase()))
            .sort((a, b) => b.text.length - a.text.length);

        if (!matches.length) return raw;

        const checkpoint = matches[0];
        const remainder = raw.slice(checkpoint.text.length).trim();
        const numberMatch = remainder.match(/^-\s*(\d{1,4})(?:\s+(.*))?$/);

        if (numberMatch) {
            const serial = numberMatch[1];
            const trailingText = (numberMatch[2] || "").trim();
            const duplicateCheckpoint =
                trailingText.toLowerCase() === checkpoint.text.toLowerCase();
            const extra =
                trailingText && !duplicateCheckpoint ? ` - ${trailingText}` : "";
            return `${serial}\u00A0${checkpoint.text}${extra}`;
        }

        return `${checkpoint.id}\u00A0${checkpoint.text}${remainder ? ` ${remainder}` : ""}`;
    };

    if (Array.isArray(inspectorComments)) {
        inspectorComments.forEach((comment: unknown) => {
            const normalized = normalizeInspectorComment(comment);
            if (normalized) {
                issuePoints.push(normalized);
            }
        });
    }

    if (issuePoints.length > 0) {
        const bottomLimit = 282;
        const lineHeight = 4.2;
        const itemGap = 1.6;
        const numColWidth = 9;
        const textX = marginX + 2.5 + numColWidth;
        const textMaxWidth = contentWidth - 5 - numColWidth;

        if (cursorY + 18 > bottomLimit) {
            doc.addPage();
            drawReportHeader(doc, inspectionNumber);
            drawWatermark(doc);
            cursorY = 20;
        }

        cursorY = drawSectionBanner(
            doc,
            `PDI Issues Summary (${issuePoints.length})`,
            cursorY,
            marginX
        );
        cursorY += 4.5;

        issuePoints.forEach((point, idx) => {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.3);
            const wrappedLines: string[] = doc.splitTextToSize(point, textMaxWidth);
            const blockHeight = wrappedLines.length * lineHeight + itemGap;

            if (cursorY + blockHeight > bottomLimit) {
                doc.addPage();
                drawReportHeader(doc, inspectionNumber);
                drawWatermark(doc);
                cursorY = drawSectionBanner(
                    doc,
                    "PDI Issues Summary (Continued)",
                    20,
                    marginX
                );
                cursorY += 4.5;
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.3);
            doc.setTextColor(...THEME.notOkText);
            doc.text(`${idx + 1}.`, marginX + 2.5, cursorY);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.3);
            doc.setTextColor(...THEME.textDark);
            doc.text(wrappedLines, textX, cursorY);

            cursorY += blockHeight;
        });

        cursorY += 3;
    }

    // ============================================================
    // ADMIN AI EXECUTIVE SUMMARY (PAGINATED FOR LONG SUMMARIES)
    // ============================================================

    if (includeAISummary && report?.aiGeneratedSummary) {
        const ai = report.aiGeneratedSummary;

        const summarySections = [
            {
                label: "OVERALL CONDITION",
                value: String(ai.overallCondition || "-").trim() || "-",
            },
            {
                label: "KEY HIGHLIGHTS",
                value: String(ai.keyHighlights || "-").trim() || "-",
            },
            {
                label: "CRITICAL ISSUES",
                value: String(ai.criticalIssues || "-").trim() || "-",
            },
            {
                label: "RECOMMENDATIONS",
                value: String(ai.recommendations || "-").trim() || "-",
            },
            {
                label: "VERDICT",
                value: String(ai.verdict || "-").trim() || "-",
            },
        ];

        const bottomLimit = 278;
        const labelColW = 44;
        const valueColW = contentWidth - labelColW;
        const cellPadX = 3.5;
        const cellPadY = 3.5;
        const lineHeight = 4.1;

        const drawSummaryBanner = (continued: boolean): number => {
            doc.addPage();
            drawReportHeader(doc, inspectionNumber);
            drawWatermark(doc);

            const title = continued
                ? "AI Summary and Recommendations (Continued)"
                : "AI Summary and Recommendations";
            return drawSectionBanner(doc, title, 20, marginX) + 3;
        };

        let summaryY = drawSummaryBanner(false);

        for (const sec of summarySections) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.8);
            const allBodyLines: string[] = doc.splitTextToSize(
                sec.value,
                valueColW - cellPadX * 2
            );

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);
            const baseLabelLines: string[] = doc.splitTextToSize(
                sec.label,
                labelColW - cellPadX * 2
            );

            let lineOffset = 0;
            let firstChunk = true;

            while (lineOffset < allBodyLines.length) {
                let availableHeight = bottomLimit - summaryY;
                if (availableHeight < 18) {
                    summaryY = drawSummaryBanner(true);
                    availableHeight = bottomLimit - summaryY;
                }

                const maxLines = Math.max(
                    1,
                    Math.floor((availableHeight - cellPadY * 2) / lineHeight)
                );
                const chunkLines = allBodyLines.slice(lineOffset, lineOffset + maxLines);
                const displayLabel = firstChunk
                    ? baseLabelLines
                    : doc.splitTextToSize(`${sec.label} (CONT.)`, labelColW - cellPadX * 2);

                const lineCount = Math.max(displayLabel.length, chunkLines.length);
                const rowHeight = Math.max(11, cellPadY * 2 + lineCount * lineHeight);

                if (summaryY + rowHeight > bottomLimit && summaryY > 31) {
                    summaryY = drawSummaryBanner(true);
                    continue;
                }

                // Label cell
                doc.setFillColor(...THEME.softBlueBg);
                doc.setDrawColor(...THEME.border);
                doc.setLineWidth(0.25);
                doc.rect(marginX, summaryY, labelColW, rowHeight, "FD");

                // Value cell
                doc.setFillColor(...THEME.white);
                doc.rect(marginX + labelColW, summaryY, valueColW, rowHeight, "FD");

                // Label text
                doc.setFont("helvetica", "bold");
                doc.setFontSize(8);
                doc.setTextColor(...THEME.navy);
                doc.text(displayLabel, marginX + cellPadX, summaryY + cellPadY + 2.8);

                // Value text
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8.8);
                doc.setTextColor(...THEME.textDark);
                doc.text(
                    chunkLines,
                    marginX + labelColW + cellPadX,
                    summaryY + cellPadY + 2.8
                );

                summaryY += rowHeight;
                lineOffset += chunkLines.length;
                firstChunk = false;

                if (lineOffset < allBodyLines.length) {
                    summaryY = drawSummaryBanner(true);
                }
            }
        }

        // Keep the authorized inspector signature and certified seal together.
        // If there is insufficient room after the summary, move both to a new page.
        const signatureBlockHeight = 52;
        if (summaryY + signatureBlockHeight > bottomLimit) {
            summaryY = drawSummaryBanner(true);
        }

        const signatureX = 142;
        const signatureWidth = 52;
        const signatureTitleY = summaryY + 10;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(...THEME.navy);
        doc.text(
            "AUTHORIZED INSPECTOR SIGNATURE",
            signatureX + signatureWidth / 2,
            signatureTitleY,
            { align: "center" }
        );

        const signatureLineY = signatureTitleY + 8;
        doc.setDrawColor(...THEME.navy);
        doc.setLineWidth(0.5);
        doc.line(signatureX, signatureLineY, signatureX + signatureWidth, signatureLineY);

        const sealImage = new Image();
        sealImage.src = "/carpdiexpert-certified-seal.png";

        await new Promise<void>((resolve) => {
            sealImage.onload = () => resolve();
            sealImage.onerror = () => resolve();
        });

        const sealSize = 28;
        const sealX = signatureX + signatureWidth / 2 - sealSize / 2;
        const sealY = signatureLineY + 4;

        if (sealImage.complete && sealImage.naturalWidth > 0) {
            doc.addImage(sealImage, "PNG", sealX, sealY, sealSize, sealSize);
        }
    }

    // ============================================================
    // PHOTO POINTS REFERENCE PAGE
    // ============================================================

    const secondPage = new Image();
    secondPage.src = "/car_photo_points.jpg";

    await new Promise<void>((res) => {
        secondPage.onload = () => res();
        secondPage.onerror = () => res();
    });

    if (secondPage.complete && secondPage.naturalWidth > 0) {
        doc.addPage();
        doc.addImage(secondPage, "JPEG", 0, 0, 210, 297);
        drawWatermark(doc);
    }

    // ============================================================
    // DETAILED INSPECTION CHECKLIST (EXACT REFERENCE UI DESIGN)
    // ============================================================

    doc.addPage();
    drawReportHeader(doc, inspectionNumber);
    drawWatermark(doc);

    const getTyreConditionForPDF = (depthValue: string | number): string => {
        const depth = Number(depthValue);
        if (!Number.isFinite(depth) || depth <= 0) return "No Tread";
        if (depth >= 6.5) return "Excellent";
        if (depth >= 5.5) return "Good";
        if (depth >= 4.5) return "Average";
        if (depth >= 3.5) return "Fair";
        if (depth >= 2.5) return "Poor";
        if (depth >= 1.0) return "Critical";
        return "Unsafe";
    };

    type ChecklistPDFRow = {
        id: string;
        item: string;
        status: "NOT OK" | "OK" | "N/A" | "VISIBLE" | "NOT VISIBLE";
        remarks: string;
    };

    const allSections: {
        section: string;
        rows: ChecklistPDFRow[];
    }[] = [];

    checklist.forEach((section) => {
        const sectionRows: ChecklistPDFRow[] = [];

        section.items.forEach((item: any, index: number) => {
            const id =
                typeof item === "object" && item.label
                    ? String(item.label)
                    : String(section.startNo + index);

            const text =
                typeof item === "object" ? item.text : item;

            if (typeof item === "object" && item.type === "TYRE") {
                const tyre = report?.tyreData?.[id];

                const spareUnavailable =
                    id === "E" && tyre?.available === false;

                const manufacturingDateVisible =
                    tyre?.manufacturingDateVisible !== false;

                const week = manufacturingDateVisible
                    ? tyre?.week || "-"
                    : "-";

                const year = manufacturingDateVisible
                    ? tyre?.year || "-"
                    : "-";

                const depth = tyre?.depth || "-";
                const manufacturer = tyre?.manufacturer || "-";
                const tyreCondition = spareUnavailable
                    ? ""
                    : tyre?.condition ||
                        (depth !== "-" && depth !== ""
                            ? getTyreConditionForPDF(depth)
                            : "");

                const tyreDetails = spareUnavailable
                    ? "- / - • - mm • -"
                    : `${week}/${year} • ${depth} mm • ${manufacturer}${tyreCondition ? ` (${tyreCondition})` : ""}`;

                sectionRows.push({
                    id,
                    item: text,
                    status: spareUnavailable
                        ? "N/A"
                        : manufacturingDateVisible
                            ? "VISIBLE"
                            : "NOT VISIBLE",
                    remarks: tyreDetails,
                });
                return;
            }

            const val = getChecklistValue(id);
            const cleanRemark = getCleanRemarkText(id, val);

            if (val === 0) {
                sectionRows.push({
                    id,
                    item: text,
                    status: "NOT OK",
                    remarks: cleanRemark,
                });
            } else if (val === -1) {
                sectionRows.push({
                    id,
                    item: text,
                    status: "N/A",
                    remarks: "-",
                });
            } else {
                sectionRows.push({
                    id,
                    item: text,
                    status: "OK",
                    remarks: cleanRemark,
                });
            }
        });

        allSections.push({
            section: section.section,
            rows: sectionRows,
        });
    });

    let checklistStartY = drawSectionBanner(doc, "Detailed Inspection", 19, marginX);
    checklistStartY += 2.5;

    const tableBody: any[] = [];

    allSections.forEach((sec) => {
        tableBody.push([
            {
                content: sec.section,
                colSpan: 4,
                styles: {
                    fillColor: THEME.softBlueBg,
                    textColor: THEME.softBlueText,
                    fontStyle: "bold",
                    fontSize: 9,
                    halign: "center",
                    valign: "middle",
                    cellPadding: { top: 2.6, bottom: 2.6, left: 4, right: 4 },
                },
            },
        ]);

        sec.rows.forEach((row) => {
            tableBody.push([
                `# ${row.id}`,
                row.item,
                row.status,
                row.remarks,
            ]);
        });
    });

    autoTable(doc, {
        startY: checklistStartY,
        margin: {
            left: marginX,
            right: marginX,
            top: 19,
            bottom: 12,
        },
        theme: "grid",
        tableLineColor: THEME.border,
        tableLineWidth: 0.2,
        head: [
            [
                "NO.",
                "INSPECTION CHECKPOINT",
                "STATUS",
                "INSPECTOR REMARKS",
            ],
        ],
        body: tableBody,
        headStyles: {
            fillColor: THEME.navyDark,
            textColor: THEME.white,
            fontStyle: "bold",
            fontSize: 7.5,
            halign: "left",
            valign: "middle",
            cellPadding: { top: 2.4, bottom: 2.4, left: 3, right: 3 },
        },
        styles: {
            font: "helvetica",
            fontSize: 8,
            cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
            valign: "middle",
            overflow: "linebreak",
            lineColor: THEME.border,
            lineWidth: 0.2,
            minCellHeight: 8.5,
        },
        columnStyles: {
            0: {
                cellWidth: 14,
                halign: "left",
                textColor: THEME.textMuted,
                fontStyle: "bold",
                fontSize: 7.5,
            },
            1: {
                cellWidth: 88,
                halign: "left",
                textColor: THEME.textDark,
                fontStyle: "bold",
                fontSize: 8.1,
            },
            2: {
                cellWidth: 26,
                halign: "center",
                fontStyle: "bold",
                fontSize: 7,
            },
            3: {
                cellWidth: 58,
                halign: "left",
                textColor: THEME.textMuted,
                fontStyle: "normal",
                fontSize: 7.4,
            },
        },
        didParseCell: (data: any) => {
            if (data.section !== "body") return;

            const firstCell = Array.isArray(data.row.raw) ? data.row.raw[0] : null;
            if (firstCell && typeof firstCell === "object" && firstCell.colSpan === 4) {
                return;
            }

            const isEven = data.row.index % 2 === 1;
            data.cell.styles.fillColor = isEven ? THEME.rowAltBg : THEME.white;

            if (data.column.index === 2) {
                data.cell.styles.textColor = isEven ? THEME.rowAltBg : THEME.white;
            }

            if (data.column.index === 3) {
                const statusVal = String(data.row.raw?.[2] || "").trim();
                const remarkVal = String(data.cell.raw || "").trim();
                if (remarkVal === "-" || remarkVal === "Not Available") {
                    data.cell.styles.textColor = THEME.textSubtle;
                } else if (statusVal === "NOT OK" || statusVal === "NOT VISIBLE") {
                    data.cell.styles.textColor = THEME.notOkText;
                } else {
                    data.cell.styles.textColor = THEME.textMuted;
                }
            }
        },
        didDrawCell: (data: any) => {
            if (data.section !== "body" || data.column.index !== 2) return;

            const firstCell = Array.isArray(data.row.raw) ? data.row.raw[0] : null;
            if (firstCell && typeof firstCell === "object" && firstCell.colSpan === 4) {
                return;
            }

            const status = String(data.cell.raw || "").trim();
            if (!status) return;

            const badgeW = 22;
            const badgeH = 4.8;
            const badgeX = data.cell.x + (data.cell.width - badgeW) / 2;
            const badgeY = data.cell.y + (data.cell.height - badgeH) / 2;

            let fill = THEME.okBg;
            let border = THEME.okBorder;
            let text = THEME.okText;

            if (status === "NOT OK" || status === "NOT VISIBLE") {
                fill = THEME.notOkBg;
                border = THEME.notOkBorder;
                text = THEME.notOkText;
            } else if (status === "N/A") {
                fill = THEME.naBg;
                border = THEME.border;
                text = THEME.naText;
            }

            doc.setFillColor(...fill);
            doc.setDrawColor(...border);
            doc.setLineWidth(0.25);
            doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.1, 1.1, "FD");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.1);
            doc.setTextColor(...text);
            doc.text(
                status,
                badgeX + badgeW / 2,
                badgeY + badgeH / 2 + 1.1,
                { align: "center" }
            );
        },
        willDrawPage: () => {
            drawReportHeader(doc, inspectionNumber);
            drawWatermark(doc);
        },
    });

    // ============================================================
    // TYRE CONDITION MAP PAGE
    // ============================================================

    doc.addPage();
    drawReportHeader(doc, inspectionNumber);
    drawWatermark(doc);

    const tyreMap = report?.tyreData || {};

    const tyreConditionForMap = (depthValue: string | number) => {
        const depth = Number(depthValue);
        if (!Number.isFinite(depth) || depth <= 0) return "No Tread";
        if (depth >= 6.5) return "Excellent";
        if (depth >= 5.5) return "Good";
        if (depth >= 4.5) return "Average";
        if (depth >= 3.5) return "Fair";
        if (depth >= 2.5) return "Poor";
        if (depth >= 1.0) return "Critical";
        return "Unsafe";
    };

    const tyreConditionColor = (
        condition: string
    ): [number, number, number] => {
        switch (condition) {
            case "Excellent":
                return [16, 185, 129];
            case "Good":
                return [22, 163, 74];
            case "Average":
                return [234, 179, 8];
            case "Fair":
                return [249, 115, 22];
            case "Poor":
                return [239, 68, 68];
            case "Critical":
            case "Not Visible":
                return [220, 38, 38];
            case "Unsafe":
            case "No Tread":
                return [127, 29, 29];
            default:
                return [100, 116, 139];
        }
    };

    const tyreMapItems = [
        {
            id: "D",
            title: "LHS FRONT TYRE",
            x: 12,
            y: 38,
            targetX: 58,
            targetY: 72,
        },
        {
            id: "A",
            title: "RHS FRONT TYRE",
            x: 144,
            y: 38,
            targetX: 152,
            targetY: 72,
        },
        {
            id: "C",
            title: "LHS REAR TYRE",
            x: 12,
            y: 112,
            targetX: 58,
            targetY: 125,
        },
        {
            id: "B",
            title: "RHS REAR TYRE",
            x: 144,
            y: 112,
            targetX: 152,
            targetY: 125,
        },
        {
            id: "E",
            title: "SPARE TYRE",
            x: 78,
            y: 163,
            targetX: 105,
            targetY: 145,
            noConnector: true,
        },
    ];

    drawSectionBanner(doc, "Tyre Condition Report", 19, marginX);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(...THEME.textMuted);
    doc.text(
        "Tyre condition is interpreted automatically from the recorded tread depth.",
        105,
        31.5,
        { align: "center" }
    );

    const tyreMapImage = new Image();
    tyreMapImage.src = "/car_tyres.jpg";

    await new Promise<void>((resolve) => {
        tyreMapImage.onload = () => resolve();
        tyreMapImage.onerror = () => resolve();
    });

    if (tyreMapImage.complete && tyreMapImage.naturalWidth > 0) {
        doc.addImage(tyreMapImage, "JPEG", 53, 48, 104, 125);
    }

    const drawTyreCard = (item: typeof tyreMapItems[number]) => {
        const tyre = tyreMap?.[item.id] || {};
        const spareUnavailable =
            item.id === "E" && tyre?.available === false;
        const manufacturingDateVisible =
            tyre?.manufacturingDateVisible !== false;

        const depth = tyre?.depth || "";
        // Manufacturing-date visibility is independent of tread condition.
        // Tread depth still determines the condition when the date is hidden.
        const condition = spareUnavailable
            ? "-"
            : tyre?.condition ||
                (depth ? tyreConditionForMap(depth) : "No Tread");
        const conditionColor = spareUnavailable
            ? THEME.textMuted
            : tyreConditionColor(condition);

        const week = spareUnavailable
            ? "-"
            : manufacturingDateVisible
                ? tyre?.week || "-"
                : "-";
        const year = spareUnavailable
            ? "-"
            : manufacturingDateVisible
                ? tyre?.year || "-"
                : "-";
        const manufacturer = spareUnavailable
            ? "-"
            : tyre?.manufacturer || "-";
        const depthText = spareUnavailable
            ? "-"
            : depth
                ? `${depth} mm`
                : "-";

        const cardW = 54;
        const cardH = 42;
        const headerH = 7;

        if (!item.noConnector) {
            doc.setDrawColor(180, 190, 205);
            doc.setLineDashPattern([1.5, 1.5], 0);

            const lineStartX = item.x < 100 ? item.x + cardW : item.x;
            const lineStartY = item.y + cardH / 2;

            doc.line(lineStartX, lineStartY, item.targetX, item.targetY);
            doc.setLineDashPattern([], 0);
        }

        doc.setFillColor(...THEME.white);
        doc.setDrawColor(...THEME.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(item.x, item.y, cardW, cardH, 2, 2, "FD");

        doc.setFillColor(...THEME.navy);
        doc.roundedRect(item.x, item.y, cardW, headerH, 2, 2, "F");
        doc.rect(item.x, item.y + headerH - 2, cardW, 2, "F");

        doc.setTextColor(...THEME.white);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text(item.title, item.x + cardW / 2, item.y + 4.8, {
            align: "center",
        });

        doc.setTextColor(...conditionColor);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text(
            condition.toUpperCase(),
            item.x + 2.5,
            item.y + 13,
            spareUnavailable ? { maxWidth: cardW - 5 } : undefined
        );

        doc.setTextColor(...THEME.textMuted);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.3);
        doc.text(
            spareUnavailable
                ? "Mfg / Make: -"
                : `Mfg / Make: ${week}/${year} ${manufacturer}`,
            item.x + 2.5,
            item.y + 19,
            { maxWidth: cardW - 5 }
        );
        doc.text(
            spareUnavailable
                ? "Depth: -  |  Score: -"
                : `Depth: ${depthText}  |  Score: ${tyre?.score ?? 0}%`,
            item.x + 2.5,
            item.y + 25
        );
        doc.text(
            spareUnavailable
                ? "Range: -"
                : "Range: See tread condition legend below",
            item.x + 2.5,
            item.y + 31
        );
        doc.text(
            spareUnavailable
                ? "Action: -"
                : condition === "No Tread" || condition === "Unsafe"
                    ? "Action: Replacement recommended."
                    : "Action: Normal operation.",
            item.x + 2.5,
            item.y + 37
        );
    };

    tyreMapItems.forEach(drawTyreCard);

    const legendStartY = 214;

    doc.setTextColor(...THEME.navy);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("TREAD RANGE, CONDITION & ESTIMATED KM", 105, legendStartY, {
        align: "center",
    });

    autoTable(doc, {
        startY: legendStartY + 3.5,
        margin: { left: 28, right: 28, bottom: 8 },
        theme: "grid",
        tableLineColor: THEME.border,
        tableLineWidth: 0.2,
        head: [["TREAD DEPTH", "CONDITION", "KM RANGE", "SCORE"]],
        body: [
            ["6.5 mm and above", "Excellent", "40,000 - 50,000 km", "100%"],
            ["5.5 - 6.49 mm", "Good", "30,000 - 40,000 km", "80%"],
            ["4.5 - 5.49 mm", "Average", "20,000 - 30,000 km", "60%"],
            ["3.5 - 4.49 mm", "Fair", "10,000 - 20,000 km", "40%"],
            ["2.5 - 3.49 mm", "Poor", "5,000 - 10,000 km", "20%"],
            ["1.0 - 2.49 mm", "Critical", "0 - 5,000 km", "10%"],
            ["Below 1.0 mm", "Unsafe", "0 km", "0%"],
            ["0 / invalid", "No Tread", "0 km", "0%"],
        ],
        styles: {
            fontSize: 6.5,
            cellPadding: 1.3,
            minCellHeight: 5.2,
            valign: "middle",
            halign: "center",
            lineColor: THEME.border,
            lineWidth: 0.2,
        },
        headStyles: {
            fillColor: THEME.navy,
            textColor: THEME.white,
            fontStyle: "bold",
            fontSize: 6.6,
            cellPadding: 1.5,
        },
        columnStyles: {
            0: { cellWidth: 44 },
            1: { cellWidth: 34 },
            2: { cellWidth: 54 },
            3: { cellWidth: 22 },
        },
        didParseCell: (data: any) => {
            if (data.section !== "body" || data.column.index !== 1) return;
            const condition = String(data.cell.raw || "");
            data.cell.styles.textColor = tyreConditionColor(condition);
            data.cell.styles.fontStyle = "bold";
        },
        didDrawPage: () => {
            drawWatermark(doc);
        },
    });

    // ============================================================
    // LAST PAGE - NEW CAR DELIVERY / PDI CHECKLIST GUIDELINES
    // ============================================================

    doc.addPage();
    drawReportHeader(doc, inspectionNumber);
    drawWatermark(doc);

    const pageWidth = 210;
    const columnGap = 4;
    const columnWidth = (pageWidth - marginX * 2 - columnGap) / 2;
    const leftX = marginX;
    const rightX = marginX + columnWidth + columnGap;
    const topY = 31;

    drawSectionBanner(doc, "Pre-Delivery Checkup Guidelines for Customer", 19, marginX);

    const drawCompactText = (
        text: string,
        x: number,
        y: number,
        width: number
    ): number => {
        const fontSize = 6.1;
        const lineHeight = 3.05;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(fontSize);
        doc.setTextColor(...THEME.textDark);

        const words = text.split(/\s+/);
        const lines: string[] = [];
        let currentLine = "";

        words.forEach((word) => {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            if (!currentLine || doc.getTextWidth(testLine) <= width) {
                currentLine = testLine;
            } else {
                lines.push(currentLine);
                currentLine = word;
            }
        });

        if (currentLine) {
            lines.push(currentLine);
        }

        lines.forEach((line, index) => {
            const isLastLine = index === lines.length - 1;
            if (isLastLine || !line.includes(" ")) {
                doc.text(line, x, y + index * lineHeight);
                return;
            }

            const wordsInLine = line.split(" ");
            const wordsWidth = wordsInLine.reduce(
                (total, word) => total + doc.getTextWidth(word),
                0
            );
            const spacing = (width - wordsWidth) / (wordsInLine.length - 1);
            let cursorX = x;

            wordsInLine.forEach((word) => {
                doc.text(word, cursorX, y + index * lineHeight);
                cursorX += doc.getTextWidth(word) + spacing;
            });
        });

        return y + lines.length * lineHeight;
    };

    const drawSectionHeader = (
        section: (typeof newCarChecklist)[number],
        x: number,
        y: number
    ): number => {
        const headerHeight = 6.8;

        doc.setFillColor(...THEME.softBlueBg);
        doc.setDrawColor(...THEME.border);
        doc.setLineWidth(0.2);
        doc.roundedRect(x, y, columnWidth, headerHeight, 1.2, 1.2, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(...THEME.navy);
        doc.text(section.title.trim(), x + 3, y + 4.6);

        return y + headerHeight;
    };

    const drawCompactSection = (
        section: (typeof newCarChecklist)[number],
        x: number,
        y: number
    ): number => {
        const headerBottom = drawSectionHeader(section, x, y);
        let currentY = headerBottom + 3;
        const textX = x + 3;
        const textWidth = columnWidth - 6;

        if (section.subtitle) {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.2);
            doc.setTextColor(...THEME.textMuted);
            doc.text(section.subtitle, textX, currentY);
            currentY += 3.5;
        }

        section.items.forEach((item, index) => {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.1);
            doc.setTextColor(...THEME.navy);
            doc.text(item.title.trim(), textX, currentY);

            currentY += 2.8;

            currentY = drawCompactText(
                item.description.trim(),
                textX,
                currentY,
                textWidth
            );

            currentY += 1.2;

            if (index < section.items.length - 1) {
                doc.setDrawColor(...THEME.border);
                doc.setLineWidth(0.15);
                doc.line(textX, currentY, x + columnWidth - 3, currentY);
                currentY += 1.2;
            }
        });

        return currentY;
    };

    const leftSections = [
        newCarChecklist[0],
        newCarChecklist[1],
        newCarChecklist[5],
    ].filter(Boolean);

    const rightSections = [
        newCarChecklist[2],
        newCarChecklist[3],
        newCarChecklist[4],
    ].filter(Boolean);

    let leftY = topY;
    leftSections.forEach((section) => {
        leftY = drawCompactSection(section, leftX, leftY);
        leftY += 3;
    });

    let rightY = topY;
    rightSections.forEach((section) => {
        rightY = drawCompactSection(section, rightX, rightY);
        rightY += 3;
    });

    drawWatermark(doc);
};