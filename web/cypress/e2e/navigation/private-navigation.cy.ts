/// <reference types="cypress" />

describe("Navegação autenticada", () => {
    it("abre tarefas pela navegação principal e mantém a rota ao atualizar", () => {
        cy.loginAs("owner");
        cy.get('nav[aria-label="Navegação principal"]').contains("Tarefas").click();

        cy.location("pathname").should("eq", "/tasks");
        cy.contains("Tarefas e Rotina").should("be.visible");
        cy.reload();
        cy.location("pathname").should("eq", "/tasks");
        cy.contains("Tarefas e Rotina").should("be.visible");
    });
});
