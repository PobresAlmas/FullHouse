import { UsersController } from "./users.controller.js";
import { UsersService } from "./users.service.js";

describe("UsersController", () => {
    let service: {
        findAll: ReturnType<typeof vi.fn>;
        updateAvatar: ReturnType<typeof vi.fn>;
        getHomeTaskPeriod: ReturnType<typeof vi.fn>;
        updateHomeTaskPeriod: ReturnType<typeof vi.fn>;
        getTextSize: ReturnType<typeof vi.fn>;
        updateTextSize: ReturnType<typeof vi.fn>;
    };
    let controller: UsersController;

    beforeEach(() => {
        service = {
            findAll: vi.fn().mockResolvedValue([{ id: "u1" }]),
            updateAvatar: vi.fn().mockResolvedValue({ id: "u1" }),
            getHomeTaskPeriod: vi.fn().mockResolvedValue({ period: "DAY" }),
            updateHomeTaskPeriod: vi.fn().mockResolvedValue({ period: "WEEK" }),
            getTextSize: vi.fn().mockResolvedValue({ textSize: "DEFAULT" }),
            updateTextSize: vi.fn().mockResolvedValue({ textSize: "LARGE" }),
        };
        controller = new UsersController(service as unknown as UsersService);
    });

    it("returns all users from the service", async () => {
        await expect(controller.findAll()).resolves.toEqual([{ id: "u1" }]);
        expect(service.findAll).toHaveBeenCalledOnce();
    });

    it("uploads the current user avatar", async () => {
        const file = { originalname: "photo.png" };
        await expect(controller.uploadAvatar(file, { user: { id: "u1" } })).resolves.toEqual({
            id: "u1",
        });
        expect(service.updateAvatar).toHaveBeenCalledWith("u1", file);
    });

    it("propagates avatar update failures", async () => {
        service.updateAvatar.mockRejectedValue(new Error("upload failed"));
        await expect(controller.uploadAvatar({}, { user: { id: "u1" } })).rejects.toThrow(
            "upload failed"
        );
    });

    it("reads and updates the home task period for the current authenticated user", async () => {
        await expect(controller.getHomeTaskPeriod({ id: "u1" })).resolves.toEqual({
            period: "DAY",
        });
        await expect(
            controller.updateHomeTaskPeriod({ id: "u1" }, { period: "WEEK" } as never)
        ).resolves.toEqual({ period: "WEEK" });
        expect(service.getHomeTaskPeriod).toHaveBeenCalledWith("u1");
        expect(service.updateHomeTaskPeriod).toHaveBeenCalledWith("u1", "WEEK");
    });

    it("reads and updates text size for the current authenticated user", async () => {
        await expect(controller.getTextSize({ id: "u1" })).resolves.toEqual({ textSize: "DEFAULT" });
        await expect(
            controller.updateTextSize({ id: "u1" }, { textSize: "LARGE" } as never)
        ).resolves.toEqual({ textSize: "LARGE" });
        expect(service.getTextSize).toHaveBeenCalledWith("u1");
        expect(service.updateTextSize).toHaveBeenCalledWith("u1", "LARGE");
    });
});
