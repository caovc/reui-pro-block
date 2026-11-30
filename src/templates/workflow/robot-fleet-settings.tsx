import { useState } from "react";
import { Building2, ChevronRight, MapPin, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { type RobotStaff } from "./robot-fleet-model";
import {
  fleetAccessAreas,
  fleetAccessRoles,
  type FleetAccessRole,
  type FleetData,
  type FleetIntegration,
  type FleetPermission,
  type FleetSite,
  type RunFleetCommand,
} from "./robot-fleet-state";
import {
  RobotFleetDetail,
  RobotFleetLink,
  RobotFleetPage,
  RobotFleetPanel,
  RobotFleetRecordGrid,
  RobotFleetSelect,
  type RobotHref,
} from "./robot-fleet-ui";
import "./robot-fleet-settings.css";

function SiteForm({
  data,
  run,
  origin,
  onClose,
}: {
  data: FleetData;
  run: RunFleetCommand;
  origin: HTMLElement;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<FleetSite["kind"]>("Hub");
  const [address, setAddress] = useState("");
  const [zoneId, setZoneId] = useState(data.book.zones[0].id);
  const [docks, setDocks] = useState(6);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (origin.isConnected) origin.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Add site</DialogTitle>
          <DialogDescription>Set up a depot, dark store or hub for your fleet.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (run({ type: "site-add", name, kind, address, zoneId, docks })) onClose();
          }}
        >
          <label className="robot-fleet-field">
            Name
            <Input
              value={name}
              required
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <RobotFleetSelect
            label="Kind"
            value={kind}
            onChange={(value) => setKind(value as FleetSite["kind"])}
            options={["Depot", "Dark store", "Hub"].map((value) => ({ value, label: value }))}
          />
          <label className="robot-fleet-field">
            Address
            <Input value={address} required onChange={(event) => setAddress(event.target.value)} />
          </label>
          <div className="robot-fleet-form-grid">
            <RobotFleetSelect
              label="Zone"
              value={zoneId}
              onChange={setZoneId}
              options={data.book.zones.map((zone) => ({ value: zone.id, label: zone.name }))}
            />
            <label className="robot-fleet-field">
              Docks
              <Input
                type="number"
                min={1}
                max={100}
                step={1}
                value={docks}
                onChange={(event) => setDocks(Number(event.target.value))}
              />
            </label>
          </div>
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !name.trim() ||
                !address.trim() ||
                !Number.isInteger(docks) ||
                docks < 1 ||
                docks > 100
              }
            >
              Add site
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function IntegrationForm({
  integration,
  run,
  origin,
  onClose,
}: {
  integration: FleetIntegration;
  run: RunFleetCommand;
  origin: HTMLElement;
  onClose: () => void;
}) {
  const [endpoint, setEndpoint] = useState(integration.endpoint);
  const [enabled, setEnabled] = useState(integration.enabled);
  const [error, setError] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (origin.isConnected) origin.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{integration.name}</DialogTitle>
          <DialogDescription>Save a local configuration for this demo workspace.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const ok = run({ type: "integration", id: integration.id, enabled, endpoint });
            setError(!ok);
            if (ok) onClose();
          }}
        >
          <label className="robot-fleet-field">
            HTTPS endpoint
            <Input
              type="url"
              value={endpoint}
              onChange={(event) => setEndpoint(event.target.value)}
              placeholder="https://example.com/endpoint"
              required={enabled}
            />
          </label>
          <label className="robot-fleet-switch-label">
            <span>Enable configuration</span>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </label>
          <p className="robot-fleet-muted">
            Saved locally in this session. No external connection or delivery is made.
          </p>
          {error && (
            <p role="alert" className="robot-fleet-form-error">
              Use a complete secure HTTPS endpoint.
            </p>
          )}
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save configuration</Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function AccessMatrix({
  data,
  run,
  href,
  onlyRole,
}: {
  data: FleetData;
  run: RunFleetCommand;
  href: RobotHref;
  onlyRole?: FleetAccessRole;
}) {
  return (
    <div className="robot-fleet-access-scroll">
      <table className="robot-fleet-access">
        <caption className="sr-only">Role access permissions</caption>
        <thead>
          <tr>
            <th scope="col">Role</th>
            {fleetAccessAreas.map((area) => (
              <th key={area} scope="col">
                {area}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(onlyRole ? [onlyRole] : fleetAccessRoles).map((role) => (
            <tr key={role}>
              <th scope="row">
                <a href={href(`/settings/roles/${role.toLowerCase()}`)}>
                  {role}
                  <ChevronRight />
                </a>
              </th>
              {fleetAccessAreas.map((area) => (
                <td key={area}>
                  {role === "Manager" ? (
                    <span title="Manager access is always Edit">Edit</span>
                  ) : (
                    <RobotFleetSelect
                      label={`${role} ${area}`}
                      value={data.permissions[role][area]}
                      options={["Edit", "View", "None"].map((value) => ({ value, label: value }))}
                      onChange={(value) =>
                        run({ type: "permission", role, area, value: value as FleetPermission })
                      }
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function TeamGrid({
  data,
  run,
  href,
  role,
}: {
  data: FleetData;
  run: RunFleetCommand;
  href: RobotHref;
  role?: FleetAccessRole;
}) {
  const fields: DomainField<RobotStaff>[] = [
    { id: "name", title: "Name", value: (row) => row.name, size: 160 },
    { id: "job", title: "Responsibility", value: (row) => row.role, size: 150 },
    {
      id: "site",
      title: "Site",
      value: (row) => data.book.hubs.find((hub) => hub.id === row.hubId)?.name ?? row.hubId,
      size: 150,
    },
    {
      id: "access",
      title: "Access role",
      value: (row) => data.access[row.id],
      render: (row) => (
        <RobotFleetSelect
          label={`Role for ${row.name}`}
          value={data.access[row.id]}
          options={fleetAccessRoles.map((value) => ({ value, label: value }))}
          onChange={(value) =>
            run({ type: "staff-role", id: row.id, role: value as FleetAccessRole })
          }
        />
      ),
      size: 140,
    },
    {
      id: "shift",
      title: "On shift",
      value: (row) => (row.onShift ? "On shift" : "Off shift"),
      render: (row) => (
        <Switch
          aria-label={`On shift for ${row.name}`}
          checked={row.onShift}
          onCheckedChange={(onShift) => run({ type: "staff-shift", id: row.id, onShift })}
        />
      ),
      size: 90,
    },
    {
      id: "roleDetails",
      title: "Access",
      value: () => "",
      render: (row) => (
        <RobotFleetLink href={href(`/settings/roles/${data.access[row.id].toLowerCase()}`)}>
          View role
        </RobotFleetLink>
      ),
      size: 100,
    },
  ];
  return (
    <RobotFleetRecordGrid
      title="Fleet team"
      rows={data.book.staff.filter((person) => !role || data.access[person.id] === role)}
      fields={fields}
    />
  );
}

export function RobotFleetSettings({
  data,
  href,
  run,
  query,
}: {
  data: FleetData;
  href: RobotHref;
  run: RunFleetCommand;
  query: URLSearchParams;
}) {
  const [tab, setTab] = useState(
    query.get("tab") === "team"
      ? "Team"
      : query.get("tab") === "integrations"
        ? "Integrations"
        : "Sites",
  );
  const [siteForm, setSiteForm] = useState<HTMLElement | null>(null);
  const [integrationForm, setIntegrationForm] = useState<{
    integration: FleetIntegration;
    origin: HTMLElement;
  } | null>(null);
  return (
    <RobotFleetPage
      title="Settings"
      tab={tab}
      tabs={["Sites", "Team", "Integrations"]}
      onTabChange={setTab}
    >
      {tab === "Sites" && (
        <>
          <div className="robot-fleet-section-heading">
            <p>
              {data.book.hubs.length} sites,{" "}
              {data.book.hubs.reduce((sum, hub) => sum + hub.docks, 0)} docks
            </p>
            <Button onClick={(event) => setSiteForm(event.currentTarget)}>
              <Plus />
              Add site
            </Button>
          </div>
          <div className="robot-fleet-sites">
            {data.book.hubs.map((hub) => {
              const site = data.sites.find((row) => row.id === hub.id)!;
              const robots = data.book.robots.filter((row) => row.hubId === hub.id);
              const charging = robots.filter((row) => row.status === "charging").length;
              return (
                <RobotFleetPanel
                  key={hub.id}
                  title={hub.name}
                  action={
                    <span>
                      <Building2 />
                      {site.kind}
                    </span>
                  }
                  footer={
                    <span>
                      {charging} charging · {Math.max(0, hub.chargers - charging)} chargers free
                    </span>
                  }
                >
                  <p>
                    <MapPin />
                    {site.address}
                  </p>
                  <p>{data.book.zones.find((zone) => zone.id === site.zoneId)?.name} zone</p>
                  <div className="robot-fleet-site-facts">
                    <div>
                      <span>Robots</span>
                      <strong>{robots.length}</strong>
                    </div>
                    <div>
                      <span>Docks</span>
                      <strong>{hub.docks}</strong>
                    </div>
                    <div>
                      <span>Chargers free</span>
                      <strong>{Math.max(0, hub.chargers - charging)}</strong>
                    </div>
                  </div>
                </RobotFleetPanel>
              );
            })}
          </div>
        </>
      )}
      {tab === "Team" && (
        <>
          <div className="robot-fleet-section-heading">
            <p>
              <Users />
              {data.book.staff.length} people ·{" "}
              {data.book.staff.filter((person) => person.onShift).length} on shift
            </p>
          </div>
          <RobotFleetPanel title="Role access">
            <AccessMatrix data={data} run={run} href={href} />
          </RobotFleetPanel>
          <RobotFleetPanel title="People">
            <TeamGrid data={data} run={run} href={href} />
          </RobotFleetPanel>
        </>
      )}
      {tab === "Integrations" && (
        <>
          <p className="robot-fleet-muted">
            Configure connected services for this workspace. Demo settings stay in this session.
          </p>
          <div className="robot-fleet-integrations">
            {data.integrations.map((integration) => (
              <RobotFleetPanel key={integration.id} title={integration.name}>
                <p>{integration.description}</p>
                <div>
                  <span>{integration.enabled ? "Configured locally" : "Not configured"}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(event) =>
                      setIntegrationForm({ integration, origin: event.currentTarget })
                    }
                  >
                    Configure
                  </Button>
                </div>
              </RobotFleetPanel>
            ))}
          </div>
        </>
      )}
      {siteForm && (
        <SiteForm data={data} run={run} origin={siteForm} onClose={() => setSiteForm(null)} />
      )}{" "}
      {integrationForm && (
        <IntegrationForm {...integrationForm} run={run} onClose={() => setIntegrationForm(null)} />
      )}
    </RobotFleetPage>
  );
}
export function RobotFleetRoleDetail({
  data,
  role,
  href,
  run,
}: {
  data: FleetData;
  role: FleetAccessRole;
  href: RobotHref;
  run: RunFleetCommand;
}) {
  const [section, setSection] = useState("Access");
  return (
    <RobotFleetDetail
      title="Role"
      record={role}
      section={section}
      sections={["Access", "People"]}
      onSectionChange={setSection}
      closeHref={href("/settings?tab=team")}
    >
      <div className="robot-fleet-section-heading">
        <div>
          <h2>{role}</h2>
          <p>
            {data.book.staff.filter((person) => data.access[person.id] === role).length} people
            assigned
          </p>
        </div>
      </div>
      <RobotFleetPanel title={section === "Access" ? "Role permissions" : "People with this role"}>
        {section === "Access" ? (
          <AccessMatrix data={data} run={run} href={href} onlyRole={role} />
        ) : (
          <TeamGrid data={data} run={run} href={href} role={role} />
        )}
      </RobotFleetPanel>
    </RobotFleetDetail>
  );
}
