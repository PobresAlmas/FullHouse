import React from "react";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/script", () => ({
    default: (props: Record<string, unknown>) => <script {...props} />,
}));
vi.mock("next/font/google", () => ({
    Nunito_Sans: () => ({ variable: "font-nunito" }),
    Roboto: () => ({ variable: "font-roboto" }),
}));
vi.mock("@/providers/AuthProvider", () => ({
    AuthProvider: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="auth-provider">{children}</div>
    ),
}));
import RootLayout, { metadata } from "../layout";
import { VlibrasWidgetScript } from "@/components/accessibility/VlibrasWidgetScript";

describe("RootLayout", () => {
    it("sets document language, font classes and wraps children in AuthProvider", () => {
        const tree = RootLayout({ children: <p>Page contents</p> });
        expect(tree.type).toBe("html");
        expect(tree.props.lang).toBe("pt-BR");
        expect(tree.props.className).toContain("font-nunito");
        const body = tree.props.children;
        const bodyChildren = React.Children.toArray(body.props.children);
        const themeProvider = bodyChildren.find(
            (child) => React.isValidElement(child) && child.type !== VlibrasWidgetScript
        );
        expect(themeProvider).toBeDefined();
        if (!React.isValidElement<{ children: React.ReactNode }>(themeProvider)) {
            throw new Error("Theme provider is missing");
        }
        expect(themeProvider.type).toBeTypeOf("function");
        const authProvider = React.Children.only(themeProvider.props.children);
        if (!React.isValidElement<{ children: React.ReactNode }>(authProvider)) {
            throw new Error("Auth provider is missing");
        }
        expect(authProvider.type).toBeTypeOf("function");
        const textSizeProvider = React.Children.only(authProvider.props.children);
        if (!React.isValidElement<{ children: React.ReactNode }>(textSizeProvider)) {
            throw new Error("Text size provider is missing");
        }
        expect(textSizeProvider.type).toBeTypeOf("function");
        const pageContent = React.Children.only(textSizeProvider.props.children);
        if (!React.isValidElement<{ children: React.ReactNode }>(pageContent)) {
            throw new Error("Page content is missing");
        }
        expect(pageContent.props.children).toBe("Page contents");
    });

    it("includes the shared VLibras loader once outside route-specific layouts", () => {
        const tree = RootLayout({ children: <p>Page contents</p> });
        const bodyChildren = React.Children.toArray(tree.props.children.props.children);

        expect(bodyChildren.filter((child) => React.isValidElement(child) && child.type === VlibrasWidgetScript)).toHaveLength(1);
    });

    it("exports site metadata", () => {
        expect(metadata).toEqual({
            title: "FullHouse",
            description: "Organização de casas compartilhadas",
        });
    });
});
