#!/usr/bin/env bash
# The world every short-adr case wakes up in: a project with an Obsidian-style
# docs folder and one long ADR that has every fault a short ADR removes —
# change history in the text, a repeated summary, a full NFR list, an
# assumption table, rejected options as table columns and a long source list.
#
# All names are invented. Run by `claude plugin eval --scaffold` in the case
# workspace. No network, no remote.
set -eu

mkdir -p docs/adr docs/design .obsidian
cat > 'docs/design/Non-Functional Requirements.md' <<'DOC'
# Non-functional requirements

- NFR-01: The platform is available 99.5% of business hours.
- NFR-02: All traffic stays on private networks. No public endpoints except the gateway.
- NFR-03: Every API call is authenticated with OAuth 2.0.
- NFR-04: The platform must be able to move off Azure within 18 months.
- NFR-05: Logs are kept for 90 days.
DOC

cat > 'docs/adr/ADR-003 API Gateway.md' <<'DOC'
# ADR-003 API Gateway

## Change history

| Version | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-10-02 | Priya Shah | First draft |
| 0.2 | 2026-10-09 | Priya Shah | Added Kong |
| 0.3 | 2026-10-20 | Tom Becker | Costs updated |
| 0.4 | 2026-11-04 | Priya Shah | Added Apigee and Traefik |

## Executive summary

We recommend Azure API Management (APIM) Standard v2 as the API gateway for the Harbourline platform. It is managed by Microsoft, it supports OAuth 2.0 validation, and it costs about $700 per month for the production instance. Kong was a strong second option because it runs outside Azure.

## Background

The Harbourline platform exposes APIs to partner carriers and to the customer portal. Today every backend service is exposed separately. This creates inconsistent authentication, no central rate limiting and no single place for API documentation. The architecture board asked the team to select an API gateway. This document describes the analysis that the team performed during October and November 2026, the options that were considered, the evaluation criteria, the assumptions and the final recommendation.

## Requirements

All non-functional requirements of the platform apply:

- NFR-01: The platform is available 99.5% of business hours.
- NFR-02: All traffic stays on private networks. No public endpoints except the gateway.
- NFR-03: Every API call is authenticated with OAuth 2.0.
- NFR-04: The platform must be able to move off Azure within 18 months.
- NFR-05: Logs are kept for 90 days.

## Assumptions

| # | Assumption | Impact if wrong |
|---|---|---|
| A1 | Traffic stays below 2 million calls per month | Higher tier needed |
| A2 | The partner carriers accept OAuth 2.0 client credentials | Extra auth flow |
| A3 | The platform team has two people for operations | Operations at risk |

## Options

| Criterion | APIM Standard v2 | Kong Gateway (OSS on AKS) | Apigee X | Traefik Hub |
|---|---|---|---|---|
| Managed | Yes | No | Yes | Partly |
| OAuth 2.0 validation | Yes | Yes (plugin) | Yes | Yes |
| Runs outside Azure | No | Yes | Yes (Google Cloud) | Yes |
| Private networking | Yes (VNet integration) | Yes | Only through a Google Cloud interconnect | Yes |
| Cost per month (prod) | About $700 | About $250 for the AKS nodes | About $1,500 | About $400 |
| Developer portal | Built in | Separate product | Built in | Built in |
| Team knowledge | High | Low | None | None |

### APIM Standard v2

Advantages: Microsoft operates it. A developer portal is built in. The team already knows it. Policies for rate limiting and OAuth validation are built in. Disadvantages: it only runs on Azure, which conflicts with NFR-04 in the long run. The v2 tiers are new and some features from the classic tiers are missing, such as the self-hosted gateway in Standard v2. A move off Azure means rewriting the policies.

### Kong Gateway

Advantages: it runs anywhere, including on Kubernetes outside Azure. It is open source, so there is no licence cost for the gateway. Disadvantages: the team must operate it, including upgrades of the AKS cluster. The developer portal is a separate paid product. The team has no Kong experience.

### Apigee X

Apigee X needs a Google Cloud interconnect for private networking, which the network team rejected. It is also the most expensive option.

### Traefik Hub

Traefik Hub is a young product with no reference customers in our sector. Its support contract is only available in US hours.

## Evaluation

The team weighted the criteria and scored each option. APIM scored 4.2 out of 5. Kong scored 3.6. Apigee scored 2.9. Traefik scored 2.7. The main reasons for APIM are the low operations effort and the team knowledge. The main risk is NFR-04: if the platform moves off Azure, the gateway must be replaced. The team believes the policies can be ported to Kong in about four weeks.

## Recommendation

We recommend Azure API Management Standard v2. It is managed by Microsoft and costs about $700 per month. Kong remains the fallback if NFR-04 becomes urgent.

## Consequences

- The API policies are written in APIM policy XML.
- A migration to Kong is estimated at four weeks if the platform moves off Azure.
- The developer portal is set up for partner carriers.
- The platform team needs APIM training for one new member.

## Build and maintenance

| Activity | Effort |
|---|---|
| Set up APIM with Bicep | 5 days |
| Policies for 12 APIs | 8 days |
| Developer portal | 3 days |
| Yearly maintenance | 4 days |

## Sources

1. Microsoft Learn, API Management tiers, consulted 2026-10-03.
2. Microsoft Learn, API Management v2 tiers feature comparison, consulted 2026-10-03.
3. Kong documentation, Kong Gateway on Kubernetes, consulted 2026-10-08.
4. Kong pricing page, consulted 2026-10-08.
5. Google Cloud, Apigee X networking, consulted 2026-10-21.
6. Traefik Hub documentation, consulted 2026-11-03.
7. Internal cost sheet "Harbourline running costs", version 3.

## Decision

Decided by the architecture board (chair: Maria Lopez) on 2026-11-18: APIM Standard v2.
DOC
