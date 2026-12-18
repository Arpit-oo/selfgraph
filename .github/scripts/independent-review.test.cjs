const assert = require("node:assert/strict");
const test = require("node:test");
const { independentApprovers } = require("./independent-review.cjs");

const people = { arinjay: ["arrry-hydraDB", "jaywyawhare"] };
const review = (login, state, commit_id = "head") => ({ user: { login }, state, commit_id });
const run = (author, reviews) => independentApprovers({ author, headSha: "head", reviews, people });

test("approval from another person counts", () => {
  assert.deepEqual(run("jaywyawhare", [review("SohamRatnaparkhi", "APPROVED")]), ["SohamRatnaparkhi"]);
});
test("approval from the author's second account does not count", () => {
  assert.deepEqual(run("jaywyawhare", [review("arrry-hydraDB", "APPROVED")]), []);
});
test("approval of an older commit does not count", () => {
  assert.deepEqual(run("jaywyawhare", [review("SohamRatnaparkhi", "APPROVED", "old")]), []);
});
test("a later dismissal or change request replaces the approval", () => {
  assert.deepEqual(run("a", [review("b", "APPROVED"), review("b", "DISMISSED")]), []);
  assert.deepEqual(run("a", [review("b", "APPROVED"), review("b", "CHANGES_REQUESTED")]), []);
  assert.deepEqual(run("a", [review("b", "APPROVED"), review("b", "COMMENTED")]), ["b"]);
});
test("unmapped accounts are separate people", () => {
  assert.deepEqual(run("adityamishra-hydradb", [review("arrry-hydraDB", "APPROVED")]), ["arrry-hydraDB"]);
});
