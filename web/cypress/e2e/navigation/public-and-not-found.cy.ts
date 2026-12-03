/// <reference types="cypress" />

describe("Rotas públicas e inexistentes", () => {
    it("abre rotas públicas diretamente e permite retornar ao login", () => {
        cy.visit("/login");
        cy.visit("/register");
        cy.location("pathname").should("eq", "/register");
        cy.go("back");
        cy.location("pathname").should("eq", "/login");
    });

    it("apresenta uma página 404 para uma rota inexistente", () => {
        cy.visit("/rota-e2e-inexistente", { failOnStatusCode: false });
        cy.contains("404").should("be.visible");
    });

    it("abre diretamente a rota dinâmica de negociação e mostra feedback se ela não existe", () => {
        cy.loginAs("owner");
        const negotiationId = "00000000-0000-4000-8000-000000000002";
        cy.intercept("GET", `/backend/rooms/negotiations/${negotiationId}/messages*`, {
            statusCode: 404,
            body: { message: "Negociação não encontrada." },
        }).as("missingNegotiation");
        cy.visit(`/rooms/negotiations/${negotiationId}`);
        cy.location("pathname").should("eq", `/rooms/negotiations/${negotiationId}`);
        cy.wait("@missingNegotiation");
        cy.get('[role="alert"]').should("be.visible");
    });
});
