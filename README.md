# AIM T01: Tool Schemas

This private repository is a small, read-only exercise for defining and validating a tool input contract, then using the existing Playwright MCP browser tools to inspect a real issue.

## AIM requirements and validation gate

The T01 card says: the model proposes a tool and arguments, the host validates them before execution, and the sample task is checking an issue's status. It asks for code defining the tool plus a log of one valid call and one error. Its two self-checks are:

1. The tool description is clear and its input is validated against a schema.
2. An error is returned as `is_error` with a reason that lets the model correct its input.

This exercise implements the schema and host-side validation locally. It uses existing Playwright MCP tools for the real browser lookup; it does **not** register `lookup_issue_status` as an MCP tool or create a new MCP server.

### Pre-execution comparison

`REQUIRED` below means required by the actual T01 card or by the explicit practical expectations in this exercise; it does not mean every detail is a separate AIM checkbox.

| Requested expectation | Classification | Reason |
| --- | --- | --- |
| Clear tool purpose/description and input schema | REQUIRED | Explicit T01 self-check: clear description and schema validation. |
| Typed and required parameters, constraints, actionable validation errors | REQUIRED | Needed to demonstrate the requested schema design and invalid-input rejection. |
| Optional parameters | OPTIONAL | T01 does not require one; all three fields are necessary for this lookup. |
| Successful call, returned result, and one error log | REQUIRED | Explicit T01 deliverable. The error is validated locally; the successful page read uses actual Playwright MCP tools. |
| Tool choice follows the user's request | REQUIRED | Explicit practical expectation; issue status is read-only and matches the task's sample. |
| Explain MCP client/server and browser roles | OPTIONAL for AIM's T01 checkbox; REQUIRED by this exercise | Included below. The internal transport/server implementation is UNKNOWN from this session and is not guessed. |
| Permission-denial test and labeled-set selection accuracy | NOT APPLICABLE to this single T01 exercise | These are broader Tool & MCP module graduation criteria, not listed on the T01 card. |
| Submit the AIM form | NOT DONE | The form requires a link, a method/results summary, and two self-checks. The user prohibited submission and progress changes. |

| Requirement | Implementation and evidence | Status |
| --- | --- | --- |
| Clear, purpose-specific tool definition | [`tool-definition.json`](./tool-definition.json) defines `lookup_issue_status`, explicitly read-only and scoped to issue status. | PASS |
| Typed, required, constrained inputs | `owner` and `repo` are strings with length/pattern constraints; `issue_number` is an integer from 1 to 2147483647. All three are required; no optional field is needed for this lookup. `additionalProperties` is false. | PASS |
| Validate required fields, types, and invalid values | AJV validation is exercised by `npm test`: valid request, missing field, string instead of integer, and issue number 0. | PASS |
| Actionable `is_error` result | The invalid request returns `is_error: true` and tells the caller to supply an issue number of at least 1. The initial commit intentionally failed this check; the fix makes it pass. | PASS (local host validation) |
| Tool selection, invocation, execution, and result handling | The real issue page was opened with `browser_navigate`; `browser_snapshot` then exposed its current status. The URL, issue title/number, and `Backlog` status agreed. | PASS |
| Custom schema validated by a running MCP server | The illustrative schema was not registered with the Playwright server. Its validation is local and this limitation is intentional. | NOT TESTED |
| AIM assignment submitted | No submission was made and no AIM progress was changed, as requested. | NOT SUBMITTED |

## Tool schema

The complete definition is in [`tool-definition.json`](./tool-definition.json). Its input schema requires:

- `owner`: non-empty GitHub account or organization name, maximum 39 characters, matching the account-name pattern.
- `repo`: non-empty repository name, maximum 100 characters, restricted to repository-name characters.
- `issue_number`: integer in the range 1–2147483647.

The schema deliberately has no optional parameters: the three values identify the issue, while extra properties are rejected. A schema is a contract, not a registered tool implementation.

## Local validation

The host-side example in [`validate-call.js`](./validate-call.js) uses AJV before the status-lookup browser action. It maps validation failures to `is_error: true` and field-specific guidance. For the valid run below, the arguments were validated locally first; the agent then manually selected the actual browser tools and formed the issue URL from those validated values. The local function itself does not invoke MCP.

Run it with:

```powershell
npm ci
npm test
```

The final test run passed all four tests:

```text
tests 4
pass 4
fail 0
```

The corrected validator produced these representative results:

Valid arguments:

```json
{
  "is_error": false,
  "arguments": {
    "owner": "tranduynhan02",
    "repo": "aim-t01-tool-schemas",
    "issue_number": 1
  }
}
```

Invalid arguments (`issue_number: 0`):

```json
{
  "is_error": true,
  "content": [
    "arguments.issue_number must be at least 1; provide a positive issue number."
  ]
}
```

This is a local validation result, **not** a result from a custom MCP tool invocation.

## Real Playwright MCP tools inspected and used

The tool definitions exposed in this session were:

| Tool | Input schema | Use and observed output |
| --- | --- | --- |
| `browser_navigate` | Required `url: string`. No other input fields or URL pattern constraints are declared in its tool schema. | Selected because a direct issue URL is appropriate for a read-only lookup. After local validation returned `is_error: false` for owner/repo/issue number, the agent called `browser_navigate({url: "https://github.com/tranduynhan02/aim-t01-tool-schemas/issues/1"})`. It returned the issue title and page URL. Runtime navigation errors surface as tool errors; a structured error schema is not declared here. |
| `browser_snapshot` | Optional `boxes: boolean`, `depth: integer`, `filename: string`, `target: string`. No numeric bounds are declared for `depth`; `target` selects an element/ref. | Selected to read the rendered status rather than infer it from the URL/title. `browser_snapshot({depth: 8})` returned an accessibility tree containing the issue title, `#1`, and `Status: Backlog`. A stale or unmatched target/ref can surface as a locator tool error; this is separate from the custom schema's local validation. |

The browser tools are exposed to this agent through the Playwright MCP integration. At the observable level, the **MCP client** in the agent host makes exposed tools available and routes selected calls; the **MCP server integration** provides the `browser_*` tools; Playwright drives the existing authenticated browser; the page is the execution target and its visible state is the result. The internal transport and server implementation are not exposed here, so this evidence does not claim a particular transport or server configuration.

### Actual read-only browser call

```text
Host validation before lookup:
validateCall({owner: "tranduynhan02", repo: "aim-t01-tool-schemas", issue_number: 1})
-> { "is_error": false, "arguments": { "owner": "tranduynhan02", "repo": "aim-t01-tool-schemas", "issue_number": 1 } }

Tool: browser_navigate
Input: { "url": "https://github.com/tranduynhan02/aim-t01-tool-schemas/issues/1" }
Result: page title "[T01] Implement a schema-validated issue-status lookup tool · Issue #1 · tranduynhan02/aim-t01-tool-schemas"
```

```text
Tool: browser_snapshot
Input: { "depth": 8 }
Result: issue heading #1; visible status "Backlog"
Verification: snapshot URL and heading identify the requested issue; status was read from the issue page, not inferred.
```

On this GitHub interface the issue's displayed status is `Backlog`; this is the value returned by the status field, not an assumed open/closed label. No issue state, comments, or other issue data were changed by the lookup.

## Bug-to-fix commit sequence

1. `4d59dd2` — `test: expose invalid tool-call error flag bug`  
   The validator detected invalid input, but incorrectly returned `is_error: false`. The baseline test run showed 1 passing test and 2 failing tests, both because the invalid results were not flagged as errors.
2. `b37416d` — `fix: return actionable schema validation errors`  
   Invalid input now returns `is_error: true` with corrective guidance. The final run passed all 4 tests.

The first commit is intentionally defective for this learning exercise; the current `main` branch contains the fix.

## Concept map

- **Prompt**: natural-language instructions that guide the model's response.
- **Skill**: reusable instructions and supporting files that help with a class of tasks.
- **Tool schema**: machine-readable name, purpose, and input contract. It describes a tool but does not execute it.
- **Tool calling**: selecting a tool, producing arguments, and passing them to the host for validation and execution.
- **MCP**: a protocol for exposing tools/resources to an AI client. Here, the available Playwright tools are MCP-exposed; the illustrative issue tool was not registered.
- **Agent**: the model operating in a loop—understanding the request, choosing tools, using results, and responding.

## Submission status

The repository and issue are ready as evidence. The AIM form has not been filled or submitted; submit only after the user approves that action.
