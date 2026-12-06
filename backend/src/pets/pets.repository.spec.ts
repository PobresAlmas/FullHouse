import { PetsRepository } from "./pets.repository.js";

describe("PetsRepository", () => {
    let prisma: Record<string, Record<string, ReturnType<typeof vi.fn>>>;
    let repository: PetsRepository;

    beforeEach(() => {
        prisma = {
            casa: { findMany: vi.fn(), findFirst: vi.fn() },
            participacao: { findMany: vi.fn(), findFirst: vi.fn() },
            pet: {
                findMany: vi.fn(),
                findFirst: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
                delete: vi.fn(),
            },
            cuidado_pet: {
                findMany: vi.fn(),
                findFirst: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
                delete: vi.fn(),
            },
            despesa: { findFirst: vi.fn() },
        };
        repository = new PetsRepository(prisma as never);
    });

    it("loads a pet's residence scope for centralized membership authorization", () => {
        repository.findPetForAccess("pet-1");
        expect(prisma.pet.findFirst).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: "pet-1" },
                include: expect.objectContaining({
                    casa: { select: { id: true } },
                }),
            })
        );
    });

    it("orders pet care history newest first", () => {
        repository.findPetCareLogs("pet-1", {});
        expect(prisma.cuidado_pet.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { pet_id: "pet-1" },
                orderBy: [{ data_cuidado: "desc" }, { criado_em: "desc" }],
            })
        );
    });

    it("checks that linked expenses belong to the same active residence", () => {
        repository.findResidenceExpense("residence-1", "expense-1");
        expect(prisma.despesa.findFirst).toHaveBeenCalledWith({
            where: { id: "expense-1", casa_id: "residence-1", status: { not: "CANCELADA" } },
            select: { id: true },
        });
    });

    it("persists custom species while defaulting old inputs to predefined", async () => {
        prisma.pet.create.mockResolvedValue({});
        await repository.createPet({
            residenceId: "home-1", createdById: "member-1", name: "Nina", species: "Hamster",
            isCustomSpecies: true,
        });
        expect(prisma.pet.create).toHaveBeenCalledWith(expect.objectContaining({
            data: expect.objectContaining({ especie: "Hamster", especie_personalizada: true }),
        }));
        await repository.createPet({
            residenceId: "home-1", createdById: "member-1", name: "Mel", species: "Cachorro",
        });
        expect(prisma.pet.create).toHaveBeenLastCalledWith(expect.objectContaining({
            data: expect.objectContaining({ especie_personalizada: false }),
        }));
    });

    it("updates the custom marker only when supplied", async () => {
        prisma.pet.update.mockResolvedValue({});
        await repository.updatePet("pet-1", { species: "Coelho", isCustomSpecies: false });
        expect(prisma.pet.update).toHaveBeenCalledWith(expect.objectContaining({
            data: { especie: "Coelho", especie_personalizada: false },
        }));
        await repository.updatePet("pet-1", { name: "Luna" });
        expect(prisma.pet.update).toHaveBeenLastCalledWith(expect.objectContaining({
            data: { nome: "Luna" },
        }));
    });

    it("persists a pet photo replacement or removal", async () => {
        prisma.pet.update.mockResolvedValue({});
        await repository.updatePet("pet-1", { photoUrl: "https://images.example/pet.png" });
        expect(prisma.pet.update).toHaveBeenLastCalledWith({
            where: { id: "pet-1" },
            data: { foto_url: "https://images.example/pet.png" },
        });
        await repository.updatePet("pet-1", { photoUrl: null });
        expect(prisma.pet.update).toHaveBeenLastCalledWith({
            where: { id: "pet-1" },
            data: { foto_url: null },
        });
    });
});
