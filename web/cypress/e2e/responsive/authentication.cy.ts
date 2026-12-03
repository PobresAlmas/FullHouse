/// <reference types="cypress" />

describe("Responsividade da autenticação", () => {
    it("mantém o formulário de login acessível em viewport móvel", () => {
        cy.viewport(390, 844);
        cy.visit("/login");

        cy.get('[data-cy="login-email"]').should("be.visible");
        cy.get('[data-cy="login-password"]').should("be.visible");
        cy.get('[data-cy="login-submit"]').should("be.visible");
        cy.window().then(({ innerWidth }) => {
            cy.document().then((document) => {
                expect(document.documentElement.scrollWidth).to.be.at.most(innerWidth);
            });
        });
    });
});
