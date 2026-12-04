# Example: a complete short ADR

This is ADR-001 of a fictional project. Northwind Freight builds QuoteDesk, an application that turns customer requests for quotation (RFQs) into priced offers. All names, IDs and people are invented. The costs are rounded list prices and serve only as an illustration.

Note what the example does:

- The status says what is missing before the decision is Accepted.
- The context names only the two NFRs that decide, plus the volume.
- The reasons, the table and the warning panel use the same cost figures. "About five times" matches $2,040 against $370.
- The chosen option is the first column. The three rejected options are not columns, because each fails a hard requirement or does not fit.
- The consequences say what we must do. They do not repeat the cons. "No built-in duplicate detection" is a con. "The consumer must be idempotent" is the consequence.

The file below is the Obsidian note `ADR-001 Message Queue.md`. Everything after the line is the note itself.

---

| Field | Value |
|---|---|
| **Status** | Proposed. It becomes Accepted when both open points are closed: the hosting choice and the sandbox test. |
| **Date** | December 3, 2026 |
| **Decision owner** | Northwind Freight – Platform board (Alex Morgan) |
| **Proposed by** | QuoteDesk delivery team |
| **Replaces** | AD-05 (Azure Service Bus, Standard tier) |

## Context

QuoteDesk starts its background flows through a message queue. These flows are the RFQ intake and the AI flows. The API first stores each request in the QuoteDesk database (the outbox). A relay then publishes the request to the queue. A consumer starts the Durable Functions flow. The [[C4 Container Diagram]] shows the parts.

Three facts drive this decision:

- **Everything must be private.** Northwind allows no public endpoints (NFR-04).
- **Northwind wants to be able to leave Azure.** Northwind moves towards Kubernetes and its own data centre (NFR-12). Northwind already runs RabbitMQ for its fleet tracking platform.
- **The volume is very low.** QuoteDesk handles a few RFQ packages per week. The outbox is the source of truth, so a short queue outage loses nothing.

## Decision

We use **RabbitMQ**, with one node per environment. Our code reaches the broker only through a small messaging interface (publish, receive, confirm, dead-letter). A consumer container app starts the Durable Functions flows.

We choose RabbitMQ for four reasons:

- **It meets the private network rule without a premium tier.** Azure Service Bus needs the Premium tier for private endpoints. Premium costs about five times more, for a very low volume.
- **It is the preference of Northwind.** Northwind already runs RabbitMQ for its fleet tracking platform and knows how to operate it.
- **It matches the direction of Northwind.** The same broker runs on Kubernetes and in Northwind's own data centre later.
- **Its main weakness has little impact here.** A single node has no high availability. The outbox keeps every request, so a short outage only delays a flow.

In return, we accept more build effort and more operational work than with a managed Azure service.

## Options considered

| | **RabbitMQ** | **Azure Service Bus Premium** |
|---|---|---|
| **Description** | An open-source message broker. It runs on a Linux VM in the QuoteDesk network, or as a managed RabbitMQ service through Private Link. Northwind already uses it. | The message broker that Microsoft runs as a service on Azure. The Premium tier has dedicated capacity at a fixed price per hour. It is the only tier that supports private endpoints. |
| **Private network (NFR-04)** | Yes | Yes |
| **Runs outside Azure (NFR-12)** | Yes | No |
| **Used at Northwind today** | Yes (fleet tracking platform) | No |
| **Who operates it** | Northwind and/or the delivery team | Microsoft |
| **High availability** | No (single node) | Yes |
| **Infrastructure cost per month (DEV + TEST + PROD)** | About $370 | About $2,040 |
| **Operations effort** | Medium. This effort is **not included** in the infrastructure cost above. | Low. Microsoft does upgrades and patches. |
| **Pros** | ➕ It is the preference of Northwind. Northwind already uses it and knows how to run it.<br>➕ The same broker runs on a VM, on Kubernetes and in a data centre.<br>➕ About five times cheaper in infrastructure than Service Bus Premium.<br>➕ No premium Azure tier to approve. | ➕ Microsoft operates it. There is nothing to patch or back up.<br>➕ Dead-lettering and duplicate detection are built in.<br>➕ Sign-in with managed identities, so there are no passwords.<br>➕ Highly available.<br>➕ The Azure Functions trigger scales automatically, also to zero. |
| **Cons** | ➖ The broker must be operated: patches, at least one upgrade per year, monitoring, backup and restore tests, and incident handling.<br>➖ One node, so no high availability. A restart delays new flows by a few minutes.<br>➖ No built-in duplicate detection. The consumer must handle duplicate messages itself.<br>➖ The broker password must be stored in Key Vault and rotated.<br>➖ The consumer always runs. It cannot scale to zero.<br>➖ It needs more build effort than Service Bus. | ➖ About $680 per month per environment, for a very low volume.<br>➖ It only runs on Azure.<br>➖ A new service for Northwind: a tier approval, and a private endpoint and DNS zone per environment. |

Three other options were rejected:

- **Azure Service Bus Standard** is rejected. It has no private endpoints, so it does not meet NFR-04.
- **RabbitMQ on Azure Container Apps** is rejected. Container Apps has no storage that is suited to a stateful broker.
- **Azure Storage Queues** is rejected. It only runs on Azure, and it has no dead-letter queue of its own.

## Consequences

- **The consumer must be idempotent** (processing the same message twice gives the same result). The outbox relay can send the same request twice, for example after a restart. RabbitMQ does not detect duplicates.
- **Monitoring and alerts are needed** on the broker and on the outbox backlog (the requests that wait to be sent).
- **The broker password is stored in Key Vault**, and a rotation procedure is set up.
- **Northwind and the delivery team must agree who operates the broker** after go-live: patches, upgrades, backups and incidents.
- **Azure Service Bus Premium is the fallback.** A switch needs a new adapter and a configuration change. No data migration is needed.
- **AD-05 is replaced**, and the design documents are updated.

## Open points

- [ ] Choose the hosting during the build: a Linux VM in the QuoteDesk network, or a managed RabbitMQ service through Private Link. The managed service needs approval from Northwind security and a data processing agreement.
- [ ] Run a sandbox test. It must show that the data survives a restart, that the outbox sends the waiting requests again, and that the consumer starts the flows.

> [!warning] If the sandbox test fails
> We switch to Azure Service Bus Premium. Only the adapter and the configuration change. Northwind must then approve the Premium tier (about $680 per month per environment), and the network team must create a private endpoint and DNS zone per environment.

## Links

- Cost details: [[Azure Running Cost Estimate]]
- Messaging interface: [[ADR-004 Portability Layer]]
- NFRs: [[Non-Functional Requirements]]
- [Microsoft Learn – private endpoints need the Premium tier](https://learn.microsoft.com/azure/service-bus-messaging/private-link-service)
- Full analysis, costs and sources: [[ADR-001 Message Queue (archived long version)]]
