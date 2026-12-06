import { api } from "@/services/api";

export type TextSizePreference = "DEFAULT" | "LARGE" | "EXTRA_LARGE";

export async function getTextSizePreference() {
    const response = await api.get<{ textSize: TextSizePreference }>("/users/me/text-size");
    return response.data.textSize;
}

export async function updateTextSizePreference(textSize: TextSizePreference) {
    const response = await api.patch<{ textSize: TextSizePreference }>("/users/me/text-size", {
        textSize,
    });
    return response.data.textSize;
}
