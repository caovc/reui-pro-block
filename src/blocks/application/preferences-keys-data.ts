// Display-only examples for the fictional Bricklane SDK. All identifiers
// are nonfunctional placeholders, independent of the editable table.
export const languages = ["TypeScript", "Python", "Go", "Ruby", "PHP"] as const;
export type SampleLanguage = (typeof languages)[number];
export const topics = ["Events", "Metrics", "Webhooks"] as const;
export type SampleTopic = (typeof topics)[number];
const suffix: Record<SampleLanguage, string> = {
  TypeScript: "ts",
  Python: "py",
  Go: "go",
  Ruby: "rb",
  PHP: "php",
};
const names: Record<SampleTopic, string> = {
  Events: "track-checkout",
  Metrics: "read-metrics",
  Webhooks: "list-webhooks",
};

const examples: Record<SampleLanguage, { start: string; calls: Record<SampleTopic, string> }> = {
  TypeScript: {
    start: `import { Bricklane } from "./bricklane-demo"

const client = new Bricklane({
  apiKey: "demo_server_example",
})`,
    calls: {
      Events: `await client.events.track({
  name: "checkout.completed",
  userId: "demo_user",
  properties: { plan: "growth", seats: 12 },
})`,
      Metrics: `const totals = await client.metrics.summary({
  name: "checkout.completed",
  period: "month",
})

console.log(totals)`,
      Webhooks: `const routes = await client.webhooks.list({
  status: "delivering",
})

console.log(routes)`,
    },
  },
  Python: {
    start: `from bricklane_demo import Bricklane

client = Bricklane(api_key="demo_server_example")`,
    calls: {
      Events: `client.events.track(
    name="checkout.completed",
    user_id="demo_user",
    properties={"plan": "growth", "seats": 12},
)`,
      Metrics: `totals = client.metrics.summary(
    name="checkout.completed",
    period="month",
)
print(totals)`,
      Webhooks: `routes = client.webhooks.list(status="delivering")
print(routes)`,
    },
  },
  Go: {
    start: `package main

import (
  "fmt"
  "bricklane.example/demo"
)

func main() {
  client := demo.New("demo_server_example")`,
    calls: {
      Events: `  fmt.Println(client.Events.Track(
    "checkout.completed", "demo_user",
    map[string]any{"plan":"growth", "seats":12},
  ))
}`,
      Metrics: `  fmt.Println(client.Metrics.Summary(
    "checkout.completed", "month",
  ))
}`,
      Webhooks: `  fmt.Println(client.Webhooks.List("delivering"))
}`,
    },
  },
  Ruby: {
    start: `require_relative "bricklane_demo"

client = Bricklane.new(api_key: "demo_server_example")`,
    calls: {
      Events: `client.events.track(
  name: "checkout.completed",
  user_id: "demo_user",
  properties: { plan: "growth", seats: 12 }
)`,
      Metrics: `puts client.metrics.summary(
  name: "checkout.completed", period: "month"
)`,
      Webhooks: `puts client.webhooks.list(status: "delivering")`,
    },
  },
  PHP: {
    start: `<?php
require 'bricklane-demo.php';

$client = new Bricklane('demo_server_example');`,
    calls: {
      Events: `$client->events->track([
    'name' => 'checkout.completed',
    'userId' => 'demo_user',
    'properties' => ['plan' => 'growth', 'seats' => 12],
]);`,
      Metrics: `$totals = $client->metrics->summary([
    'name' => 'checkout.completed',
    'period' => 'month',
]);
print_r($totals);`,
      Webhooks: `$routes = $client->webhooks->list(['status' => 'delivering']);
print_r($routes);`,
    },
  },
};

export function sampleFor(language: SampleLanguage, topic: SampleTopic) {
  const sample = examples[language];
  return {
    filename: names[topic] + "." + suffix[language],
    code: sample.start + "\n\n" + sample.calls[topic],
  };
}
