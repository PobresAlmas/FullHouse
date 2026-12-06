/// <reference types="cypress" />

describe("Preferência de tamanho do texto", () => {
    let savedTextSize: "DEFAULT" | "LARGE" | "EXTRA_LARGE";

    beforeEach(() => {
        savedTextSize = "DEFAULT";
        cy.intercept("GET", "/backend/auth/me", {
            body: { id: "text-size-user", email: "text-size@example.com", name: "Ana" },
        });
        cy.intercept("GET", "/backend/residences", { body: [] });
        cy.intercept("GET", "/backend/users/me/home-task-period", { body: { period: "DAY" } });
        cy.intercept(
            { method: "GET", pathname: "/backend/notifications" },
            {
                body: { items: [], unreadCount: 0, nextCursor: null },
            }
        );
        cy.intercept("GET", "/backend/notifications/stream", {
            statusCode: 200,
            headers: { "content-type": "text/event-stream" },
            body: "",
        });
        cy.intercept("GET", "/backend/users/me/text-size", (request) => {
            request.reply({ body: { textSize: savedTextSize } });
        }).as("loadTextSize");
        cy.intercept("PATCH", "/backend/users/me/text-size", (request) => {
            savedTextSize = request.body.textSize;
            request.reply({ body: { textSize: savedTextSize } });
        }).as("saveTextSize");
    });

    it("sincroniza cabeçalho e Aparência, persiste após recarga e cabe em viewport estreita", () => {
        cy.viewport(390, 844);
        cy.visit("/settings?section=preferences&tab=general");
        cy.wait("@loadTextSize");
        cy.get(".app-sidebar-nav-label")
            .first()
            .should(($label) => {
                expect(getComputedStyle($label[0]).fontSize).to.equal("11.5px");
            });
        cy.get('button[aria-label="Tamanho do texto"]').should("be.visible").click();
        cy.get('input[name="header-text-size"][value="EXTRA_LARGE"]').check({ force: true });
        cy.wait("@saveTextSize")
            .its("request.body")
            .should("deep.equal", { textSize: "EXTRA_LARGE" });
        cy.get(".app-sidebar-nav-label")
            .first()
            .should(($label) => {
                expect(getComputedStyle($label[0]).fontSize).to.equal("14.375px");
            });
        cy.get(".app-sidebar-nav-label").each(($label) => {
            const label = $label[0]!;
            const sidebar = label.closest(".app-sidebar")!;
            expect(label.scrollWidth).to.be.at.most(label.clientWidth);
            expect(label.getBoundingClientRect().right).to.be.at.most(
                sidebar.getBoundingClientRect().right + 1
            );
        });

        cy.visit("/settings?section=preferences&tab=general");
        cy.get('input[name="settings-text-size"][value="EXTRA_LARGE"]').should("be.checked");
        cy.contains("Ajuste o tamanho dos textos em todo o FullHouse.").should("be.visible");
        cy.get("html").should("have.attr", "data-text-size", "EXTRA_LARGE");
        cy.get("html").should("have.css", "--text-scale", "1.25");
        cy.get(".app-sidebar-nav-label")
            .first()
            .should(($label) => {
                expect(getComputedStyle($label[0]).fontSize).to.equal("14.375px");
            });
        cy.get("html").then(($html) => {
            const element = $html[0];
            expect(element.scrollWidth).to.be.at.most(element.clientWidth);
        });

        cy.get('input[name="settings-text-size"][value="LARGE"]').check({ force: true });
        cy.wait("@saveTextSize").its("request.body").should("deep.equal", { textSize: "LARGE" });
        cy.get(".app-sidebar-nav-label")
            .first()
            .should(($label) => {
                expect(getComputedStyle($label[0]).fontSize).to.equal("12.9375px");
            });
        cy.contains("Ajuste o tamanho dos textos em todo o FullHouse.").should(($text) => {
            const text = $text?.[0];
            expect(text).to.exist;
            if (text) expect(getComputedStyle(text).fontSize).to.equal("15.75px");
        });
        cy.reload();
        cy.wait("@loadTextSize");
        cy.get('input[name="settings-text-size"][value="LARGE"]').should("be.checked");
        cy.get("html").should("have.attr", "data-text-size", "LARGE");

        cy.viewport(1280, 800);
        cy.get(".app-sidebar-nav-label")
            .first()
            .should(($label) => {
                expect(getComputedStyle($label[0]).fontSize).to.equal("18px");
            });
        cy.get(".app-sidebar-nav-label").each(($label) => {
            const label = $label[0]!;
            const sidebar = label.closest(".app-sidebar")!;
            expect(label.scrollWidth).to.be.at.most(label.clientWidth);
            expect(label.getBoundingClientRect().right).to.be.at.most(
                sidebar.getBoundingClientRect().right + 1
            );
        });

        cy.get('button[aria-label="Ativar tema escuro"]').click();
        cy.get("html").should("have.class", "dark");
        cy.get('button[aria-label="Tamanho do texto"]').click();
        cy.get("#header-text-size-popover").should("be.visible");
        cy.get('input[name="header-text-size"][value="LARGE"]').should("be.checked");
        cy.get('input[name="header-text-size"][value="LARGE"]')
            .closest("label")
            .should("have.class", "dark:bg-[#263922]");
    });
});
