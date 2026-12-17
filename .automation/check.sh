#!/usr/bin/env bash
# Pre-run check for the automation in Orca. It prints the work to start,
# one per line ("fix <pull request>" or "build <issue>"), and hands anything
# stuck to the owner with the `human` label and a comment saying why.
# Exits 0 when it printed work, 1 when there is none, 2 when it couldn't run.
# DRY_RUN=1 prints what it would hand to the owner and changes nothing.
# Needs only bash and gh.
set -Eeuo pipefail
# -E makes a failure inside a function count; the message is left to the main
# shell so it is said once.
trap '[ "$BASH_SUBSHELL" -gt 0 ] || echo "The check failed" >&2; exit 2' ERR

repo="elias-garcia/tomo"
owner="elias-garcia"
max_builds=3    # issues in progress at once; fixes aren't limited
max_fixes=10    # fix passes against the same main before the owner is asked
idle_fix=60     # minutes a draft may sit untouched: its fix didn't finish
idle_build=120  # minutes an issue may be in progress with no pull request

api() { gh api "repos/$repo/$1" "${@:2}"; }

# Hands something to the owner. The comment goes first: a label with no reason
# would park it silently.
hold() { # <number> <why and what the owner can do>
  if [ -n "${DRY_RUN:-}" ]; then echo "would hold #$1: $2"; return; fi
  api "issues/$1/comments" -f body="Agent: $2" >/dev/null
  api "issues/$1/labels" -f "labels[]=human" >/dev/null
}

# Lists travel wrapped in commas (",a,b,"): never empty, and one item can't
# match inside another.
has() { case "$1" in *",$2,"*) return 0 ;; *) return 1 ;; esac; } # <list> <item>

# How long ago something last changed, in minutes: gh works it out, so the
# script doesn't depend on the system's date command.
minutes_idle='((now - (.updatedAt | fromdateiso8601)) / 60 | floor)'
label_names='("," + (.labels | map(.name) | join(",")) + ",")'
closed_issues='("," + (.closingIssuesReferences | map(.number) | join(",")) + ",")'

# Both dates are UTC in the same format, so they compare as text.
main_changed=$(api commits/main --jq .commit.committer.date)

work=false
with_pull=","  # issues an open pull request closes
waiting=","    # issues whose pull request waits only for the owner

# ---- Pull requests: ours are the ones on an issue/ branch of this repository.
pulls=$(gh pr list --repo "$repo" --limit 100 \
  --json number,isDraft,mergeStateStatus,headRefName,isCrossRepository,labels,updatedAt,closingIssuesReferences \
  --jq ".[] | select(.isCrossRepository | not) | select(.headRefName | startswith(\"issue/\"))
        | [.number, .isDraft, .mergeStateStatus, $minutes_idle, $closed_issues, $label_names] | @tsv")

while IFS=$'\t' read -r number draft state idle closes labels; do
  [ -n "$number" ] || continue
  with_pull="$with_pull$closes"
  if has "$labels" human; then waiting="$waiting$closes"; continue; fi
  if [ "$closes" = ,, ]; then
    hold "$number" "This pull request doesn't say which issue it closes. Add \"Closes #<issue>\" to its description, then remove \`human\`."
    continue
  fi

  # A draft has an agent on it, unless nothing has happened for too long.
  if [ "$draft" = true ]; then
    if [ "$idle" -gt "$idle_fix" ]; then hold "$number" "A fix started on this and didn't finish. To send another, mark it ready for review and remove \`human\`."; fi
    continue
  fi

  # One line per check: its name and pass, fail, pending, skipping or cancel.
  checks=$(gh pr checks "$number" --repo "$repo" --json name,bucket --jq '.[] | "\(.name) \(.bucket)"' || true)
  # Wait while GitHub is still working it out. No checks at all means they
  # haven't been reported yet or couldn't be read, except on a conflict, where
  # GitHub doesn't run them.
  if [ "$state" != DIRTY ]; then
    if [ "$state" = UNKNOWN ] || [ -z "$checks" ] || grep -q ' pending$' <<<"$checks"; then continue; fi
  fi

  if [ "$state" = CLEAN ]; then
    # GitHub counts a skipped review as passing, so "can merge" doesn't mean "reviewed".
    if grep -qx 'review pass' <<<"$checks"; then
      waiting="$waiting$closes"
    else
      hold "$number" "This can merge, but Claude's review didn't run on its last commit. Merge it as it is, or re-run the review and remove \`human\` if it asks for changes."
    fi
    continue
  fi

  # It can't merge and nobody is on it. Each fix pass converts it to a draft
  # once. The count starts again when main changes (the next pass is a rebase,
  # not a failure) and when the owner removes `human`.
  events=$(api "issues/$number/timeline?per_page=100" --paginate --jq '.[]
    | if .event == "convert_to_draft" then "pass \(.created_at)"
      elif .event == "unlabeled" and .label.name == "human" then "reset \(.created_at)"
      else empty end')
  passes=0
  while read -r event when; do
    if [ "$event" = reset ]; then passes=0; fi
    if [ "$event" = pass ] && [[ "$when" > "$main_changed" ]]; then passes=$((passes + 1)); fi
  done <<<"$events"
  if [ "$passes" -ge "$max_fixes" ]; then
    hold "$number" "Still not mergeable after $max_fixes fix passes with no change on main. Remove \`human\` to allow $max_fixes more."
  else
    echo "fix $number"
    work=true
  fi
done <<<"$pulls"

# ---- Issues, lowest number first: number, minutes idle, author, labels.
issues() {
  gh issue list --repo "$repo" --label "$1" --limit 100 --json number,labels,updatedAt,author \
    --jq "sort_by(.number) | .[] | [.number, $minutes_idle, .author.login, $label_names] | @tsv"
}

# In progress: one whose pull request waits only for the owner doesn't take a
# place. One with no pull request for too long is a build that didn't finish.
building=0
in_progress=$(issues in-progress)
while IFS=$'\t' read -r number idle author labels; do
  [ -n "$number" ] || continue
  if has "$labels" human; then continue; fi
  if has "$waiting" "$number"; then continue; fi
  building=$((building + 1))
  if has "$with_pull" "$number"; then continue; fi
  if [ "$idle" -gt "$idle_build" ]; then hold "$number" "In progress with no pull request that closes it: its build didn't finish. To build it again, swap \`in-progress\` for \`ready\` and remove \`human\`."; fi
done <<<"$in_progress"

# Ready: built while there is room. Only the owner's issues are built: anyone
# else's is a report or a suggestion, and its author can change it at any time.
# An issue waits while one it is blocked by is open, and goes to the owner when
# one was closed without being done.
ready=$(issues ready)
while IFS=$'\t' read -r number idle author labels; do
  [ -n "$number" ] || continue
  if has "$labels" human; then continue; fi
  if [ "$author" != "$owner" ]; then
    hold "$number" "Only issues opened by $owner are built, and someone else opened this one. Write your own issue for the work and remove \`ready\` from this one."
    continue
  fi
  if [ "$building" -ge "$max_builds" ]; then break; fi
  blockers=$(api "issues/$number/dependencies/blocked_by" --jq '.[]
    | if .state == "open" then "open"
      elif .state_reason == "not_planned" or .state_reason == "duplicate" then "dropped"
      else empty end')
  case "$blockers" in
    *open*) ;;
    *dropped*) hold "$number" "An issue this depends on was closed as not planned or as a duplicate. Fix that dependency or close this issue, then remove \`human\`." ;;
    *)
      echo "build $number"
      work=true
      building=$((building + 1))
      ;;
  esac
done <<<"$ready"

if [ "$work" = false ]; then
  echo "Nothing to do"
  exit 1
fi
