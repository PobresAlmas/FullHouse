"use client";

import { useEffect, useRef, useState } from "react";
import { useOptionalTextSize } from "@/providers/TextSizeProvider";
import { TextSizeRadioGroup } from "./TextSizeRadioGroup";

export function HeaderTextSizeControl() {
    const preference = useOptionalTextSize();
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const closeOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            setOpen(false);
            triggerRef.current?.focus();
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOutside);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open]);

    if (!preference) return null;

    const { textSize, loading, saving, error, setTextSize } = preference;

    return (
        <div ref={rootRef} className="relative shrink-0">
            <button
                ref={triggerRef}
                type="button"
                aria-label="Tamanho do texto"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls="header-text-size-popover"
                title="Tamanho do texto"
                onClick={() => setOpen((current) => !current)}
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-border bg-card text-sm font-bold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                Aa
            </button>
            {open && (
                <section
                    id="header-text-size-popover"
                    role="dialog"
                    aria-labelledby="header-text-size-title"
                    className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 max-w-[calc(100vw-24px)] rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-xl"
                >
                    <h2 id="header-text-size-title" className="mb-3 text-sm font-bold">
                        Tamanho do texto
                    </h2>
                    <TextSizeRadioGroup
                        value={textSize}
                        onChange={(next) => void setTextSize(next)}
                        disabled={loading || saving}
                        name="header-text-size"
                        compact
                    />
                    <div className="my-3 border-t border-border" />
                    <h3 className="mb-1 text-xs font-semibold text-muted-foreground">Prévia</h3>
                    <p className="text-base font-medium">Suas tarefas da casa</p>
                    {error && (
                        <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-300">
                            {error}
                        </p>
                    )}
                </section>
            )}
        </div>
    );
}
