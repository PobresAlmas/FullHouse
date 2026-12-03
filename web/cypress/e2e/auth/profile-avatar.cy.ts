/// <reference types="cypress" />

describe("Perfil e avatar", () => {
    it("envia uma foto e persiste a URL do avatar na conta autenticada", () => {
        cy.loginAs("owner");
        cy.visit("/upload-photo");
        cy.get('input[type="file"]').selectFile(
            {
                contents: Cypress.Buffer.from(
                    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p7sAAAAASUVORK5CYII=",
                    "base64"
                ),
                fileName: "avatar-e2e.png",
                mimeType: "image/png",
            },
            { force: true }
        );
        cy.contains("button", "Continuar").click();
        cy.location("pathname").should("eq", "/");
        cy.request("/backend/users/me").then(({ body }) => {
            expect(body.photo).to.be.a("string").and.not.be.empty;
        });
    });
});
