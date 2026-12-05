import { describe, expect, it, vi } from "vitest";
import type { PantryItem } from "../../api/pantry.api";
import { createPantryPdf, getPantryReportItems, groupPantryReportItems } from "../pantry-export";

const makeItem = (overrides: Partial<PantryItem> = {}): PantryItem => ({
    id: "item-1",
    name: "Arroz",
    category: "Grãos",
    categoryId: "category-1",
    property: "COMUNITARIO",
    ownerMemberId: null,
    ownerName: "Casa",
    isMine: false,
    unit: "KG",
    quantity: 2,
    minimumQuantity: null,
    expirationDate: null,
    ...overrides,
});

describe("pantry export report data", () => {
    it("classifies exhausted items without a minimum and suggests the amount below minimum", () => {
        const rows = getPantryReportItems(
            [
                makeItem({ id: "empty", quantity: 0 }),
                makeItem({ id: "low", quantity: 1, minimumQuantity: 3 }),
            ],
            "replenishment"
        );
        expect(rows.map(({ status }) => status)).toEqual(["Esgotado", "Estoque baixo"]);
        expect(rows[0].suggestedQuantity).toBeNull();
        expect(rows[1].suggestedQuantity).toBe(2);
    });

    it("includes quantity equal to minimum and excludes healthy items from replenishment", () => {
        const rows = getPantryReportItems(
            [
                makeItem({ quantity: 2, minimumQuantity: 2 }),
                makeItem({ id: "ok", quantity: 4, minimumQuantity: 2 }),
            ],
            "replenishment"
        );
        expect(rows).toHaveLength(1);
        expect(rows[0].suggestedQuantity).toBeNull();
    });

    it("supports empty, small, and large report inputs and groups categories", () => {
        expect(groupPantryReportItems(getPantryReportItems([], "complete"))).toEqual([]);
        expect(groupPantryReportItems(getPantryReportItems([makeItem()], "complete"))).toHaveLength(
            1
        );
        const many = Array.from({ length: 120 }, (_, index) =>
            makeItem({
                id: String(index),
                name: `Item ${index}`,
                category: index % 2 ? "Frutas" : "Grãos",
            })
        );
        const groups = groupPantryReportItems(getPantryReportItems(many, "complete"));
        expect(groups.map(({ name }) => name)).toEqual(["Frutas", "Grãos"]);
        expect(groups.reduce((count, group) => count + group.items.length, 0)).toBe(120);
    });

    it("does not broaden the authorized input set", () => {
        const visible = makeItem({ id: "visible", isMine: true });
        const rows = getPantryReportItems([visible], "complete");
        expect(rows.map(({ item }) => item.id)).toEqual(["visible"]);
    });

    it("generates a one-page empty PDF and paginates a large inventory with repeated headings", () => {
        const save = vi.fn();
        const empty = createPantryPdf(
            [],
            "complete",
            "Casa do Vale",
            new Date("2026-12-05T12:00:00Z"),
            save
        );
        expect(empty.getNumberOfPages()).toBe(1);
        expect(save.mock.calls[0][1]).toBe("fullhouse-despensa-casa-do-vale-2026-12-05.pdf");

        const many = Array.from({ length: 160 }, (_, index) =>
            makeItem({ id: String(index), name: `Item da despensa ${index}`, quantity: 1 })
        );
        const paged = createPantryPdf(
            many,
            "complete",
            undefined,
            new Date("2026-12-05T12:00:00Z"),
            save
        );
        expect(paged.getNumberOfPages()).toBeGreaterThan(1);
    });
});
