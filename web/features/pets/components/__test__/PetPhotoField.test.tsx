import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PetPhotoField } from "../PetPhotoField";

describe("PetPhotoField", () => {
    it("shows the paw placeholder and an immediate preview for a supported selection", () => {
        const onSelect = vi.fn();
        const file = new File(["image"], "pet.webp", { type: "image/webp" });
        const view = render(
            <PetPhotoField savedPhotoUrl={null} onSelect={onSelect} onRemove={vi.fn()} />
        );
        expect(screen.getByRole("heading", { name: "Foto do pet" })).toBeInTheDocument();
        expect(screen.getByLabelText("Escolher foto do pet")).toHaveAttribute(
            "accept",
            "image/jpeg,image/png,image/webp"
        );
        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        fireEvent.change(screen.getByLabelText("Escolher foto do pet"), {
            target: { files: [file] },
        });
        expect(onSelect).toHaveBeenCalledWith(file);

        view.rerender(
            <PetPhotoField
                savedPhotoUrl={null}
                previewUrl="blob:pet-photo-preview"
                fileName={file.name}
                onSelect={onSelect}
                onRemove={vi.fn()}
            />
        );
        expect(screen.getByRole("img", { name: "Prévia da foto do pet" })).toHaveAttribute(
            "src",
            "blob:pet-photo-preview"
        );
        expect(screen.getByText(/pet.webp/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover foto" })).toBeInTheDocument();
    });

    it.each([
        ["image/svg+xml", "pet.svg", 10, "Use uma imagem JPG, PNG ou WebP."],
        ["image/png", "large.png", 5 * 1024 * 1024 + 1, "A foto deve ter até 5 MB."],
    ])("rejects invalid file %s before selecting it", async (type, name, size, message) => {
        const onSelect = vi.fn();
        render(<PetPhotoField savedPhotoUrl="https://cdn.example/old.png" onSelect={onSelect} onRemove={vi.fn()} />);
        const file = new File([new Uint8Array(Number(size))], String(name), { type: String(type) });
        fireEvent.change(screen.getByLabelText("Escolher foto do pet"), {
            target: { files: [file] },
        });
        expect(await screen.findByRole("alert")).toHaveTextContent(String(message));
        expect(onSelect).toHaveBeenCalledWith(null);
        expect(screen.getByRole("img", { name: "Prévia da foto do pet" })).toHaveAttribute(
            "src",
            "https://cdn.example/old.png"
        );
    });

    it("allows removing a saved photo by keyboard-accessible control", async () => {
        const user = userEvent.setup();
        const onRemove = vi.fn();
        render(
            <PetPhotoField
                savedPhotoUrl="https://cdn.example/pet.png"
                onSelect={vi.fn()}
                onRemove={onRemove}
            />
        );
        await user.tab();
        await user.tab();
        expect(screen.getByRole("button", { name: "Remover foto" })).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onRemove).toHaveBeenCalledOnce();
    });
});
