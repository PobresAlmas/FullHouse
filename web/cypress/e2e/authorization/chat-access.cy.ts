/// <reference types="cypress" />

describe("Acesso ao chat residencial", () => {
    it("nega consulta à conversa sem uma sessão autenticada", () => {
        cy.loginAs("owner");
        cy.request<{ id: string }[]>("/backend/residences").then(({ body }) => {
            expect(body[0], "residência de teste").to.exist;
            cy.clearCookies();
            cy.request({
                url: `/backend/residences/${body[0].id}/chat/messages`,
                failOnStatusCode: false,
            })
                .its("status")
                .should("eq", 401);
        });
    });
});
