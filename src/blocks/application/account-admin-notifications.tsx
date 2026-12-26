import { Mail, Monitor, Smartphone, MessageSquare } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Section, ChoiceRow, SwitchRow, ChecksRow } from "./account-admin-fields";

export function Notifications() {
  return (
    <>
      <Section
        title="Digest Rules"
        description="Control when review updates and summaries are delivered."
      >
        <ChoiceRow
          title="Digest Cadence"
          description="Batch routine updates into one summary."
          options={["Morning brief", "Evening brief", "Weekly digest"]}
        />
        <ChoiceRow
          title="Quiet Hours"
          description="Pause low-priority alerts after hours."
          options={["After hours", "Overnight", "Off"]}
        />
        <SwitchRow
          title="Quiet Weekends"
          description="Mute routine updates from Friday evening."
          initial
        />
        <ChecksRow
          title="Digest Content"
          description="Choose what gets bundled into routine digests."
          options={["Approval Activity", "Member Access Changes", "Integration Sync Health"]}
        />
      </Section>
      <Section title="Channels" description="Choose which surfaces stay active during the workday.">
        <ChoiceRow
          title="Email"
          description="Route approval and access reviews to inbox."
          options={["Important only", "All updates", "Off"]}
          icon={
            <IconTile>
              <Mail />
            </IconTile>
          }
          extra={<Badge variant="success-light">Recommended</Badge>}
        />
        <SwitchRow
          title="Desktop"
          description="Keep active admin alerts on desktop."
          icon={
            <IconTile>
              <Monitor />
            </IconTile>
          }
          extra={<Badge variant="info-light">Live</Badge>}
          initial
        />
        <SwitchRow
          title="Mobile"
          description="Send urgent actions to your phone."
          icon={
            <IconTile>
              <Smartphone />
            </IconTile>
          }
        />
        <SwitchRow
          title="Slack"
          description="Post mentions and escalations to team channels."
          icon={
            <IconTile>
              <MessageSquare />
            </IconTile>
          }
          initial
        />
      </Section>
      <Section
        title="Review Alerts"
        description="Keep the most important admin events hard to miss."
      >
        <SwitchRow
          title="Access Reviews"
          description="Alert owners when member access changes."
          initial
        />
        <SwitchRow
          title="Integration Failures"
          description="Raise an alert when sync jobs stop."
          initial
        />
        <ChoiceRow
          title="Approval Reminders"
          description="Decide how often pending approvals are nudged."
          options={["Instant", "Hourly", "Daily"]}
        />
        <ChecksRow
          title="Instant Alerts"
          description="Choose which events should bypass the digest."
          options={["Permission Escalations", "Guest Invite Exceptions", "Failed Automations"]}
        />
      </Section>
    </>
  );
}
