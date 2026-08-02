import axios, { type AxiosError } from "axios";
import { BACKEND_URL } from "@/lib/config";

export const api = axios.create({
    baseURL: BACKEND_URL,
    withCredentials: true,
});

type Navigate = (path: string) => void;

let navigateRef: Navigate | null = null;

export function registerNavigate(navigate: Navigate) {
    navigateRef = navigate;
}

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const isAuthRoute = error.config?.url?.includes("/api/v1/auth/");
        if (error.response?.status === 401 && !isAuthRoute) {
            navigateRef?.("/login");
        }
        return Promise.reject(error);
    },
);
