import type { AppNotification } from "./api/notifications.api";

export function notificationHref({ entidadeTipo, entidadeId, negotiationId }: AppNotification) {
    if (entidadeTipo === "INTERESSE_QUARTO" && entidadeId) {
        return `/listings?listingId=${encodeURIComponent(entidadeId)}`;
    }
    if (entidadeTipo === "REUNIAO") return "/meetings";
    if (entidadeTipo === "TROCA_TAREFA") return "/tasks";
    if (negotiationId) return `/rooms/negotiations/${encodeURIComponent(negotiationId)}`;
}
