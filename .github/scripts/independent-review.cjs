// Pass only when a person other than the PR author approves the current head.
// Accounts of one person are grouped in vouched.json "people", so an approval from the author's second account does not count.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

function independentApprovers({ author, headSha, reviews, people }) {
  const person = (login) => Object.keys(people).find((p) => people[p].includes(login)) ?? login;
  const latest = new Map();
  for (const r of reviews) if (r.state !== "COMMENTED" && r.state !== "PENDING") latest.set(r.user.login, r);
  return [...latest.values()]
    .filter((r) => r.state === "APPROVED" && r.commit_id === headSha && person(r.user.login) !== person(author))
    .map((r) => r.user.login);
}

module.exports = async ({ github, context, core }) => {
  const pr = context.payload.pull_request;
  const { people = {} } = JSON.parse(readFileSync(join(__dirname, "../vouched.json"), "utf8"));
  const reviews = await github.paginate(github.rest.pulls.listReviews, { ...context.repo, pull_number: pr.number, per_page: 100 });
  const approvers = independentApprovers({ author: pr.user.login, headSha: pr.head.sha, reviews, people });
  if (approvers.length) core.info(`Approved by ${approvers.join(", ")}.`);
  else core.setFailed(`No approval of the latest commit from a person other than the author (${pr.user.login}). An approval from another account of the author does not count.`);
};
module.exports.independentApprovers = independentApprovers;
