const test = require("node:test");
const assert = require("node:assert/strict");
const { validateCall } = require("../validate-call");

const validArgs = {
  owner: "tranduynhan02",
  repo: "aim-t01-tool-schemas",
  issue_number: 1
};

test("accepts a well-formed issue-status request", () => {
  assert.deepEqual(validateCall(validArgs), {
    is_error: false,
    arguments: validArgs
  });
});

test("rejects a non-positive issue number with an actionable error", () => {
  const result = validateCall({ ...validArgs, issue_number: 0 });

  assert.equal(result.is_error, true);
  assert.match(result.content.join(" "), /issue_number must be at least 1/);
});

test("rejects a missing required field and names it", () => {
  const result = validateCall({ owner: validArgs.owner, repo: validArgs.repo });

  assert.equal(result.is_error, true);
  assert.match(result.content.join(" "), /issue_number is required/);
});

test("rejects a string where an integer issue number is required", () => {
  const result = validateCall({ ...validArgs, issue_number: "1" });

  assert.equal(result.is_error, true);
  assert.match(result.content.join(" "), /issue_number must be integer/);
});
