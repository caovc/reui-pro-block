import { STRATA_NOW_MS, STRATA_SERVICES, strataOwner } from "@/templates/workflow/strata-domain.ts";

type AuditOutcome = "Success" | "Denied" | "Failed";
type Change = { field: string; before: string; after: string };

export interface AuditEvent {
  id: string;
  time: string;
  action: string;
  outcome: AuditOutcome;
  summary: string;
  actor: { name: string; team: string; auth: string; session: string; ip: string; agent: string };
  resource: { id: string; name: string; environment: string; cluster: string };
  request: { id: string; trace: string; source: string };
  change?: Change;
}

// Each release has one request spanning four stages. An independent settings
// action gives the resource a history beyond that one request.
function releaseHistory(index: number): AuditEvent[] {
  const service = STRATA_SERVICES[index % STRATA_SERVICES.length];
  const owner = strataOwner(service.ownerId)!;
  const sequence = 4127 - index;
  const version = `v3.${30 - index}.0`;
  const start = STRATA_NOW_MS - (index * 90 + 32) * 60_000;
  const resource = {
    id: `DEP-${sequence}`,
    name: service.name,
    environment: service.environment,
    cluster: service.cluster,
  };
  const actor = {
    name: owner.name,
    team: owner.team,
    auth: "Workspace SSO · Passkey",
    session: `ses_${sequence}_${owner.id}`,
    ip: `192.0.2.${20 + index}`,
    agent: "Bricklane Console / Chrome on Linux",
  };
  function event(
    step: number,
    minutes: number,
    action: string,
    outcome: AuditOutcome,
    summary: string,
    change?: Change,
  ): AuditEvent {
    const requestId = sequence * 2 + (step === 4 ? 1 : 0);
    return {
      id: `EVT-${sequence}-${step + 1}`,
      time: new Date(start + minutes * 60_000).toISOString(),
      action,
      outcome,
      summary,
      actor,
      resource,
      request: {
        id: `req_${requestId}`,
        trace: `tr_${requestId}_${service.id}`,
        source: step === 0 ? "GitHub Actions" : "Console",
      },
      change,
    };
  }

  const failed = index % 4 === 1;
  const denied = index % 3 === 0;
  return [
    event(
      0,
      0,
      "deployment.create",
      "Success",
      `Created ${resource.id} for ${service.name} ${version}.`,
    ),
    event(1, 5, "rollout.step", "Success", "Canary checks passed at 25% traffic.", {
      field: "canaryWeight",
      before: "0",
      after: "25",
    }),
    event(2, 10, "rollout.step", "Success", "Canary checks passed at 50% traffic.", {
      field: "canaryWeight",
      before: "25",
      after: "50",
    }),
    failed
      ? event(
          3,
          24,
          "deployment.promote",
          "Failed",
          "The latency check failed. Traffic stayed at 50%.",
        )
      : event(
          3,
          24,
          "deployment.promote",
          "Success",
          `Promoted ${service.name} ${version} from 50% to all traffic.`,
          {
            field: "canaryWeight",
            before: "50",
            after: "100",
          },
        ),
    denied
      ? event(
          4,
          18,
          "deployment.settings.update",
          "Denied",
          "The reviewer role cannot disable manual approval.",
        )
      : event(4, 18, "deployment.settings.update", "Success", "Extended the observation window.", {
          field: "observationSeconds",
          before: "120",
          after: "300",
        }),
  ];
}

export const auditEvents = Array.from({ length: 13 }, (_, index) => releaseHistory(index))
  .flat()
  .sort((a, b) => b.time.localeCompare(a.time));
