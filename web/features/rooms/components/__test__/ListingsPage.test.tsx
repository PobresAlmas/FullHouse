import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HouseRoomListing } from "../../api/rooms.api";
import { createResidenceFixture } from "@/test/fixtures/residence";
import { ListingsPage } from "../ListingsPage";

const mocks = vi.hoisted(() => ({
    residences: vi.fn(),
    houseListings: vi.fn(),
    houseRules: vi.fn(),
    createListing: vi.fn(),
    uploadPhoto: vi.fn(),
    updateListing: vi.fn(),
    deleteListing: vi.fn(),
    interests: vi.fn(),
    updateInterest: vi.fn(),
    router: { replace: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));
vi.mock("@/features/auth/hooks/useAuth", () => ({
    useAuth: () => ({ user: { id: "user-1", name: "Ana" }, loading: false }),
}));
vi.mock("@/features/residences/api/residences.api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/features/residences/api/residences.api")>()),
    getResidences: mocks.residences,
}));
vi.mock("@/features/house-collaboration/api/house-rules.api", () => ({
    getHouseRules: mocks.houseRules,
}));
vi.mock("@/features/rooms/api/rooms.api", () => ({
    getHouseRoomListings: mocks.houseListings,
    createRoomListing: mocks.createListing,
    uploadRoomPhoto: mocks.uploadPhoto,
    updateRoomListing: mocks.updateListing,
    permanentlyDeleteRoomListing: mocks.deleteListing,
    getRoomInterests: mocks.interests,
    updateRoomInterest: mocks.updateInterest,
}));

const residence = createResidenceFixture({
    id: "home-1",
    membership: { id: "member-1", role: "LIDER" },
});
const ownedListing = {
    id: "listing-1",
    titulo: "Quarto com varanda",
    descricao: "Quarto mobiliado.",
    preco: 450,
    cidade: "Fortaleza",
    bairro: "Centro",
    enderecoCompleto: "Rua oculta",
    exibeEnderecoCompleto: false,
    contato: "(85) 99999-9999",
    exibeContato: false,
    perfilConvivencia: "Silêncio após as 22h.",
    tipoMoradia: "QUARTO_INDIVIDUAL",
    aceitaPets: true,
    fotos: ["https://storage.example/foto.png"],
    status: "ABERTO",
    criadoEm: "2026-01-01T00:00:00.000Z",
    atualizadoEm: "2026-01-01T00:00:00.000Z",
    autorNome: "Ana",
    canManage: true,
    pendingInterestCount: 1,
} satisfies HouseRoomListing;
const otherListing: HouseRoomListing = {
    ...ownedListing,
    id: "listing-2",
    titulo: "Quarto compartilhado",
    status: "FECHADO",
    fotos: [],
    autorNome: "João",
    canManage: false,
    pendingInterestCount: null,
};

describe("ListingsPage", () => {
    afterEach(() => vi.unstubAllGlobals());

    beforeEach(() => {
        vi.clearAllMocks();
        mocks.residences.mockResolvedValue([residence]);
        mocks.houseListings.mockResolvedValue([ownedListing, otherListing]);
        mocks.houseRules.mockResolvedValue([]);
        mocks.createListing.mockResolvedValue({ id: "listing-new" });
        mocks.uploadPhoto.mockResolvedValue("https://storage.example/new-photo.png");
        mocks.updateListing.mockResolvedValue(ownedListing);
        mocks.deleteListing.mockResolvedValue(undefined);
        mocks.interests.mockResolvedValue([]);
        mocks.updateInterest.mockResolvedValue({
            id: "interest-1",
            status: "ACEITO",
            negotiationId: "negotiation-1",
        });
    });

    it("loads real listings for the active residence and supports every filter", async () => {
        const user = userEvent.setup();
        render(<ListingsPage />);

        expect(await screen.findByRole("heading", { name: "Anúncios de quartos" })).toBeInTheDocument();
        expect(screen.getByText("Gerencie os quartos anunciados nesta residência.")).toBeInTheDocument();
        expect(await screen.findByText("Quarto com varanda")).toBeInTheDocument();
        expect(mocks.houseListings).toHaveBeenCalledWith("home-1");
        expect(screen.getByText("Quarto compartilhado")).toBeInTheDocument();
        const firstCard = within(
            screen.getByText("Quarto com varanda").closest("article")!
        );
        expect(firstCard.getByText(/450,00/)).toBeInTheDocument();
        expect(firstCard.getByText("Centro, Fortaleza")).toBeInTheDocument();
        expect(
            firstCard.getByRole("img", { name: "Foto do anúncio Quarto com varanda" })
        ).toBeInTheDocument();
        expect(screen.getByText("Anunciado por Ana")).toBeInTheDocument();
        expect(screen.getByText("Anúncio sem foto")).toBeInTheDocument();
        expect(screen.getByText("Anúncio sem foto").closest("div.relative")).toHaveClass(
            "bg-[#e4e2dc]"
        );

        const filters = await screen.findByLabelText("Filtros de anúncios");
        expect(within(filters).getByRole("button", { name: "Todos" })).toHaveAttribute(
            "aria-pressed",
            "true"
        );
        await user.click(within(filters).getByRole("button", { name: "Ativos" }));
        expect(screen.getByText("Quarto com varanda")).toBeInTheDocument();
        expect(screen.queryByText("Quarto compartilhado")).not.toBeInTheDocument();
        await user.click(within(filters).getByRole("button", { name: "Fechados" }));
        expect(screen.getByText("Quarto compartilhado")).toBeInTheDocument();
        expect(screen.queryByText("Quarto com varanda")).not.toBeInTheDocument();
        await user.click(within(filters).getByRole("button", { name: "Meus anúncios" }));
        expect(screen.getByText("Quarto com varanda")).toBeInTheDocument();
        expect(screen.queryByText("Quarto compartilhado")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Interessados (1)" })).toBeInTheDocument();
        expect(screen.getByRole("list")).toHaveClass("md:grid-cols-2");
    });

    it("shows a separate empty state when a selected filter has no matches", async () => {
        const user = userEvent.setup();
        mocks.houseListings.mockResolvedValue([{ ...ownedListing, canManage: false }]);
        render(<ListingsPage />);
        const filters = await screen.findByLabelText("Filtros de anúncios");
        await user.click(within(filters).getByRole("button", { name: "Meus anúncios" }));
        expect(await screen.findByText("Nenhum anúncio corresponde a este filtro.")).toBeInTheDocument();
    });

    it("does not expose owner actions, contact, or private address to another resident", async () => {
        mocks.houseListings.mockResolvedValue([otherListing]);
        render(<ListingsPage requestedListingId="listing-2" />);
        const card = within(await screen.findByText(otherListing.titulo).then((title) => title.closest("article")!));
        expect(card.getByRole("button", { name: "Ver anúncio" })).toBeInTheDocument();
        expect(card.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
        expect(card.queryByRole("button", { name: /Interessados/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("dialog", { name: "Pessoas interessadas" })).not.toBeInTheDocument();
        expect(mocks.interests).not.toHaveBeenCalled();
        const user = userEvent.setup();
        await user.click(card.getByRole("button", { name: "Ver anúncio" }));
        const preview = within(await screen.findByRole("dialog", { name: otherListing.titulo }));
        expect(preview.getAllByText("Oculto")).toHaveLength(2);
        expect(preview.queryByText("Rua oculta")).not.toBeInTheDocument();
    });

    it("opens creation only for house managers and publishes through the existing form", async () => {
        const user = userEvent.setup({ applyAccept: false });
        vi.stubGlobal(
            "URL",
            class extends URL {
                static createObjectURL = vi.fn(() => "blob:listing-photo");
                static revokeObjectURL = vi.fn();
            }
        );
        render(<ListingsPage />);
        await user.click(await screen.findByRole("button", { name: "+ Anunciar quarto" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Anunciar quarto" }));
        fireEvent.change(dialog.getByLabelText("Título"), { target: { value: "Quarto novo" } });
        fireEvent.change(dialog.getByLabelText("Descrição"), { target: { value: "Quarto claro." } });
        fireEvent.change(dialog.getByLabelText("Preço mensal (R$)"), { target: { value: "500" } });
        fireEvent.change(dialog.getByLabelText("Contato"), { target: { value: "85999999999" } });
        fireEvent.change(dialog.getByLabelText("Regras e perfil de convivência"), {
            target: { value: "Casa tranquila." },
        });
        const photo = new File(["photo"], "quarto.png", { type: "image/png" });
        await user.upload(dialog.getByLabelText("Selecionar fotos do quarto"), photo);
        let finishUpload!: (url: string) => void;
        mocks.uploadPhoto.mockReturnValueOnce(new Promise<string>((resolve) => (finishUpload = resolve)));
        await user.click(dialog.getByRole("button", { name: "Publicar anúncio" }));
        expect(await screen.findByText("Enviando fotos (1/1)…")).toBeInTheDocument();
        expect(mocks.uploadPhoto).toHaveBeenCalledWith("home-1", photo);
        finishUpload("https://storage.example/quarto.png");
        expect(await screen.findByText("Anúncio publicado.")).toBeInTheDocument();
        expect(mocks.createListing).toHaveBeenCalledWith(
            expect.objectContaining({
                casaId: "home-1",
                titulo: "Quarto novo",
                cidade: "Fortaleza",
                fotos: ["https://storage.example/quarto.png"],
            })
        );

        mocks.residences.mockResolvedValue([
            { ...residence, membership: { id: "member-2", role: "MORADOR" } },
        ]);
        fireEvent(window, new Event("fullhouse:residence-membership-changed"));
        await waitFor(() => expect(mocks.residences).toHaveBeenCalledTimes(2));
        await waitFor(() =>
            expect(screen.queryByRole("button", { name: "+ Anunciar quarto" })).not.toBeInTheDocument()
        );
    });

    it("opens interests for the advertiser and preserves negotiation actions", async () => {
        const user = userEvent.setup();
        mocks.interests.mockResolvedValue([
            {
                id: "interest-1",
                status: "PENDENTE",
                mensagem: "Posso conhecer o quarto?",
                usuario: { nome: "João" },
                negotiationId: null,
            },
        ]);
        render(<ListingsPage requestedListingId="listing-1" />);
        const dialog = within(await screen.findByRole("dialog", { name: "Pessoas interessadas" }));
        expect(await dialog.findByText("João")).toBeInTheDocument();
        await user.click(dialog.getByRole("button", { name: "Aceitar" }));
        expect(await dialog.findByRole("link", { name: "Abrir conversa" })).toHaveAttribute(
            "href",
            "/rooms/negotiations/negotiation-1"
        );
        expect(mocks.updateInterest).toHaveBeenCalledWith("listing-1", "interest-1", "ACEITO");
        await user.click(dialog.getByRole("button", { name: "Fechar" }));
        expect(mocks.router.replace).toHaveBeenCalledWith("/listings", { scroll: false });
    });

    it("edits an existing listing with saved photo and privacy values", async () => {
        const user = userEvent.setup({ applyAccept: false });
        mocks.updateListing.mockImplementation(async (_id, changes) => ({
            ...ownedListing,
            ...changes,
            titulo: "Quarto reformado",
        }));
        mocks.houseListings
            .mockResolvedValueOnce([ownedListing])
            .mockResolvedValue([{ ...ownedListing, titulo: "Quarto reformado" }]);
        render(<ListingsPage />);
        const card = within(
            await screen.findByText(ownedListing.titulo).then((title) => title.closest("article")!)
        );
        await user.click(card.getByRole("button", { name: "Editar" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Editar anúncio" }));
        expect(dialog.getByLabelText("Regras e perfil de convivência")).toHaveValue(
            ownedListing.perfilConvivencia
        );
        expect(dialog.getByRole("img", { name: "Foto atual 1" })).toBeInTheDocument();
        fireEvent.change(dialog.getByLabelText("Título"), {
            target: { value: "Quarto reformado" },
        });
        await user.click(dialog.getByRole("button", { name: "Salvar alterações" }));
        expect(await screen.findByText("Quarto reformado")).toBeInTheDocument();
        expect(mocks.updateListing).toHaveBeenCalledWith(
            "listing-1",
            expect.objectContaining({
                titulo: "Quarto reformado",
                fotos: ownedListing.fotos,
                exibeContato: false,
                aceitaPets: true,
            })
        );
        expect(mocks.updateListing.mock.calls[0][1]).not.toHaveProperty("casaId");
    });

    it("keeps the edit form open and shows an error when saving an edit fails", async () => {
        const user = userEvent.setup({ applyAccept: false });
        mocks.updateListing.mockRejectedValueOnce(new Error("Sem conexão"));
        mocks.houseListings.mockResolvedValue([ownedListing]);
        render(<ListingsPage />);
        const card = within(
            await screen.findByText(ownedListing.titulo).then((title) => title.closest("article")!)
        );
        await user.click(card.getByRole("button", { name: "Editar" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Editar anúncio" }));
        fireEvent.change(dialog.getByLabelText("Título"), { target: { value: "Quarto editado" } });
        await user.click(dialog.getByRole("button", { name: "Salvar alterações" }));
        expect(await dialog.findByRole("alert")).toHaveTextContent("Sem conexão");
        expect(screen.getByRole("dialog", { name: "Editar anúncio" })).toBeInTheDocument();
    });

    it("keeps the creation form open and reports publication failures", async () => {
        const user = userEvent.setup({ applyAccept: false });
        mocks.createListing.mockRejectedValueOnce(new Error("Serviço indisponível"));
        render(<ListingsPage />);
        await user.click(await screen.findByRole("button", { name: "+ Anunciar quarto" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Anunciar quarto" }));
        fireEvent.change(dialog.getByLabelText("Título"), { target: { value: "Quarto novo" } });
        fireEvent.change(dialog.getByLabelText("Descrição"), { target: { value: "Quarto claro." } });
        fireEvent.change(dialog.getByLabelText("Preço mensal (R$)"), { target: { value: "500" } });
        fireEvent.change(dialog.getByLabelText("Contato"), { target: { value: "85999999999" } });
        fireEvent.change(dialog.getByLabelText("Regras e perfil de convivência"), {
            target: { value: "Casa tranquila." },
        });
        await user.click(dialog.getByRole("button", { name: "Publicar anúncio" }));
        expect(await dialog.findByRole("alert")).toHaveTextContent("Serviço indisponível");
        expect(screen.getByRole("dialog", { name: "Anunciar quarto" })).toBeInTheDocument();
    });

    it("requires confirmation and updates the list only after deleting successfully", async () => {
        const user = userEvent.setup();
        render(<ListingsPage />);
        const card = within(
            await screen.findByText(ownedListing.titulo).then((title) => title.closest("article")!)
        );
        await user.click(card.getByRole("button", { name: "Excluir anúncio Quarto com varanda" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Excluir anúncio?" }));
        await user.click(dialog.getByRole("button", { name: "Cancelar" }));
        expect(mocks.deleteListing).not.toHaveBeenCalled();
        expect(screen.getByText("Quarto com varanda")).toBeInTheDocument();

        await user.click(card.getByRole("button", { name: "Excluir anúncio Quarto com varanda" }));
        const confirm = within(await screen.findByRole("dialog", { name: "Excluir anúncio?" }));
        await user.click(confirm.getByRole("button", { name: "Excluir anúncio" }));
        await waitFor(() => expect(mocks.deleteListing).toHaveBeenCalledWith("listing-1"));
        expect(screen.queryByText("Quarto com varanda")).not.toBeInTheDocument();
        expect(await screen.findByRole("status")).toHaveTextContent("excluído");
    });

    it("shows residence and listing request failures without showing stale listings", async () => {
        mocks.residences.mockRejectedValueOnce(new Error("Sem conexão"));
        render(<ListingsPage />);
        expect(await screen.findByRole("alert")).toHaveTextContent("Sem conexão");
        expect(screen.queryByRole("article")).not.toBeInTheDocument();
        mocks.residences.mockResolvedValueOnce([residence]);
        await userEvent.setup().click(screen.getByRole("button", { name: "Tentar novamente" }));
        expect(await screen.findByText(ownedListing.titulo)).toBeInTheDocument();
    });

    it("clears previous-house listings when the active residence changes", async () => {
        const secondResidence = createResidenceFixture({
            id: "home-2",
            name: "Casa Nova",
            membership: { id: "member-2", role: "LIDER" },
        });
        mocks.residences
            .mockResolvedValueOnce([residence])
            .mockResolvedValueOnce([secondResidence]);
        mocks.houseListings.mockResolvedValueOnce([ownedListing]).mockResolvedValueOnce([]);
        render(<ListingsPage />);
        expect(await screen.findByText(ownedListing.titulo)).toBeInTheDocument();

        fireEvent(window, new Event("fullhouse:residence-membership-changed"));

        expect(await screen.findByText("A casa ainda não tem anúncios de quartos.")).toBeInTheDocument();
        expect(mocks.houseListings).toHaveBeenLastCalledWith("home-2");
        expect(screen.queryByText(ownedListing.titulo)).not.toBeInTheDocument();
    });

    it("does not expose publication to regular residents and handles listing load errors", async () => {
        mocks.residences.mockResolvedValueOnce([
            { ...residence, membership: { id: "member-2", role: "MORADOR" } },
        ]);
        mocks.houseListings.mockRejectedValueOnce(new Error("Falha na consulta"));
        render(<ListingsPage />);
        expect(await screen.findByRole("alert")).toHaveTextContent("Falha na consulta");
        expect(screen.queryByRole("button", { name: "+ Anunciar quarto" })).not.toBeInTheDocument();
        expect(screen.queryByRole("article")).not.toBeInTheDocument();
        mocks.houseListings.mockResolvedValueOnce([ownedListing]);
        await userEvent.setup().click(screen.getByRole("button", { name: "Atualizar anúncios" }));
        expect(await screen.findByText(ownedListing.titulo)).toBeInTheDocument();
        expect(mocks.houseListings).toHaveBeenCalledTimes(2);
    });

    it("shows an explicit empty state when the user has no residence", async () => {
        mocks.residences.mockResolvedValueOnce([]);
        render(<ListingsPage />);
        expect(await screen.findByText("Você ainda não pertence a uma residência ativa.")).toBeInTheDocument();
        expect(mocks.houseListings).not.toHaveBeenCalled();
    });
});
