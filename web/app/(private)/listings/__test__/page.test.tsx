import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ListingsRoute from "../page";

vi.mock("@/features/rooms/components/ListingsPage", () => ({
    ListingsPage: ({ requestedListingId }: { requestedListingId?: string }) =>
        createElement("div", null, requestedListingId ?? "Sem anúncio solicitado"),
}));

describe("/listings route", () => {
    it("forwards a notification listing id to the management page", async () => {
        const page = await ListingsRoute({
            searchParams: Promise.resolve({ listingId: "listing-1" }),
        });
        render(page);
        expect(screen.getByText("listing-1")).toBeInTheDocument();
    });

    it("uses the first value when the query contains repeated listing ids", async () => {
        const page = await ListingsRoute({
            searchParams: Promise.resolve({ listingId: ["listing-1", "listing-2"] }),
        });
        render(page);
        expect(screen.getByText("listing-1")).toBeInTheDocument();
    });
});
