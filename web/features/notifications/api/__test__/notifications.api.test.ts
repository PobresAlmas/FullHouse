import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { getNotifications, subscribeNotifications } from "../notifications.api";

vi.mock("@/services/api", () => ({ api: { get: vi.fn() } }));

let lastEventSource: { url: string; withCredentials: boolean } | undefined;

describe("notifications API client", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        lastEventSource = undefined;
        class FakeEventSource {
            url: string;
            withCredentials: boolean;
            onmessage: ((event: MessageEvent) => void) | null = null;
            onerror: ((event: Event) => void) | null = null;

            constructor(url: string, options?: EventSourceInit) {
                this.url = url;
                this.withCredentials = options?.withCredentials ?? false;
                lastEventSource = {
                    url: this.url,
                    withCredentials: this.withCredentials,
                };
            }

            close() {}
        }
        vi.stubGlobal("EventSource", FakeEventSource);
    });

    it("requests the first page with the bounded default page size", async () => {
        const response = { items: [], unreadCount: 0, nextCursor: null };
        vi.mocked(api.get).mockResolvedValue({ data: response });

        await expect(getNotifications()).resolves.toEqual(response);
        expect(api.get).toHaveBeenCalledWith("/notifications", { params: { limit: 20 } });
    });

    it("requests a subsequent cursor page", async () => {
        vi.mocked(api.get).mockResolvedValue({
            data: { items: [], unreadCount: 0, nextCursor: null },
        });

        await getNotifications(10, "cursor-id");
        expect(api.get).toHaveBeenCalledWith("/notifications", {
            params: { limit: 10, cursor: "cursor-id" },
        });
    });

    it("requests only unread notifications when requested", async () => {
        vi.mocked(api.get).mockResolvedValue({
            data: { items: [], unreadCount: 0, nextCursor: null },
        });

        await getNotifications(10, undefined, true);
        expect(api.get).toHaveBeenCalledWith("/notifications", {
            params: { limit: 10, unreadOnly: true },
        });
    });

    it("subscribes to notifications through the same-origin API proxy", () => {
        const close = subscribeNotifications(vi.fn());
        expect(lastEventSource?.url).toBe("/backend/notifications/stream");
        expect(lastEventSource?.withCredentials).toBe(true);
        expect(close).toBeTypeOf("function");
        close();
    });
});
