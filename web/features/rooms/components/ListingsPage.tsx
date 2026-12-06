"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    getResidences,
    RESIDENCE_MEMBERSHIP_CHANGED_EVENT,
    type Residence,
} from "@/features/residences/api/residences.api";
import { RoomListingDialog } from "./RoomListingDialog";
import { HouseRoomListings } from "./HouseRoomListings";

type ResidenceLoad = {
    userId: string;
    status: "loading" | "loaded" | "error";
    residence: Residence | null;
    error?: string;
};

function errorMessage(error: unknown) {
    if (typeof error === "object" && error && "message" in error) {
        return Array.isArray(error.message) ? error.message.join(" ") : String(error.message);
    }
    return "Não foi possível carregar sua residência.";
}

export function ListingsPage({ requestedListingId }: { requestedListingId?: string }) {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const userId = user?.id;
    const [residenceLoad, setResidenceLoad] = useState<ResidenceLoad | null>(null);
    const [listingDraft, setListingDraft] = useState<{
        userId: string;
        residence: Residence;
    } | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [residenceRetry, setResidenceRetry] = useState(0);
    const [notice, setNotice] = useState("");
    const createButtonRef = useRef<HTMLButtonElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (authLoading) return;
        if (!userId) {
            router.replace("/login");
            return;
        }

        let active = true;
        let requestId = 0;
        const refreshResidence = async () => {
            const currentRequest = ++requestId;
            setResidenceLoad({ userId, status: "loading", residence: null });
            try {
                const residences = await getResidences();
                if (!active || currentRequest !== requestId) return;
                setResidenceLoad({
                    userId,
                    status: "loaded",
                    residence: residences[0] ?? null,
                });
            } catch (error: unknown) {
                if (!active || currentRequest !== requestId) return;
                setResidenceLoad({
                    userId,
                    status: "error",
                    residence: null,
                    error: errorMessage(error),
                });
            }
        };

        void refreshResidence();
        const handleResidenceChange = () => {
            setListingDraft(null);
            void refreshResidence();
        };
        window.addEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, handleResidenceChange);
        return () => {
            active = false;
            window.removeEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, handleResidenceChange);
        };
    }, [authLoading, residenceRetry, router, userId]);

    const currentLoad = residenceLoad?.userId === userId ? residenceLoad : null;
    const residence = currentLoad?.status === "loaded" ? currentLoad.residence : null;
    const canPublish =
        residence?.status === "ATIVA" &&
        (residence.membership?.role === "LIDER" ||
            residence.membership?.role === "ADMINISTRADOR");
    const draftIsCurrent =
        listingDraft &&
        canPublish &&
        listingDraft.userId === userId &&
        listingDraft.residence.id === residence?.id &&
        listingDraft.residence.membership?.id === residence?.membership?.id;

    if (authLoading || !currentLoad || currentLoad.status === "loading") {
        return (
            <main className="mx-auto w-full max-w-[1500px] p-5 md:p-6">
                <LoadingPlaceholder label="Carregando residência…" />
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-[1500px] p-5 md:p-6">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                        className="text-2xl font-bold tracking-tight md:text-[28px]"
                    >
                        Anúncios de quartos
                    </h1>
                    <p className="mt-1 text-sm text-[#77717c]">
                        Gerencie os quartos anunciados nesta residência.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {residence && currentLoad.status === "loaded" && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRefreshKey((version) => version + 1)}
                        >
                            Atualizar anúncios
                        </Button>
                    )}
                    {canPublish && residence && (
                        <Button
                            ref={createButtonRef}
                            type="button"
                            className="bg-[#315f35] text-white hover:bg-[#244d29]"
                            onClick={() => {
                                setNotice("");
                                setListingDraft({ userId: userId!, residence });
                            }}
                        >
                            + Anunciar quarto
                        </Button>
                    )}
                </div>
            </header>

            {currentLoad.status === "error" ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <p>{currentLoad.error}</p>
                    <button
                        type="button"
                        className="mt-2 underline"
                        onClick={() => setResidenceRetry((attempt) => attempt + 1)}
                    >
                        Tentar novamente
                    </button>
                </div>
            ) : !residence ? (
                <div className="rounded-xl border border-[#d9d0dc] bg-[#fffaff] p-4 text-sm text-[#625c66]">
                    Você ainda não pertence a uma residência ativa.
                </div>
            ) : residence.status !== "ATIVA" || !residence.membership ? (
                <div className="rounded-xl border border-[#d9d0dc] bg-[#fffaff] p-4 text-sm text-[#625c66]">
                    Os anúncios ficam disponíveis para membros de uma residência ativa.
                </div>
            ) : (
                <>
                    {notice && <p role="status" className="mb-3 text-sm text-[#315f35]">{notice}</p>}
                    <HouseRoomListings
                        key={`${userId}:${residence.id}:${residence.membership.id}`}
                        residence={residence}
                        refreshKey={refreshKey}
                        requestedListingId={requestedListingId}
                        canUpload={Boolean(canPublish)}
                    />
                </>
            )}

            {draftIsCurrent && (
                <RoomListingDialog
                    residence={listingDraft.residence}
                    canUpload={Boolean(canPublish)}
                    onCancel={() => setListingDraft(null)}
                    returnFocus={() => createButtonRef.current ?? headingRef.current}
                    onPublished={() => {
                        setListingDraft(null);
                        setNotice("Anúncio publicado.");
                        setRefreshKey((version) => version + 1);
                    }}
                />
            )}
        </main>
    );
}
