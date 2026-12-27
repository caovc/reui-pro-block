// Bricklane journal fixtures. Article text, author profiles and titles belong to
// the local demo. All story links resolve against this same collection.
export const contributors = {
  mira: {
    name: "Mira Stone",
    initials: "MS",
    role: "Product Lead",
    bio: "Mira writes about how product teams plan launches, decide what belongs on a board, and turn feedback into a useful next release.",
  },
  leo: {
    name: "Leo Grant",
    initials: "LG",
    role: "Platform Engineer",
    bio: "Leo works on the parts of a website people feel before they see them, from startup time to what happens when a connection drops.",
  },
  nora: {
    name: "Nora Vale",
    initials: "NV",
    role: "Design Systems",
    bio: "Nora works with designers and engineers to give everyday controls a clear place in a system, from the spacing scale to focus states.",
  },
};

export type Story = {
  id: string;
  title: string;
  indexTitle?: string;
  category: string;
  tone?: string;
  author: keyof typeof contributors;
  role?: string;
  cover:
    | "blue"
    | "prism"
    | "tide"
    | "studio"
    | "team"
    | "desk"
    | "coast"
    | "building"
    | "books"
    | "library"
    | "reading";
  date: string;
  minutes: number;
  excerpt: string;
  summary?: string;
  quote: string;
  topics: [string, string, string];
  sections: [heading: string, first: string, ...rest: string[]][];
};

export const release: Story = {
  id: "daymark-32",
  title: "What's New in Daymark 3.2",
  indexTitle: "What's new in Daymark 3.2",
  category: "Product Update",
  author: "mira",
  cover: "blue",
  date: "May 30, 2026",
  minutes: 6,
  excerpt: "A faster board engine and saved views that remember how your team actually works.",
  summary:
    "Daymark 3.2 makes daily planning easier for teams who share large boards, review work in different ways, and move cards throughout the day.",
  quote:
    "The strongest signal we can give someone after a change is to show them exactly where their work went.",
  topics: ["Release Notes", "Boards", "Saved Views"],
  sections: [
    [
      "A Faster Board Engine",
      "Moving a card used to ask the entire board to do a little work. On a board with a dozen lanes, hundreds of owners, and several active filters, those small requests added a noticeable pause before the card settled into place.",
      "We now update the two affected lanes first. The rest of the workspace catches up in the background, so you can start the next move while the totals and saved filters refresh. The owner, due date, and priority travel with the card.",
    ],
    [
      "Saved Views That Stay Useful",
      "A launch lead wants to see the risks at the top of the board. An engineer on the same release might look for work blocked by another team. Both can save a view with its own grouping, fields, sorting, and filters.",
      "Give each view a short description to explain when to use it. We found that a sentence about the question a view answers saves a few minutes of setup at every weekly review and makes duplicate boards much easier to spot.",
    ],
    [
      "Release Quality Work",
      "After a move, keyboard focus follows the card to its new position. We also adjusted the spacing on compact boards and made timestamps in the activity feed easier to compare across time zones.",
      "Try opening a busy board, moving a few cards, and saving a view for the next check-in. When you come back, the same fields and priorities will be waiting for you.",
    ],
  ],
};
export const latency: Story = {
  id: "cold-start",
  title: "Cutting Cold Start Latency",
  indexTitle: "Cutting cold start latency",
  category: "Engineering",
  author: "leo",
  cover: "prism",
  date: "May 21, 2026",
  minutes: 8,
  excerpt: "How we measured startup costs and cut the wait without a rewrite.",
  summary:
    "A trace from an empty browser profile showed us which work had to finish before a teammate could open a board.",
  quote: "The first click is a better finish line than the first pixel.",
  topics: ["Performance", "Startup", "Engineering"],
  sections: [
    [
      "Measure the First Useful Action",
      "We replayed a workday from a clean profile on a modest laptop. The header appeared quickly, but the first click on a card waited for charts, keyboard shortcuts, and an export helper to load.",
    ],
    [
      "Move Work to Its First Use",
      "We kept navigation and the active board together. Reports and exports now load when someone opens their menus. We run the same cold trace on every release so a small new feature cannot quietly put the wait back.",
    ],
  ],
};
export const palette: Story = {
  id: "color-system",
  title: "Rethinking Our Color System",
  indexTitle: "Rethinking our color system",
  category: "Design Systems",
  author: "nora",
  cover: "tide",
  date: "May 14, 2026",
  minutes: 6,
  excerpt: "How contrast checks changed our palette for labels and states.",
  summary:
    "We put every badge, icon, and focus ring on a working board to see which distinctions survived a change of theme.",
  quote: "A color choice earns its place when it still works beside the other colors on the page.",
  topics: ["Contrast", "Color", "Tokens"],
  sections: [
    [
      "Start With a Pair",
      "We tested foreground and surface colors together. A muted green that worked as a heading disappeared as a small icon on a tinted card. Pairing the two values in the library made the failure easy to reproduce.",
    ],
    [
      "Rehearse Every State",
      "We then tested hover, selection, focus, and disabled states in both themes. A short text label carries the state even when two surfaces look alike. The paired tokens stay available to the next person who builds a new control.",
    ],
  ],
};

export const indexStories = [release, latency, palette];

export const coverStories: Story[] = [
  {
    id: "interface-signals",
    title: "Interface Signals",
    category: "Experience Signals",
    tone: "Clarity Layer",
    cover: "coast",
    author: "nora",
    date: "May 26, 2026",
    minutes: 4,
    excerpt: "How a quiet line of feedback helps people trust a change.",
    quote: "People look for a receipt at the place where they made a change.",
    topics: ["UX", "Feedback", "States"],
    sections: [
      [
        "Make the Change Visible",
        "We watched teams edit task names in a long list. A toast at the bottom of the screen was easy to miss. Keeping the edited row in place and showing a small saved label beside it made the result much easier to check.",
      ],
      [
        "Keep a Way Back",
        "When an edit fails, leave the draft intact. Explain what happened beside the field and offer a retry. A useful recovery path matters most when someone has already typed a careful answer.",
      ],
    ],
  },
  {
    id: "shipping-rituals",
    title: "Shipping Rituals",
    category: "Launch Systems",
    tone: "Build Room",
    cover: "building",
    author: "mira",
    date: "May 19, 2026",
    minutes: 5,
    excerpt: "What a ten-minute launch review can settle before the team ships.",
    quote: "A release feels calmer when everyone knows who will make the next decision.",
    topics: ["Release", "Teams", "Planning"],
    sections: [
      [
        "Name the Decision",
        "At the last review we list the people who can change the release plan. One person owns the switch, one watches support, and one writes down what we learn. Everyone knows how to pause the rollout.",
      ],
      [
        "Run the First Minute",
        "We walk through the first minute after launch with a test account. A fresh browser catches the missing examples and empty screens that a well-used internal workspace quietly conceals.",
      ],
    ],
  },
  {
    id: "no-code-loops",
    title: "No-Code Loops",
    category: "Growth Loops",
    tone: "Scale Map",
    cover: "library",
    author: "leo",
    date: "May 12, 2026",
    minutes: 7,
    excerpt: "A small feedback cycle for teams running their own web experiments.",
    quote: "Write down what would change your mind before you launch a test.",
    topics: ["No-Code", "Testing", "Growth"],
    sections: [
      [
        "Choose One Question",
        "The team wanted to learn why readers abandoned a signup page. We made one version with the expected setup time visible and left the form and offer alone. That made the result easier to explain.",
      ],
      [
        "Give Each Test an Ending",
        "Every experiment has a review date, an owner, and an archive entry. When a version wins we fold it into the shared component, retire the other branch, and link the decision to the result.",
      ],
    ],
  },
];
export const sliderStories: Story[] = [
  {
    id: "trust",
    title: "Interfaces That Earn Trust",
    category: "Interface Design",
    author: "nora",
    cover: "studio",
    date: "May 29, 2026",
    minutes: 6,
    excerpt: "A close look at where people pause before changing shared work.",
    quote: "An honest preview makes the next click easier.",
    topics: ["UX", "Interface", "Feedback"],
    sections: [
      [
        "Name the Effect",
        "We replaced a generic save button with a short description of the people who would see the change. A preview showed which teams could still edit the project and which could only read it.",
      ],
      [
        "Offer a Second Look",
        "After saving, the same list sits beside the project title. People can return to it to review permissions, undo an accidental grant, or share the project with one more teammate.",
      ],
    ],
  },
  {
    id: "launch-plans",
    title: "Launch Plans Without Drift",
    category: "Product Strategy",
    author: "mira",
    cover: "team",
    date: "May 22, 2026",
    minutes: 5,
    excerpt: "How to turn a rough launch plan into a dependable weekly routine.",
    quote: "A short plan is useful when each line ends with a decision someone can make.",
    topics: ["Strategy", "Launches", "Teams"],
    sections: [
      [
        "Write Down the Promise",
        "At our first launch review we write one sentence about what a customer will be able to do. We use the sentence again each week to decide which changes matter for the release.",
      ],
      [
        "Leave a Record",
        "A decision log gives new teammates a place to catch up. We keep each entry small enough to read in a minute and include the owner, the date, and what might make us reconsider.",
      ],
    ],
  },
  {
    id: "scaling",
    title: "No-Code Systems That Scale",
    category: "No-Code Systems",
    author: "leo",
    cover: "desk",
    date: "May 15, 2026",
    minutes: 8,
    excerpt: "How teams keep visual builders maintainable as their sites grow.",
    quote: "A useful template makes the next safe change obvious.",
    topics: ["No-Code", "Web Systems", "Content"],
    sections: [
      [
        "Start With the Content",
        "We moved recurring terms, contact details, and product prices into shared records. Editors can update one source and check the result in every layout where that record appears.",
      ],
      [
        "Test Before Publishing",
        "A tiny rehearsal site includes a long heading, a missing image, and an empty category. Every new template runs through those cases before it joins the library.",
      ],
    ],
  },
  {
    id: "storytelling",
    title: "Sharper Product Storytelling",
    category: "Brand Systems",
    author: "mira",
    cover: "books",
    date: "May 8, 2026",
    minutes: 7,
    excerpt: "How a customer question shapes the order of a good product story.",
    quote: "A product story starts with something the reader recognizes.",
    topics: ["Brand", "Writing", "Product"],
    sections: [
      [
        "Open With a Scene",
        "We asked the support team for the question they heard most often. Showing a project lead trying to find a late handoff gave us a concrete opening for the product tour.",
      ],
      [
        "Make a Promise You Can Show",
        "Each chapter now pairs a short claim with a real example. A visitor can follow the project from the first open question to a decision recorded on the board.",
      ],
    ],
  },
  {
    id: "motion",
    title: "Motion That Guides the Eye",
    category: "Interaction Design",
    author: "nora",
    cover: "coast",
    date: "May 1, 2026",
    minutes: 4,
    excerpt: "When movement can clarify a change and when to leave it out.",
    quote: "A quiet transition should help you find the same object in a new place.",
    topics: ["Interaction", "Motion", "Access"],
    sections: [
      [
        "Keep One Landmark",
        "When a list changes order, keep the selected item in view. A brief transition between its old and new positions helps a reader follow the move without rereading every line.",
      ],
      [
        "Check the Still Frame",
        "We turn motion off and run the same task again. A visible focus ring, selected label, and clear status text make the same change legible for anyone who prefers a still interface.",
      ],
    ],
  },
  {
    id: "lasting-sites",
    title: "Web Builds With Staying Power",
    category: "Web Engineering",
    author: "leo",
    cover: "building",
    date: "Apr 24, 2026",
    minutes: 6,
    excerpt: "Keeping the next update small when the original team has moved on.",
    quote: "The easiest sites to maintain leave a trail of small, testable decisions.",
    topics: ["Engineering", "Web Systems", "QA"],
    sections: [
      [
        "Make a Small Change",
        "We ask an engineer outside the original team to change a heading, replace an image, and publish a draft. The points where they need help become our first documentation tasks.",
      ],
      [
        "Keep an Example Close",
        "A short example beside a reusable component explains the default and the two most common variations. We exercise those examples in the browser whenever the component changes.",
      ],
    ],
  },
];

export const newsStories: Story[] = [
  {
    id: "prototype",
    title: "Prototype to Production",
    category: "Product Design",
    author: "mira",
    cover: "reading",
    date: "May 21, 2026",
    minutes: 5,
    excerpt: "The hierarchy, states, and copy a team needs at handoff.",
    quote: "A handoff is ready when someone else can finish the last step.",
    topics: ["UX", "Handoff", "QA"],
    sections: [
      [
        "Follow a Real Task",
        "A prototype helped us agree on the order of fields. We then walked through a saved draft, a duplicate name, and a failed upload to uncover the decisions still missing from the screen.",
      ],
      [
        "Share the Exceptions",
        "For every exception we added the exact message and the place focus should return. The team used those notes to check the implementation together on a small phone.",
      ],
    ],
  },
  {
    id: "tokens",
    title: "Token Rhythm",
    category: "Design Systems",
    author: "nora",
    cover: "books",
    date: "May 14, 2026",
    minutes: 6,
    excerpt: "How spacing, color, and type work together in a system.",
    quote: "Spacing tells a reader which things belong together.",
    topics: ["Design", "Tokens", "Typography"],
    sections: [
      [
        "Read a Dense Screen",
        "We printed a busy settings screen in grayscale and circled each group of controls. The gaps between groups were nearly identical to the gaps between labels and values.",
      ],
      [
        "Agree on the Relationships",
        "We gave related controls a small shared gap and separated independent decisions with a larger one. Those two rules work across dense tables and simple profile forms.",
      ],
    ],
  },
  {
    id: "critique",
    title: "Critique Before Shipping",
    category: "UX Review",
    author: "leo",
    role: "Interface Engineer",
    cover: "studio",
    date: "May 7, 2026",
    minutes: 4,
    excerpt: "A short review of hierarchy, copy, states, and mobile fit.",
    quote: "A useful review ends with a specific change someone can check.",
    topics: ["UX", "Mobile", "Review"],
    sections: [
      [
        "Read Without a Cursor",
        "We start at the top with a keyboard. One person reads the labels aloud while another notes where the focus order and visual order disagree.",
      ],
      [
        "Repeat on a Phone",
        "The final pass uses a narrow screen, a long name, and a slow response. That combination exposed a missing loading label and a menu that covered its own confirmation button.",
      ],
    ],
  },
];

export const stories = [...indexStories, ...coverStories, ...sliderStories, ...newsStories];
