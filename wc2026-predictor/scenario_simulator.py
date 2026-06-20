"""
小组出线情景推演器
16组×3队赛制下的小组赛出线形势分析
"""

import json
import os
from itertools import product
from collections import defaultdict

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")


def load_groups():
    """读取 data/groups.json"""
    with open(os.path.join(DATA_DIR, "groups.json"), encoding="utf-8") as f:
        return json.load(f)["groups"]


def get_group_teams(group_name):
    """返回指定小组的3支球队名列表"""
    groups = load_groups()
    gn = group_name.upper()
    if gn not in groups:
        return []
    return list(groups[gn])


def get_group_matches(group_name):
    """返回该组3场比赛的配对列表"""
    teams = get_group_teams(group_name)
    if len(teams) < 3:
        return []
    a, b, c = teams[0], teams[1], teams[2]
    return [
        f"{a}_vs_{b}",
        f"{b}_vs_{c}",
        f"{a}_vs_{c}",
    ]


def compute_standings(group_name, results):
    """
    根据比赛结果计算积分表
    results: dict, key是 "teamA_vs_teamB" 格式, value: {"home": score_home, "away": score_away} 或 None
    返回排序后的积分表列表
    """
    teams = get_group_teams(group_name)
    standings = {t: {"pts": 0, "gd": 0, "gf": 0, "ga": 0} for t in teams}

    matches = get_group_matches(group_name)
    played_count = 0
    total_matches = len(matches)

    for match_key in matches:
        if match_key not in results or results[match_key] is None:
            continue
        played_count += 1
        r = results[match_key]
        home_score = r["home"]
        away_score = r["away"]

        home_team, away_team = match_key.split("_vs_")

        # 更新进球/失球
        standings[home_team]["gf"] += home_score
        standings[home_team]["ga"] += away_score
        standings[home_team]["gd"] += home_score - away_score
        standings[away_team]["gf"] += away_score
        standings[away_team]["ga"] += home_score
        standings[away_team]["gd"] += away_score - home_score

        # 积分
        if home_score > away_score:
            standings[home_team]["pts"] += 3
        elif home_score == away_score:
            standings[home_team]["pts"] += 1
            standings[away_team]["pts"] += 1
        else:
            standings[away_team]["pts"] += 3

    # 排序：积分 > 净胜球 > 进球 > 队名（字典序作为最后tiebreaker）
    sorted_teams = sorted(
        standings.keys(),
        key=lambda t: (standings[t]["pts"], standings[t]["gd"], standings[t]["gf"], t),
        reverse=True
    )

    # 判定状态
    if played_count == total_matches:
        status_list = ["qualified"] * 2 + ["eliminated"]
    elif played_count == 0:
        status_list = ["pending"] * 3
    else:
        # 部分比赛已踢：根据当前积分判断
        status_list = []
        for i, t in enumerate(sorted_teams):
            pts = standings[t]["pts"]
            # 如果已踢2场且积6分以上，确定出线
            if played_count >= 2 and pts >= 6 and i == 0:
                status_list.append("qualified")
            elif played_count >= 2 and pts == 0 and i == 2 and standings[sorted_teams[0]]["pts"] >= 4:
                status_list.append("eliminated")
            else:
                status_list.append("pending")

    result = []
    for i, t in enumerate(sorted_teams):
        result.append({
            "team": t,
            "pts": standings[t]["pts"],
            "gd": standings[t]["gd"],
            "gf": standings[t]["gf"],
            "ga": standings[t]["ga"],
            "status": status_list[i],
            "rank": i + 1,
        })
    return result


def enumerate_all_scenarios(group_name, fixed_results, max_score=6):
    """
    枚举所有未确定比赛的比分组合，统计每队出线概率
    fixed_results: 已确定的比赛结果
    """
    matches = get_group_matches(group_name)
    teams = get_group_teams(group_name)

    # 找出未确定的比赛
    free_matches = []
    for mk in matches:
        if mk not in fixed_results or fixed_results[mk] is None:
            free_matches.append(mk)

    # 生成所有比分组合
    score_range = list(range(0, max_score + 1))
    all_combos = list(product(score_range, repeat=2 * len(free_matches)))

    total = len(all_combos)
    team_stats = {t: {"qualified": 0, "eliminated": 0, "pending": 0} for t in teams}

    # 抽样展示的场景
    sample_scenarios = []

    for idx, combo in enumerate(all_combos):
        # 构建完整结果
        full_results = dict(fixed_results)
        for i, mk in enumerate(free_matches):
            sh, sa = combo[2 * i], combo[2 * i + 1]
            full_results[mk] = {"home": sh, "away": sa}

        standings = compute_standings(group_name, full_results)
        for s in standings:
            team_stats[s["team"]][s["status"]] += 1

        # 采样场景（均匀采样最多50个）
        step = max(1, total // 50)
        if idx % step == 0:
            sample_scenarios.append({
                "results": {mk: full_results[mk] for mk in matches},
                "standings": standings,
            })

    # 计算百分比
    for t in teams:
        stats = team_stats[t]
        stats["qualify_pct"] = round(stats["qualified"] / total * 100, 1) if total > 0 else 0

    return {
        "total_scenarios": total,
        "team_stats": team_stats,
        "scenarios": sample_scenarios[:50],
    }


def get_critical_matches(group_name, fixed_results, max_score=6):
    """
    分析哪些比赛最关键（改变比分会最大程度改变出线格局）
    """
    matches = get_group_matches(group_name)
    teams = get_group_teams(group_name)

    # 先计算基准概率
    base = enumerate_all_scenarios(group_name, fixed_results, max_score)
    base_pct = {t: base["team_stats"][t]["qualify_pct"] for t in teams}

    critical = []
    for mk in matches:
        if mk in fixed_results and fixed_results[mk] is not None:
            continue  # 已确定的比赛跳过

        # 测试每个可能的比分对该比赛出线格局的影响
        score_range = list(range(0, max_score + 1))
        max_impact = 0
        key_scores = []

        for sh, sa in product(score_range, repeat=2):
            test_results = dict(fixed_results)
            test_results[mk] = {"home": sh, "away": sa}
            test = enumerate_all_scenarios(group_name, test_results, max_score)

            # 计算概率变化幅度
            impact = sum(abs(test["team_stats"][t]["qualify_pct"] - base_pct[t]) for t in teams)

            if impact > max_impact:
                max_impact = impact
                key_scores = [{"score": f"{sh}-{sa}"}]
            elif abs(impact - max_impact) < 0.01 and max_impact > 0:
                key_scores.append({"score": f"{sh}-{sa}"})

        # 归一化重要性 (0-1)
        max_possible = sum(base_pct.values())  # 理论最大变化
        importance = min(1.0, max_impact / max(1, max_possible)) if max_possible > 0 else 0

        home_team, away_team = mk.split("_vs_")
        critical.append({
            "match": mk,
            "home_team": home_team,
            "away_team": away_team,
            "importance": round(importance, 2),
            "key_scores": key_scores[:5],
        })

    critical.sort(key=lambda x: x["importance"], reverse=True)
    return critical


def get_scenario_summary(group_name, fixed_results):
    """
    综合返回：积分表 + 出线概率 + 关键比赛 + 文字说明
    """
    teams = get_group_teams(group_name)
    matches = get_group_matches(group_name)

    # 当前积分表
    standings = compute_standings(group_name, fixed_results)

    # 出线概率枚举
    enum_result = enumerate_all_scenarios(group_name, fixed_results, max_score=5)

    # 关键比赛
    critical = get_critical_matches(group_name, fixed_results, max_score=5)

    # 文字说明
    summary_texts = []
    for s in standings:
        pct = enum_result["team_stats"][s["team"]]["qualify_pct"]
        if pct >= 95:
            summary_texts.append(f"✅ {s['team']} 出线概率 {pct}%，几乎确定出线")
        elif pct >= 70:
            summary_texts.append(f"👍 {s['team']} 出线概率 {pct}%，形势较好")
        elif pct >= 40:
            summary_texts.append(f"⚠️ {s['team']} 出线概率 {pct}%，形势胶着")
        elif pct >= 15:
            summary_texts.append(f"🔻 {s['team']} 出线概率 {pct}%，形势不利")
        else:
            summary_texts.append(f"❌ {s['team']} 出线概率 {pct}%，出线困难")

    # 关键比赛说明
    if critical:
        top = critical[0]
        summary_texts.append(f"\n🔑 最关键比赛: {top['home_team']} vs {top['away_team']} (重要性: {top['importance']})")

    return {
        "group": group_name,
        "teams": teams,
        "matches": matches,
        "standings": standings,
        "team_stats": enum_result["team_stats"],
        "total_scenarios": enum_result["total_scenarios"],
        "critical_matches": critical,
        "summary_texts": summary_texts,
    }
