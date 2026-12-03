/// <reference types="cypress" />

import type { E2EProfile } from "./types";

Cypress.Commands.add("loginAs", (profile: E2EProfile = "owner") => {
    const emailKey = profile === "owner" ? "E2E_EMAIL" : "E2E_MEMBER_EMAIL";
    const passwordKey = profile === "owner" ? "E2E_PASSWORD" : "E2E_MEMBER_PASSWORD";

    return cy.env([emailKey, passwordKey]).then((credentials) => {
        const email = credentials[emailKey];
        const password = credentials[passwordKey];

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            throw new Error(`Configure ${emailKey} e ${passwordKey} em web/cypress.env.json.`);
        }

        return cy
            .session(
                [
                    "fullhouse-login",
                    Cypress.spec.relative,
                    Cypress.currentTest.title,
                    profile,
                    email,
                ],
                () => {
                    cy.intercept("POST", "/backend/auth/login").as("loginRequest");
                    cy.visit("/login");
                    cy.get('[data-cy="login-email"]').type(email);
                    cy.get('[data-cy="login-password"]').type(password, { log: false });
                    cy.get('[data-cy="login-submit"]').click();
                    cy.wait("@loginRequest").its("response.statusCode").should("eq", 201);
                    cy.location("pathname").should("eq", "/");
                },
                {
                    validate: () => {
                        cy.request("/backend/auth/me").its("status").should("eq", 200);
                    },
                }
            )
            .then(() => cy.visit("/"));
    });
});
