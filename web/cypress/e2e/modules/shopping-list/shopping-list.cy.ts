/// <reference types="cypress" />

describe("Lista de compras da residência", () => {
    let createdItem: { residenceId: string; itemId: string; version: number } | undefined;

    afterEach(() => {
        if (!createdItem) return;

        const { residenceId, itemId, version } = createdItem;
        createdItem = undefined;
        cy.request({
            method: "DELETE",
            url: `/backend/residences/${residenceId}/shopping-list/items/${itemId}?version=${version}`,
            headers: { origin: Cypress.config("baseUrl") },
            failOnStatusCode: false,
        })
            .its("status")
            .should("be.oneOf", [200, 204, 404]);
    });

    it("adiciona item, marca como comprado e mantém o estado após recarregar", () => {
        cy.loginAs("owner");
        const name = `E2E compra ${Date.now()}`;

        cy.intercept("GET", "**/backend/residences/*/shopping-list/items").as("loadItems");
        cy.intercept("POST", "**/backend/residences/*/shopping-list/items").as("createItem");
        cy.intercept("PATCH", "**/backend/residences/*/shopping-list/items/*/status").as("buyItem");
        cy.visit("/shopping-list");
        cy.wait("@loadItems");
        cy.get('input[placeholder="Ex.: Café"]').should("be.enabled").type(name);
        cy.contains("button", "Adicionar à lista").click();

        cy.wait("@createItem").then(({ request, response }) => {
            expect(response?.statusCode).to.eq(201);
            const match = request.url.match(/\/backend\/residences\/([^/]+)\/shopping-list\/items/);
            expect(match, "identificador da residência na requisição").to.not.be.null;
            createdItem = {
                residenceId: match![1],
                itemId: response!.body.id,
                version: response!.body.version,
            };
        });

        cy.contains("li", name).should("be.visible");
        cy.get(`button[aria-label="Marcar ${name} como comprado"]`).click();
        cy.wait("@buyItem").then(({ response }) => {
            expect(response?.statusCode).to.eq(200);
            expect(response?.body.status).to.eq("COMPRADO");
            expect(response?.body.version).to.be.greaterThan(createdItem!.version);
            createdItem!.version = response!.body.version;
        });

        cy.reload();
        cy.get(`button[aria-label="Reabrir ${name}"]`).should("be.visible");
        cy.then(() => {
            expect(createdItem).to.exist;
            return cy
                .request(`/backend/residences/${createdItem!.residenceId}/shopping-list/items`)
                .its("body")
                .should((items: Array<{ id: string; status: string }>) => {
                    expect(items.find((item) => item.id === createdItem!.itemId)?.status).to.eq(
                        "COMPRADO"
                    );
                });
        });
    });
});
