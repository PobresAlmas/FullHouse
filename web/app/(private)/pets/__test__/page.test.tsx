import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PetsPage from "../page";
import {
    createPet,
    createPetCareLog,
    deletePet,
    getPet,
    getPetResidenceMembers,
    getPetResidences,
    getPets,
    removePetPhoto,
    updatePet,
    uploadPetPhoto,
} from "@/features/pets/api/pets.api";
import type { Pet, PetResidence } from "@/features/pets/api/pets.api";
import { getExpenses } from "@/features/expenses/api/expenses.api";
import { createResidenceFixture } from "@/test/fixtures/residence";
import { selectSystemOption } from "@/test/utils/render";

vi.mock("@/features/pets/api/pets.api", () => ({
    createPet: vi.fn(),
    createPetCareLog: vi.fn(),
    deletePet: vi.fn(),
    deletePetCareLog: vi.fn(),
    getPet: vi.fn(),
    getPetCareLogs: vi.fn(),
    getPetResidenceMembers: vi.fn(),
    getPetResidences: vi.fn(),
    getPets: vi.fn(),
    removePetPhoto: vi.fn(),
    updatePet: vi.fn(),
    updatePetCareLog: vi.fn(),
    uploadPetPhoto: vi.fn(),
}));

vi.mock("@/features/expenses/api/expenses.api", () => ({ getExpenses: vi.fn() }));
vi.mock("@/features/auth/hooks/useAuth", () => ({
    useAuth: () => ({
        user: { id: "user-1", email: "emilson@example.com", name: "Emilson Apelido Silva" },
        loading: false,
    }),
}));

const residence: PetResidence = createResidenceFixture({
    membership: { id: "participation-1", role: "ADMINISTRADOR" },
});
const pet: Pet = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Mel",
    species: "Cachorro",
    breed: "Golden Retriever",
    birthDate: "2022-03-15",
    residenceId: residence.id,
    photoUrl: null,
    createdById: "participation-1",
    createdAt: "2026-10-11T12:00:00.000Z",
    careLogs: [],
};

describe("PetsPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        Object.defineProperty(URL, "createObjectURL", {
            configurable: true,
            value: vi.fn(() => "blob:pet-photo-preview"),
        });
        Object.defineProperty(URL, "revokeObjectURL", {
            configurable: true,
            value: vi.fn(),
        });
        vi.mocked(getPetResidences).mockResolvedValue([residence]);
        vi.mocked(getPetResidenceMembers).mockResolvedValue([
            { id: "participation-1", name: "Emilson", role: "ADMINISTRADOR" },
            { id: "participation-2", name: "Ana", role: "MORADOR" },
        ]);
        vi.mocked(getPets).mockResolvedValue([]);
        vi.mocked(getExpenses).mockResolvedValue([]);
        vi.mocked(getPet).mockResolvedValue(pet);
    });

    it("shows the linked residence and creates a pet", async () => {
        const user = userEvent.setup();
        vi.mocked(createPet).mockResolvedValue(pet);
        render(<PetsPage />);

        expect(await screen.findAllByText("Casa do Vale")).not.toHaveLength(0);
        expect(
            screen.getByRole("heading", { name: /^(Bom dia|Boa tarde|Boa noite), Emilson$/ })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("combobox", { name: "Trocar residência" })
        ).not.toBeInTheDocument();
        await user.type(screen.getByLabelText(/Nome do pet/), "Mel");
        await selectSystemOption(
            user,
            screen.getByRole("combobox", { name: "Espécie" }),
            "Cachorro"
        );
        await user.click(screen.getByRole("button", { name: /Salvar pet/ }));

        await waitFor(() =>
            expect(createPet).toHaveBeenCalledWith(
                residence.id,
                expect.objectContaining({
                    name: "Mel",
                    species: "Cachorro",
                })
            )
        );
    }, 10_000);

    it("shows a residence selector only when the user has multiple residences", async () => {
        const user = userEvent.setup();
        const otherResidence = { ...residence, id: "residence-2", name: "Casa da Praia" };
        vi.mocked(getPetResidences).mockResolvedValue([residence, otherResidence]);
        render(<PetsPage />);

        const selector = await screen.findByRole("combobox", { name: "Trocar residência" });
        await selectSystemOption(user, selector, otherResidence.name);

        await waitFor(() => expect(getPets).toHaveBeenCalledWith(otherResidence.id));
    });

    it("does not show photo mutation controls to a read-only residence member", async () => {
        const user = userEvent.setup();
        const readOnlyResidence = createResidenceFixture({
            membership: { id: "member-readonly", role: "MORADOR" },
            creationEditPolicy: "LIDERES",
        });
        vi.mocked(getPetResidences).mockResolvedValue([readOnlyResidence]);
        vi.mocked(getPets).mockResolvedValue([{ ...pet, photoUrl: "https://cdn.example/pet.png" }]);
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        expect(screen.queryByLabelText("Escolher foto do pet")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Alterar foto" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Remover foto" })).not.toBeInTheDocument();
    });

    it("creates a pet first and then uploads its selected photo", async () => {
        const user = userEvent.setup();
        const createdPet = { ...pet, id: "pet-new" };
        const uploadedPet = { ...createdPet, photoUrl: "https://cdn.example/pet.png" };
        vi.mocked(createPet).mockResolvedValue(createdPet);
        vi.mocked(uploadPetPhoto).mockResolvedValue(uploadedPet);
        render(<PetsPage />);
        await user.type(await screen.findByLabelText(/Nome do pet/), "Mel");
        await selectSystemOption(user, screen.getByRole("combobox", { name: "Espécie" }), "Cachorro");
        const photo = new File(["image"], "mel.png", { type: "image/png" });
        fireEvent.change(screen.getByLabelText("Escolher foto do pet"), { target: { files: [photo] } });
        expect(screen.getByRole("img", { name: "Prévia da foto do pet" })).toHaveAttribute(
            "src", "blob:pet-photo-preview"
        );
        await user.click(screen.getByRole("button", { name: /Salvar pet/ }));
        await waitFor(() => expect(uploadPetPhoto).toHaveBeenCalledWith(residence.id, "pet-new", photo));
        expect(createPet).toHaveBeenCalledWith(residence.id, expect.not.objectContaining({ photoUrl: expect.anything() }));
    });

    it("keeps the saved image visible when replacing a photo fails", async () => {
        const user = userEvent.setup();
        const petWithPhoto = { ...pet, photoUrl: "https://cdn.example/old.png" };
        vi.mocked(getPets).mockResolvedValue([petWithPhoto]);
        vi.mocked(getPet).mockResolvedValue(petWithPhoto);
        vi.mocked(updatePet).mockResolvedValue(petWithPhoto);
        vi.mocked(uploadPetPhoto).mockRejectedValue({ message: "Storage indisponível" });
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        const file = new File(["new"], "new.png", { type: "image/png" });
        fireEvent.change(screen.getByLabelText("Escolher foto do pet"), { target: { files: [file] } });
        expect(screen.getByRole("img", { name: "Prévia da foto do pet" })).toHaveAttribute(
            "src", "blob:pet-photo-preview"
        );
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        expect(await screen.findByText("Storage indisponível")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Prévia da foto do pet" })).toHaveAttribute(
            "src", "https://cdn.example/old.png"
        );
    });

    it("removes a saved pet photo only after the pet edit is saved", async () => {
        const user = userEvent.setup();
        const petWithPhoto = { ...pet, photoUrl: "https://cdn.example/old.png" };
        vi.mocked(getPets).mockResolvedValue([petWithPhoto]);
        vi.mocked(getPet).mockResolvedValue(petWithPhoto);
        vi.mocked(updatePet).mockResolvedValue(petWithPhoto);
        vi.mocked(removePetPhoto).mockResolvedValue({ ...petWithPhoto, photoUrl: null });
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        await user.click(screen.getByRole("button", { name: "Remover foto" }));
        expect(screen.queryByRole("img", { name: "Prévia da foto do pet" })).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await waitFor(() => expect(removePetPhoto).toHaveBeenCalledWith(residence.id, pet.id));
        expect(screen.queryByRole("img", { name: "Prévia da foto do pet" })).not.toBeInTheDocument();
    });

    it("offers Coelho and validates and trims a custom species", async () => {
        const user = userEvent.setup();
        vi.mocked(createPet).mockResolvedValue(pet);
        render(<PetsPage />);
        await user.type(await screen.findByLabelText(/Nome do pet/), "Nina");
        await selectSystemOption(user, screen.getByRole("combobox", { name: "Espécie" }), "Coelho");
        expect(screen.queryByLabelText(/Especifique a espécie/)).not.toBeInTheDocument();
        await selectSystemOption(user, screen.getByRole("combobox", { name: "Espécie" }), "Outro");
        const customInput = screen.getByLabelText(/Especifique a espécie/);
        expect(customInput).toHaveAttribute("placeholder", "Ex.: Hamster, Tartaruga...");
        await user.type(customInput, "   ");
        await user.click(screen.getByRole("button", { name: /Salvar pet/ }));
        expect(await screen.findByText("Especifique a espécie do pet.")).toBeInTheDocument();
        expect(createPet).not.toHaveBeenCalled();
        await user.clear(customInput);
        await user.type(customInput, "  Hamster  ");
        await user.click(screen.getByRole("button", { name: /Salvar pet/ }));
        await waitFor(() => expect(createPet).toHaveBeenCalledWith(residence.id, expect.objectContaining({
            species: "Hamster", isCustomSpecies: true,
        })));
    });

    it("loads custom species for editing and clears it when switching to Coelho", async () => {
        const user = userEvent.setup();
        const customPet = { ...pet, species: "Hamster", isCustomSpecies: true };
        vi.mocked(getPets).mockResolvedValue([customPet]);
        vi.mocked(getPet).mockResolvedValue(customPet);
        vi.mocked(updatePet).mockResolvedValue({ ...customPet, species: "Coelho", isCustomSpecies: false });
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        expect(await screen.findByLabelText(/Especifique a espécie/)).toHaveValue("Hamster");
        await selectSystemOption(user, screen.getByRole("combobox", { name: "Espécie" }), "Coelho");
        expect(screen.queryByLabelText(/Especifique a espécie/)).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await waitFor(() => expect(updatePet).toHaveBeenCalledWith(residence.id, pet.id, expect.objectContaining({
            species: "Coelho", isCustomSpecies: false,
        })));
        expect(updatePet).not.toHaveBeenCalledWith(residence.id, pet.id, expect.objectContaining({ species: "Hamster" }));
    });

    it("treats an unrecognized legacy species as editable custom text", async () => {
        const user = userEvent.setup();
        const legacyPet = { ...pet, species: "Iguana" };
        vi.mocked(getPets).mockResolvedValue([legacyPet]);
        vi.mocked(getPet).mockResolvedValue(legacyPet);
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        expect(await screen.findByLabelText(/Especifique a espécie/)).toHaveValue("Iguana");
        expect(screen.getByText(/Iguana/, { selector: "p" })).toBeInTheDocument();
    });

    it("opens the species selector from the keyboard and displays custom text in the list and details", async () => {
        const user = userEvent.setup();
        const customPet = { ...pet, species: "Cágado & jabuti", isCustomSpecies: true };
        vi.mocked(getPets).mockResolvedValue([customPet]);
        vi.mocked(getPet).mockResolvedValue(customPet);
        render(<PetsPage />);
        const selector = await screen.findByRole("combobox", { name: "Espécie" });
        selector.focus();
        await user.keyboard("{ArrowDown}");
        expect(await screen.findByRole("listbox")).toBeInTheDocument();
        await user.keyboard("{Escape}");
        expect(selector).toHaveFocus();
        await user.click(await screen.findByRole("button", { name: /Mel.*Cágado & jabuti/ }));
        expect(await screen.findByText(/Cágado & jabuti/, { selector: "p" })).toBeInTheDocument();
    });

    it("shows pet details and registers a care history record", async () => {
        const user = userEvent.setup();
        vi.mocked(getPets).mockResolvedValue([pet]);
        vi.mocked(createPetCareLog).mockResolvedValue({
            id: "care-1",
            petId: pet.id,
            type: "VACCINE",
            title: "Vacina anual",
            description: null,
            date: "2026-10-11",
            cost: null,
            paidById: null,
            expenseId: null,
            createdById: "participation-1",
            createdAt: "2026-10-11T12:00:00.000Z",
        });
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        await screen.findByText("Histórico de cuidados e gastos");
        await user.click(screen.getByRole("button", { name: /Registrar cuidado/ }));
        await user.type(screen.getByLabelText(/Título/), "Vacina anual");
        fireEvent.change(screen.getByLabelText(/Data do cuidado/), {
            target: { value: "2026-10-11" },
        });
        await user.click(screen.getByRole("button", { name: "Salvar registro" }));

        await waitFor(() =>
            expect(createPetCareLog).toHaveBeenCalledWith(
                pet.id,
                expect.objectContaining({
                    type: "VACCINE",
                    title: "Vacina anual",
                    date: "2026-10-11",
                })
            )
        );
    });

    it("updates a pet and confirms its authorized deletion", async () => {
        const user = userEvent.setup();
        vi.mocked(getPets).mockResolvedValue([pet]);
        vi.mocked(updatePet).mockResolvedValue({ ...pet, name: "Thor" });
        vi.mocked(deletePet).mockResolvedValue(undefined);
        render(<PetsPage />);
        await user.click(await screen.findByRole("button", { name: /Mel.*Golden Retriever/ }));
        const name = screen.getByLabelText(/Nome do pet/);
        await user.clear(name);
        await user.type(name, "Thor");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await waitFor(() =>
            expect(updatePet).toHaveBeenCalledWith(
                residence.id,
                pet.id,
                expect.objectContaining({ name: "Thor" })
            )
        );

        await user.click(screen.getByRole("button", { name: /Excluir pet/ }));
        expect(screen.getByRole("alertdialog")).toHaveTextContent("Thor");
        await user.click(screen.getAllByRole("button", { name: "Excluir pet" })[1]);
        await waitFor(() => expect(deletePet).toHaveBeenCalledWith(residence.id, pet.id));
    });
});
