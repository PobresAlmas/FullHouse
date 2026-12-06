"use client";

import type { TextSizePreference } from "@/features/accessibility/api/text-size.api";

const choices: { value: TextSizePreference; label: string }[] = [
    { value: "DEFAULT", label: "Padrão" },
    { value: "LARGE", label: "Grande" },
    { value: "EXTRA_LARGE", label: "Muito grande" },
];

export function TextSizeRadioGroup({
    value,
    onChange,
    disabled,
    name,
    compact = false,
}: {
    value: TextSizePreference;
    onChange: (value: TextSizePreference) => void;
    disabled: boolean;
    name: string;
    compact?: boolean;
}) {
    return (
        <fieldset
            className={compact ? "grid gap-1" : "flex flex-wrap gap-2"}
            aria-label="Tamanho do texto"
        >
            <legend className="sr-only">Tamanho do texto</legend>
            {choices.map((choice) => {
                const selected = value === choice.value;
                return (
                    <label
                        key={choice.value}
                        className={`relative flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#4e812f] ${compact ? "w-full" : "flex-1 justify-center whitespace-nowrap"} ${selected ? "border-[#b9dda8] bg-[#edf5e9] font-semibold text-[#315d28] dark:border-[#5c8151] dark:bg-[#263922] dark:text-[#c3e1b3]" : "border-[#d8d1da] bg-white text-[#625c66] hover:border-[#8d8791] dark:border-[#49414f] dark:bg-[#211d26] dark:text-[#d0c9d5] dark:hover:border-[#716879]"} ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                        <input
                            className="peer sr-only"
                            type="radio"
                            name={name}
                            value={choice.value}
                            checked={selected}
                            disabled={disabled}
                            onChange={() => onChange(choice.value)}
                        />
                        <span
                            aria-hidden="true"
                            className={`grid size-4 shrink-0 place-items-center rounded-full border ${selected ? "border-[#4e812f]" : "border-[#aaa2ad] dark:border-[#89818f]"}`}
                        >
                            {selected && <span className="size-2 rounded-full bg-[#4e812f] dark:bg-[#9acb7d]" />}
                        </span>
                        <span className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#4e812f]">
                            {choice.label}
                        </span>
                    </label>
                );
            })}
        </fieldset>
    );
}
