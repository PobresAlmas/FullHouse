"use client";

import {
    createContext,
    useCallback,
    useContext,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    getTextSizePreference,
    updateTextSizePreference,
    type TextSizePreference,
} from "@/features/accessibility/api/text-size.api";

type TextSizeContextValue = {
    textSize: TextSizePreference;
    loading: boolean;
    saving: boolean;
    error: string;
    setTextSize: (next: TextSizePreference) => Promise<void>;
};

const TextSizeContext = createContext<TextSizeContextValue | null>(null);
const SCALE: Record<TextSizePreference, string> = {
    DEFAULT: "1",
    LARGE: "1.125",
    EXTRA_LARGE: "1.25",
};
const CACHE_PREFIX = "fullhouse.text-size.";

function isTextSize(value: string | null): value is TextSizePreference {
    return value === "DEFAULT" || value === "LARGE" || value === "EXTRA_LARGE";
}

function applyTextSize(value: TextSizePreference) {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.textSize = value;
    document.documentElement.style.setProperty("--text-scale", SCALE[value]);
}

export function TextSizeProvider({ children }: { children: React.ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const userId = user?.id;
    const [textSize, setTextSizeState] = useState<TextSizePreference>("DEFAULT");
    const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const savingRef = useRef(false);
    const savedValueRef = useRef<TextSizePreference>("DEFAULT");
    const activeUserIdRef = useRef<string | null>(null);

    useLayoutEffect(() => {
        if (authLoading) return;
        activeUserIdRef.current = userId ?? null;
        let active = true;
        if (!userId) {
            applyTextSize("DEFAULT");
            queueMicrotask(() => {
                if (!active) return;
                savedValueRef.current = "DEFAULT";
                setTextSizeState("DEFAULT");
                setLoadedUserId(null);
                setError("");
            });
            return () => {
                active = false;
            };
        }

        const key = `${CACHE_PREFIX}${userId}`;
        const cached = window.localStorage.getItem(key);
        const initialValue = isTextSize(cached) ? cached : "DEFAULT";
        applyTextSize(initialValue);
        queueMicrotask(() => {
            if (!active) return;
            savedValueRef.current = initialValue;
            setTextSizeState(initialValue);
            setLoadedUserId(null);
            setError("");
        });

        void getTextSizePreference()
            .then((serverValue) => {
                if (!active) return;
                savedValueRef.current = serverValue;
                setTextSizeState(serverValue);
                window.localStorage.setItem(key, serverValue);
                applyTextSize(serverValue);
            })
            .catch(() => {
                if (!active) return;
                if (!isTextSize(cached)) setError("Não foi possível carregar sua preferência de texto.");
            })
            .finally(() => {
                if (active) setLoadedUserId(userId);
            });

        return () => {
            active = false;
        };
    }, [authLoading, userId]);

    const setTextSize = useCallback(
        async (next: TextSizePreference) => {
            if (!userId || authLoading || loadedUserId !== userId || savingRef.current) return;
            if (next === textSize) return;

            const previous = savedValueRef.current;
            savingRef.current = true;
            setSaving(true);
            setError("");
            setTextSizeState(next);
            applyTextSize(next);
            try {
                const saved = await updateTextSizePreference(next);
                window.localStorage.setItem(`${CACHE_PREFIX}${userId}`, saved);
                if (activeUserIdRef.current === userId) {
                    savedValueRef.current = saved;
                    setTextSizeState(saved);
                    applyTextSize(saved);
                }
            } catch {
                if (activeUserIdRef.current === userId) {
                    setTextSizeState(previous);
                    applyTextSize(previous);
                    setError("Não foi possível salvar o tamanho do texto. A preferência anterior foi restaurada.");
                }
            } finally {
                savingRef.current = false;
                setSaving(false);
            }
        },
        [authLoading, loadedUserId, textSize, userId]
    );

    const value = useMemo(
        () => ({
            textSize,
            loading: authLoading || (!!userId && loadedUserId !== userId),
            saving,
            error,
            setTextSize,
        }),
        [authLoading, error, loadedUserId, saving, setTextSize, textSize, userId]
    );

    return <TextSizeContext.Provider value={value}>{children}</TextSizeContext.Provider>;
}

export function useTextSize() {
    const value = useContext(TextSizeContext);
    if (!value) throw new Error("useTextSize deve ser usado dentro de TextSizeProvider.");
    return value;
}

export function useOptionalTextSize() {
    return useContext(TextSizeContext);
}
