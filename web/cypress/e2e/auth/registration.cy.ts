/// <reference types="cypress" />

describe("Cadastro", () => {
    it("valida dados inválidos e a duplicidade usando o backend real", () => {
        cy.request({
            method: "POST",
            url: "/backend/auth/register",
            headers: { origin: Cypress.config("baseUrl") },
            body: { name: "A", nickname: "", email: "email-invalido", password: "123" },
            failOnStatusCode: false,
        })
            .its("status")
            .should("eq", 400);

        cy.env(["E2E_EMAIL"]).then(({ E2E_EMAIL }) => {
            expect(E2E_EMAIL).to.be.a("string");
            cy.request({
                method: "POST",
                url: "/backend/auth/register",
                headers: { origin: Cypress.config("baseUrl") },
                body: {
                    name: "Conta duplicada E2E",
                    nickname: "Duplicada",
                    email: E2E_EMAIL,
                    password: "SenhaE2E123!",
                },
                failOnStatusCode: false,
            })
                .its("status")
                .should("eq", 409);
        });
    });

    it("envia os dados válidos e avança ao upload de foto (cadastro simulado)", () => {
        cy.intercept("POST", "/backend/auth/register", {
            statusCode: 201,
            body: {
                user: {
                    id: "00000000-0000-4000-8000-000000000003",
                    name: "Usuário Cypress",
                    nickname: "Cypress",
                    email: "cadastro.cypress@example.com",
                },
            },
        }).as("register");
        cy.visit("/register");
        cy.get('input[name="name"]').type("Usuário Cypress");
        cy.get('input[name="nickname"]').type("Cypress");
        cy.get('input[name="email"]').type("cadastro.cypress@example.com");
        cy.get('input[name="password"]').type("SenhaE2E123!");
        cy.contains("button", "Criar conta").click();
        cy.wait("@register").its("request.body.name").should("eq", "Usuário Cypress");
        cy.location("pathname").should("eq", "/upload-photo");
    });
});
