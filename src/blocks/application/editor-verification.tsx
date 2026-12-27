// ReUI c-frame-1, Badge and c-dialog-1 with independent local review data.
import { useId, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  CircleHelp,
  Clock,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import stripe from "./assets/card-brands/stripe.svg";
import paypal from "./assets/card-brands/paypal.svg";
import { Hint } from "./wizard-billing-fields";
import { VerificationForm } from "./editor-verification-form";
import {
  reviewDate,
  reviewHost,
  sampleProfile,
  verificationGroups,
  type Section,
} from "./editor-verification-model";

function InfoRow({
  title,
  hint,
  detail,
  children,
}: {
  title: string;
  hint?: string;
  detail?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[41%_minmax(0,1fr)]">
      <dt className="flex min-w-0 items-center gap-2 text-muted-foreground">
        {title}
        {hint && <Hint name={title + " info"} detail={hint} />}
      </dt>
      <dd className="flex min-w-0 items-center gap-2 leading-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 whitespace-pre-line [overflow-wrap:anywhere]">
          {children}
        </div>
        {detail && <Hint name={title + " value info"} detail={detail} />}
      </dd>
    </div>
  );
}

function Summary({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description: string;
  badge: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex min-w-0 flex-col items-start gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
          <h3 className="font-medium">{title}</h3>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {badge}
      </div>
      <Separator />
      <dl className="min-w-0 divide-y">{children}</dl>
    </>
  );
}

function ReviewFrame({
  section,
  edit,
  children,
}: {
  section: Section;
  edit: (section: Section, target: HTMLButtonElement, add?: boolean) => void;
  children: ReactNode;
}) {
  const { title, description } = verificationGroups[section];
  return (
    <Frame className="min-w-0" role="region" aria-label={title}>
      <FrameHeader className="items-start gap-3 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid min-w-0 gap-0.5">
          <FrameTitle role="heading" aria-level={2}>
            {title}
          </FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </div>
        <div className="flex min-w-0 flex-wrap gap-2">
          {section === "management" && (
            <Button
              size="sm"
              variant="outline"
              onClick={(event) => edit(section, event.currentTarget, true)}
            >
              <Plus />
              Add owner
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            aria-label={"Edit " + title.toLowerCase()}
            onClick={(event) => edit(section, event.currentTarget)}
          >
            <Pencil />
            Edit
          </Button>
        </div>
      </FrameHeader>
      <FramePanel className="min-w-0 p-0">{children}</FramePanel>
    </Frame>
  );
}

export default function VerificationEditor({ block }: { block: BlockMeta }) {
  const id = useId();
  const [profile, setProfile] = useState(sampleProfile);
  const [expanded, setExpanded] = useState(false);
  const [editor, setEditor] = useState<{
    section: Section;
    add: boolean;
    open: boolean;
    revision: number;
  }>({ section: "business", add: false, open: false, revision: 0 });
  const focus = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const website = reviewHost(profile.website);
  const verified = website === reviewHost(sampleProfile.website);
  const birth = reviewDate(profile.birthDate)?.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  function edit(section: Section, target: HTMLButtonElement, add = false) {
    focus.current = target;
    if (add) setExpanded(true);
    setEditor((current) => ({ section, add, open: true, revision: current.revision + 1 }));
  }
  function close() {
    setEditor((current) => ({ ...current, open: false }));
  }

  return (
    <TooltipProvider>
      <section
        aria-label={block.name + " form"}
        className="reui-reference mx-auto grid w-full min-w-0 max-w-[58rem] grid-cols-1 gap-4 px-4 py-6 text-sm sm:py-9"
      >
        <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold">Business Verification</h1>
            <p className="text-muted-foreground">
              Review submitted profile details before approval.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              toast.message("Support preview", {
                description: "Use Edit to correct a section. No request was sent.",
              })
            }
          >
            <CircleHelp />
            Contact support
          </Button>
        </header>
        <ReviewFrame section="business" edit={edit}>
          <Summary
            title={profile.legalName}
            description={verified ? "Domain confirmed for review." : "Domain pending review."}
            badge={
              verified ? (
                <Badge variant="success-light">
                  <ShieldCheck />
                  Verified domain
                </Badge>
              ) : (
                <Badge variant="warning-light">
                  <Clock />
                  Pending review
                </Badge>
              )
            }
          >
            <InfoRow
              title="URL"
              hint="The website listed in the legal profile."
              detail="The demo only recognizes the original sample domain. No external lookup is made."
            >
              <Button
                variant="link"
                className="h-auto min-w-0 shrink p-0 text-left font-normal whitespace-normal [overflow-wrap:anywhere]"
                onClick={() => toast.message("Website preview", { description: profile.website })}
              >
                <span className="min-w-0">{website}</span>
                <ExternalLink className="size-3.5" />
              </Button>
            </InfoRow>
            <InfoRow title="Address" hint="The company's registered mailing address.">
              {[
                profile.street,
                profile.city + ", " + profile.state + " " + profile.postal,
                profile.country,
              ].join("\n")}
            </InfoRow>
            <InfoRow title="Business type" hint="The registered legal structure.">
              {profile.businessType}
            </InfoRow>
            <InfoRow title="Other information provided" detail={profile.product}>
              {[profile.taxId, profile.industry, "Product description"].join(", ")}
            </InfoRow>
          </Summary>
        </ReviewFrame>
        <ReviewFrame section="public" edit={edit}>
          <Summary
            title="Customer Support Information"
            description="Receipt and invoice profile."
            badge={
              <Badge variant="focus-light">
                <Eye />
                Customer visible
              </Badge>
            }
          >
            <InfoRow title="Business name" hint="The name printed on customer receipts.">
              <span className="min-w-0">{profile.publicName}</span>
              <img alt="Stripe" src={stripe} className="size-4 shrink-0" />
            </InfoRow>
            <InfoRow title="Support phone">{profile.supportPhone}</InfoRow>
            <InfoRow title="Support email" detail={profile.supportNote}>
              {profile.supportEmail}
            </InfoRow>
            <InfoRow
              title="Statement descriptor"
              hint="The description shown on a customer's payment statement."
            >
              <span className="min-w-0">{profile.descriptor}</span>
              <img alt="PayPal" src={paypal} className="size-4 shrink-0" />
            </InfoRow>
            <InfoRow title="Also provided">
              Business website, Support URL, Customer support note
            </InfoRow>
          </Summary>
        </ReviewFrame>
        <ReviewFrame section="management" edit={edit}>
          <Summary
            title={profile.representative}
            description="Account representative"
            badge={
              <Badge variant="invert-light">
                <Star />
                Primary
              </Badge>
            }
          >
            <InfoRow title="Role" hint="The representative's responsibilities.">
              {profile.role}
            </InfoRow>
            <InfoRow title="Email">{profile.email}</InfoRow>
            <InfoRow title="Date of birth" detail="Fictional sample representative.">
              Born on {birth}
            </InfoRow>
            <InfoRow title="Address">
              {[
                profile.homeStreet,
                profile.homeCity + ", " + profile.homeState + " " + profile.homePostal,
                profile.homeCountry,
              ].join("\n")}
            </InfoRow>
            <InfoRow title="Other information provided" detail={"Phone " + profile.phone}>
              {profile.identity}, Phone
            </InfoRow>
          </Summary>
          <Separator />
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="grid min-w-0 gap-0.5">
              <h3 className="font-medium">Beneficial ownership</h3>
              <p className="text-muted-foreground">1 additional owner provided.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => setExpanded((current) => !current)}
            >
              <ChevronDown className={expanded ? "rotate-180" : ""} />
              {expanded ? "Hide owner" : "Show 1 more owner"}
            </Button>
          </div>
          <div id={id} hidden={!expanded}>
            <Separator />
            <Summary
              title={profile.owner}
              description="Additional owner"
              badge={
                <Badge
                  variant={
                    profile.ownerStatus === "Information provided"
                      ? "success-light"
                      : "warning-light"
                  }
                >
                  {profile.ownerStatus}
                </Badge>
              }
            >
              <InfoRow title="Role">{profile.ownerRole}</InfoRow>
              <InfoRow title="Email">{profile.ownerEmail}</InfoRow>
              <InfoRow title="Status">{profile.ownerStatus}</InfoRow>
            </Summary>
          </div>
        </ReviewFrame>
      </section>
      <Dialog
        open={editor.open}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          ref={panel}
          className="reui-reference max-h-[90svh] min-w-0 grid-cols-1 gap-0 p-0 sm:max-w-2xl"
          onOpenAutoFocus={(event) => {
            // The hint button precedes the field. Autofocusing it would open
            // a tooltip and consume the first Escape intended for the editor.
            event.preventDefault();
            const selector = editor.add
              ? '[data-field="owner"]'
              : "input[data-field]:not([readonly])";
            requestAnimationFrame(() =>
              panel.current?.querySelector<HTMLInputElement>(selector)?.focus(),
            );
          }}
          onCloseAutoFocus={(event) => {
            if (focus.current?.isConnected) {
              event.preventDefault();
              focus.current.focus();
            }
          }}
        >
          <VerificationForm
            key={editor.revision}
            section={editor.section}
            profile={profile}
            onCancel={close}
            onSave={(next) => {
              setProfile(next);
              if (editor.section === "management") setExpanded(true);
              close();
              toast.success(verificationGroups[editor.section].title + " saved locally");
            }}
          />
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
