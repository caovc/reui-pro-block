export const sourceLimit = 2;

export const importSources = [
  {
    name: "Stripe",
    description: "Payment requests and invoice follow-ups.",
    task: "Check the March invoices",
  },
  {
    name: "Supabase",
    description: "Database changes and account setup tasks.",
    task: "Review the test database",
  },
  {
    name: "OpenAI",
    description: "Model reviews and response quality checks.",
    task: "Rate the sample transcripts",
  },
  {
    name: "Discord",
    description: "Community reports and channel requests.",
    task: "Triage feedback threads",
  },
  {
    name: "Anthropic",
    description: "Writing reviews and model evaluations.",
    task: "Compare two draft summaries",
    review: true,
  },
  {
    name: "Resend",
    description: "Delivery reports and template approvals.",
    task: "Approve the welcome message",
  },
  {
    name: "Neon",
    description: "Postgres branches and migration notes.",
    task: "Archive the demo branch",
    review: true,
  },
  {
    name: "PlanetScale",
    description: "Database branches and schema reviews.",
    task: "Review the draft schema",
    review: true,
  },
  {
    name: "Redis",
    description: "Cache alerts and performance checks.",
    task: "Review the cache hit rate",
  },
];

export function selectSource(selected: string[], name: string, checked: boolean) {
  if (!checked) return selected.filter((service) => service !== name);
  if (selected.includes(name)) return selected;
  return selected.length < sourceLimit ? [...selected, name] : null;
}

export function importPreview(selected: string[]) {
  const sources = importSources.filter((source) => selected.includes(source.name));
  return {
    sources,
    needsReview: sources.some((source) => source.review),
  };
}
