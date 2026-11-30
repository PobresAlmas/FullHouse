import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { App } from "supertest/types.js";
import { ExpensesController } from "../src/expenses/expenses.controller.js";
import { ExpensesService } from "../src/expenses/expenses.service.js";
import { createAuthenticatedTestApp } from "./utils/authenticated-test-app.js";

const USER_ID = "821f394d-6215-48b4-89a9-0af953ba8a76";
const HOME_ID = "4ca328bc-3d0c-4ce7-a26a-e827684cc634";
const EXPENSE_ID = "bc3c5c4b-3f52-4faf-9341-2370fcde6cee";
const MEMBER_ID = "821f394d-6215-48b4-89a9-0af953ba8a77";
const payload = {
    description: "Conta de energia",
    amount: "119.87",
    date: "2026-10-11",
    homeId: HOME_ID,
    subgroupId: null,
    paymentStatus: "PENDING",
};
const expense = {
    id: EXPENSE_ID,
    description: "Conta de energia",
    amount: "119.87",
    date: "2026-10-11",
    subgroup: null,
    paymentStatus: "PENDING",
    paidBy: null,
    paidAt: null,
};

describe("Expenses HTTP API (e2e)", () => {
    let app: INestApplication<App>;
    let authenticatedCookie: () => Promise<string>;
    const expensesService = {
        findAvailableHomes: vi.fn(),
        findAvailableSubgroups: vi.fn(),
        findHomeMembers: vi.fn(),
        getHomeInsights: vi.fn(),
        createSubgroup: vi.fn(),
        findAll: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
    };

    beforeEach(async () => {
        vi.resetAllMocks();
        expensesService.findAvailableHomes.mockResolvedValue([{ id: HOME_ID, name: "Grifinória" }]);
        expensesService.findAvailableSubgroups.mockResolvedValue([]);
        expensesService.findHomeMembers.mockResolvedValue([{ id: MEMBER_ID, name: "Ana" }]);
        expensesService.getHomeInsights.mockResolvedValue({
            period: {
                from: "2026-11-01",
                to: "2026-11-30",
                timeZone: "America/Fortaleza",
                today: "2026-11-27",
            },
            summary: {
                dueAmount: "80.00",
                paidAmount: "40.00",
                pendingAmount: "40.00",
                overdueAmount: "0.00",
                paidPercentage: 50,
                unallocatedExpenseCount: 0,
                unallocatedExpenseAmount: "0.00",
            },
            members: [],
            wholeBillsPaidByMember: [],
            monthly: [],
            overdueAllocations: [],
        });
        expensesService.createSubgroup.mockResolvedValue({
            id: "subgroup-id",
            name: "Café",
            homeId: HOME_ID,
            homeName: "Grifinória",
            members: ["Ana"],
        });
        expensesService.findAll.mockResolvedValue([expense]);
        expensesService.create.mockResolvedValue(expense);
        expensesService.update.mockResolvedValue({ ...expense, paymentStatus: "PAID" });
        expensesService.remove.mockResolvedValue({ id: EXPENSE_ID, deleted: true });

        const testApp = await createAuthenticatedTestApp({
            controllers: [ExpensesController],
            providers: [{ provide: ExpensesService, useValue: expensesService }],
        });
        app = testApp.app;
        authenticatedCookie = () =>
            testApp.authenticatedCookie({ id: USER_ID, email: "resident@example.com" });
    });

    it("requires authentication", async () => {
        await request(app.getHttpServer()).get("/expenses").expect(401);
        await request(app.getHttpServer()).get(`/expenses/homes/${HOME_ID}/members`).expect(401);
        await request(app.getHttpServer())
            .get(`/expenses/homes/${HOME_ID}/insights?from=2026-11-01&to=2026-11-30`)
            .expect(401);
        await request(app.getHttpServer()).post("/expenses/subgroups").send({}).expect(401);
        await request(app.getHttpServer()).post("/expenses").send(payload).expect(401);
        await request(app.getHttpServer()).put(`/expenses/${EXPENSE_ID}`).send(payload).expect(401);
        await request(app.getHttpServer()).delete(`/expenses/${EXPENSE_ID}`).expect(401);
    });

    it("lists active home residents and creates a subgroup", async () => {
        const cookie = await authenticatedCookie();
        await request(app.getHttpServer())
            .get(`/expenses/homes/${HOME_ID}/members`)
            .set("Cookie", cookie)
            .expect(200)
            .expect([{ id: MEMBER_ID, name: "Ana" }]);
        expect(expensesService.findHomeMembers).toHaveBeenCalledWith(HOME_ID, USER_ID);

        const subgroupPayload = { homeId: HOME_ID, name: " Café ", memberIds: [MEMBER_ID] };
        await request(app.getHttpServer())
            .post("/expenses/subgroups")
            .set("Cookie", cookie)
            .send(subgroupPayload)
            .expect(201)
            .expect({
                id: "subgroup-id",
                name: "Café",
                homeId: HOME_ID,
                homeName: "Grifinória",
                members: ["Ana"],
            });
        expect(expensesService.createSubgroup).toHaveBeenCalledWith(
            { ...subgroupPayload, name: "Café" },
            USER_ID
        );
    });

    it("returns authenticated Insights and validates query filters", async () => {
        const cookie = await authenticatedCookie();
        const query = {
            from: "2026-11-01",
            to: "2026-11-30",
            participationId: MEMBER_ID,
            subgroupId: "1f9ec08a-86c3-4d04-a8ce-012263852278",
            status: "OVERDUE",
        };
        const response = await request(app.getHttpServer())
            .get(`/expenses/homes/${HOME_ID}/insights`)
            .query(query)
            .set("Cookie", cookie)
            .expect(200);

        expect(response.body).toMatchObject({
            period: { from: query.from, to: query.to, timeZone: "America/Fortaleza" },
            summary: { dueAmount: "80.00", paidAmount: "40.00", paidPercentage: 50 },
        });
        expect(expensesService.getHomeInsights).toHaveBeenCalledWith(HOME_ID, USER_ID, query);

        for (const invalidQuery of [
            { from: "2026-11-01", to: "2026-11-30", status: "INVALID" },
            { from: "2026-11-01", to: "2026-11-30", participationId: "not-a-uuid" },
            { from: "2026/11/01", to: "2026-11-30" },
        ]) {
            await request(app.getHttpServer())
                .get(`/expenses/homes/${HOME_ID}/insights`)
                .query(invalidQuery)
                .set("Cookie", cookie)
                .expect(400);
        }
        expect(expensesService.getHomeInsights).toHaveBeenCalledOnce();
    });

    it("validates subgroup input with HTTP 400 and preserves access errors", async () => {
        const cookie = await authenticatedCookie();
        for (const invalidPayload of [
            { homeId: HOME_ID, name: " ", memberIds: ["821f394d-6215-48b4-89a9-0af953ba8a76"] },
            {
                homeId: HOME_ID,
                name: "A".repeat(151),
                memberIds: ["821f394d-6215-48b4-89a9-0af953ba8a76"],
            },
            { homeId: HOME_ID, name: "Café", memberIds: [] },
            {
                homeId: HOME_ID,
                name: "Café",
                memberIds: [
                    "821f394d-6215-48b4-89a9-0af953ba8a76",
                    "821f394d-6215-48b4-89a9-0af953ba8a76",
                ],
            },
        ]) {
            await request(app.getHttpServer())
                .post("/expenses/subgroups")
                .set("Cookie", cookie)
                .send(invalidPayload)
                .expect(400);
        }
        expect(expensesService.createSubgroup).not.toHaveBeenCalled();

        expensesService.findHomeMembers.mockRejectedValueOnce(new ForbiddenException());
        await request(app.getHttpServer())
            .get(`/expenses/homes/${HOME_ID}/members`)
            .set("Cookie", cookie)
            .expect(403);
        expensesService.createSubgroup.mockRejectedValueOnce(new NotFoundException());
        await request(app.getHttpServer())
            .post("/expenses/subgroups")
            .set("Cookie", cookie)
            .send({
                homeId: HOME_ID,
                name: "Café",
                memberIds: ["821f394d-6215-48b4-89a9-0af953ba8a76"],
            })
            .expect(404);
    });

    it("returns HTTP 404 when an expense cannot be linked to a subgroup in another residence", async () => {
        const cookie = await authenticatedCookie();
        expensesService.create.mockRejectedValueOnce(new NotFoundException());
        const foreignResidenceExpense = {
            ...payload,
            homeId: "3f053835-562f-4f05-9ca6-78d962da81e1",
            subgroupId: "3f053835-562f-4f05-9ca6-78d962da81e2",
        };

        await request(app.getHttpServer())
            .post("/expenses")
            .set("Cookie", cookie)
            .send(foreignResidenceExpense)
            .expect(404);
    });

    it("lists expenses and applies the paid or pending filter", async () => {
        const cookie = await authenticatedCookie();
        await request(app.getHttpServer())
            .get("/expenses?paymentStatus=PENDING")
            .set("Cookie", cookie)
            .expect(200)
            .expect([expense]);
        expect(expensesService.findAll).toHaveBeenCalledWith(USER_ID, "PENDING", "HOME");

        await request(app.getHttpServer())
            .get("/expenses?paymentStatus=INVALID")
            .set("Cookie", cookie)
            .expect(400);
    });

    it("creates, updates, and deletes an expense through authenticated routes", async () => {
        const cookie = await authenticatedCookie();
        await request(app.getHttpServer())
            .post("/expenses")
            .set("Cookie", cookie)
            .send(payload)
            .expect(201)
            .expect(expense);
        expect(expensesService.create).toHaveBeenCalledWith(payload, USER_ID);

        await request(app.getHttpServer())
            .put(`/expenses/${EXPENSE_ID}`)
            .set("Cookie", cookie)
            .send({ ...payload, paymentStatus: "PAID" })
            .expect(200)
            .expect({ ...expense, paymentStatus: "PAID" });
        expect(expensesService.update).toHaveBeenCalledWith(
            EXPENSE_ID,
            { ...payload, paymentStatus: "PAID" },
            USER_ID
        );

        await request(app.getHttpServer())
            .delete(`/expenses/${EXPENSE_ID}`)
            .set("Cookie", cookie)
            .expect(200)
            .expect({ id: EXPENSE_ID, deleted: true });
        expect(expensesService.remove).toHaveBeenCalledWith(EXPENSE_ID, USER_ID);
    });

    it.each(["0", "-1"])("rejects the non-positive amount %s with HTTP 400", async (amount) => {
        const cookie = await authenticatedCookie();
        await request(app.getHttpServer())
            .post("/expenses")
            .set("Cookie", cookie)
            .send({ ...payload, amount })
            .expect(400);
        expect(expensesService.create).not.toHaveBeenCalled();
    });

    it("returns HTTP 400 for missing required fields", async () => {
        const cookie = await authenticatedCookie();
        for (const invalidPayload of [
            { ...payload, description: "" },
            { ...payload, amount: undefined },
            { ...payload, date: undefined },
            { ...payload, paymentStatus: undefined },
        ]) {
            await request(app.getHttpServer())
                .post("/expenses")
                .set("Cookie", cookie)
                .send(invalidPayload)
                .expect(400);
        }
    });

    it("rejects a calendar date that does not exist", async () => {
        const cookie = await authenticatedCookie();
        await request(app.getHttpServer())
            .post("/expenses")
            .set("Cookie", cookie)
            .send({ ...payload, date: "2026-02-31" })
            .expect(400);
        expect(expensesService.create).not.toHaveBeenCalled();
    });

    it("preserves HTTP 403 and 404 responses from the service", async () => {
        const cookie = await authenticatedCookie();
        expensesService.create.mockRejectedValueOnce(new ForbiddenException());
        await request(app.getHttpServer())
            .post("/expenses")
            .set("Cookie", cookie)
            .send(payload)
            .expect(403);

        expensesService.update.mockRejectedValueOnce(new NotFoundException());
        await request(app.getHttpServer())
            .put(`/expenses/${EXPENSE_ID}`)
            .set("Cookie", cookie)
            .send(payload)
            .expect(404);
    });
});
