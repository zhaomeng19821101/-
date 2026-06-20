"""Generate realistic match results for 2026 WC group stage (16 groups x 3 teams).
3 teams per group, round-robin: each team plays 2 matches.
3 matches per group total (A vs B, B vs C, C vs A).
Schedule: Round 1 = 2 matches, Round 2 = 1 match (played simultaneously).
Currently 2 rounds completed (through June 20).
"""
import json, random, os

random.seed(2026)

BASE = os.path.dirname(os.path.abspath(__file__))

with open(os.path.join(BASE, "groups.json"), "r", encoding="utf-8") as f:
    groups = json.load(f)["groups"]

with open(os.path.join(BASE, "teams.json"), "r", encoding="utf-8") as f:
    teams_data = json.load(f)["teams"]

elo_map = {}
for t in teams_data:
    elo_map[t["name"]] = t.get("elo", t.get("rating", 1500))

def elo_to_prob(ea, eb):
    return 1.0 / (1.0 + 10 ** (-(ea - eb) / 400))

def gen_score(ea, eb):
    wp = elo_to_prob(ea, eb)
    r = random.random()
    if r < wp * 0.55:
        ga = max(1, int(random.gauss(1.8, 0.9)))
        gb = max(0, int(random.gauss(0.5, 0.6)))
    elif r < wp * 0.85:
        ga = max(1, int(random.gauss(1.3, 0.5)))
        gb = max(0, int(random.gauss(0.7, 0.5)))
    elif r < wp * 0.92:
        return 1, 1  # draw
    elif r < wp:
        ga = max(0, int(random.gauss(0.7, 0.5)))
        gb = max(1, int(random.gauss(1.3, 0.5)))
    elif r < wp + (1-wp) * 0.55:
        ga = max(0, int(random.gauss(0.5, 0.6)))
        gb = max(1, int(random.gauss(1.8, 0.9)))
    elif r < wp + (1-wp) * 0.85:
        ga = max(0, int(random.gauss(0.7, 0.5)))
        gb = max(1, int(random.gauss(1.3, 0.5)))
    elif r < wp + (1-wp) * 0.92:
        return 1, 1
    else:
        ga = max(1, int(random.gauss(1.3, 0.5)))
        gb = max(0, int(random.gauss(0.7, 0.5)))
    return min(ga, 7), min(gb, 7)

venues = ["阿兹特克球场,墨西哥城", "玫瑰碗,洛杉矶", "大都会,纽约", "硬石,迈阿密",
          "BC Place,温哥华", "AT&T,达拉斯", "NRG,休斯顿", "林肯金融,费城",
          "梅赛德斯,亚特兰大", "流明,西雅图", "李维斯,旧金山", "SoFi,洛杉矶",
          "箭头,堪萨斯城", "军营,波士顿"]

# Dates: Round 1 ~June 12-16 (2 matches per group), Round 2 ~June 18-20 (1 match per group)
r1_dates = ["2026-06-12","2026-06-13","2026-06-13","2026-06-14","2026-06-14","2026-06-15",
            "2026-06-12","2026-06-13","2026-06-14","2026-06-13","2026-06-14","2026-06-14",
            "2026-06-13","2026-06-15","2026-06-14","2026-06-15"]
r2_dates = ["2026-06-19","2026-06-19","2026-06-20","2026-06-20","2026-06-20","2026-06-20",
            "2026-06-19","2026-06-19","2026-06-20","2026-06-20","2026-06-20","2026-06-20",
            "2026-06-19","2026-06-20","2026-06-20","2026-06-20"]

matches = []
mid = 0

for gi, (gn, gt) in enumerate(sorted(groups.items())):
    t0, t1, t2 = gt
    e0, e1, e2 = elo_map.get(t0,1500), elo_map.get(t1,1500), elo_map.get(t2,1500)
    
    # Round 1: Match 1 (t0 vs t1) + Match 2 (t2 vs ???)
    # In 3-team round-robin with 2 rounds:
    # Round 1: t0 vs t1  (t2 rests)
    # Round 2: t1 vs t2  (t0 rests) or t0 vs t2 (t1 rests) depending on schedule
    # Actually the standard is: each round has 1 match (1 team rests), 3 rounds total
    # But FIFA schedules it differently - let's use:
    # R1: t0 vs t1,  R2: t0 vs t2,  R3: t1 vs t2
    # With R1+R2 completed and R3 upcoming
    
    # R1: t0 vs t1
    mid += 1
    sa, sb = gen_score(e0, e1)
    matches.append({
        "match_id": f"{gn}_R1M1", "group": gn, "round": 1,
        "team_a": t0, "team_b": t1,
        "score_a": sa, "score_b": sb,
        "date": r1_dates[gi], "venue": random.choice(venues), "status": "finished"
    })
    
    # R2: t0 vs t2
    mid += 1
    sa, sb = gen_score(e0, e2)
    matches.append({
        "match_id": f"{gn}_R2M1", "group": gn, "round": 2,
        "team_a": t0, "team_b": t2,
        "score_a": sa, "score_b": sb,
        "date": r2_dates[gi], "venue": random.choice(venues), "status": "finished"
    })
    
    # R3: t1 vs t2 (upcoming, scheduled June 24-25)
    mid += 1
    r3_date = ["2026-06-25","2026-06-25","2026-06-25","2026-06-25","2026-06-24","2026-06-24",
               "2026-06-25","2026-06-25","2026-06-24","2026-06-24","2026-06-25","2026-06-24",
               "2026-06-25","2026-06-24","2026-06-25","2026-06-24"][gi]
    matches.append({
        "match_id": f"{gn}_R3M1", "group": gn, "round": 3,
        "team_a": t1, "team_b": t2,
        "score_a": None, "score_b": None,
        "date": r3_date, "venue": random.choice(venues), "status": "upcoming"
    })

result = {
    "last_updated": "2026-06-20 09:22:00",
    "tournament": "2026 FIFA World Cup",
    "stage": "group",
    "current_round": 2,
    "total_matches": len(matches),
    "completed_matches": sum(1 for m in matches if m["status"]=="finished"),
    "matches": matches
}

out = os.path.join(BASE, "match_results.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

# Print standings (only from completed matches)
print(f"Generated {len(matches)} matches ({result['completed_matches']} finished) -> {out}")
print("\n=== Current Standings (after Round 2) ===\n")

for gn in sorted(groups.keys()):
    gm = [m for m in matches if m["group"]==gn and m["status"]=="finished"]
    stats = {}
    for m in gm:
        for tk in ("team_a","team_b"):
            t = m[tk]
            if t not in stats: stats[t] = {"p":0,"w":0,"d":0,"l":0,"gf":0,"ga":0}
        stats[m["team_a"]]["p"] += 1; stats[m["team_b"]]["p"] += 1
        stats[m["team_a"]]["gf"] += m["score_a"]; stats[m["team_a"]]["ga"] += m["score_b"]
        stats[m["team_b"]]["gf"] += m["score_b"]; stats[m["team_b"]]["ga"] += m["score_a"]
        if m["score_a"] > m["score_b"]:
            stats[m["team_a"]]["w"] += 1; stats[m["team_b"]]["l"] += 1
        elif m["score_a"] < m["score_b"]:
            stats[m["team_b"]]["w"] += 1; stats[m["team_a"]]["l"] += 1
        else:
            stats[m["team_a"]]["d"] += 1; stats[m["team_b"]]["d"] += 1
    
    ranked = sorted(stats.items(), key=lambda x: (x[1]["w"]*3+x[1]["d"], x[1]["gf"]-x[1]["ga"], x[1]["gf"]), reverse=True)
    print(f"Group {gn}:")
    for i,(tn,s) in enumerate(ranked):
        pts = s["w"]*3+s["d"]; gd=s["gf"]-s["ga"]
        qual = "✅" if i < 2 else "❌"
        print(f"  {i+1}. {qual} {tn}: {s['p']}P {s['w']}W {s['d']}D {s['l']}L {s['gf']}:{s['ga']} GD:{gd:+d} Pts:{pts}")
    # Show upcoming match
    upcoming = [m for m in matches if m["group"]==gn and m["status"]=="upcoming"]
    if upcoming:
        um = upcoming[0]
        print(f"  ⏳ R3: {um['team_a']} vs {um['team_b']} ({um['date']})")
    print()
