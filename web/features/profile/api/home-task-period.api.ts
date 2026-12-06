import { api } from "@/services/api";

export type HomeTaskPeriod = "DAY" | "WEEK" | "MONTH";
export const HOME_TASK_PERIOD_CHANGED_EVENT = "fullhouse:home-task-period-changed";

export async function getHomeTaskPeriod() {
    const response = await api.get<{ period: HomeTaskPeriod }>("/users/me/home-task-period");
    return response.data.period;
}

export async function updateHomeTaskPeriod(period: HomeTaskPeriod) {
    const response = await api.patch<{ period: HomeTaskPeriod }>("/users/me/home-task-period", {
        period,
    });
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(HOME_TASK_PERIOD_CHANGED_EVENT, { detail: period }));
    }
    return response.data.period;
}
