"""python taketurn/fun.py: what the runs saved by TakeTurn say about the game."""
import glob, json, os
from collections import defaultdict

rows = defaultdict(list)
for path in glob.glob(".taketurn/attempts/*.json"):
    if path.endswith(".states.json"):
        continue
    a = json.load(open(path, encoding="utf8"))
    states = []
    log = path[:-5] + ".states.jsonl"
    if os.path.exists(log):
        for line in open(log, encoding="utf8"):
            one = json.loads(line)
            states.append(one.get("state", one))
    states = [s for s in states if isinstance(s, dict) and "family" in s]
    if not states:
        continue
    last, half = states[-1], states[len(states) // 2]
    longest = since = 0
    for s in states:
        if s["birds"] or s["snakes"] or s["rivals"] or s["you"]["doing"] == "go":
            since = s["time"]
        longest = max(longest, s["time"] - since)
    rows[(str(a.get("script", "?")), last["day"])].append((last["won"], min(s["family"] for s in states), longest, half["full"]))
print("script / day: runs, wins, lowest family, longest quiet stretch, full at half time in wins and losses")
for (name, day), runs in sorted(rows.items()):
    mean = lambda x: f"{sum(x) / len(x):.2f}" if x else "-"
    print(f"{name} / {day}: {len(runs)}, {sum(r[0] for r in runs)}, {min(r[1] for r in runs)}, {max(r[2] for r in runs):.1f} s, {mean([r[3] for r in runs if r[0]])} / {mean([r[3] for r in runs if not r[0]])}")
if not rows:
    print("no saved attempts with states found")
