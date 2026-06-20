"""
Dixon-Coles (1997) 修正模型
对纯双Poisson的低比分依赖进行修正，使0-0、1-0、0-1、1-1概率更合理。
"""
import json
import math
from pathlib import Path

import numpy as np

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"

# 默认修正参数 — 负值增加平局/低比分概率
DEFAULT_RHO = -0.13

# ─── 数据加载 ────────────────────────
_teams = None
_historical = None


def _load_data():
    global _teams, _historical
    if _teams is None:
        with open(DATA_DIR / "teams.json", encoding="utf-8") as f:
            _teams = {t["name"]: t for t in json.load(f)["teams"]}
    if _historical is None:
        with open(DATA_DIR / "historical_matches.json", encoding="utf-8") as f:
            _historical = json.load(f)


def _poisson_pmf(k, lam):
    """Poisson 概率质量函数 (numpy scalar)"""
    if lam <= 0:
        return 1.0 if k == 0 else 0.0
    return float((lam ** k) * np.exp(-lam) / math.factorial(k))


def dixon_coles_matrix(rho, lam_a, lam_b, max_goals=10):
    """
    Dixon-Coles 修正后的比分概率矩阵。

    参数:
        rho: 修正参数，典型值 -0.13
        lam_a: 球队A期望进球 (λ_a)
        lam_b: 球队B期望进球 (λ_b)
        max_goals: 最大计算进球数

    返回: {(i,j): prob} 字典，概率归一化到1
    """
    # 1. 计算标准双Poisson概率
    probs = {}
    total = 0.0
    for i in range(max_goals + 1):
        for j in range(max_goals + 1):
            p = _poisson_pmf(i, lam_a) * _poisson_pmf(j, lam_b)
            probs[(i, j)] = p
            total += p

    # 2. 对低比分应用Dixon-Coles修正 (max(i,j) <= 1)
    # P_DC(i,j) = P_poisson(i,j) + tau(i,j)
    if abs(rho) > 1e-9:
        tau = {
            (0, 0): -rho * lam_a * lam_b,
            (0, 1):  rho * lam_a,
            (1, 0):  rho * lam_b,
            (1, 1): -rho,
            # (1,2) 和 (2,1) 的修正较为复杂，此处使用简化版本
            (2, 1):  -rho * lam_a * lam_b * _poisson_pmf(2, lam_a) * _poisson_pmf(1, lam_b) / max(total, 1e-9) * 0.5,
            (1, 2):  -rho * lam_a * lam_b * _poisson_pmf(1, lam_a) * _poisson_pmf(2, lam_b) / max(total, 1e-9) * 0.5,
        }
        for (i, j), t in tau.items():
            if (i, j) in probs:
                probs[(i, j)] = max(0.0, probs[(i, j)] + t)

    # 3. 归一化
    total = sum(probs.values())
    if total > 0:
        for k in probs:
            probs[k] /= total

    return probs


def dixon_coles_probabilities(rho, lam_a, lam_b, max_goals=10):
    """
    Dixon-Coles 修正后的胜/平/负概率 + Top5比分。

    返回格式与 xg_to_probabilities 兼容:
    {
        "probabilities": {"win_a": float, "draw": float, "win_b": float},
        "top_scores": [{"score": "1-0", "probability": float}, ...],
        "expected_goals": {"team_a": float, "team_b": float},
        "rho": float
    }
    """
    matrix = dixon_coles_matrix(rho, lam_a, lam_b, max_goals)

    win_a, draw, win_b = 0.0, 0.0, 0.0
    top_scores = []

    for (i, j), prob in matrix.items():
        top_scores.append((i, j, prob))
        if i > j:
            win_a += prob
        elif i == j:
            draw += prob
        else:
            win_b += prob

    top_scores.sort(key=lambda x: x[2], reverse=True)
    top5 = [{"score": f"{i}-{j}", "probability": round(prob * 100, 2)}
            for i, j, prob in top_scores[:5]]

    return {
        "probabilities": {
            "win_a": round(win_a * 100, 1),
            "draw": round(draw * 100, 1),
            "win_b": round(win_b * 100, 1),
        },
        "top_scores": top5,
        "expected_goals": {"team_a": round(lam_a, 3), "team_b": round(lam_b, 3)},
        "rho": round(rho, 4),
    }


def fit_rho(historical_matches=None, teams_data=None, min_matches=30):
    """
    网格搜索最优 rho 参数。

    参数:
        historical_matches: 历史比赛列表（可选，默认从文件加载）
        teams_data: 球队数据字典（可选，默认从文件加载）
        min_matches: 最少比赛数量，不足时返回默认值

    返回: {"rho": float, "max_ll": float, "n_matches": int}
    """
    _load_data()
    matches = historical_matches or _historical.get("matches", [])
    teams = teams_data or _teams

    if len(matches) < min_matches:
        return {
            "rho": DEFAULT_RHO,
            "max_ll": 0.0,
            "n_matches": len(matches),
            "note": f"历史比赛不足({len(matches)}<{min_matches})，使用默认rho={DEFAULT_RHO}"
        }

    # 网格搜索
    rho_candidates = np.arange(-0.20, 0.05, 0.01)
    best_rho = DEFAULT_RHO
    best_ll = -np.inf

    for rho in rho_candidates:
        ll = 0.0
        for m in matches:
            ta = m.get("team_a", "")
            tb = m.get("team_b", "")
            if ta not in teams or tb not in teams:
                continue

            # 用球队xg/xga估算lambda
            xg_a = teams[ta].get("xg", 1.3)
            xga_a = teams[ta].get("xga", 1.3)
            xg_b = teams[tb].get("xg", 1.3)
            xga_b = teams[tb].get("xga", 1.3)

            # 简化lambda估算（与app.py中的elo方法一致，但使用xg加权）
            lam_a = max(0.15, xg_a * (1.3 / max(xga_b, 0.5)))
            lam_b = max(0.15, xg_b * (1.3 / max(xga_a, 0.5)))

            score_a = m.get("score_a", 0)
            score_b = m.get("score_b", 0)

            if score_a > 5 or score_b > 5:
                # 高比分修正不可靠，跳过
                continue

            matrix = dixon_coles_matrix(rho, lam_a, lam_b, max_goals=7)
            p = matrix.get((score_a, score_b), 1e-10)
            if p > 0:
                ll += np.log(p)

        if ll > best_ll:
            best_ll = ll
            best_rho = rho

    return {
        "rho": round(float(best_rho), 4),
        "max_ll": round(float(best_ll), 2),
        "n_matches": len(matches),
    }


def predict_dc(team_a, team_b, rho=None):
    """
    Dixon-Coles 模型预测（完整版）。

    参数:
        team_a: 球队A
        team_b: 球队B
        rho: 修正参数（默认自动拟合或使用 -0.13）

    返回: 与 predict_match_poisson 兼容的格式
    """
    _load_data()

    if team_a not in _teams or team_b not in _teams:
        raise ValueError(f"球队不存在: {team_a if team_a not in _teams else team_b}")

    ta = _teams[team_a]
    tb = _teams[team_b]

    # 计算lambda（与app.py predict_match_poisson_cached相同逻辑）
    from app import elo_expected_goals
    elo_a = ta["elo"]
    elo_b = tb["elo"]
    xg_a = ta["xg"]
    xga_a = ta["xga"]
    xg_b = tb["xg"]
    xga_b = tb["xga"]

    base_la, base_lb = elo_expected_goals(elo_a, elo_b, 0)  # 中性场地

    attack_a = xg_a / max(1.3, xga_b)
    attack_b = xg_b / max(1.3, xga_a)
    lam_a = base_la * (0.7 + 0.3 * attack_a)
    lam_b = base_lb * (0.7 + 0.3 * attack_b)

    # 确定rho
    if rho is None:
        rho_result = fit_rho()
        rho = rho_result["rho"]

    dc_result = dixon_coles_probabilities(rho, lam_a, lam_b)

    # 同时获取标准Poisson结果用于对比
    from xg_model import xg_to_probabilities as pure_poisson_probs
    poisson_result = pure_poisson_probs(lam_a, lam_b)

    return {
        "team_a": team_a,
        "team_b": team_b,
        "method": f"Dixon-Coles (1997) 修正, ρ={rho:.4f}",
        "rho": rho,
        "expected_goals": dc_result["expected_goals"],
        "probabilities": dc_result["probabilities"],
        "top_scores": dc_result["top_scores"],
        "poisson_comparison": {
            "dc": dc_result["probabilities"],
            "pure_poisson": poisson_result["probabilities"],
            "diff": {
                "win_a": round(dc_result["probabilities"]["win_a"] - poisson_result["probabilities"]["win_a"], 1),
                "draw": round(dc_result["probabilities"]["draw"] - poisson_result["probabilities"]["draw"], 1),
                "win_b": round(dc_result["probabilities"]["win_b"] - poisson_result["probabilities"]["win_b"], 1),
            }
        },
        "elo_a": elo_a,
        "elo_b": elo_b,
    }


if __name__ == "__main__":
    # 快速测试
    result = predict_dc("阿根廷", "法国")
    print(f"Dixon-Coles预测: 阿根廷 vs 法国")
    print(f"  ρ = {result['rho']}")
    print(f"  概率: A胜{result['probabilities']['win_a']}% 平{result['probabilities']['draw']}% B胜{result['probabilities']['win_b']}%")
    print(f"  vs Poisson: {result['poisson_comparison']}")

    rho_fit = fit_rho()
    print(f"  最优ρ: {rho_fit}")
