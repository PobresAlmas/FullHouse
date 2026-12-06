import { describe, expect, it, vi } from "vitest";
import SettingsRoute from "../page";

const navigation = vi.hoisted(() => ({
    redirect: vi.fn((href: string): never => {
        throw new Error(`REDIRECT:${href}`);
    }),
}));

vi.mock("next/navigation", () => ({ redirect: navigation.redirect }));
vi.mock("@/features/settings/components/SettingsPage", () => ({
    SettingsPage: () => null,
}));

describe("legacy listing links from settings", () => {
    it("redirects a members listing deep link to the independent management page", async () => {
        navigation.redirect.mockClear();
        await expect(
            SettingsRoute({
                searchParams: Promise.resolve({ section: "members", listingId: "listing 1" }),
            })
        ).rejects.toThrow("REDIRECT:/listings?listingId=listing%201");
        expect(navigation.redirect).toHaveBeenCalledWith("/listings?listingId=listing%201");
    });
});
