import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock("@/services/api", () => ({ api: { get, patch } }));

import { getTextSizePreference, updateTextSizePreference } from "../text-size.api";

describe("text-size API", () => {
    beforeEach(() => vi.clearAllMocks());

    it("loads the current user's preference", async () => {
        get.mockResolvedValue({ data: { textSize: "LARGE" } });
        await expect(getTextSizePreference()).resolves.toBe("LARGE");
        expect(get).toHaveBeenCalledWith("/users/me/text-size");
    });

    it("updates the current user's preference", async () => {
        patch.mockResolvedValue({ data: { textSize: "EXTRA_LARGE" } });
        await expect(updateTextSizePreference("EXTRA_LARGE")).resolves.toBe("EXTRA_LARGE");
        expect(patch).toHaveBeenCalledWith("/users/me/text-size", { textSize: "EXTRA_LARGE" });
    });
});
