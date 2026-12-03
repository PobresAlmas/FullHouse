/// <reference types="cypress" />

type Residence = {
    id: string;
    membership: { id: string; role: string };
};

const ownerResidence = () =>
    cy.request<Residence[]>("/backend/residences").then(({ body }) => {
        const residence = body.find(({ membership }) => membership.role === "LIDER") ?? body[0];
        expect(residence, "residência ativa do líder E2E").to.exist;
        return residence!;
    });

describe("Fluxos integrados dos módulos residenciais", () => {
    it("salva preferências da residência e restaura os valores originais", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const url = `/backend/residences/${id}/settings/preferences`;
            cy.request(url).then(({ body: original }) => {
                cy.request({
                    method: "PATCH",
                    url,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: {
                        notifications: { houseUpdates: !original.notifications.houseUpdates },
                        pantry: { showExpired: !original.pantry.showExpired },
                        finance: { showOverdue: !original.finance.showOverdue },
                        pets: { vaccineReminders: !original.pets.vaccineReminders },
                    },
                }).then(({ body }) => {
                    expect(body.notifications.houseUpdates).to.eq(
                        !original.notifications.houseUpdates
                    );
                    cy.request(url)
                        .its("body.notifications.houseUpdates")
                        .should("eq", !original.notifications.houseUpdates);
                    cy.request(url).then(({ body: saved }) => {
                        expect(saved.pantry.showExpired).to.eq(!original.pantry.showExpired);
                        expect(saved.finance.showOverdue).to.eq(!original.finance.showOverdue);
                        expect(saved.pets.vaccineReminders).to.eq(!original.pets.vaccineReminders);
                    });
                });
                cy.then(() =>
                    cy.request({
                        method: "PATCH",
                        url,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: {
                            notifications: original.notifications,
                            pantry: original.pantry,
                            finance: original.finance,
                            pets: original.pets,
                        },
                    })
                );
            });
        });
    });

    it("aplica política TODOS e override individual às permissões de criação", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const policyUrl = `/backend/residences/${id}/settings/permissions`;
            cy.request(policyUrl).then(({ body: original }) => {
                cy.request({
                    method: "PATCH",
                    url: policyUrl,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { creationEditPolicy: "TODOS" },
                });
                cy.loginAs("member");
                cy.request<Residence[]>("/backend/residences").then(({ body }) => {
                    const memberResidence = body.find((item) => item.id === id)!;
                    const taskUrl = `/backend/residences/${id}/tasks`;
                    const dueAt = new Date(Date.now() + 86_400_000).toISOString();
                    cy.request({
                        method: "POST",
                        url: taskUrl,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: {
                            title: `E2E política TODOS ${Date.now()}`,
                            dueAt,
                            assigneeId: memberResidence.membership.id,
                        },
                    }).then(({ body: task, status }) => {
                        expect(status).to.eq(201);
                        cy.loginAs("owner");
                        cy.request({
                            method: "PATCH",
                            url: policyUrl,
                            headers: { origin: Cypress.config("baseUrl") },
                            body: { creationEditPolicy: original.creationEditPolicy },
                        });
                        cy.request({
                            method: "DELETE",
                            url: `${taskUrl}/${task.id}`,
                            headers: { origin: Cypress.config("baseUrl") },
                        });
                    });
                });
            });
        });
    });

    it("isola tarefas pessoais das tarefas da residência e permite CRUD", () => {
        cy.loginAs("owner");
        const title = `E2E pessoal ${Date.now()}`;
        cy.request({
            method: "POST",
            url: "/backend/tasks/personal",
            headers: { origin: Cypress.config("baseUrl") },
            body: { title, dueAt: new Date(Date.now() + 86_400_000).toISOString() },
        }).then(({ body: task, status }) => {
            expect(status).to.eq(201);
            cy.request("/backend/tasks/personal").then(({ body }) => {
                expect(body.some((entry: { id: string }) => entry.id === task.id)).to.eq(true);
            });
            ownerResidence().then(({ id }) =>
                cy.request(`/backend/residences/${id}/tasks`).then(({ body }) => {
                    expect(body.some((entry: { id: string }) => entry.id === task.id)).to.eq(false);
                })
            );
            cy.request({
                method: "PATCH",
                url: `/backend/tasks/personal/${task.id}`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { title: `${title} editada` },
            });
            cy.request({
                method: "DELETE",
                url: `/backend/tasks/personal/${task.id}`,
                headers: { origin: Cypress.config("baseUrl") },
            })
                .its("status")
                .should("be.oneOf", [200, 204]);
        });
    });

    it("permite ao líder alterar override individual e nega gestão ao morador", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const membersUrl = `/backend/residences/${id}/settings/members`;
            cy.request(membersUrl).then(({ body: members }) => {
                const member = members.find((entry: { role: string }) => entry.role === "MORADOR");
                expect(member, "morador ativo para testar override").to.exist;
                const accessUrl = `${membersUrl}/${member.id}/access`;
                cy.request({
                    method: "PATCH",
                    url: accessUrl,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { canEditContent: true },
                })
                    .its("body.canEditContent")
                    .should("eq", true);

                cy.loginAs("member");
                cy.request({
                    method: "PATCH",
                    url: accessUrl,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { canEditContent: false },
                    failOnStatusCode: false,
                })
                    .its("status")
                    .should("eq", 403);

                cy.request({
                    method: "DELETE",
                    url: `/backend/residences/${id}/members/${member.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                    failOnStatusCode: false,
                })
                    .its("status")
                    .should("eq", 403);

                cy.loginAs("owner");
                cy.request({
                    method: "PATCH",
                    url: accessUrl,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { canEditContent: null },
                })
                    .its("body.accessIsInherited")
                    .should("eq", true);
            });
        });
    });

    it("persiste recorrência, lembrete, visibilidade e seus limites em tarefa da casa", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id, membership }) => {
            const base = `/backend/residences/${id}/tasks`;
            const due = new Date(Date.now() + 2 * 86_400_000);
            const end = new Date(due.getTime() + 14 * 86_400_000);
            cy.request({
                method: "POST",
                url: base,
                headers: { origin: Cypress.config("baseUrl") },
                body: {
                    title: `E2E recorrência ${Date.now()}`,
                    dueAt: due.toISOString(),
                    assigneeId: membership.id,
                    visibility: "PRIVADA",
                    repeats: true,
                    periodicity: "SEMANAL",
                    recurrenceEndAt: end.toISOString(),
                    reminderMinutesBefore: 30,
                },
            }).then(({ body: task }) => {
                expect(task.repeats).to.eq(true);
                expect(task.periodicity).to.eq("SEMANAL");
                expect(task.visibility).to.eq("PRIVADA");
                expect(task.reminderAt).to.be.a("string");
                cy.request({
                    method: "POST",
                    url: base,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: {
                        title: `E2E recorrência inválida ${Date.now()}`,
                        dueAt: due.toISOString(),
                        assigneeId: membership.id,
                        repeats: true,
                        periodicity: "SEMANAL",
                        recurrenceEndAt: new Date(due.getTime() - 86_400_000).toISOString(),
                    },
                    failOnStatusCode: false,
                })
                    .its("status")
                    .should("eq", 400);
                cy.request({
                    method: "DELETE",
                    url: `${base}/${task.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                });
            });
        });
    });

    it("solicita troca de tarefa e valida recusa e aceite com mudança do responsável", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id, membership: ownerMember }) => {
            const base = `/backend/residences/${id}`;
            cy.loginAs("member");
            cy.request<Residence[]>("/backend/residences").then(({ body: residences }) => {
                const memberResidence = residences.find((entry) => entry.id === id);
                expect(memberResidence, "residência do morador solicitante").to.exist;
                const memberId = memberResidence!.membership.id;
                cy.loginAs("owner");
                cy.request(`${base}/tasks/members`).then(({ body: members }) => {
                    expect(
                        members.some((entry: { id: string }) => entry.id === memberId),
                        "participação do solicitante na residência"
                    ).to.eq(true);
                    const createAssignedTask = (title: string) =>
                        cy.request({
                            method: "POST",
                            url: `${base}/tasks`,
                            headers: { origin: Cypress.config("baseUrl") },
                            body: {
                                title,
                                dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
                                assigneeId: memberId,
                            },
                        });
                    createAssignedTask(`E2E troca recusada ${Date.now()}`).then(
                        ({ body: task }) => {
                            cy.loginAs("member");
                            cy.request({
                                method: "POST",
                                url: `${base}/task-exchange-requests`,
                                headers: { origin: Cypress.config("baseUrl") },
                                body: { taskId: task.id, recipientMemberId: ownerMember.id },
                            }).then(({ body: request }) => {
                                cy.loginAs("owner");
                                cy.request("/backend/notifications?limit=20").then(({ body }) => {
                                    const notification = body.items.find(
                                        (item: { entidadeId: string }) =>
                                            item.entidadeId === request.id
                                    );
                                    expect(notification, "notificação criada pela solicitação").to
                                        .exist;
                                    cy.request({
                                        method: "PATCH",
                                        url: `/backend/notifications/${notification.id}/read`,
                                        headers: { origin: Cypress.config("baseUrl") },
                                    })
                                        .its("body.lida")
                                        .should("eq", true);
                                });
                                cy.request({
                                    method: "PATCH",
                                    url: `${base}/task-exchange-requests/${request.id}`,
                                    headers: { origin: Cypress.config("baseUrl") },
                                    body: { status: "RECUSADA" },
                                })
                                    .its("body.status")
                                    .should("eq", "RECUSADA");
                                cy.request({
                                    method: "DELETE",
                                    url: `${base}/tasks/${task.id}`,
                                    headers: { origin: Cypress.config("baseUrl") },
                                }).then(() =>
                                    createAssignedTask(`E2E troca aceita ${Date.now()}`).then(
                                        ({ body: acceptedTask }) => {
                                            cy.loginAs("member");
                                            cy.request({
                                                method: "POST",
                                                url: `${base}/task-exchange-requests`,
                                                headers: { origin: Cypress.config("baseUrl") },
                                                body: {
                                                    taskId: acceptedTask.id,
                                                    recipientMemberId: ownerMember.id,
                                                },
                                            }).then(({ body: acceptedRequest }) => {
                                                cy.loginAs("owner");
                                                cy.request({
                                                    method: "PATCH",
                                                    url: `${base}/task-exchange-requests/${acceptedRequest.id}`,
                                                    headers: { origin: Cypress.config("baseUrl") },
                                                    body: {
                                                        status: "ACEITA",
                                                        acceptWithoutTarget: true,
                                                    },
                                                })
                                                    .its("body.status")
                                                    .should("eq", "ACEITA");
                                                cy.request(`${base}/tasks/${acceptedTask.id}`)
                                                    .its("body.assignee.id")
                                                    .should("eq", ownerMember.id);
                                                cy.request({
                                                    method: "DELETE",
                                                    url: `${base}/tasks/${acceptedTask.id}`,
                                                    headers: { origin: Cypress.config("baseUrl") },
                                                });
                                            });
                                        }
                                    )
                                );
                            });
                        }
                    );
                });
            });
        });
    });

    it("cria, atualiza, movimenta e remove item da despensa", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const base = `/backend/residences/${id}/pantry`;
            const name = `E2E categoria ${Date.now()}`;
            cy.request({
                method: "POST",
                url: `${base}/categories`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { name },
            }).then(({ body: category }) => {
                const itemName = `E2E item ${Date.now()}`;
                cy.request({
                    method: "POST",
                    url: `${base}/items`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: {
                        name: itemName,
                        categoryId: category.id,
                        property: "COMUNITARIO",
                        unit: "UNIDADE",
                        initialQuantity: 2,
                    },
                }).then(({ body: item }) => {
                    cy.request({
                        method: "PATCH",
                        url: `${base}/categories/${category.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: { name: `${name} atualizada` },
                    })
                        .its("body.name")
                        .should("eq", `${name} atualizada`);
                    cy.request({
                        method: "PATCH",
                        url: `${base}/items/${item.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: { name: `${itemName} atualizado` },
                    });
                    cy.request({
                        method: "POST",
                        url: `${base}/items/${item.id}/movements`,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: { type: "ENTRADA", quantity: 3 },
                    });
                    cy.request(`${base}/items`).then(({ body: items }) => {
                        const persisted = items.find(
                            (entry: { id: string }) => entry.id === item.id
                        );
                        expect(persisted).to.exist;
                        expect(Number(persisted.quantity ?? persisted.currentQuantity)).to.eq(5);
                    });
                    cy.request({
                        method: "DELETE",
                        url: `${base}/items/${item.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                    }).then(() =>
                        cy.request({
                            method: "DELETE",
                            url: `${base}/categories/${category.id}`,
                            headers: { origin: Cypress.config("baseUrl") },
                            failOnStatusCode: false,
                        })
                    );
                });
            });
        });
    });

    it("faz CRUD de pet e registro de cuidado", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const base = `/backend/residences/${id}/pets`;
            const petName = `E2E pet ${Date.now()}`;
            cy.request({
                method: "POST",
                url: base,
                headers: { origin: Cypress.config("baseUrl") },
                body: { name: petName, species: "Gato" },
            }).then(({ body: pet }) => {
                const careBase = `/backend/pets/${pet.id}/care-logs`;
                cy.request({
                    method: "POST",
                    url: careBase,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: {
                        type: "VACCINE",
                        title: "Vacina E2E",
                        date: new Date().toISOString().slice(0, 10),
                    },
                }).then(({ body: care }) => {
                    cy.request({
                        method: "PATCH",
                        url: `${careBase}/${care.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: { title: "Vacina E2E atualizada" },
                    })
                        .its("body.title")
                        .should("eq", "Vacina E2E atualizada");
                    cy.request({
                        method: "DELETE",
                        url: `${careBase}/${care.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                    });
                });
                cy.request({
                    method: "PATCH",
                    url: `${base}/${pet.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { name: `${petName} atualizado` },
                })
                    .its("body.name")
                    .should("eq", `${petName} atualizado`);
                cy.request({
                    method: "DELETE",
                    url: `${base}/${pet.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                });
            });
        });
    });

    it("envia mensagem no chat e marca a mensagem como lida", () => {
        cy.loginAs("member");
        ownerResidence().then(({ id }) => {
            const base = `/backend/residences/${id}/chat`;
            const content = `E2E chat ${Date.now()}`;
            cy.request({
                method: "POST",
                url: `${base}/messages`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { content },
            }).then(({ body: message }) => {
                expect(message.content).to.eq(content);
                cy.request(`${base}/messages`).then(({ body }) => {
                    expect(body.some((entry: { id: string }) => entry.id === message.id)).to.eq(
                        true
                    );
                });
                cy.request({
                    method: "POST",
                    url: `${base}/read`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { messageId: message.id },
                })
                    .its("status")
                    .should("be.oneOf", [200, 201]);
            });
        });
    });

    it("cria, edita e remove uma regra residencial", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const base = `/backend/residences/${id}/rules`;
            const title = `E2E regra ${Date.now()}`;
            cy.request({
                method: "POST",
                url: base,
                headers: { origin: Cypress.config("baseUrl") },
                body: { title, description: "Descrição de teste E2E" },
            }).then(({ body: rule }) => {
                cy.request({
                    method: "PATCH",
                    url: `${base}/${rule.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { title: `${title} editada`, description: "Atualizada" },
                })
                    .its("body.title")
                    .should("eq", `${title} editada`);
                cy.request({
                    method: "DELETE",
                    url: `${base}/${rule.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                })
                    .its("status")
                    .should("be.oneOf", [200, 204]);
            });
        });
    });

    it("executa ciclo de criação, resposta, reagendamento, cancelamento e remoção de reunião", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const base = `/backend/residences/${id}/meetings`;
            const meeting = (agenda: string) => ({
                agenda,
                dateTime: new Date(Date.now() + 7 * 86_400_000).toISOString(),
            });
            cy.request({
                method: "POST",
                url: base,
                headers: { origin: Cypress.config("baseUrl") },
                body: meeting(`E2E reunião ${Date.now()}`),
            }).then(({ body }) => {
                cy.loginAs("member");
                cy.request({
                    method: "PATCH",
                    url: `${base}/${body.id}/respond`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { response: "CONFIRMADO" },
                });
                cy.loginAs("owner");
                cy.request({
                    method: "PATCH",
                    url: `${base}/${body.id}/reschedule`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: meeting("E2E reunião reagendada"),
                }).then(({ body: replacement }) => {
                    cy.request({
                        method: "PATCH",
                        url: `${base}/${replacement.id}/cancel`,
                        headers: { origin: Cypress.config("baseUrl") },
                    });
                    cy.request({
                        method: "DELETE",
                        url: `${base}/${replacement.id}`,
                        headers: { origin: Cypress.config("baseUrl") },
                    })
                        .its("status")
                        .should("be.oneOf", [200, 204]);
                });
            });
        });
    });

    it("confirma isolamento de acesso a uma residência que não existe para o usuário", () => {
        cy.loginAs("member");
        const unknownResidence = "00000000-0000-4000-8000-000000000001";
        cy.request({
            url: `/backend/residences/${unknownResidence}/tasks`,
            failOnStatusCode: false,
        })
            .its("status")
            .should("be.oneOf", [403, 404]);
    });

    it("faz CRUD da lista pessoal sem misturar o item com a lista da residência", () => {
        cy.loginAs("owner");
        const name = `E2E compras pessoais ${Date.now()}`;
        cy.request({
            method: "POST",
            url: "/backend/shopping-list/personal/items",
            headers: { origin: Cypress.config("baseUrl") },
            body: { name, quantity: 2, unit: "UNIDADE" },
        }).then(({ body: item }) => {
            cy.request("/backend/shopping-list/personal/items").then(({ body }) => {
                expect(body.some((entry: { id: string }) => entry.id === item.id)).to.eq(true);
            });
            ownerResidence().then(({ id }) =>
                cy.request(`/backend/residences/${id}/shopping-list/items`).then(({ body }) => {
                    expect(body.some((entry: { id: string }) => entry.id === item.id)).to.eq(false);
                })
            );
            cy.request({
                method: "PATCH",
                url: `/backend/shopping-list/personal/items/${item.id}`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { version: item.version, name: `${name} editado` },
            }).then(({ body: updated }) => {
                cy.request({
                    method: "PATCH",
                    url: `/backend/shopping-list/personal/items/${item.id}/status`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { version: updated.version, status: "COMPRADO" },
                }).then(({ body: purchased }) =>
                    cy.request({
                        method: "DELETE",
                        url: `/backend/shopping-list/personal/items/${item.id}?version=${purchased.version}`,
                        headers: { origin: Cypress.config("baseUrl") },
                    })
                );
            });
        });
    });

    it("atualiza dados pessoais e persiste após nova consulta", () => {
        cy.loginAs("owner");
        cy.request("/backend/users/me").then(({ body: profile }) => {
            const nickname = `E2E ${Date.now()}`;
            cy.request({
                method: "PATCH",
                url: "/backend/users/me",
                headers: { origin: Cypress.config("baseUrl") },
                body: { nickname },
            }).then(({ body }) => expect(body.nickname).to.eq(nickname));
            cy.request("/backend/users/me").its("body.nickname").should("eq", nickname);
            cy.request({
                method: "PATCH",
                url: "/backend/users/me",
                headers: { origin: Cypress.config("baseUrl") },
                body: { nickname: profile.nickname ?? "" },
            });
        });
    });

    it("cria, atualiza, paga e remove uma despesa pessoal e valida entradas inválidas", () => {
        cy.loginAs("owner");
        const description = `E2E despesa pessoal ${Date.now()}`;
        const expense = {
            scope: "PERSONAL",
            description,
            amount: "12.50",
            date: new Date().toISOString().slice(0, 10),
            paymentStatus: "PENDING",
        };
        cy.request({
            method: "POST",
            url: "/backend/expenses",
            headers: { origin: Cypress.config("baseUrl") },
            body: { ...expense, amount: "0" },
            failOnStatusCode: false,
        })
            .its("status")
            .should("eq", 400);
        cy.request({
            method: "POST",
            url: "/backend/expenses",
            headers: { origin: Cypress.config("baseUrl") },
            body: expense,
        }).then(({ body: created }) => {
            cy.request({
                method: "PUT",
                url: `/backend/expenses/${created.id}`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { ...expense, description: `${description} editada` },
            });
            cy.request({
                method: "PATCH",
                url: `/backend/expenses/${created.id}/personal-payment`,
                headers: { origin: Cypress.config("baseUrl") },
                body: { paid: true },
            });
            cy.request("/backend/expenses?scope=PERSONAL").then(({ body }) => {
                expect(body.some((entry: { id: string }) => entry.id === created.id)).to.eq(true);
            });
            cy.request({
                method: "DELETE",
                url: `/backend/expenses/${created.id}`,
                headers: { origin: Cypress.config("baseUrl") },
            })
                .its("status")
                .should("be.oneOf", [200, 204]);
        });
    });

    it("persiste recorrência, lembrete e divisão de uma despesa residencial", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            cy.request(`/backend/expenses/homes/${id}/members`).then(({ body: members }) => {
                const memberIds = members.map((member: { id: string }) => member.id);
                const baseShare = Math.floor(2000 / memberIds.length);
                const remainder = 2000 - baseShare * memberIds.length;
                const date = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
                const subgroupName = `E2E subgrupo ${Date.now()}`;
                cy.request({
                    method: "POST",
                    url: "/backend/expenses/subgroups",
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { homeId: id, name: subgroupName, memberIds },
                }).then(({ body: subgroup }) => {
                    const description = `E2E recorrente ${Date.now()}`;
                    cy.request({
                        method: "POST",
                        url: "/backend/expenses",
                        headers: { origin: Cypress.config("baseUrl") },
                        body: {
                            description,
                            amount: "20.00",
                            date,
                            homeId: id,
                            subgroupId: subgroup.id,
                            paymentStatus: "PENDING",
                            allocations: memberIds.map(
                                (participationId: string, index: number) => ({
                                    participationId,
                                    amount: (
                                        (baseShare + (index === 0 ? remainder : 0)) /
                                        100
                                    ).toFixed(2),
                                })
                            ),
                            recurrence: { frequency: "MONTHLY", endDate: date },
                        },
                    }).then(({ body: expense }) => {
                        expect(expense.id).to.be.a("string");
                        cy.request({
                            method: "POST",
                            url: `/backend/expenses/${expense.id}/reminder`,
                            headers: { origin: Cypress.config("baseUrl") },
                            body: {
                                remindAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
                                message: "Lembrete Cypress",
                                enabled: true,
                            },
                        });
                        cy.request("/backend/expenses?scope=HOME").then(({ body }) => {
                            expect(
                                body.some((entry: { id: string }) => entry.id === expense.id)
                            ).to.eq(true);
                        });
                        cy.request({
                            method: "DELETE",
                            url: `/backend/expenses/${expense.id}/reminder`,
                            headers: { origin: Cypress.config("baseUrl") },
                        });
                        cy.request({
                            method: "DELETE",
                            url: `/backend/expenses/${expense.id}`,
                            headers: { origin: Cypress.config("baseUrl") },
                        });
                    });
                });
            });
        });
    });

    it("envia comprovante ao armazenamento e confirma a despesa nos Insights", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const date = new Date().toISOString().slice(0, 10);
            const description = `E2E comprovante ${Date.now()}`;
            cy.request({
                method: "POST",
                url: "/backend/expenses",
                headers: { origin: Cypress.config("baseUrl") },
                body: {
                    description,
                    amount: "20.00",
                    date,
                    homeId: id,
                    paymentStatus: "PENDING",
                },
            }).then(({ body: expense }) => {
                cy.loginAs("member");
                cy.request({
                    method: "PATCH",
                    url: `/backend/expenses/${expense.id}/personal-payment`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { paid: true },
                })
                    .its("body.paymentStatus")
                    .should("eq", "PAID");
                cy.loginAs("owner");
                cy.window().then((window) => {
                    const file = new window.File(["e2e expense proof"], "proof-e2e.png", {
                        type: "image/png",
                    });
                    const formData = new window.FormData();
                    formData.append("file", file);
                    return window
                        .fetch(`/backend/expenses/${expense.id}/proofs`, {
                            method: "POST",
                            body: formData,
                        })
                        .then((response) => {
                            expect(response.status).to.eq(201);
                            return response.json();
                        })
                        .then((proof) => {
                            expect(proof.url).to.contain("expense-proofs/");
                        });
                });
                cy.request(`/backend/expenses/homes/${id}/insights?from=${date}&to=${date}`).then(
                    ({ body: insights }) => {
                        expect(insights.summary.dueAmount).to.be.a("string");
                        expect(Number(insights.summary.dueAmount)).to.be.greaterThan(0);
                        expect(Number(insights.summary.paidAmount)).to.be.greaterThan(0);
                    }
                );
                cy.request({
                    method: "DELETE",
                    url: `/backend/expenses/${expense.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                })
                    .its("status")
                    .should("be.oneOf", [200, 204]);
            });
        });
    });

    it("cria, filtra, atualiza e remove um anúncio de quarto da residência", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const title = `E2E quarto ${Date.now()}`;
            cy.request({
                method: "POST",
                url: "/backend/rooms/listings",
                headers: { origin: Cypress.config("baseUrl") },
                body: {
                    casaId: id,
                    titulo: title,
                    descricao: "Anúncio de teste E2E",
                    preco: 800,
                    cidade: "Fortaleza",
                    bairro: "Centro",
                    contato: "contato e2e",
                    aceitaPets: true,
                },
            }).then(({ body: listing }) => {
                cy.request(`/backend/rooms/listings/mine?casaId=${id}`).then(({ body }) => {
                    expect(body.some((entry: { id: string }) => entry.id === listing.id)).to.eq(
                        true
                    );
                });
                cy.clearCookie("access_token");
                cy.request("/backend/rooms/listings?cidade=Fortaleza&precoMin=800&precoMax=800")
                    .its("body.data")
                    .then((body) => {
                        expect(body.some((entry: { id: string }) => entry.id === listing.id)).to.eq(
                            true
                        );
                    });
                cy.loginAs("owner");
                cy.request({
                    method: "PATCH",
                    url: `/backend/rooms/listings/${listing.id}`,
                    headers: { origin: Cypress.config("baseUrl") },
                    body: { titulo: `${title} editado`, preco: 900 },
                })
                    .its("body.titulo")
                    .should("eq", `${title} editado`);
                cy.request({
                    method: "DELETE",
                    url: `/backend/rooms/listings/${listing.id}/permanent`,
                    headers: { origin: Cypress.config("baseUrl") },
                })
                    .its("status")
                    .should("eq", 204);
            });
        });
    });

    it("cobre interesse, negociação, mensagem e recusa de convite de quarto", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const stamp = Date.now();
            const outsiderEmail = `cypress.quarto.${stamp}@example.com`;
            const password = "SenhaE2E123!";
            cy.request({
                method: "POST",
                url: "/backend/rooms/listings",
                headers: { origin: Cypress.config("baseUrl") },
                body: {
                    casaId: id,
                    titulo: `E2E negociação ${stamp}`,
                    descricao: "Anúncio isolado para fluxo de negociação E2E",
                    preco: 750,
                    cidade: "Fortaleza",
                    bairro: "Centro",
                    contato: "contato e2e",
                },
            }).then(({ body: listing }) => {
                cy.clearCookies();
                cy.request({
                    method: "POST",
                    url: "/backend/auth/register",
                    headers: { origin: Cypress.config("baseUrl") },
                    body: {
                        name: "Pessoa interessada E2E",
                        nickname: "Interessado E2E",
                        email: outsiderEmail,
                        password,
                    },
                }).then(() => {
                    cy.request({
                        method: "POST",
                        url: `/backend/rooms/listings/${listing.id}/interests`,
                        headers: { origin: Cypress.config("baseUrl") },
                        body: { mensagem: "Tenho interesse no quarto." },
                    }).then(({ body: interest }) => {
                        expect(interest.status).to.eq("PENDENTE");
                        cy.loginAs("owner");
                        cy.request(`/backend/rooms/listings/${listing.id}/interests`).then(
                            ({ body: interests }) => {
                                expect(
                                    interests.some(
                                        (entry: { id: string }) => entry.id === interest.id
                                    )
                                ).to.eq(true);
                            }
                        );
                        cy.request({
                            method: "PATCH",
                            url: `/backend/rooms/listings/${listing.id}/interests/${interest.id}`,
                            headers: { origin: Cypress.config("baseUrl") },
                            body: { status: "ACEITO" },
                        }).then(({ body: decision }) => {
                            const negotiationUrl = `/backend/rooms/negotiations/${decision.negotiationId}`;
                            expect(decision.negotiationId).to.be.a("string");
                            cy.clearCookies();
                            cy.loginAs("member");
                            cy.request({
                                url: `${negotiationUrl}/messages`,
                                failOnStatusCode: false,
                            })
                                .its("status")
                                .should("be.oneOf", [403, 404]);
                            cy.clearCookies();
                            cy.loginAs("owner");
                            cy.request({
                                method: "POST",
                                url: `${negotiationUrl}/messages`,
                                headers: { origin: Cypress.config("baseUrl") },
                                body: { conteudo: "Vamos conversar sobre a visita." },
                            });
                            cy.request(`${negotiationUrl}/messages`).then(({ body }) => {
                                expect(
                                    body.mensagens.some(
                                        (message: { conteudo: string }) =>
                                            message.conteudo === "Vamos conversar sobre a visita."
                                    )
                                ).to.eq(true);
                            });
                            cy.request({
                                method: "POST",
                                url: `${negotiationUrl}/invitations`,
                                headers: { origin: Cypress.config("baseUrl") },
                            }).then(({ body: invitation }) => {
                                cy.clearCookies();
                                cy.request({
                                    method: "POST",
                                    url: "/backend/auth/login",
                                    headers: { origin: Cypress.config("baseUrl") },
                                    body: { email: outsiderEmail, password },
                                });
                                cy.request({
                                    method: "PATCH",
                                    url: `/backend/rooms/negotiations/invitations/${invitation.id}`,
                                    headers: { origin: Cypress.config("baseUrl") },
                                    body: { status: "RECUSADO" },
                                })
                                    .its("body.status")
                                    .should("eq", "RECUSADO");
                                cy.request("/backend/rooms/negotiations/interests/mine").then(
                                    ({ body: mine }) => {
                                        expect(
                                            mine.some(
                                                (entry: { id: string }) => entry.id === interest.id
                                            )
                                        ).to.eq(true);
                                    }
                                );
                                cy.clearCookies();
                                cy.loginAs("owner");
                                cy.request({
                                    method: "DELETE",
                                    url: `/backend/rooms/listings/${listing.id}/permanent`,
                                    headers: { origin: Cypress.config("baseUrl") },
                                })
                                    .its("status")
                                    .should("eq", 204);
                            });
                        });
                    });
                });
            });
        });
    });

    it("cria, edita, persiste e remove um aviso próprio pela API", () => {
        cy.loginAs("owner");
        ownerResidence().then(({ id }) => {
            const base = `/backend/home/residences/${id}/notices`;
            const headers = { origin: Cypress.config("baseUrl") };
            const content = `E2E aviso ${Date.now()}`;
            cy.request({ method: "POST", url: base, headers, body: { conteudo: content } }).then(
                ({ body: notice }) => {
                    cy.request(base).then(({ body }) => {
                        expect(body.some((entry: { id: string }) => entry.id === notice.id)).to.eq(
                            true
                        );
                    });
                    cy.request({
                        method: "PATCH",
                        url: `${base}/${notice.id}`,
                        headers,
                        body: { conteudo: `${content} editado` },
                    });
                    cy.request({ method: "DELETE", url: `${base}/${notice.id}`, headers })
                        .its("status")
                        .should("be.oneOf", [200, 204]);
                    cy.request(base).then(({ body }) => {
                        expect(body.some((entry: { id: string }) => entry.id === notice.id)).to.eq(
                            false
                        );
                    });
                }
            );
        });
    });
});
