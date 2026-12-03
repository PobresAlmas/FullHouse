/// <reference types="cypress" />

describe("Recuperação de senha com integração de e-mail simulada", () => {
    const email = "conta.e2e@example.com";
    const enterCode = (code: string) => {
        const inputs = ".flex.gap-4 input";
        cy.get(inputs).should("have.length", 6);
        for (const [index, digit] of [...code.slice(1), code[0]].entries()) {
            const inputIndex = index === code.length - 1 ? 0 : index + 1;
            cy.get(inputs).eq(inputIndex).type(digit).should("have.value", digit);
        }
        cy.get(inputs).should(($inputs) => {
            expect([...$inputs].map((input) => (input as HTMLInputElement).value).join("")).to.eq(
                code
            );
        });
    };

    it("envia solicitação e segue para a tela de código sem revelar se a conta existe", () => {
        cy.intercept("POST", "/backend/auth/forgot-password", {
            statusCode: 201,
            body: { message: "Se o email existir, enviaremos um código." },
        }).as("forgotPassword");
        cy.visit("/forgot-password");
        cy.get('input[type="email"]').type(email);
        cy.contains("button", "Enviar código").click();
        cy.wait("@forgotPassword").its("request.body.email").should("eq", email);
        cy.location("pathname").should("eq", "/verify-email");
        cy.location("search").should("contain", encodeURIComponent(email));
    });

    it("mostra feedback para código inválido ou expirado (resposta simulada)", () => {
        cy.intercept("POST", "/backend/auth/verify-reset-code", {
            statusCode: 201,
            body: { valid: false },
        }).as("invalidCode");
        cy.visit(`/verify-email?email=${encodeURIComponent(email)}`);
        enterCode("123456");
        cy.contains("button", "Confirmar código").click();
        cy.wait("@invalidCode").its("request.body.code").should("eq", "123456");
        cy.contains("Código inválido ou expirado").should("be.visible");
        cy.location("pathname").should("eq", "/verify-email");
    });

    it("aceita código válido e atualiza a senha (verificação e envio simulados)", () => {
        cy.intercept("POST", "/backend/auth/verify-reset-code", {
            statusCode: 201,
            body: { valid: true },
        }).as("validCode");
        cy.intercept("POST", "/backend/auth/reset-password", {
            statusCode: 201,
            body: { message: "Senha alterada com sucesso." },
        }).as("resetPassword");
        cy.visit(`/verify-email?email=${encodeURIComponent(email)}`);
        enterCode("654321");
        cy.contains("button", "Confirmar código").click();
        cy.wait("@validCode");
        cy.location("pathname").should("eq", "/create-new-password");
        cy.get('input[name="password"]').type("SenhaNova123!");
        cy.get('input[name="confirmPassword"]').type("SenhaNova123!");
        cy.contains("button", "Alterar senha").click();
        cy.wait("@resetPassword").its("request.body.code").should("eq", "654321");
        cy.location("pathname").should("eq", "/password-success");
    });
});
