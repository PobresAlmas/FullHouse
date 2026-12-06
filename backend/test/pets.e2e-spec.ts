import { INestApplication, NotFoundException } from "@nestjs/common";
import request from "supertest";
import { App } from "supertest/types.js";
import { PetsController } from "../src/pets/pets.controller.js";
import { PetsService } from "../src/pets/pets.service.js";
import { createAuthenticatedTestApp } from "./utils/authenticated-test-app.js";

describe("Pets API (e2e)", () => {
    let app: INestApplication<App>;
    let authenticatedCookie: () => Promise<string>;
    const pet = {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Mel",
        species: "Cachorro",
        isCustomSpecies: false,
        breed: null,
        birthDate: null,
        residenceId: "00000000-0000-4000-8000-000000000002",
        photoUrl: null,
        createdById: "participation-1",
        createdAt: "2026-10-11T12:00:00.000Z",
    };
    const careId = "00000000-0000-4000-8000-000000000003";
    const service = {
        findResidences: vi.fn().mockResolvedValue([]),
        findResidenceMembers: vi.fn().mockResolvedValue([]),
        findAll: vi.fn().mockResolvedValue([pet]),
        findOne: vi.fn().mockResolvedValue({ ...pet, careLogs: [] }),
        create: vi.fn().mockResolvedValue(pet),
        update: vi.fn().mockResolvedValue({ ...pet, name: "Thor" }),
        uploadPhoto: vi.fn().mockResolvedValue({ ...pet, photoUrl: "https://cdn.example/pet.png" }),
        removePhoto: vi.fn().mockResolvedValue({ ...pet, photoUrl: null }),
        remove: vi.fn().mockResolvedValue({ id: pet.id, deleted: true }),
        findCareLogs: vi.fn().mockResolvedValue([]),
        createCareLog: vi.fn().mockResolvedValue({ id: careId }),
        updateCareLog: vi.fn().mockResolvedValue({ id: careId }),
        removeCareLog: vi.fn().mockResolvedValue({ id: careId, deleted: true }),
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        const testApp = await createAuthenticatedTestApp({
            controllers: [PetsController],
            providers: [{ provide: PetsService, useValue: service }],
        });
        app = testApp.app;
        authenticatedCookie = () =>
            testApp.authenticatedCookie({ id: "user-1", email: "resident@example.com" });
    });

    it("lists pets for a residence", async () => {
        await request(app.getHttpServer())
            .get("/residences/" + pet.residenceId + "/pets")
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect([pet]);
        expect(service.findAll).toHaveBeenCalledWith(pet.residenceId, "user-1", undefined);
    });

    it("validates request bodies and creates a pet", async () => {
        await request(app.getHttpServer())
            .post("/residences/" + pet.residenceId + "/pets")
            .set("Cookie", await authenticatedCookie())
            .send({ name: "Mel", species: "Cachorro" })
            .expect(201)
            .expect(pet);
        expect(service.create).toHaveBeenCalledWith(
            pet.residenceId,
            { name: "Mel", species: "Cachorro" },
            "user-1"
        );

        await request(app.getHttpServer())
            .post("/residences/" + pet.residenceId + "/pets")
            .set("Cookie", await authenticatedCookie())
            .send({ name: "Mel", species: "Cachorro", residenceId: "untrusted" })
            .expect(400);
        await request(app.getHttpServer())
            .post("/residences/" + pet.residenceId + "/pets")
            .set("Cookie", await authenticatedCookie())
            .send({ name: "Mel", species: "Cachorro", photoUrl: "https://external.example/pet.png" })
            .expect(400);
        expect(service.create).toHaveBeenCalledOnce();
    });

    it("returns pet details with care history", async () => {
        await request(app.getHttpServer())
            .get("/residences/" + pet.residenceId + "/pets/" + pet.id)
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect({ ...pet, careLogs: [] });
    });

    it("accepts and returns custom species and validates its marker", async () => {
        const customPet = { ...pet, species: "Hamster", isCustomSpecies: true };
        service.create.mockResolvedValueOnce(customPet);
        await request(app.getHttpServer())
            .post("/residences/" + pet.residenceId + "/pets")
            .set("Cookie", await authenticatedCookie())
            .send({ name: "Nina", species: "Hamster", isCustomSpecies: true })
            .expect(201)
            .expect(customPet);
        expect(service.create).toHaveBeenLastCalledWith(
            pet.residenceId, { name: "Nina", species: "Hamster", isCustomSpecies: true }, "user-1"
        );
        await request(app.getHttpServer())
            .patch("/residences/" + pet.residenceId + "/pets/" + pet.id)
            .set("Cookie", await authenticatedCookie())
            .send({ isCustomSpecies: "yes" })
            .expect(400);
    });

    it("updates and deletes a pet through the residence-scoped routes", async () => {
        await request(app.getHttpServer())
            .patch("/residences/" + pet.residenceId + "/pets/" + pet.id)
            .set("Cookie", await authenticatedCookie())
            .send({ name: "Thor" })
            .expect(200)
            .expect({ ...pet, name: "Thor" });
        await request(app.getHttpServer())
            .delete("/residences/" + pet.residenceId + "/pets/" + pet.id)
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect({ id: pet.id, deleted: true });
    });

    it("uploads and removes a pet photo through residence-scoped routes", async () => {
        const photoRoute = `/residences/${pet.residenceId}/pets/${pet.id}/photo`;
        const file = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=",
            "base64"
        );
        await request(app.getHttpServer())
            .post(photoRoute)
            .set("Cookie", await authenticatedCookie())
            .attach("photo", file, { filename: "pet.png", contentType: "image/png" })
            .expect(201)
            .expect({ ...pet, photoUrl: "https://cdn.example/pet.png" });
        expect(service.uploadPhoto).toHaveBeenCalledWith(
            pet.residenceId,
            pet.id,
            expect.objectContaining({ mimetype: "image/png", originalname: "pet.png" }),
            "user-1"
        );

        await request(app.getHttpServer())
            .post(photoRoute)
            .set("Cookie", await authenticatedCookie())
            .attach("photo", Buffer.from("not-an-image"), {
                filename: "pet.svg",
                contentType: "image/svg+xml",
            })
            .expect(400);
        expect(service.uploadPhoto).toHaveBeenCalledOnce();

        const pngHeader = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=",
            "base64"
        );
        const oversized = Buffer.concat([
            pngHeader,
            Buffer.alloc(5 * 1024 * 1024 + 1 - pngHeader.length),
        ]);
        await request(app.getHttpServer())
            .post(photoRoute)
            .set("Cookie", await authenticatedCookie())
            .attach("photo", oversized, { filename: "large.png", contentType: "image/png" })
            .expect(413);
        expect(service.uploadPhoto).toHaveBeenCalledOnce();

        await request(app.getHttpServer())
            .delete(photoRoute)
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect({ ...pet, photoUrl: null });
        expect(service.removePhoto).toHaveBeenCalledWith(pet.residenceId, pet.id, "user-1");
    });

    it("rejects photo operations for pets outside the requested residence", async () => {
        service.uploadPhoto.mockRejectedValueOnce(new NotFoundException("O pet não está disponível."));
        const photoRoute = `/residences/${pet.residenceId}/pets/00000000-0000-4000-8000-000000000099/photo`;
        await request(app.getHttpServer())
            .post(photoRoute)
            .set("Cookie", await authenticatedCookie())
            .attach("photo", Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=",
                "base64"
            ), { filename: "pet.png", contentType: "image/png" })
            .expect(404);
    });

    it("creates, lists, updates, and deletes care records under the pet route", async () => {
        await request(app.getHttpServer())
            .post("/pets/" + pet.id + "/care-logs")
            .set("Cookie", await authenticatedCookie())
            .send({ type: "VACCINE", title: "Vacina anual", date: "2026-10-11" })
            .expect(201)
            .expect({ id: careId });
        await request(app.getHttpServer())
            .get("/pets/" + pet.id + "/care-logs")
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect([]);
        await request(app.getHttpServer())
            .patch("/pets/" + pet.id + "/care-logs/" + careId)
            .set("Cookie", await authenticatedCookie())
            .send({ title: "Reforço anual" })
            .expect(200)
            .expect({ id: careId });
        await request(app.getHttpServer())
            .delete("/pets/" + pet.id + "/care-logs/" + careId)
            .set("Cookie", await authenticatedCookie())
            .expect(200)
            .expect({ id: careId, deleted: true });
    });

    it("rejects invalid care date ranges", async () => {
        await request(app.getHttpServer())
            .get("/pets/" + pet.id + "/care-logs?from=2026-10-12&to=2026-10-10")
            .set("Cookie", await authenticatedCookie())
            .expect(400);
        expect(service.findCareLogs).not.toHaveBeenCalled();
    });
});
