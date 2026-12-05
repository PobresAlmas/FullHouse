import { jsPDF } from "jspdf";
import type { PantryItem } from "../api/pantry.api";
import { dateToString, formatQuantity, itemIsLow } from "./pantry.utils";

export type PantryReportType = "complete" | "replenishment";

export interface PantryReportItem {
    item: PantryItem;
    status: "Esgotado" | "Estoque baixo" | null;
    suggestedQuantity: number | null;
}

export interface PantryReportCategory {
    name: string;
    items: PantryReportItem[];
}

export function getPantryReportItems(items: PantryItem[], reportType: PantryReportType) {
    const rows = items.map((item) => ({
        item,
        status:
            item.quantity <= 0
                ? ("Esgotado" as const)
                : itemIsLow(item)
                  ? ("Estoque baixo" as const)
                  : null,
        suggestedQuantity:
            item.minimumQuantity !== null && item.minimumQuantity > item.quantity
                ? item.minimumQuantity - item.quantity
                : null,
    }));
    return reportType === "replenishment" ? rows.filter((row) => row.status !== null) : rows;
}

export function groupPantryReportItems(rows: PantryReportItem[]): PantryReportCategory[] {
    const groups = new Map<string, PantryReportItem[]>();
    for (const row of rows) {
        const category = row.item.category || "Sem categoria";
        groups.set(category, [...(groups.get(category) ?? []), row]);
    }
    return [...groups.entries()]
        .sort(([left], [right]) => left.localeCompare(right, "pt-BR"))
        .map(([name, items]) => ({ name, items }));
}

export function createPantryPdf(
    items: PantryItem[],
    reportType: PantryReportType,
    residenceName?: string,
    now = new Date(),
    save: (document: jsPDF, filename: string) => void = (document, filename) =>
        document.save(filename)
): jsPDF {
    const rows = getPantryReportItems(items, reportType);
    const categories = groupPantryReportItems(rows);
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const left = 42;
    const right = pageWidth - left;
    const title = reportType === "complete" ? "Relatório da despensa" : "Itens para reposição";
    const generatedAt = new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
    }).format(now);
    const header = () => {
        pdf.setFillColor(78, 129, 47);
        pdf.roundedRect(left, 28, 25, 25, 5, 5, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(255, 255, 255);
        pdf.text("F", left + 8, 45);
        pdf.setTextColor(41, 37, 45);
        pdf.text("FullHouse", left + 33, 45);
        if (residenceName) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);
            pdf.setTextColor(110, 104, 114);
            pdf.text(residenceName, right, 44, { align: "right", maxWidth: 300 });
        }
        pdf.setDrawColor(222, 214, 226);
        pdf.line(left, 64, right, 64);
    };
    const newPage = () => {
        pdf.addPage();
        header();
        return 82;
    };
    header();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(20);
    pdf.setTextColor(41, 37, 45);
    pdf.text(title, left, 96);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(110, 104, 114);
    pdf.text(`Gerado em ${generatedAt}`, left, 114);
    let y = 145;

    if (categories.length === 0) {
        pdf.setFontSize(11);
        pdf.setTextColor(41, 37, 45);
        pdf.text(
            reportType === "complete"
                ? "Nenhum item corresponde aos filtros atuais."
                : "Não há itens para reposição nos filtros atuais.",
            left,
            y
        );
    }

    for (const category of categories) {
        if (y > pageHeight - 120) y = newPage();
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.setTextColor(78, 129, 47);
        pdf.text(category.name, left, y);
        y += 16;

        const columns =
            reportType === "complete"
                ? ["Item", "Quantidade", "Tipo / responsável", "Validade / estoque"]
                : ["Item", "Atual / mínimo", "Reposição", "Estado"];
        const columnX = [left, left + 175, left + 285, left + 405];
        const drawTableHeader = () => {
            pdf.setFillColor(248, 246, 249);
            pdf.rect(left, y - 11, right - left, 21, "F");
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(7.5);
            pdf.setTextColor(80, 74, 84);
            columns.forEach((column, index) => pdf.text(column, columnX[index], y + 3));
            y += 18;
        };
        drawTableHeader();

        for (const row of category.items) {
            if (y > pageHeight - 55) {
                y = newPage();
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(10);
                pdf.setTextColor(78, 129, 47);
                pdf.text(`${category.name} (continuação)`, left, y);
                y += 15;
                drawTableHeader();
            }
            const { item } = row;
            const itemName = pdf.splitTextToSize(item.name, 125) as string[];
            const ownerType = pdf.splitTextToSize(
                `${item.property === "COMUNITARIO" ? "Comunitário" : item.property === "PRIVADO" ? "Privado" : "Dono específico"} · ${item.ownerName}`,
                105
            ) as string[];
            const statusText = row.status ?? (itemIsLow(item) ? "Estoque baixo" : "Normal");
            const detail =
                reportType === "complete"
                    ? [
                          formatQuantity(item.quantity, item.unit),
                          ownerType,
                          [dateToString(item.expirationDate), statusText],
                      ]
                    : [
                          `${formatQuantity(item.quantity, item.unit)}${item.minimumQuantity === null ? "" : ` / ${formatQuantity(item.minimumQuantity, item.unit)}`}`,
                          [
                              row.suggestedQuantity === null
                                  ? "—"
                                  : formatQuantity(row.suggestedQuantity, item.unit),
                          ],
                          [row.status ?? "—"],
                      ];
            const lineCount = Math.max(
                itemName.length,
                ...detail.map((part) => (Array.isArray(part) ? part.length : 1))
            );
            const rowHeight = Math.max(22, lineCount * 9 + 8);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(8);
            pdf.setTextColor(41, 37, 45);
            pdf.text(itemName, columnX[0], y);
            pdf.text(String(detail[0]), columnX[1], y);
            pdf.text(detail[1] as string[], columnX[2], y);
            const lastText = (detail[2] as string[]).join(" · ");
            pdf.setTextColor(row.status ? 138 : 110, row.status ? 99 : 104, row.status ? 36 : 114);
            pdf.text(pdf.splitTextToSize(lastText, 110) as string[], columnX[3], y);
            pdf.setDrawColor(238, 233, 240);
            pdf.line(left, y + rowHeight - 7, right, y + rowHeight - 7);
            y += rowHeight;
        }
        y += 12;
    }

    const totalPages = pdf.getNumberOfPages();
    for (let index = 1; index <= totalPages; index += 1) {
        pdf.setPage(index);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(110, 104, 114);
        pdf.text(`FullHouse · ${index} / ${totalPages}`, right, pageHeight - 22, {
            align: "right",
        });
    }
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const residenceSlug =
        residenceName
            ?.toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "despensa";
    save(
        pdf,
        `fullhouse-${reportType === "complete" ? "despensa" : "reposicao"}-${residenceSlug}-${date}.pdf`
    );
    return pdf;
}
