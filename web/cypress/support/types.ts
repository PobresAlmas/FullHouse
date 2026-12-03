/// <reference types="cypress" />

export type E2EProfile = "owner" | "member";

declare global {
    // Cypress extends its Chainable type through this ambient namespace.
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Cypress {
        interface Chainable {
            loginAs(profile?: E2EProfile): Chainable<AUTWindow>;
        }
    }
}

export {};
