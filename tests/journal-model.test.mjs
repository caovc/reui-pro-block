import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stories,
  release,
  sliderStories,
  newsStories,
  indexStories,
  coverStories,
} from "../src/blocks/commerce/journal-data.ts";
import {
  journalHref,
  readJournal,
  readNext,
  visibleStories,
} from "../src/blocks/commerce/journal-model.ts";

const base =
  "https://bricklane.example/preview?lang=en#/preview/marketing/blog/blog-3?preset=%7B%22style%22%3A%22nova%22%7D";

test("all local stories are reachable and every recommendation leads to another story", () => {
  assert.deepEqual(
    [indexStories, coverStories, sliderStories, newsStories].map((group) => group.length),
    [3, 3, 6, 3],
  );
  assert.equal(new Set(stories.map((item) => item.id)).size, 15);
  for (const story of stories) {
    const url = journalHref(base, "blog-3", "story/" + story.id, true);
    assert.equal(new URL(url).hash, new URL(base).hash);
    assert.equal(new URL(url).searchParams.get("lang"), "en");
    assert.deepEqual(readJournal(url, "blog-3", true), { kind: "story", story });
    assert.equal(journalHref(url, "blog-3", "blog", true), base);
    for (const feature of [false, true]) {
      const related = readNext(story, feature);
      assert.equal(new Set([story, ...related]).size, 3);
      assert.ok(related.every((entry) => stories.includes(entry)));
    }
  }
  assert.deepEqual(readNext(release), indexStories.slice(1));
  assert.deepEqual(readNext(release, true), sliderStories.slice(1, 3));
});

test("author and category archives filter by value and reject foreign or unknown destinations", () => {
  for (const kind of ["author", "category"]) {
    for (const story of stories) {
      const url = journalHref(base, "blog-6", kind + "/" + story[kind], false);
      const archive = readJournal(url, "blog-6", false);
      assert.equal(archive.kind, "archive");
      assert.deepEqual(
        archive.entries,
        stories.filter((entry) => entry[kind] === story[kind]),
      );
      assert.deepEqual(readJournal(url, "blog-1", true), { kind: "index" });
      assert.deepEqual(readJournal(url, "blog-5", false), { kind: "story", story: release });
    }
  }
  for (const value of [
    "story/unknown",
    "story/" + release.id + "/extra",
    "category/",
    "author/toString",
    "author/__proto__",
    "https://example.org",
  ]) {
    assert.equal(
      readJournal(journalHref(base, "blog-1", value, true), "blog-1", true).kind,
      "index",
    );
  }
  assert.equal(
    readJournal(journalHref(base, "blog-5", "blog", false), "blog-5", false).entries.length,
    15,
  );
});

test("carousel progress tracks the last visible story at every snap and clamps after resizing", () => {
  for (const visible of [1, 2, 3]) {
    const snaps = 7 - visible;
    for (let i = 0; i < snaps; i++) {
      assert.deepEqual(visibleStories(6, snaps, i), {
        start: i,
        end: i + visible,
        label: "Showing articles " + (i + 1) + " to " + (i + visible) + " of 6",
        value: ((i + visible) * 100) / 6,
      });
    }
  }
  assert.deepEqual(visibleStories(6, 4, 5), {
    start: 3,
    end: 6,
    label: "Showing articles 4 to 6 of 6",
    value: 100,
  });
  assert.equal(visibleStories(6, 4, -1).value, 50);
  assert.equal(visibleStories(0, 0, 0).value, 0);
});
