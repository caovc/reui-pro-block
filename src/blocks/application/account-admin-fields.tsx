import { type ReactNode, useId } from "react";
import { Ellipsis } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFields } from "./account-admin-state";

const cardClass = "min-w-0 gap-0 divide-y rounded-2xl py-0 shadow-none ring-1 ring-foreground/10";
export const mutedClass = "text-sm leading-relaxed text-muted-foreground";
export function Section({
  title,
  description,
  action,
  children,
  enclosed = true,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  enclosed?: boolean;
}) {
  return (
    <section className="min-w-0">
      <header className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 self-stretch">
          <h2 className="text-lg font-semibold leading-7 tracking-tight">{title}</h2>
          <p className={"mt-px " + mutedClass}>{description}</p>
        </div>
        {action}
      </header>
      {enclosed ? <Card className={cardClass}>{children}</Card> : children}
    </section>
  );
}
export function Row({
  title,
  description,
  controlId,
  topLabel,
  extra,
  icon,
  children,
}: {
  title: string;
  description: string;
  controlId?: string;
  topLabel?: boolean;
  extra?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:items-center sm:gap-6">
      <div className={topLabel ? "space-y-0.5 sm:self-start" : "space-y-0.5"}>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {icon}
          {controlId ? <label htmlFor={controlId}>{title}</label> : title}
          {extra}
        </div>
        <p id={controlId ? controlId + "-description" : undefined} className={mutedClass}>
          {description}
        </p>
      </div>
      <div className="min-w-0 space-y-2 has-[>[data-slot=switch]]:flex has-[>[data-slot=switch]]:items-center">
        {children}
      </div>
    </div>
  );
}
export function TextRow({
  title,
  description,
  initial = "",
  hint,
  prefix,
  extra,
  multiline,
  required,
  type = "text",
  pattern,
}: {
  title: string;
  description: string;
  initial?: string;
  hint?: string;
  prefix?: string;
  extra?: ReactNode;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  pattern?: string;
}) {
  const { page, setText } = useFields();
  const id = useId();
  const props = {
    id,
    "aria-label": title,
    "aria-describedby": id + "-description",
    value: page.text[title] ?? initial,
    required,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setText(title, e.target.value),
  };
  return (
    <Row title={title} description={description} controlId={id} extra={extra}>
      {multiline ? (
        <Textarea {...props} rows={4} />
      ) : prefix ? (
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput {...props} pattern={pattern} type={type} />
        </InputGroup>
      ) : (
        <Input {...props} type={type} pattern={pattern} />
      )}
      {hint && <p className={mutedClass}>{hint}</p>}
    </Row>
  );
}
export function Choice({
  title,
  id,
  options,
  value,
  change,
}: {
  title: string;
  id?: string;
  options: readonly string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger id={id} className="w-full" aria-label={title}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function ChoiceRow({
  title,
  description,
  options,
  icon,
  extra,
  hint,
}: {
  title: string;
  description: string;
  options: readonly string[];
  icon?: ReactNode;
  extra?: ReactNode;
  hint?: string;
}) {
  const { page, setText } = useFields();
  const id = useId();
  return (
    <Row title={title} description={description} controlId={id} icon={icon} extra={extra}>
      <Choice
        id={id}
        title={title}
        options={options}
        value={page.text[title] ?? options[0]}
        change={(value) => setText(title, value)}
      />
      {hint && <p className={mutedClass}>{hint}</p>}
    </Row>
  );
}
export function SwitchRow({
  title,
  description,
  initial = false,
  icon,
  extra,
}: {
  title: string;
  description: string;
  initial?: boolean;
  icon?: ReactNode;
  extra?: ReactNode;
}) {
  const { page, setCheck } = useFields();
  const id = useId();
  return (
    <Row title={title} description={description} controlId={id} icon={icon} extra={extra}>
      <Switch
        id={id}
        aria-label={title}
        aria-describedby={id + "-description"}
        checked={page.checks[title] ?? initial}
        onCheckedChange={(value) => setCheck(title, value)}
      />
    </Row>
  );
}
export function ChecksRow({
  title,
  description,
  options,
}: {
  title: string;
  description: string;
  options: readonly string[];
}) {
  const { page, setCheck } = useFields();
  return (
    <Row title={title} description={description}>
      {options.map((option, i) => (
        <label key={option} className="flex items-center gap-2 text-sm">
          <Checkbox
            aria-label={option}
            checked={page.checks[option] ?? i < 2}
            onCheckedChange={(value) => setCheck(option, value === true)}
          />
          {option}
        </label>
      ))}
    </Row>
  );
}
export function ActionMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={"Actions for " + label}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}
export function Initials({ name, photo }: { name: string; photo?: string }) {
  return (
    <Avatar>
      <AvatarImage src={photo || undefined} alt="" />
      <AvatarFallback aria-hidden="true">
        {name
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0])
          .join("")}
      </AvatarFallback>
    </Avatar>
  );
}
