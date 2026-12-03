/// <reference types="cypress" />

describe("Sessão e acesso", () => {
    it("redireciona visitantes para login ao abrir uma rota privada", () => {
        cy.visit("/tasks");

        cy.location("pathname").should("eq", "/login");
        cy.contains("Entrar na sua conta").should("be.visible");
    });

    it("encerra a sessão e impede o acesso posterior ao painel", () => {
        cy.loginAs("owner");
        cy.intercept("POST", "/backend/auth/logout").as("logoutRequest");
        cy.contains("button", "Sair").click();

        cy.wait("@logoutRequest").its("response.statusCode").should("eq", 201);
        cy.location("pathname").should("eq", "/login");
        cy.request({ url: "/backend/auth/me", failOnStatusCode: false })
            .its("status")
            .should("eq", 401);
    });

    it("mantém a sessão autenticada após recarregar uma rota privada", () => {
        cy.loginAs("owner");
        cy.visit("/tasks");
        cy.reload();

        cy.location("pathname").should("eq", "/tasks");
        cy.request("/backend/auth/me").its("status").should("eq", 200);
    });

    it("descarta um cookie de sessão inválido e volta ao login", () => {
        cy.visit("/login");
        cy.setCookie("access_token", "token-e2e-invalido");
        cy.visit("/tasks");

        cy.location("pathname").should("eq", "/login");
        cy.request({ url: "/backend/auth/me", failOnStatusCode: false })
            .its("status")
            .should("eq", 401);
    });
});
