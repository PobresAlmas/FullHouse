"use client";

import { useId, useState } from "react";
import { ImagePlus, PawPrint, Trash2 } from "lucide-react";

const maxPhotoSize = 5 * 1024 * 1024;
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];

export function isPetPhotoValid(file: File) {
    if (!acceptedTypes.includes(file.type)) return "Use uma imagem JPG, PNG ou WebP.";
    if (file.size > maxPhotoSize) return "A foto deve ter até 5 MB.";
    return "";
}

export function PetPhotoField({
    savedPhotoUrl,
    previewUrl,
    hasPendingRemoval = false,
    fileName,
    disabled = false,
    uploading = false,
    error,
    onSelect,
    onRemove,
}: {
    savedPhotoUrl: string | null;
    previewUrl?: string | null;
    hasPendingRemoval?: boolean;
    fileName?: string;
    disabled?: boolean;
    uploading?: boolean;
    error?: string;
    onSelect: (file: File | null) => void;
    onRemove: () => void;
}) {
    const inputId = useId();
    const [validationError, setValidationError] = useState("");
    const imageUrl = hasPendingRemoval ? null : previewUrl || savedPhotoUrl;
    const hasImage = Boolean(imageUrl);
    const message = validationError || error;

    return (
        <section aria-labelledby="pet-photo-heading" className="grid gap-3">
            <h3 id="pet-photo-heading" className="text-sm font-semibold">
                Foto do pet
            </h3>
            <div className="flex flex-wrap items-center gap-4">
                <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#d3cbd7] bg-[#f8f4fa]">
                    {imageUrl ? (
                        // The URL is supplied by the existing public image storage configuration.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imageUrl} alt="Prévia da foto do pet" className="size-full object-cover" />
                    ) : (
                        <PawPrint aria-hidden="true" size={34} className="text-[#8c8490]" />
                    )}
                </div>
                <div className="grid justify-items-start gap-2">
                    <label
                        htmlFor={inputId}
                        className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#4f7f63] bg-white px-3 text-xs font-semibold text-[#315f35] hover:bg-[#edf5e9] ${disabled ? "pointer-events-none opacity-50" : ""}`}
                    >
                        <ImagePlus size={15} aria-hidden="true" />
                        {hasImage ? "Alterar foto" : "Escolher foto"}
                    </label>
                    <input
                        id={inputId}
                        aria-label="Escolher foto do pet"
                        aria-describedby={`${inputId}-help${message ? ` ${inputId}-error` : ""}`}
                        className="sr-only"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={disabled}
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            if (!file) return;
                            const validation = isPetPhotoValid(file);
                            setValidationError(validation);
                            if (validation) {
                                onSelect(null);
                                return;
                            }
                            onSelect(file);
                        }}
                    />
                    {hasImage && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={onRemove}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                            <Trash2 size={14} aria-hidden="true" /> Remover foto
                        </button>
                    )}
                    <p id={`${inputId}-help`} className="text-[11px] text-[#77717c]">
                        JPG, PNG ou WebP · até 5 MB{fileName ? ` · ${fileName}` : ""}
                    </p>
                    {uploading && (
                        <p role="status" className="text-xs text-[#315f35]">
                            Enviando foto…
                        </p>
                    )}
                    {message && (
                        <p id={`${inputId}-error`} role="alert" className="text-xs text-red-700">
                            {message}
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
