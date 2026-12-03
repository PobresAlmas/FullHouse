/// <reference types="cypress" />

describe("Permissões de residência", () => {
    it("bloqueia no backend a criação de tarefa da casa por morador sem permissão", () => {
        cy.loginAs("member");
        cy.visit("/tasks");
        cy.contains("h2", "Tarefas e Rotina").should("be.visible");
        cy.contains("button", "Nova tarefa").should("not.exist");

        cy.request("/backend/residences").then(({ body }) => {
            const residence = body.find(
                (item: { membership?: { role?: string } | null }) =>
                    item.membership?.role === "MORADOR"
            );
            expect(residence, "residência ativa do morador de teste").to.exist;

            cy.request({
                method: "POST",
                url: `/backend/residences/${residence.id}/tasks`,
                headers: { origin: Cypress.config("baseUrl") },
                failOnStatusCode: false,
                body: {
                    title: `E2E sem permissão ${Date.now()}`,
                    dueAt: new Date(Date.now() + 86_400_000).toISOString(),
                    assigneeId: residence.membership.id,
                },
            })
                .its("status")
                .should("eq", 403);
        });
    });
});
