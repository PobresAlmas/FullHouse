import type { NextConfig } from "next";

const configuredApiUrl = process.env.API_URL;
const apiUrl =
    configuredApiUrl ||
    (process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000");

if (!apiUrl) {
    throw new Error("API_URL é obrigatório ao compilar o frontend para produção.");
}

const parsedApiUrl = new URL(apiUrl);
if (
    !["http:", "https:"].includes(parsedApiUrl.protocol) ||
    parsedApiUrl.pathname !== "/" ||
    parsedApiUrl.search ||
    parsedApiUrl.hash
) {
    throw new Error("API_URL deve conter somente a origem HTTP ou HTTPS do backend.");
}

const nextConfig: NextConfig = {
    async rewrites() {
        return [
            {
                source: "/backend/:path*",
                destination: `${apiUrl.replace(/\/+$/, "")}/:path*`,
            },
        ];
    },
};

export default nextConfig;
