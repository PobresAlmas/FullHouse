/// <reference types="cypress" />

describe("Tarefas da residência", () => {
    let createdTask: { residenceId: string; taskId: string } | undefined;

    afterEach(() => {
        if (!createdTask) return;

        const { residenceId, taskId } = createdTask;
        createdTask = undefined;
        cy.request({
            method: "DELETE",
            url: `/backend/residences/${residenceId}/tasks/${taskId}`,
            headers: { origin: Cypress.config("baseUrl") },
            failOnStatusCode: false,
        })
            .its("status")
            .should("be.oneOf", [200, 204, 404]);
    });

    it("cria, conclui e persiste uma tarefa da casa após recarregar", () => {
        cy.loginAs("owner");
        const title = `E2E tarefa ${Date.now()}`;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 1);
        const dueAt = `${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, "0")}-${String(dueDate.getDate()).padStart(2, "0")}T19:00`;

        cy.intercept("POST", "**/backend/residences/*/tasks").as("createTask");
        cy.intercept("PATCH", "**/backend/residences/*/tasks/*/complete").as("completeTask");
        cy.visit("/tasks");
        cy.contains("button", "Nova tarefa").click();

        cy.get('[role="dialog"]').within(() => {
            cy.contains("label", "Título *").find("input").type(title);
            cy.get('input[type="datetime-local"]').clear().type(dueAt);
            cy.contains("legend", "Responsável *")
                .closest("fieldset")
                .find("button")
                .first()
                .click();
            cy.contains("button", "Salvar tarefa").click();
        });

        cy.wait("@createTask").then(({ request, response }) => {
            expect(response?.statusCode).to.eq(201);
            const match = request.url.match(/\/backend\/residences\/([^/]+)\/tasks/);
            expect(match, "identificador da residência na requisição").to.not.be.null;
            createdTask = {
                residenceId: match![1],
                taskId: response!.body.id,
            };
            expect(createdTask.taskId, "identificador da tarefa criada").to.be.a("string").and.not
                .be.empty;
        });

        cy.contains("h4", title).should("be.visible");
        cy.reload();
        cy.contains("h4", title).should("be.visible");
        cy.get(`input[aria-label="Concluir ${title}"]`).check();
        cy.wait("@completeTask").its("response.statusCode").should("eq", 200);
        cy.contains("p", "Tarefa concluída.").should("be.visible");

        cy.then(() => {
            expect(createdTask).to.exist;
            return cy
                .request(
                    `/backend/residences/${createdTask!.residenceId}/tasks/${createdTask!.taskId}`
                )
                .its("body.status")
                .should("eq", "CONCLUIDA");
        });
    });
});
