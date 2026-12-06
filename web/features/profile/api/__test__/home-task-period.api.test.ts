import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { getHomeTaskPeriod, updateHomeTaskPeriod } from "../home-task-period.api";

vi.mock("@/services/api", () => ({ api: { get: vi.fn(), patch: vi.fn() } }));

describe("home task period API", () => {
    beforeEach(() => vi.clearAllMocks());

    it("loads the authenticated user's preference", async () => {
        vi.mocked(api.get).mockResolvedValue({ data: { period: "MONTH" } });
        await expect(getHomeTaskPeriod()).resolves.toBe("MONTH");
        expect(api.get).toHaveBeenCalledWith("/users/me/home-task-period");
    });

    it("persists the selected period and propagates errors", async () => {
        vi.mocked(api.patch).mockResolvedValue({ data: { period: "WEEK" } });
        await expect(updateHomeTaskPeriod("WEEK")).resolves.toBe("WEEK");
        expect(api.patch).toHaveBeenCalledWith("/users/me/home-task-period", { period: "WEEK" });

        const error = new Error("offline");
        vi.mocked(api.patch).mockRejectedValue(error);
        await expect(updateHomeTaskPeriod("MONTH")).rejects.toBe(error);
    });
});
