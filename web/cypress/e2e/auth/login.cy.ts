/// <reference types="cypress" />

describe("Autenticação", () => {
    it("exibe o formulário de acesso e valida os campos obrigatórios", () => {
        cy.visit("/login");

        cy.contains("Entrar na sua conta").should("be.visible");
        cy.get('[data-cy="login-email"]').should("be.visible");
        cy.get('[data-cy="login-password"]').should("be.visible");
        cy.get('[data-cy="login-submit"]').should("be.disabled");

        cy.get('[data-cy="login-email"]').type("email-invalido");
        cy.get('[data-cy="login-password"]').type("curta");
        cy.contains("Digite um email válido").should("be.visible");
        cy.contains("A senha deve ter pelo menos 8 caracteres.").should("be.visible");
        cy.get('[data-cy="login-submit"]').should("be.disabled");
    });

    it("mostra erro ao enviar credenciais inexistentes", () => {
        cy.env(["E2E_PASSWORD"]).then(({ E2E_PASSWORD }) => {
            if (typeof E2E_PASSWORD !== "string" || !E2E_PASSWORD) {
                throw new Error("Configure E2E_PASSWORD em web/cypress.env.json.");
            }

            cy.intercept("POST", "/backend/auth/login").as("loginRequest");
            cy.visit("/login");
            cy.get('[data-cy="login-email"]').type(`ausente-${Date.now()}@example.test`);
            cy.get('[data-cy="login-password"]').type(E2E_PASSWORD, { log: false });
            cy.get('[data-cy="login-submit"]').click();

            cy.wait("@loginRequest").its("response.statusCode").should("eq", 401);
            cy.contains("E-mail ou senha inválidos.").should("be.visible");
            cy.location("pathname").should("eq", "/login");
        });
    });

    it("apresenta feedback quando a API de login responde com erro 500 (resposta simulada)", () => {
        cy.env(["E2E_EMAIL", "E2E_PASSWORD"]).then(({ E2E_EMAIL, E2E_PASSWORD }) => {
            cy.intercept("POST", "/backend/auth/login", {
                statusCode: 500,
                body: { message: "Ocorreu um erro inesperado." },
            }).as("loginServerError");
            cy.visit("/login");
            cy.get('[data-cy="login-email"]').type(E2E_EMAIL);
            cy.get('[data-cy="login-password"]').type(E2E_PASSWORD, { log: false });
            cy.get('[data-cy="login-submit"]').click();
            cy.wait("@loginServerError").its("response.statusCode").should("eq", 500);
            cy.contains("Ocorreu um erro inesperado.").should("be.visible");
            cy.location("pathname").should("eq", "/login");
        });
    });

    it("autentica e abre o painel da residência", () => {
        cy.loginAs("owner");

        cy.location("pathname").should("eq", "/");
        cy.get("h1")
            .invoke("text")
            .should("match", /^(Bom dia|Boa tarde|Boa noite), .+/);
        cy.contains("Tarefas de hoje").should("be.visible");
        cy.get('nav[aria-label="Navegação principal"]').should("be.visible");
    });
});
