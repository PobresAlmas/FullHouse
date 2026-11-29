"use client";

import { SystemSelect } from "@/components/ui/system-select";

type ResidenceScopeControlProps = {
    label: string;
    personal: boolean;
    onPersonal?: () => void;
    onHouse?: () => void;
    onResidenceChange?: (id: string) => void;
    houseName?: string;
    residences?: ReadonlyArray<{ id: string; name: string }>;
    residenceId?: string;
    residenceLabel?: string;
    disabled?: boolean;
    houseDisabled?: boolean;
};

const segmentClass =
    "h-9 min-w-0 cursor-pointer truncate rounded-lg text-center text-xs font-semibold text-foreground motion-safe:transition-colors motion-safe:duration-150 enabled:hover:bg-background/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:cursor-default data-[active=true]:cursor-default data-[active=true]:bg-[#3e6b25] data-[active=true]:text-white data-[active=true]:hover:bg-[#3e6b25]";

export function ResidenceScopeControl({
    label,
    personal,
    onPersonal,
    onHouse,
    onResidenceChange,
    houseName = "Casa",
    residences,
    residenceId,
    residenceLabel = "Residência",
    disabled,
    houseDisabled,
}: ResidenceScopeControlProps) {
    const selectedName = residences?.find(({ id }) => id === residenceId)?.name ?? houseName;

    return (
        <div
            role="group"
            aria-label={label}
            className="grid w-72 max-w-full grid-cols-2 gap-1 rounded-xl bg-muted p-1 md:w-48 lg:w-72"
        >
            <button
                type="button"
                aria-pressed={personal}
                data-active={personal}
                disabled={disabled}
                className={`${segmentClass} px-2`}
                onClick={personal ? undefined : onPersonal}
            >
                Pessoal
            </button>
            {residences && residences.length > 1 ? (
                <SystemSelect
                    appearance="segment"
                    aria-label={residenceLabel}
                    data-active={!personal}
                    title={selectedName}
                    value={residenceId}
                    disabled={disabled || houseDisabled}
                    className={`${segmentClass} px-6 data-[active=true]:enabled:cursor-pointer${houseDisabled ? " opacity-60" : ""}`}
                    onChange={(event) => {
                        if (personal || event.target.value !== residenceId) {
                            onResidenceChange?.(event.target.value);
                        }
                    }}
                >
                    {residences.map(({ id, name }) => (
                        <option key={id} value={id}>
                            {name}
                        </option>
                    ))}
                </SystemSelect>
            ) : (
                <button
                    type="button"
                    aria-pressed={!personal}
                    data-active={!personal}
                    title={selectedName}
                    disabled={disabled || houseDisabled}
                    className={`${segmentClass} px-2${houseDisabled ? " opacity-60" : ""}`}
                    onClick={personal ? onHouse : undefined}
                >
                    <span className="block truncate">{selectedName}</span>
                </button>
            )}
        </div>
    );
}
