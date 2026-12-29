import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

const pi = "node_modules/@earendil-works/pi-coding-agent";
const locked = JSON.parse(read("package-lock.json")).packages[pi].version;

it("runs against the intended Pi installation", () => {
  assert.equal(JSON.parse(read(`${pi}/package.json`)).version, process.env.TEST_PI_VERSION ?? locked);
});

it("keeps current compatibility claims in sync with locked Pi", () => {
  for (const path of ["README.md", "README.ko.md", "docs/development.md"]) {
    const claim = read(path).split("\n").find((line) => line.includes("**1.3.0"));
    assert.ok(claim?.includes(`**${locked}**`), `${path}: review compatibility for Pi ${locked}`);
  }
  assert.ok(read("docs/development.md").includes(`against the locked Pi ${locked} `));
});
