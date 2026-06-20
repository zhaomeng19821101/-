// ============ 国旗映射 ============
const FLAG_MAP = {
  '阿根廷': 'ar', '法国': 'fr', '西班牙': 'es', '英格兰': 'gb-eng', 
  '巴西': 'br', '葡萄牙': 'pt', '荷兰': 'nl', '德国': 'de',
  '克罗地亚': 'hr', '乌拉圭': 'uy', '哥伦比亚': 'co', '墨西哥': 'mx',
  '美国': 'us', '摩洛哥': 'ma', '日本': 'jp', '塞内加尔': 'sn',
  '瑞士': 'ch', '比利时': 'be', '厄瓜多尔': 'ec', '韩国': 'kr',
  '阿尔及利亚': 'dz', '加拿大': 'ca', '奥地利': 'at', '埃及': 'eg',
  '科特迪瓦': 'ci', '伊朗': 'ir', '沙特阿拉伯': 'sa', '新西兰': 'nz',
  '南非': 'za', '巴拿马': 'pa', '澳大利亚': 'au', '突尼斯': 'tn',
  '加纳': 'gh', '伊拉克': 'iq', '乌兹别克斯坦': 'uz', '捷克': 'cz',
  '波黑': 'ba', '卡塔尔': 'qa', '海地': 'ht', '苏格兰': 'gb-sct',
  '巴拉圭': 'py', '土耳其': 'tr', '库拉索': 'cw', '瑞典': 'se',
  '佛得角': 'cv', '挪威': 'no', '约旦': 'jo', '民主刚果': 'cd',
};

function getFlagUrl(teamName) {
  const code = FLAG_MAP[teamName];
  if (!code) return '';
  return `https://flagcdn.com/48x36/${code}.png`;
}

function flagImg(teamName, size) {
  size = size || 20;
  const url = getFlagUrl(teamName);
  if (!url) return '';
  return `<img src="${url}" alt="${teamName}" style="width:${size}px;height:${size*0.75}px;border-radius:2px;vertical-align:middle;margin-right:4px;" onerror="this.style.display='none'">`;
}

// ─── Dark Mode ───
function initTheme(){const s=localStorage.getItem('wc2026-theme');if(s==='dark')document.documentElement.setAttribute('data-theme','dark');}
function toggleTheme(){const c=document.documentElement.getAttribute('data-theme');const n=c==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n==='light'?'':'dark');localStorage.setItem('wc2026-theme',n);updateThemeButton();}
function updateThemeButton(){const b=document.getElementById('themeToggle');if(!b)return;const d=document.documentElement.getAttribute('data-theme')==='dark';b.textContent=d?'\u2600\uFE0F':'\uD83C\uDF19';b.title=d?'切换亮色':'切换暗色';}
// ─── 全局状态 ────────────────────────
let allTeams = [];
let simData = null;

// ─── 汉堡菜单 ──────────────────────
function toggleNav() {
  document.querySelector('.hamburger').classList.toggle('active');
  document.querySelector('.nav-links').classList.toggle('open');
}
// Mobile dropdown toggle
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-dropdown-toggle').forEach(btn => {
    btn.addEventListener('click', e => {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        btn.closest('.nav-dropdown').classList.toggle('open');
      }
    });
  });
});

// ─── SPA Router ──────────
let currentPage = 'hero';
function navigateTo(pageId) {
  if (!pageId || !document.getElementById(pageId)) return;
  document.querySelectorAll('.spa-page').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) { target.classList.add('active'); currentPage = pageId; }
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('nav-active'));
  const activeLink = document.querySelector(`.nav-links a[href="#${pageId}"]`);
  if (activeLink) activeLink.classList.add('nav-active');
  document.querySelector('.nav-links')?.classList.remove('open');
  document.querySelector('.hamburger')?.classList.remove('active');
  const container = document.getElementById('spa-container');
  if (container) container.scrollTop = 0;
  window.location.hash = pageId;
}
document.addEventListener('click', function(e) {
  const link = e.target.closest('a[href^="#"]');
  if (link) { e.preventDefault(); navigateTo(link.getAttribute('href').substring(1)); }
});
window.addEventListener('hashchange', () => navigateTo(location.hash.substring(1) || 'hero'));

// ─── 初始化 ───────────────────
async function init() {
  try {
    initTheme();
    const resp = await fetch('/api/teams');
    const data = await resp.json();
    allTeams = data.teams;

    // 加载模拟数据
    loadSimulation();
    // 加载新闻快讯
    loadNewsTicker();
    // 加载小组赛
    loadGroups();
    // 渲染不变内容
    renderTeamSelects();
    renderTeamGrid();
    setTimeout(populateExtraSelects, 100);
    loadBracket();
    loadModelInfo();
    loadBacktest();
    loadPushQueue();
    loadLeaderboard();
    loadArena();
    updateThemeButton();
    // 填充推演小组选择框
    populateScenarioGroups();
  } catch(e) {
    console.error('Init failed:', e);
  }
}

// ─── 模拟数据 ──────────────────────
async function loadSimulation() {
  try {
    const resp = await fetch('/api/simulate?n=10000');
    simData = await resp.json();
    renderHeroTop3();
    renderProbTable();
  } catch(e) {
    document.getElementById('heroTop3').innerHTML = '<p style="color:var(--red);">模拟数据加载失败，请刷新页面重试</p>';
  }
}

// ─── Hero Top3 ────────────────────
function renderHeroTop3() {
  if (!simData) return;
  const top3 = simData.teams.slice(0,3);
  const ranks = ['rank-1','rank-2','rank-3'];
  const labels = ['冠军','亚军','季军'];

  let html = '';
  top3.forEach((t,i) => {
    html += `
    <div class="champion-card ${ranks[i]} fade-in" style="animation-delay:${i*0.15}s">
      <span class="rank-badge">${labels[i]}</span>
      <div class="team-name">${flagImg(t.name)}${t.name}</div>
      <div class="prob">${t.champion_prob}%</div>
      <div class="prob-label">夺冠概率</div>
      <div class="elo">Elo ${t.elo} | FIFA #${t.fifa_rank}</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${Math.min(t.champion_prob*6,100)}%"></div></div>
      <div style="display:flex;justify-content:space-between;margin-top:.4rem;font-size:.72rem;color:var(--text-dim);">
        <span>决赛 ${t.final_prob}%</span>
        <span>四强 ${t.semi_prob}%</span>
      </div>
    </div>`;
  });
  document.getElementById('heroTop3').innerHTML = html;
}

// ─── 夺冠概率表 ────────────────────
function renderProbTable() {
  if (!simData) return;
  let html = '<table class="prob-table"><tbody>';
  simData.teams.forEach((t,i) => {
    const cls = i<3?'top3':(i<10?'top10':'');
    html += `
    <tr class="${cls}">
      <td class="rank-col">#${i+1}</td>
      <td class="name-col">${flagImg(t.name)}${t.name}</td>
      <td class="elo-col">Elo ${t.elo}</td>
      <td class="conf-col">${t.confederation}</td>
      <td class="prob-col">${t.champion_prob}%</td>
      <td class="bar-col"><div class="progress-bar"><div class="progress-fill" style="width:${Math.min(t.champion_prob*6,100)}%;${i<3?'background:linear-gradient(90deg,var(--gold),var(--gold-dark));':''}"></div></div></td>
      <td class="final-col">决赛 ${t.final_prob}%</td>
      <td class="semi-col">四强 ${t.semi_prob}%</td>
    </tr>`;
  });
  html += '</tbody></table>';
  document.getElementById('probTable').innerHTML = html;
}

// ─── 球队选择框 ────────────────────
function renderTeamSelects() {
  const sorted = [...allTeams].sort((a,b) => a.name.localeCompare(b.name));
  let opts = sorted.map(t => `<option value="${t.name}">${t.name} (Elo ${t.elo})</option>`).join('');
  document.getElementById('teamASelect').innerHTML = '<option value="">选择球队A</option>' + opts;
  document.getElementById('teamBSelect').innerHTML = '<option value="">选择球队B</option>' + opts;
}

// ─── 额外面板的球队选择框 ──────────
function populateExtraSelects() {
  const sorted = [...allTeams].sort((a,b) => a.name.localeCompare(b.name));
  const opts = sorted.map(t => `<option value="${t.name}">${t.name} (Elo ${t.elo})</option>`).join('');
  const defOpt = '<option value="">选择球队</option>';
  ['betTeamA','betTeamB','pathTeamSelect','briefTeamA','briefTeamB'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = (id.includes('A')||id==='pathTeamSelect') ? (defOpt + opts) : opts;
  });
}

// ─── H2H 预测 ──────────────────────
async function predictMatch() {
  const teamA = document.getElementById('teamASelect').value;
  const teamB = document.getElementById('teamBSelect').value;
  const resultDiv = document.getElementById('h2hResult');

  if (!teamA || !teamB) { resultDiv.innerHTML = '<p style="color:var(--red);">请选择两支球队</p>'; resultDiv.style.display='block'; return; }
  if (teamA === teamB) { resultDiv.innerHTML = '<p style="color:var(--red);">请选择不同的球队</p>'; resultDiv.style.display='block'; return; }

  try {
    const resp = await fetch(`/api/predict/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    const pred = await resp.json();

    const p = pred.probabilities;

    function circleSVG(percent, color) {
      const r = 42, circ = 2*Math.PI*r;
      const offset = circ * (1 - percent/100);
      return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="6"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 50 50)" stroke-linecap="round"/></svg>`;
    }

    let html = `
    <div class="fade-in">
      <div class="prob-circles">
        <div class="prob-circle-container">
          <div class="prob-circle-label">${flagImg(teamA)}${teamA} 胜</div>
          <div class="prob-circle">${circleSVG(p.win_a,'var(--green)')}<div class="prob-circle-inner"><span class="prob-value prob-win">${p.win_a}%</span></div></div>
        </div>
        <div class="prob-circle-container">
          <div class="prob-circle-label">平局</div>
          <div class="prob-circle">${circleSVG(p.draw,'var(--text-dim)')}<div class="prob-circle-inner"><span class="prob-value prob-draw">${p.draw}%</span></div></div>
        </div>
        <div class="prob-circle-container">
          <div class="prob-circle-label">${flagImg(teamB)}${teamB} 胜</div>
          <div class="prob-circle">${circleSVG(p.win_b,'var(--red)')}<div class="prob-circle-inner"><span class="prob-value prob-lose">${p.win_b}%</span></div></div>
        </div>
      </div>

      <div style="text-align:center;margin-bottom:1rem;">
        <span style="color:var(--text-dim);">预期进球：</span>
        <strong>${teamA}</strong> <span style="color:var(--gold);">${pred.expected_goals.team_a}</span>
        &nbsp;—&nbsp;
        <strong>${teamB}</strong> <span style="color:var(--gold);">${pred.expected_goals.team_b}</span>
      </div>

      <h4 style="text-align:center;color:var(--text-dim);margin-bottom:.8rem;">Top 5 最可能比分</h4>
      <div class="top-scores">`;

    pred.top_scores.forEach(s => {
      html += `<div class="score-card"><div class="sc">${s.score}</div><div class="sp">${s.probability}%</div></div>`;
    });

    html += `</div>
      <div class="factors-box">
        <h3>关键因素分析</h3>
        <div class="factor-row">
          <span class="fr-label">Elo 对比</span>
          <span>${pred.factors.elo_comparison.team_a.name} <strong style="color:var(--gold)">${pred.factors.elo_comparison.team_a.elo}</strong> vs <strong style="color:var(--blue)">${pred.factors.elo_comparison.team_b.elo}</strong> ${pred.factors.elo_comparison.team_b.name} <span style="color:${pred.factors.elo_comparison.diff>0?'var(--green)':'var(--red)'};">(${pred.factors.elo_comparison.diff>0?'+':''}${pred.factors.elo_comparison.diff})</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">进攻效率</span>
          <span>${pred.factors.attack_strength.team_a.score} vs ${pred.factors.attack_strength.team_b.score} <span style="color:var(--green);">→ ${pred.factors.attack_strength.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">防守强度</span>
          <span>${pred.factors.defense_strength.team_a.score} vs ${pred.factors.defense_strength.team_b.score} <span style="color:var(--green);">→ ${pred.factors.defense_strength.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">近期状态</span>
          <span>${teamA}: ${pred.factors.recent_form.team_a.join(' ')} | ${teamB}: ${pred.factors.recent_form.team_b.join(' ')} <span style="color:var(--green);">→ ${pred.factors.recent_form.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">交锋历史</span>
          <span style="color:var(--text-dim);">${pred.factors.h2h}</span>
        </div>
      </div>
    </div>`;

    resultDiv.innerHTML = html;
    resultDiv.style.display = 'block';

    // 同时加载盘口数据
    loadOddsCompare(teamA, teamB);
  } catch(e) {
    resultDiv.innerHTML = `<p style="color:var(--red);">预测失败: ${e.message}</p>`;
    resultDiv.style.display = 'block';
  }
}

// ─── 盘口对比 ──────────────────────
async function loadOddsCompare(teamA, teamB) {
  try {
    const resp = await fetch(`/api/odds/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    const odds = await resp.json();
    const resultDiv = document.getElementById('h2hResult');

    let oddsHtml = `<div class="odds-compare fade-in"><h4>市场赔率 vs 模型预测</h4>`;

    if (odds.asian_handicap) {
      const ah = odds.asian_handicap;
      oddsHtml += `
      <div class="odds-row">
        <span class="or-label">亚洲盘口</span>
        <span style="color:var(--gold);font-weight:700;">${ah.handicap} (主${ah.odds_home} / 客${ah.odds_away})</span>
      </div>`;
    }

    // 1X2 odds
    oddsHtml += '<div style="margin-top:.6rem;font-size:.8rem;color:var(--text-dim);">1X2 赔率 (市场 vs 模型隐含)</div>';
    const mktA = odds.odds[teamA] || 0;
    const mktDraw = odds.odds["Draw"] || 0;
    const mktB = odds.odds[teamB] || 0;
    const impA = odds.implied_probabilities[teamA] || 0;
    const impDraw = odds.implied_probabilities["Draw"] || 0;
    const impB = odds.implied_probabilities[teamB] || 0;
    const outcomes = [
      {label:teamA+' 胜', mkt:mktA, model:impA},
      {label:'平局', mkt:mktDraw, model:impDraw},
      {label:teamB+' 胜', mkt:mktB, model:impB}
    ];
    outcomes.forEach(o => {
      const diffVal = o.mkt > 0 ? (o.model - (1/o.mkt*100)) : null;
      const diffStr = diffVal !== null ? (diffVal>0?`+${diffVal.toFixed(1)}%`: `${diffVal.toFixed(1)}%`) : '—';
      const diffCls = diffVal !== null ? (diffVal>3?'dev-market':(diffVal<-3?'dev-model':'')) : '';
      oddsHtml += `
      <div class="odds-row">
        <span class="or-label">${o.label}</span>
        <span class="or-market">${o.mkt}</span>
        <span class="or-model">${o.model.toFixed(1)}%</span>
        <span class="or-diff ${diffCls}">${diffStr}</span>
      </div>`;
    });

    if (odds.deviation && odds.deviation.interpretation) {
      oddsHtml += `
      <div class="odds-row" style="border-bottom:none;margin-top:.5rem;">
        <span class="or-label" style="color:var(--text-dim);">偏差分析</span>
        <span style="font-size:.82rem;${odds.deviation.interpretation.includes('低估')?'color:var(--green)':(odds.deviation.interpretation.includes('高估')?'color:var(--red)':'color:var(--text-dim)')};">${odds.deviation.interpretation}</span>
      </div>`;
    }

    oddsHtml += `<div class="odds-row" style="border-bottom:none;">
      <span style="font-size:.7rem;color:var(--text-dim);">数据来源: ${odds.source||'—'}</span>
      <span style="font-size:.7rem;color:var(--text-dim);">${odds.timestamp||''}</span>
    </div></div>`;

    resultDiv.innerHTML += oddsHtml;
  } catch(e) {
    console.log('盘口数据加载失败:', e);
  }
}

// ─── 球队卡片 ───────────────────────
function renderTeamGrid() {
  let html = '';
  const sorted = [...allTeams].sort((a,b) => b.elo - a.elo);
  sorted.forEach(t => {
    const formHTML = t.form.map(r => `<span class="form-${r}">${r}</span>`).join('');
    html += `
    <div class="team-card" style="cursor:pointer;" onclick="showTeamDetail('${t.name}')">
      <div class="tc-header">
        <span class="tc-name">${flagImg(t.name)}${t.name}</span>
        <span class="tc-elo">Elo ${t.elo}</span>
      </div>
      <div class="tc-meta">
        <span>FIFA #${t.fifa_rank}</span>
        <span>${t.confederation}</span>
        <span>${t.squad_value}亿€</span>
        <span>小组 ${t.group}</span>
      </div>
      <div class="tc-form">${formHTML}</div>
      <div class="tc-players"><strong>核心球员：</strong>${t.players.slice(0,4).join('、')}</div>
    </div>`;
  });
  document.getElementById('teamGrid').innerHTML = html;
}

async function showTeamDetail(teamName) {
  const team = allTeams.find(t => t.name === teamName);
  if (!team) return;

  document.getElementById('teamModal').style.display = 'flex';
  document.getElementById('teamModalContent').innerHTML = '<p style="color:var(--text-dim);">加载中...</p>';

  let newsHtml = '';
  try {
    const r = await fetch('/api/news');
    const news = await r.json();
    const teamNews = (news.items || news).filter(n =>
      (n.teams || []).includes(teamName) || (n.title || '').includes(teamName) || (n.summary || '').includes(teamName)
    ).slice(0, 5);
    if (teamNews.length > 0) {
      newsHtml = '<div class="tm-section"><h4>相关新闻/传闻</h4>';
      teamNews.forEach(n => {
        newsHtml += `<div class="tm-news-item"><strong>${n.title || ''}</strong><br><span style="color:var(--text-dim);font-size:.78rem;">${n.summary || n.content || ''}</span><br><span class="tm-news-date">${n.date || ''} | ${n.source || ''}</span></div>`;
      });
      newsHtml += '</div>';
    }
  } catch(e) { newsHtml = ''; }

  const html = `
    <h3>${team.name} (${team.confederation})</h3>
    <div style="display:flex;gap:1.5rem;flex-wrap:wrap;margin-bottom:1rem;">
      <div><strong>Elo:</strong> ${team.elo}</div>
      <div><strong>FIFA排名:</strong> #${team.fifa_rank}</div>
      <div><strong>小组:</strong> ${team.group}组</div>
      <div><strong>阵容价值:</strong> ${team.squad_value || '-'}亿€</div>
    </div>
    <div class="tm-section">
      <h4>核心球员</h4>
      <p style="font-size:.82rem;">${(team.players || []).slice(0,6).join('、')}</p>
    </div>
    <div class="tm-section">
      <h4>近期战绩</h4>
      <div style="display:flex;gap:4px;">${(team.form || []).map(r => `<span class="form-${r}" style="width:28px;height:28px;line-height:28px;">${r}</span>`).join('')}</div>
    </div>
    ${newsHtml}
    ${newsHtml ? '' : '<p style="color:var(--text-dim);font-size:.82rem;">暂无相关新闻</p>'}
  `;
  document.getElementById('teamModalContent').innerHTML = html;
}

function closeTeamModal(event) {
  if (event && event.target !== document.getElementById('teamModal')) return;
  document.getElementById('teamModal').style.display = 'none';
}

// ─── Bracket ──────────────────────
async function loadBracket() {
  try {
    const resp = await fetch('/api/bracket');
    const bracket = await resp.json();
    let html = '<div class="bracket-rounds">';

    const rounds = ['R32','R16','QF','SF','FINAL','THIRD'];
    const labels = {
      R32:'Round of 32',
      R16:'Round of 16',
      QF:'Quarter-Finals',
      SF:'Semi-Finals',
      FINAL:'Final',
      THIRD:'3rd Place'
    };

    rounds.forEach(r => {
      const data = bracket.rounds[r];
      html += `<div class="bracket-col"><h4>${data.name}</h4>`;
      data.slots.forEach(s => {
        html += `<div class="bracket-slot">${s.source}</div>`;
      });
      html += '</div>';
    });

    html += '</div>';
    document.getElementById('bracketContainer').innerHTML = html;
  } catch(e) {
    document.getElementById('bracketContainer').innerHTML = '<p style="color:var(--red);">加载失败</p>';
  }
}

// ─── 模型信息 ─────────────────────
async function loadModelInfo() {
  try {
    const resp = await fetch('/api/model_info');
    const info = await resp.json();
    const m = info.metrics;
    const html = `
    <div class="info-card"><div class="ic-value">${m.test_accuracy}</div><div class="ic-label">测试准确率</div></div>
    <div class="info-card"><div class="ic-value">${m.ranked_probability_score}</div><div class="ic-label">RPS评分</div></div>
    <div class="info-card"><div class="ic-value">${m.home_win_accuracy}</div><div class="ic-label">主胜准确率</div></div>
    <div class="info-card"><div class="ic-value">${m.away_win_accuracy}</div><div class="ic-label">客胜准确率</div></div>
    <div class="info-card"><div class="ic-value">${m.brier_score}</div><div class="ic-label">Brier Score</div></div>
    <div class="info-card"><div class="ic-value">10,000</div><div class="ic-label">Monte Carlo 模拟</div></div>
    <div class="info-card"><div class="ic-value">48</div><div class="ic-label">参赛球队</div></div>
    <div class="info-card"><div class="ic-value">104</div><div class="ic-label">总比赛场次</div></div>`;
    document.getElementById('modelInfo').innerHTML = html;
  } catch(e) {
    document.getElementById('modelInfo').innerHTML = '<p style="color:var(--red);">加载失败</p>';
  }
}

// ─── 小组赛积分计算 ─────────────
let groupMatchResults = null;

async function loadGroupMatchResults() {
  try {
    const r = await fetch('/api/live_scores');
    const data = await r.json();
    groupMatchResults = (data.matches || []).filter(m => m.group);
  } catch(e) {
    groupMatchResults = [];
  }
}

function computeGroupStandings(groupName, teams) {
  const teamNames = teams.map(t => t.name);
  const records = {};
  teamNames.forEach(n => {
    records[n] = { mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  });

  if (!groupMatchResults || groupMatchResults.length === 0) {
    return teamNames.map(n => ({ team: n, ...records[n] }));
  }

  const groupMatches = groupMatchResults.filter(m => m.group === groupName);
  groupMatches.forEach(m => {
    const a = m.team_a, b = m.team_b;
    if (!records[a] || !records[b]) return;
    const sa = parseInt(m.score_a), sb = parseInt(m.score_b);
    if (isNaN(sa) || isNaN(sb)) return;
    records[a].mp++; records[b].mp++;
    records[a].gf += sa; records[a].ga += sb;
    records[b].gf += sb; records[b].ga += sa;
    if (sa > sb) { records[a].w++; records[b].l++; records[a].pts += 3; }
    else if (sa < sb) { records[b].w++; records[a].l++; records[b].pts += 3; }
    else { records[a].d++; records[b].d++; records[a].pts += 1; records[b].pts += 1; }
  });

  return teamNames
    .map(n => ({ team: n, ...records[n] }))
    .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
}

// ─── 小组赛 ────────────────────────
let groupsData = null;

async function loadGroups() {
  try {
    const resp = await fetch('/api/groups');
    groupsData = await resp.json();
    renderGroupTabs();
    renderGroup('A');
  } catch(e) {
    document.getElementById('groupContent').innerHTML = '<p style="color:var(--red);">小组数据加载失败</p>';
  }
}

function renderGroupTabs() {
  const groups = Object.keys(groupsData.groups).sort();
  const tabsHtml = groups.map(g =>
    `<button class="group-tab${g==='A'?' active':''}" data-group="${g}" onclick="switchGroup('${g}')">${g}组</button>`
  ).join('');
  document.getElementById('groupTabs').innerHTML = tabsHtml;
}

function switchGroup(groupName) {
  document.querySelectorAll('.group-tab').forEach(t => t.classList.remove('active'));
  const target = document.querySelector(`.group-tab[data-group="${groupName}"]`);
  if (target) target.classList.add('active');
  renderGroup(groupName);
}

function renderGroup(groupName) {
  if (!groupsData || !groupsData.groups) return;
  const teamNames = groupsData.groups[groupName];
  if (!teamNames) return;

  const teams = teamNames.map(name => allTeams.find(t => t.name === name)).filter(Boolean);
  teams.sort((a, b) => b.elo - a.elo);

  let html = '<div class="group-teams">';
  teams.forEach((t, i) => {
    const formHTML = (t.form || []).map(r => `<span class="form-${r}">${r}</span>`).join('');
    html += `
    <div class="team-card" style="position:relative;">
      ${i === 0 ? '<span style="position:absolute;top:8px;right:12px;font-size:.7rem;font-weight:700;color:var(--gold);">种子队</span>' : ''}
      <div class="tc-header">
        <span class="tc-name">${flagImg(t.name)}${t.name}</span>
        <span class="tc-elo">Elo ${t.elo}</span>
      </div>
      <div class="tc-meta">
        <span>FIFA #${t.fifa_rank}</span>
        <span>${t.confederation}</span>
        <span>${t.squad_value || '—'}亿€</span>
      </div>
      <div class="tc-form">${formHTML}</div>
      <div class="tc-players"><strong>核心球员：</strong>${(t.players || []).slice(0, 4).join('、')}</div>
    </div>`;
  });
  html += '</div>';

  // Standings table
  const standings = computeGroupStandings(groupName, teams);
  if (standings && standings.length > 0) {
    html += '<div class="group-standings-section"><h4>积分榜</h4>';
    html += '<div class="table-scroll"><table class="group-standings"><thead><tr>';
    html += '<th>#</th><th>球队</th><th>场</th><th>胜</th><th>平</th><th>负</th><th>进</th><th>失</th><th>净胜</th><th>积分</th>';
    html += '</tr></thead><tbody>';
    standings.forEach((s, idx) => {
      const gd = s.gf - s.ga;
      const gdCls = gd > 0 ? 'positive' : (gd < 0 ? 'negative' : '');
      html += `<tr>
        <td class="gs-rank">${idx + 1}</td>
        <td>${flagImg(s.team)}${s.team}</td>
        <td>${s.mp}</td><td>${s.w}</td><td>${s.d}</td><td>${s.l}</td>
        <td>${s.gf}</td><td>${s.ga}</td>
        <td class="gs-gd ${gdCls}">${gd > 0 ? '+' + gd : gd}</td>
        <td class="gs-pts">${s.pts}</td>
      </tr>`;
    });
    html += '</tbody></table></div></div>';
  }

  const avgElo = Math.round(teams.reduce((s, t) => s + t.elo, 0) / teams.length);
  html += `<div style="margin-top:1rem;padding:.8rem 1rem;background:var(--bg);border:1px solid var(--card-border);border-radius:10px;font-size:.82rem;color:var(--text-dim);">
    ${groupName}组 平均Elo: <strong style="color:var(--gold);">${avgElo}</strong> &nbsp;|&nbsp; 球队: ${teams.map(t => t.name).join(' / ')}
  </div>`;

  document.getElementById('groupContent').innerHTML = html;
}

// ─── 新闻快讯 ─────────────────────
async function loadNewsTicker() {
  try {
    const resp = await fetch('/api/news_summary');
    const data = await resp.json();
    const inner = document.getElementById('newsTickerInner');
    if (!data.summaries || data.summaries.length === 0) {
      inner.innerHTML = '<span style="color:var(--text-dim);">暂无快讯</span>';
      return;
    }

    // 渲染两遍实现无缝循环
    const items = data.summaries.slice(0, 35);
    const renderItem = (s) => {
      const sevCls = s.severity === 'critical' ? 'critical' : (s.severity === 'high' ? 'high' : (s.severity === 'positive' ? 'positive' : 'medium'));
      const sevLabel = {'critical':'紧急','high':'重要','medium':'一般','positive':'利好'}[s.severity]||s.severity;
      const safeSummary = (s.summary||'').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      return `<div class="news-item" title="${safeSummary}"><span class="ni-sev ${sevCls}">${sevLabel}</span><span class="ni-team">${s.team||''}</span><span class="ni-title">${s.title}</span><span class="ni-source">${s.source||''}</span></div>`;
    };

    let html = items.map(renderItem).join('');
    html += html; // 双份用于无限滚动
    inner.innerHTML = html;
  } catch(e) {
    document.getElementById('newsTickerInner').innerHTML = '<span style="color:var(--red);">快讯加载失败</span>';
  }
}

// ─── 回测面板 ─────────────────────
async function loadBacktest() {
  try {
    const resp = await fetch('/api/backtest');
    const bt = await resp.json();

    const s = bt.summary;
    let html = '<div class="backtest-grid">';

    html += `<div class="backtest-card"><div class="bt-value bv-blue">${bt.metadata.total_matches_tested}</div><div class="bt-label">测试场次</div></div>`;
    html += `<div class="backtest-card"><div class="bt-value ${s.accuracy>=60?'bv-green':(s.accuracy>=50?'bv-gold':'bv-red')}">${s.accuracy}%</div><div class="bt-label">整体准确率</div></div>`;
    html += `<div class="backtest-card"><div class="bt-value bv-gold">${s.brier_score}</div><div class="bt-label">Brier Score</div></div>`;
    html += `<div class="backtest-card"><div class="bt-value bv-blue">${s.log_loss}</div><div class="bt-label">Log Loss</div></div>`;

    // 胜/平/负准确率
    if (s.win_accuracy !== undefined) {
      html += `<div class="backtest-card"><div class="bt-value bv-green">${s.win_accuracy}%</div><div class="bt-label">胜场准确率</div></div>`;
    }
    if (s.draw_accuracy !== undefined) {
      html += `<div class="backtest-card"><div class="bt-value bv-gold">${s.draw_accuracy}%</div><div class="bt-label">平局准确率</div></div>`;
    }
    if (s.loss_accuracy !== undefined) {
      html += `<div class="backtest-card"><div class="bt-value bv-red">${s.loss_accuracy}%</div><div class="bt-label">负场准确率</div></div>`;
    }

    html += '</div>';

    // 按赛事分类
    if (bt.by_tournament && Object.keys(bt.by_tournament).length > 0) {
      html += '<h4 style="color:var(--text-dim);margin-top:1.5rem;margin-bottom:.6rem;">按赛事分类</h4>';
      html += '<div class="table-scroll"><table class="backtest-stage-table"><thead><tr><th>赛事</th><th>场次</th><th>准确率</th><th>Brier</th></tr></thead><tbody>';
      for (const [tn, td] of Object.entries(bt.by_tournament)) {
        const accCls = td.accuracy>=60?'acc-high':(td.accuracy>=50?'acc-mid':'acc-low');
        html += `<tr><td>${tn}</td><td>${td.total}</td><td class="${accCls}">${td.accuracy}%</td><td>${td.brier_score}</td></tr>`;
      }
      html += '</tbody></table></div>';
    }

    // 按阶段分类
    if (bt.by_stage && Object.keys(bt.by_stage).length > 0) {
      html += '<h4 style="color:var(--text-dim);margin-top:1.5rem;margin-bottom:.6rem;">按阶段分类</h4>';
      html += '<div class="table-scroll"><table class="backtest-stage-table"><thead><tr><th>阶段</th><th>场次</th><th>准确率</th><th>Brier</th></tr></thead><tbody>';
      const stageOrder = ['Group','R16','QF','SF','Third','Final'];
      stageOrder.forEach(stage => {
        const td = bt.by_stage[stage];
        if (td) {
          const accCls = td.accuracy>=60?'acc-high':(td.accuracy>=50?'acc-mid':'acc-low');
          html += `<tr><td>${stage}</td><td>${td.total}</td><td class="${accCls}">${td.accuracy}%</td><td>${td.brier_score}</td></tr>`;
        }
      });
      html += '</tbody></table></div>';
    }

    document.getElementById('backtestResult').innerHTML = html;
  } catch(e) {
    document.getElementById('backtestResult').innerHTML = `<p style="color:var(--red);">回测数据加载失败: ${e.message}</p>`;
  }
}

// ─── 实时比分面板 ──────────────────
let liveScoresRefreshTimer = null;

async function fetchLiveScores() {
  try {
    const r = await fetch('/api/live_scores');
    const data = await r.json();
    renderLivePanel(data);
    if (liveScoresRefreshTimer) clearTimeout(liveScoresRefreshTimer);
    liveScoresRefreshTimer = setTimeout(fetchLiveScores, 300000); // 5min
    // 更新刷新标签
    updateRefreshBadge();
  } catch(e) {
    document.getElementById('liveMatches').innerHTML = '<div class="no-matches">无法获取实时数据</div>';
  }
}

function renderLivePanel(data) {
  const container = document.getElementById('liveMatches');
  const dateEl = document.getElementById('liveDate');
  const pulseDot = document.getElementById('livePulseDot');

  if (!data || !data.matches || data.matches.length === 0) {
    container.innerHTML = '<div class="no-matches">今日无比赛</div>';
    dateEl.textContent = data.date || '';
    pulseDot.style.display = 'none';
    return;
  }

  dateEl.textContent = data.date || '';
  let hasLive = false;

  // Split matches into ongoing/finished and upcoming
  const liveMatches = data.matches.filter(m => m.status === 'live' || m.status === 'finished');
  const upcomingMatches = data.matches.filter(m => m.status !== 'live' && m.status !== 'finished');
  if (liveMatches.length > 0) hasLive = true;

  const renderMatchCard = (m) => {
    const isLive = m.status === 'live';
    const isFinished = m.status === 'finished';
    const cardCls = isLive ? 'live' : (isFinished ? 'finished' : '');
    const statusCls = isLive ? 'live' : (isFinished ? 'finished' : 'upcoming');
    const statusLabel = isLive ? `● ${m.minute || 'LIVE'}` : (isFinished ? m.minute || 'FT' : m.status || '即将');
    const scoreA = m.score_a !== undefined && m.score_a !== null ? m.score_a : '-';
    const scoreB = m.score_b !== undefined && m.score_b !== null ? m.score_b : '-';

    let eventsHtml = '';
    if (m.events && m.events.length > 0) {
      eventsHtml = m.events.map(e => {
        let cls = '';
        if (e.type === 'goal') cls = 'ev-goal';
        else if (e.type === 'red_card') cls = 'ev-red';
        return `<span class="${cls}">${e.minute}' ${e.team} ${e.player || e.type}</span>`;
      }).join(' &middot; ');
    }

    return `
      <div class="match-card ${cardCls}">
        <span class="mc-status ${statusCls}">${statusLabel}</span>
        <div class="mc-date">${m.date || ''}</div>
        <div class="mc-teams">
          <div class="mc-team"><div class="mc-name">${flagImg(m.team_a)}${m.team_a}</div></div>
          <div class="mc-score">${scoreA} - ${scoreB}</div>
          <div class="mc-team"><div class="mc-name">${flagImg(m.team_b)}${m.team_b}</div></div>
        </div>
        ${eventsHtml ? `<div class="mc-events">${eventsHtml}</div>` : ''}
        ${m.group ? `<div class="mc-group">${m.group}组</div>` : ''}
      </div>`;
  };

  let html = '';
  if (liveMatches.length > 0) {
    html += `<div class="live-section-title live-ongoing"><span class="pulse-dot-inline"></span>进行中 / 已完赛</div>`;
    html += liveMatches.map(renderMatchCard).join('');
  }
  if (upcomingMatches.length > 0) {
    html += `<div class="live-section-title">即将开赛</div>`;
    html += upcomingMatches.map(renderMatchCard).join('');
  }

  container.innerHTML = html;
  pulseDot.style.display = hasLive ? 'inline-block' : 'none';
}

// ─── 数据刷新标签 ──────────────────
async function updateRefreshBadge() {
  try {
    const r = await fetch('/api/data_status');
    const data = await r.json();
    let lastTime = '';
    let hasFresh = false;
    if (data.sources && data.sources.scores && data.sources.scores.last_refresh) {
      lastTime = data.sources.scores.last_refresh;
      hasFresh = true;
    }
    const textEl = document.getElementById('refreshText');
    const dotEl = document.querySelector('#refreshBadge .rb-dot');
    if (hasFresh) {
      const d = new Date(lastTime);
      textEl.textContent = `数据更新于 ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
      dotEl.style.background = 'var(--green)';
    } else {
      textEl.textContent = '等待数据连接...';
      dotEl.style.background = 'var(--text-dim)';
    }
  } catch(e) {
    document.getElementById('refreshText').textContent = '数据服务未就绪';
  }
}

// ─── 模型融合预测 ──────────────────
let useFusion = false;

function onFusionToggle() {
  useFusion = document.getElementById('fusionToggle').checked;
  predictMatch();
}

async function loadFusedPrediction(teamA, teamB) {
  try {
    const resp = await fetch(`/api/fused_predict/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    const data = await resp.json();
    return data;
  } catch(e) {
    console.error('融合预测失败:', e);
    return null;
  }
}

function renderDecomposition(decomp) {
  if (!decomp || !Array.isArray(decomp) || decomp.length === 0) return '';
  const items = decomp;
  let html = '<div class="decomp-section"><h4 style="font-size:.9rem;color:var(--text-dim);margin-bottom:.6rem;">各因子贡献分解</h4>';

  items.forEach(item => {
    const name = item.model || item.name || '';
    const adjStr = item.team_a_adjustment || '0%';
    // Handle non-pure-number strings like "xG调整 -0.100"
    let adjNum = parseFloat(adjStr.replace('%','').replace('+',''));
    if (isNaN(adjNum)) {
      const m = adjStr.match(/([+-]?\d+\.?\d*)/);
      adjNum = m ? parseFloat(m[1]) : 0;
    }
    const cls = adjNum > 0 ? 'di-positive' : (adjNum < 0 ? 'di-negative' : 'di-neutral');
    const barW = Math.min(Math.abs(adjNum) * 2, 100);
    const valStr = adjNum >= 0 ? `+${adjNum}%` : `${adjNum}%`;

    html += `
    <div class="decomp-item">
      <span class="di-name">${name}</span>
      <span class="di-bar"><span class="di-fill ${cls}" style="width:${barW}%"></span></span>
      <span class="di-value" style="color:${adjNum>0?'var(--green)':(adjNum<0?'var(--red)':'var(--text-dim)')};">${valStr}</span>
      <span class="di-desc">${item.description || ''}</span>
    </div>`;
  });

  html += '</div>';
  return html;
}

// ─── 球员状态面板 ──────────────────
async function loadPlayerStatus() {
  try {
    const resp = await fetch('/api/availability_matrix');
    const data = await resp.json();
    renderPlayerStatus(data);
  } catch(e) {
    document.getElementById('playerStatusGrid').innerHTML = '<p style="color:var(--red);">球员状态加载失败</p>';
  }
}

function renderPlayerStatus(data) {
  const grid = document.getElementById('playerStatusGrid');
  const teams = data.matrix || data.teams || data;
  if (!teams || Object.keys(teams).length === 0) {
    grid.innerHTML = '<p style="color:var(--text-dim);">暂无球员数据</p>';
    return;
  }

  // Filter teams with injuries or show all top teams
  const entries = Object.entries(teams);
  // Sort: injured first, then by risk level
  entries.sort((a, b) => {
    const ra = a[1].penalty || 0;
    const rb = b[1].penalty || 0;
    return rb - ra;
  });

  // Show all 48 teams
  const display = entries.slice(0, 48);

  let html = '';
  display.forEach(([teamName, info]) => {
    const penalty = info.penalty || 0;
    const injuredCount = info.injured_count || 0;
    const isInjured = injuredCount > 0;
    const cardCls = isInjured ? 'injured' : '';

    let statusCls = 'healthy';
    let statusLabel = '全员健康';
    if (penalty >= 10) { statusCls = 'critical'; statusLabel = '严重减员'; }
    else if (penalty >= 4) { statusCls = 'warning'; statusLabel = '有伤病影响'; }

    html += `<div class="player-card-mini ${cardCls}">
      <div class="pcm-team">${flagImg(teamName)}${teamName}</div>`;

    if (info.players && info.players.length > 0) {
      html += '<div class="pcm-players">';
      info.players.forEach(p => {
        const avail = p.status !== 'injured';
        const cls = !avail ? 'out' : (p.status === 'doubtful' ? 'doubtful' : '');
        html += `<span class="pcm-player ${cls}">${p.name}</span>`;
      });
      html += '</div>';
    }

    if (penalty > 0) {
      html += `<div class="pcm-status ${statusCls}">${statusLabel}（-${penalty.toFixed(0)}% 战力）</div>`;
    } else {
      html += `<div class="pcm-status healthy">${statusLabel}</div>`;
    }

    html += '</div>';
  });

  grid.innerHTML = html;
}

// ─── 实时概率更新 ──────────────────
async function loadLiveProbabilities(matches) {
  if (!matches || matches.length === 0) return;

  for (const m of matches) {
    if (m.status !== 'live' && m.status !== 'upcoming') continue;
    const matchId = m.match_id;
    if (!matchId) continue;

    try {
      const resp = await fetch(`/api/live_predict/${encodeURIComponent(matchId)}`);
      const data = await resp.json();

      // Find the match card and add probability label
      const cards = document.querySelectorAll('.match-card');
      cards.forEach(card => {
        const nameSpans = card.querySelectorAll('.mc-name');
        if (nameSpans.length >= 2) {
          const aName = nameSpans[0].textContent.trim();
          const bName = nameSpans[1].textContent.trim();
          if (data.teams && (data.teams.team_a === aName || data.teams.team_b === aName)) {
            // Remove existing prob label if any
            const existing = card.querySelector('.live-prob-label');
            if (existing) existing.remove();

            const probLabel = document.createElement('div');
            probLabel.className = 'live-prob-label';

            let probText = '';
            if (data.probabilities) {
              const p = data.probabilities;
              probText = `胜 ${p.win_a}% / 平 ${p.draw}% / 负 ${p.win_b}%`;
            } else if (data.prior) {
              probText = '赛前预测加载中...';
            }
            probLabel.innerHTML = `<span class="lpl-val">${probText}</span>`;
            card.appendChild(probLabel);
          }
        }
      });
    } catch(e) {
      // silent fail for individual match probability
    }
  }
}

// ─── 增强 predictMatch ─────────────
const origPredictMatch = predictMatch;
predictMatch = async function() {
  const teamA = document.getElementById('teamASelect').value;
  const teamB = document.getElementById('teamBSelect').value;
  const resultDiv = document.getElementById('h2hResult');

  if (!teamA || !teamB) { resultDiv.innerHTML = '<p style="color:var(--red);">请选择两支球队</p>'; resultDiv.style.display='block'; return; }
  if (teamA === teamB) { resultDiv.innerHTML = '<p style="color:var(--red);">请选择不同的球队</p>'; resultDiv.style.display='block'; return; }

  try {
    let pred;
    let isFusion = false;

    if (useFusion) {
      const fResp = await fetch(`/api/fused_predict_simple/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
      pred = await fResp.json();
      isFusion = true;
    } else {
      const resp = await fetch(`/api/predict/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
      pred = await resp.json();
    }

    const p = pred.probabilities;

    function circleSVG(percent, color) {
      const r = 42, circ = 2*Math.PI*r;
      const offset = circ * (1 - percent/100);
      return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="6"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 50 50)" stroke-linecap="round"/></svg>`;
    }

    let html = `
    <div class="fade-in">
      <div style="text-align:center;margin-bottom:.5rem;font-size:.82rem;color:var(--gold);">
        ${isFusion ? '融合模型 · 6因子校准' : '原始 Poisson 模型'}
      </div>
      <div class="prob-circles">
        <div class="prob-circle-container">
          <div class="prob-circle-label">${flagImg(teamA)}${teamA} 胜</div>
          <div class="prob-circle">${circleSVG(p.win_a,'var(--green)')}<div class="prob-circle-inner"><span class="prob-value prob-win">${p.win_a}%</span></div></div>
        </div>
        <div class="prob-circle-container">
          <div class="prob-circle-label">平局</div>
          <div class="prob-circle">${circleSVG(p.draw,'var(--text-dim)')}<div class="prob-circle-inner"><span class="prob-value prob-draw">${p.draw}%</span></div></div>
        </div>
        <div class="prob-circle-container">
          <div class="prob-circle-label">${flagImg(teamB)}${teamB} 胜</div>
          <div class="prob-circle">${circleSVG(p.win_b,'var(--red)')}<div class="prob-circle-inner"><span class="prob-value prob-lose">${p.win_b}%</span></div></div>
        </div>
      </div>`;

    // ═══ HT/FT 半全场预测占位（异步加载）═══
    html += `
      <div id="htftMatrix" style="text-align:center;margin:1rem 0;">
        <span style="color:var(--text-dim);font-size:.85rem;">加载半全场预测...</span>
      </div>`;

    // Expected goals
    if (pred.expected_goals) {
      html += `
      <div style="text-align:center;margin-bottom:1rem;">
        <span style="color:var(--text-dim);">预期进球：</span>
        <strong>${teamA}</strong> <span style="color:var(--gold);">${pred.expected_goals.team_a}</span>
        &nbsp;—&nbsp;
        <strong>${teamB}</strong> <span style="color:var(--gold);">${pred.expected_goals.team_b}</span>
      </div>`;
    }

    // Top scores (only for non-fusion or if available)
    if (pred.top_scores) {
      html += `<h4 style="text-align:center;color:var(--text-dim);margin-bottom:.8rem;">Top 5 最可能比分</h4>
      <div class="top-scores">`;
      pred.top_scores.forEach(s => {
        html += `<div class="score-card"><div class="sc">${s.score}</div><div class="sp">${s.probability}%</div></div>`;
      });
      html += `</div>`;
    }

    // Decomposition for fusion model
    if (isFusion && pred.decomposition) {
      html += renderDecomposition(pred.decomposition);
    }

    // Comparison section
    if (isFusion && pred.comparison) {
      const cmp = pred.comparison;
      const ch = cmp.change || {};
      html += `
      <div class="odds-compare fade-in" style="margin-top:1rem;">
        <h4>原始 vs 融合对比</h4>
        <div class="odds-row">
          <span class="or-label">${teamA} 胜</span>
          <span class="or-model">原始 ${cmp.original_win_a}%</span>
          <span class="or-market">融合 ${cmp.fused_win_a}%</span>
          <span class="or-diff ${(ch.win_a||0)>=0?'dev-market':'dev-model'}">${(ch.win_a||0)>=0?'+':''}${(ch.win_a||0).toFixed(1)}%</span>
        </div>
        <div class="odds-row">
          <span class="or-label">平局</span>
          <span class="or-model">原始 ${cmp.original_draw}%</span>
          <span class="or-market">融合 ${cmp.fused_draw}%</span>
          <span class="or-diff ${(ch.draw||0)>=0?'dev-market':'dev-model'}">${(ch.draw||0)>=0?'+':''}${(ch.draw||0).toFixed(1)}%</span>
        </div>
        <div class="odds-row" style="border-bottom:none;">
          <span class="or-label">${teamB} 胜</span>
          <span class="or-model">原始 ${cmp.original_win_b}%</span>
          <span class="or-market">融合 ${cmp.fused_win_b}%</span>
          <span class="or-diff ${(ch.win_b||0)>=0?'dev-market':'dev-model'}">${(ch.win_b||0)>=0?'+':''}${(ch.win_b||0).toFixed(1)}%</span>
        </div>
      </div>`;
    }

    // Factors box (for original model)
    if (!isFusion && pred.factors) {
      html += `
      <div class="factors-box">
        <h3>关键因素分析</h3>
        <div class="factor-row">
          <span class="fr-label">Elo 对比</span>
          <span>${pred.factors.elo_comparison.team_a.name} <strong style="color:var(--gold)">${pred.factors.elo_comparison.team_a.elo}</strong> vs <strong style="color:var(--blue)">${pred.factors.elo_comparison.team_b.elo}</strong> ${pred.factors.elo_comparison.team_b.name} <span style="color:${pred.factors.elo_comparison.diff>0?'var(--green)':'var(--red)'};">(${pred.factors.elo_comparison.diff>0?'+':''}${pred.factors.elo_comparison.diff})</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">进攻效率</span>
          <span>${pred.factors.attack_strength.team_a.score} vs ${pred.factors.attack_strength.team_b.score} <span style="color:var(--green);">→ ${pred.factors.attack_strength.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">防守强度</span>
          <span>${pred.factors.defense_strength.team_a.score} vs ${pred.factors.defense_strength.team_b.score} <span style="color:var(--green);">→ ${pred.factors.defense_strength.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">近期状态</span>
          <span>${teamA}: ${pred.factors.recent_form.team_a.join(' ')} | ${teamB}: ${pred.factors.recent_form.team_b.join(' ')} <span style="color:var(--green);">→ ${pred.factors.recent_form.edge}</span></span>
        </div>
        <div class="factor-row">
          <span class="fr-label">交锋历史</span>
          <span style="color:var(--text-dim);">${pred.factors.h2h}</span>
        </div>
      </div>`;
    }

    // ═══ 投注建议组合占位 ═══
    html += `<div id="bettingComboSection" style="margin-top:1rem;">
      <span style="color:var(--text-dim);font-size:.85rem;">加载投注建议...</span>
    </div>`;

    // ═══ 冷门预警占位 ═══
    html += `<div id="upsetAlertSection" style="margin-top:1rem;">
      <span style="color:var(--text-dim);font-size:.85rem;">加载冷门预警...</span>
    </div>`;

    html += '</div>';
    resultDiv.innerHTML = html;
    resultDiv.style.display = 'block';
    loadOddsCompare(teamA, teamB);
    // 异步加载新功能
    loadHTFTMatrix(teamA, teamB);
    loadBettingCombo(teamA, teamB);
    loadUpsetAlert(teamA, teamB);
  } catch(e) {
    resultDiv.innerHTML = `<p style="color:var(--red);">预测失败: ${e.message}</p>`;
    resultDiv.style.display = 'block';
  }
};

// ─── 功能1: 半全场胜平负矩阵 (HT/FT) ─────────────
async function loadHTFTMatrix(teamA, teamB) {
  try {
    const resp = await fetch(`/api/htft_predict/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    if (!resp.ok) return;
    const data = await resp.json();
    const container = document.getElementById('htftMatrix');
    if (!container) return;

    const combos = data.combinations || [];
    // 构建 3x3 矩阵
    const htOrder = ['H', 'D', 'A'];
    const ftOrder = ['H', 'D', 'A'];
    const htLabels = {'H':'主胜','D':'平局','A':'客胜'};
    const ftLabels = {'H':teamA+'胜','D':'平局','A':teamB+'胜'};

    // 建立查询表
    const probMap = {};
    combos.forEach(c => { probMap[c.ht_result + c.ft_result] = c; });

    const maxProb = Math.max(...combos.map(c => c.probability), 1);

    let matrixHtml = `
    <div class="htft-matrix fade-in">
      <h4>半全场胜平负预测</h4>
      <div style="font-size:.75rem;color:var(--text-dim);margin-bottom:.5rem;">
        半场λ: ${data.half_time.expected_goals.team_a} / ${data.half_time.expected_goals.team_b}
        &nbsp;|&nbsp;
        半场: ${data.half_time.probabilities.win_a}% / ${data.half_time.probabilities.draw}% / ${data.half_time.probabilities.win_b}%
      </div>
      <table class="htft-table">
        <thead><tr>
          <th>半场↓\n全场→</th>
          <th>${ftLabels.H}</th>
          <th>${ftLabels.D}</th>
          <th>${ftLabels.A}</th>
        </tr></thead>
        <tbody>`;

    htOrder.forEach(ht => {
      matrixHtml += `<tr><td class="htft-ht-label">${htLabels[ht]}</td>`;
      ftOrder.forEach(ft => {
        const key = ht + ft;
        const entry = probMap[key];
        const prob = entry ? entry.probability : 0;
        const intensity = maxProb > 0 ? (prob / maxProb) : 0;
        const r = Math.round(255 - intensity * 180);
        const g = Math.round(255 - intensity * (ft === 'H' ? 180 : (ft === 'A' ? 100 : 140)));
        const b = Math.round(255 - intensity * (ft === 'A' ? 180 : 100));
        const bgColor = prob > 0 ? `rgba(${r},${g},${b},0.6)` : 'rgba(0,0,0,0.03)';
        const isRecommended = entry && entry.recommendation;
        const borderStyle = isRecommended ? '2px solid var(--gold)' : '1px solid var(--card-border)';
        const recLabel = isRecommended === '强烈建议' ? ' ★★' : (isRecommended === '建议' ? ' ★' : '');
        matrixHtml += `<td class="htft-cell" style="background:${bgColor};border:${borderStyle};">
          <div class="htft-cell-prob">${prob.toFixed(1)}%${recLabel}</div>
          <div class="htft-cell-label">${entry ? entry.display_name : '—'}</div>
        </td>`;
      });
      matrixHtml += `</tr>`;
    });

    matrixHtml += `</tbody></table>
      <div class="htft-legend">
        <span>★ 建议 (>15%)</span>
        <span>★★ 强烈建议 (>25%)</span>
      </div>
    </div>`;

    container.innerHTML = matrixHtml;
  } catch(e) {
    const container = document.getElementById('htftMatrix');
    if (container) container.innerHTML = '';
  }
}


// ─── 功能2: 投注建议组合 (Betting Combo) ─────────────
async function loadBettingCombo(teamA, teamB) {
  try {
    const resp = await fetch(`/api/betting_combo/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    if (!resp.ok) return;
    const data = await resp.json();
    const container = document.getElementById('bettingComboSection');
    if (!container) return;

    const combos = data.combinations || [];
    const confColors = {'高':'var(--green)','中高':'var(--teal)','中':'var(--gold)','中低':'var(--blue)','低':'var(--text-dim)'};
    const typeColors = {'独胆推荐':'var(--green)','平局防守':'var(--blue)','进球数':'var(--gold)','双保险':'var(--teal)','高赔冷门':'var(--red)','波胆':'var(--purple)','半全场':'var(--blue)'};

    let html = `<div class="betting-combo fade-in">
      <h4>投注建议组合</h4>`;

    combos.forEach(c => {
      const badgeColor = typeColors[c.type] || 'var(--text-dim)';
      const confColor = confColors[c.confidence] || 'var(--text-dim)';
      const kellyPct = (c.kelly * 100).toFixed(1);
      html += `
      <div class="bc-row">
        <div class="bc-left">
          <span class="bc-badge" style="background:${badgeColor};">${c.type}</span>
        </div>
        <div class="bc-center">
          <span class="bc-pick">${c.pick}</span>
          <span class="bc-odds">@${c.odds}</span>
          <span class="bc-model">模型 ${c.model_prob}%</span>
        </div>
        <div class="bc-right">
          <span class="bc-kelly" style="color:${c.kelly > 0.05 ? 'var(--green)' : 'var(--text-dim)'};">凯利 ${kellyPct}%</span>
          <span class="bc-conf" style="color:${confColor};">${c.confidence}</span>
        </div>
      </div>
      <div class="bc-reason">${c.reason}</div>`;
    });

    const riskColor = data.risk_level === '高' ? 'var(--red)' : (data.risk_level === '中等' ? 'var(--gold)' : 'var(--green)');
    html += `
      <div class="bc-footer">
        <span>风险等级：<strong style="color:${riskColor};">${data.risk_level}</strong></span>
        <span style="color:var(--text-dim);font-size:.78rem;">${data.bankroll_suggestion}</span>
      </div>
    </div>`;

    container.innerHTML = html;
  } catch(e) {
    const container = document.getElementById('bettingComboSection');
    if (container) container.innerHTML = '';
  }
}


// ─── 功能3: 冷门预警分析 (Upset Alert) ─────────────
async function loadUpsetAlert(teamA, teamB) {
  try {
    const resp = await fetch(`/api/upset_alert/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    if (!resp.ok) return;
    const data = await resp.json();
    const container = document.getElementById('upsetAlertSection');
    if (!container) return;

    const alerts = data.alerts || [];
    const levelColors = {'danger':'var(--red)','warning':'var(--gold)','info':'var(--blue)','success':'var(--green)'};
    const levelBgs = {'danger':'var(--red-light)','warning':'var(--gold-light)','info':'var(--blue-light)','success':'var(--green-light)'};

    let html = `<div class="upset-alert fade-in">
      <h4>⚠️ 冷门预警分析</h4>`;

    if (alerts.length === 0) {
      html += `<div style="text-align:center;color:var(--text-dim);padding:.8rem;">暂无预警信号</div>`;
    } else {
      alerts.forEach(a => {
        const borderColor = levelColors[a.level] || 'var(--text-dim)';
        const bgColor = levelBgs[a.level] || 'rgba(0,0,0,0.02)';
        html += `
        <div class="ua-item" style="border-left:3px solid ${borderColor};background:${bgColor};">
          <div class="ua-header">
            <span class="ua-icon">${a.icon}</span>
            <span class="ua-title">${a.title}</span>
          </div>
          <div class="ua-detail">${a.detail}</div>
          <div class="ua-impact" style="color:${borderColor};">${a.impact}</div>
        </div>`;
      });
    }

    // 调整后的概率条
    const ap = data.adjusted_probs || {};
    if (ap.win_a !== undefined) {
      const total = ap.win_a + ap.draw + ap.win_b;
      html += `
      <div class="ua-probs">
        <h4 style="font-size:.82rem;margin-bottom:.4rem;">调整后概率</h4>
        <div class="ua-prob-bar">
          <div class="ua-prob-seg" style="flex:${ap.win_a/total};background:var(--green);">
            ${ap.win_a > 8 ? `${teamA} ${ap.win_a}%` : ''}
          </div>
          <div class="ua-prob-seg" style="flex:${ap.draw/total};background:var(--text-dim);">
            ${ap.draw > 8 ? `${ap.draw}%` : ''}
          </div>
          <div class="ua-prob-seg" style="flex:${ap.win_b/total};background:var(--red);">
            ${ap.win_b > 8 ? `${teamB} ${ap.win_b}%` : ''}
          </div>
        </div>
      </div>`;
    }

    // 冷门概率和推荐
    const upsetPct = (data.upset_probability * 100).toFixed(1);
    const upsetColor = data.upset_probability > 0.25 ? 'var(--red)' : (data.upset_probability > 0.15 ? 'var(--gold)' : 'var(--green)');
    html += `
      <div class="ua-upset-metric">
        <span style="color:var(--text-dim);">冷门概率</span>
        <span class="ua-upset-value" style="color:${upsetColor};">${upsetPct}%</span>
      </div>
      <div class="ua-recommendation" style="background:${upsetColor}11;border:1px solid ${upsetColor}44;">
        💡 ${data.recommendation}
      </div>
    </div>`;

    container.innerHTML = html;
  } catch(e) {
    const container = document.getElementById('upsetAlertSection');
    if (container) container.innerHTML = '';
  }
}


// ─── 模块A: 投注追踪 ──────────────────
let betData = null;

async function loadBettingStats() {
  try {
    const r = await fetch('/api/betting/stats');
    betData = await r.json();
    const s = betData;
    document.getElementById('betStats').innerHTML = `
      <div class="bet-card"><div class="bc-header"><span class="bc-title">当前资金</span></div><div class="bc-val" style="color:var(--gold);">${s.current_bank.toLocaleString()}</div><div class="bc-sub">峰值: ${s.peak_bank.toLocaleString()}</div></div>
      <div class="bet-card"><div class="bc-header"><span class="bc-title">总投注</span></div><div class="bc-val">${s.total_bets}</div><div class="bc-sub">胜场: ${s.wins}</div></div>
      <div class="bet-card"><div class="bc-header"><span class="bc-title">胜率</span></div><div class="bc-val" style="color:${s.win_rate>=50?'var(--green)':'var(--red)'}">${s.win_rate}%</div><div class="bc-sub">ROI: ${s.roi>=0?'+':''}${s.roi}%</div></div>
      <div class="bet-card"><div class="bc-header"><span class="bc-title">最大回撤</span></div><div class="bc-val" style="color:var(--red);">${s.max_drawdown}%</div><div class="bc-sub">夏普比率: ${s.sharpe_ratio}</div></div>
    `;
  } catch(e) {
    document.getElementById('betStats').innerHTML = '<p style="color:var(--red);">统计加载失败</p>';
  }
}

async function loadBetRecommendation() {
  const teamA = document.getElementById('betTeamA').value;
  const teamB = document.getElementById('betTeamB').value;
  if (!teamA || !teamB) return;
  try {
    const r = await fetch(`/api/betting/recommend/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    const rec = await r.json();
    let html = '';
    if (rec.recommendation) {
      html += `<div class="bet-recommendation"><div class="br-row"><strong>建议:</strong> <span style="color:var(--gold);">${rec.recommendation}</span></div>`;
      if (rec.kelly_fraction !== undefined) html += `<div class="br-row"><span>凯利比例</span><span>${rec.kelly_fraction}%</span></div>`;
      if (rec.stake_suggestion !== undefined) html += `<div class="br-row"><span>建议投注额</span><span style="color:var(--gold);">${rec.stake_suggestion}</span></div>`;
      if (rec.ev !== undefined) html += `<div class="br-row"><span>期望值</span><span style="color:${rec.ev>0?'var(--green)':'var(--red)'};">${rec.ev>0?'+':''}${rec.ev.toFixed(1)}%</span></div>`;
      html += '</div>';
    }
    document.getElementById('betRecommend').innerHTML = html;
  } catch(e) {
    document.getElementById('betRecommend').innerHTML = '<p style="color:var(--red);">推荐加载失败</p>';
  }
}

async function placeBet() {
  const teamA = document.getElementById('betTeamA').value;
  const teamB = document.getElementById('betTeamB').value;
  const betType = document.getElementById('betType').value;
  const stake = parseInt(document.getElementById('betStake').value) || 0;
  const pick = document.getElementById('betPick').value;

  if (!teamA || !teamB || !stake || stake <= 0) {
    document.getElementById('betResult').innerHTML = '<p style="color:var(--red);">请完整填写投注信息</p>';
    return;
  }

  try {
    const r = await fetch('/api/betting/place', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({team_a:teamA, team_b:teamB, bet_type:betType, stake:stake, odds:2.5, pick:pick})
    });
    const result = await r.json();
    if (result.error) {
      document.getElementById('betResult').innerHTML = `<p style="color:var(--red);">${result.error}</p>`;
    } else {
      document.getElementById('betResult').innerHTML = `<div class="bet-verdict" style="color:var(--green);">投注成功! 当前余额: ${result.remaining_bank.toLocaleString()}</div>`;
      loadBettingStats();
    }
  } catch(e) {
    document.getElementById('betResult').innerHTML = `<p style="color:var(--red);">${e.message}</p>`;
  }
}

// ─── 模块B: 淘汰赛路径 ──────────────────
async function loadTeamPath() {
  const team = document.getElementById('pathTeamSelect').value;
  if (!team) { document.getElementById('pathResult').innerHTML=''; return; }
  try {
    const r = await fetch(`/api/path/${encodeURIComponent(team)}`);
    const data = await r.json();
    let html = '';

    if (data.paths) {
      html += '<h4 style="color:var(--text-dim);margin-bottom:.6rem;">可能晋级路径</h4>';
      const rounds = ['R32','R16','QF','SF','FINAL'];
      const allPaths = data.paths.paths || data.paths;
      if (Array.isArray(allPaths) && allPaths.length > 0) {
        const path = allPaths[0];
        html += '<div class="path-container">';
        rounds.forEach(r => {
          const slot = path[r] || '—';
          html += `<div class="path-step"><div class="ps-round">${r}</div><div class="ps-slot">${slot}</div></div>`;
        });
        html += '</div>';
      }
    }

    if (data.champion_path_prob) {
      const cp = data.champion_path_prob;
      html += '<h4 style="color:var(--text-dim);margin-top:1rem;margin-bottom:.6rem;">Monte Carlo 夺冠各轮概率</h4>';
      html += '<table class="honors-table"><thead><tr><th>轮次</th><th>晋级概率</th></tr></thead><tbody>';
      const roundProbs = cp.round_probs || cp;
      const roundOrder = ['R32','R16','QF','SF','FINAL'];
      roundOrder.forEach(r => {
        if (roundProbs[r] !== undefined) {
          html += `<tr><td>${r}</td><td class="ho-val">${typeof roundProbs[r]==='number'?roundProbs[r].toFixed(1)+'%':roundProbs[r]}</td></tr>`;
        }
      });
      html += '</tbody></table>';
    }

    document.getElementById('pathResult').innerHTML = html;
  } catch(e) {
    document.getElementById('pathResult').innerHTML = `<p style="color:var(--red);">路径加载失败: ${e.message}</p>`;
  }
}

async function loadPathDifficulty() {
  try {
    const r = await fetch('/api/path_difficulty');
    const data = await r.json();
    const ranking = data.ranking || data;
    let html = '<table class="honors-table"><thead><tr><th>排名</th><th>球队</th><th>路径难度</th></tr></thead><tbody>';
    (Array.isArray(ranking) ? ranking.slice(0, 20) : []).forEach((item, i) => {
      html += `<tr><td class="ho-rank">#${i+1}</td><td class="ho-name">${item.team||item.name||''}</td><td class="ho-val">${item.difficulty||item.avg_elo||''}</td></tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('pathDifficulty').innerHTML = html;
  } catch(e) {
    document.getElementById('pathDifficulty').innerHTML = '<p style="color:var(--red);">排行加载失败</p>';
  }
}

// ─── 模块C: 个人荣誉 ──────────────────
async function loadHonors() {
  try {
    const [bootR, assistR, ballR] = await Promise.all([
      fetch('/api/golden_boot'),
      fetch('/api/most_assists'),
      fetch('/api/golden_ball')
    ]);
    const boot = await bootR.json();
    const assist = await assistR.json();
    const ball = await ballR.json();
    renderHonorTable('goldenBootList', boot, '进球');
    renderHonorTable('mostAssistsList', assist, '助攻');
    renderHonorTable('goldenBallList', ball, '综合');
  } catch(e) {
    ['goldenBootList','mostAssistsList','goldenBallList'].forEach(id => {
      document.getElementById(id).innerHTML = '<p style="color:var(--red);">加载失败</p>';
    });
  }
}

function renderHonorTable(elemId, data, label) {
  const el = document.getElementById(elemId);
  const players = data.players || data.rankings || data;
  if (!Array.isArray(players) || players.length === 0) {
    el.innerHTML = '<p style="color:var(--text-dim);">暂无数据</p>';
    return;
  }
  let html = '<table class="honors-table"><thead><tr><th class="ho-rank">#</th><th>球员</th><th>球队</th><th style="text-align:right;">预测值</th></tr></thead><tbody>';
  players.slice(0, 10).forEach((p, i) => {
    const cls = i === 0 ? 'top1' : '';
    const val = p.expected_value || p.score || p.expected_goals || p.probability || '';
    const valStr = typeof val === 'number' ? val.toFixed(1) : val;
    html += `<tr class="${cls}"><td class="ho-rank">${i+1}</td><td class="ho-name">${p.name}</td><td class="ho-team">${p.team||''}</td><td class="ho-val">${valStr}</td></tr>`;
  });
  html += '</tbody></table>';
  el.innerHTML = html;
}

// ─── 模块D: 赛前简报 ──────────────────
async function loadBriefing() {
  const teamA = document.getElementById('briefTeamA').value;
  const teamB = document.getElementById('briefTeamB').value;
  if (!teamA || !teamB) {
    document.getElementById('briefingContent').innerHTML = '<p style="color:var(--text-dim);">请选择两支球队</p>';
    return;
  }
  document.getElementById('briefingContent').innerHTML = '<p style="color:var(--text-dim);">生成中...</p>';
  try {
    const r = await fetch(`/api/briefing/${encodeURIComponent(teamA)}/${encodeURIComponent(teamB)}`);
    const data = await r.json();
    const text = data.briefing || data.content || data.text || JSON.stringify(data);
    document.getElementById('briefingContent').innerHTML = `<div class="briefing-box">${text}</div>`;
  } catch(e) {
    document.getElementById('briefingContent').innerHTML = `<p style="color:var(--red);">简报生成失败: ${e.message}</p>`;
  }
}

// ─── 数据导出 ─────────────────────────
async function doExport(format) {
  try {
    const r = await fetch(`/api/export/${format}`);
    const data = await r.json();
    if (data.file_path) {
      alert(`文件已导出到:\n${data.file_path}`);
    } else if (data.message) {
      alert(data.message);
    } else {
      alert('导出成功');
    }
  } catch(e) {
    alert(`导出失败: ${e.message}`);
  }
}

// ─── 伤停与纪律处罚 ────────────────
async function loadInjurySuspension() {
  try {
    const resp = await fetch('/api/injury_suspension');
    const data = await resp.json();
    renderInjurySuspension(data);
  } catch(e) {
    document.getElementById('injurySuspensionBody').innerHTML =
      '<tr><td colspan="4" style="color:var(--red);text-align:center;">伤停数据加载失败</td></tr>';
  }
}

function renderInjurySuspension(data) {
  const tbody = document.getElementById('injurySuspensionBody');
  const summary = document.getElementById('isSummary');
  const items = data.items || [];

  if (items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="color:var(--text-dim);text-align:center;padding:2rem;">暂无伤停数据</td></tr>';
    summary.textContent = '';
    return;
  }

  // 按球队排序
  items.sort((a, b) => a.team.localeCompare(b.team, 'zh'));

  // 状态映射：type → 状态标签
  const statusMap = {
    '伤病': { label: '伤停', cls: 'is-status-injury' },
    '红牌停赛': { label: '停赛', cls: 'is-status-suspend' },
    '黄牌累积': { label: '停赛', cls: 'is-status-suspend' },
    '疑似伤病': { label: '疑似', cls: 'is-status-doubtful' },
    '回归': { label: '回归', cls: 'is-status-return' }
  };

  let html = '';
  items.forEach(item => {
    const st = statusMap[item.type] || { label: item.type || '未知', cls: 'is-status-other' };
    // 预计复出时间：从 detail 或 match_missed 中提取
    const returnInfo = item.detail || item.match_missed || '-';

    html += `<tr>
      <td class="is-team">${item.team}</td>
      <td class="is-player">${item.player}</td>
      <td><span class="is-status-tag ${st.cls}">${st.label}</span></td>
      <td class="is-detail" title="${returnInfo}">${returnInfo}</td>
    </tr>`;
  });

  tbody.innerHTML = html;
  summary.textContent = `共 ${data.total} 条记录 | 影响 ${data.teams_affected} 支球队 | 更新: ${data.last_updated || '-'}`;
}

// ─── 启动 ─────────────────────────
// SPA init: navigate to hash or hero
navigateTo(location.hash.substring(1) || 'hero');
init();
fetchLiveScores();
// 每5分钟静默刷新今日赛程
setInterval(fetchLiveScores, 300000);
updateRefreshBadge();
loadPlayerStatus();
loadInjurySuspension();
loadGroupMatchResults();
loadBettingStats();
loadHonors();
loadPathDifficulty();

// 初始化语言 (从 localStorage 恢复)
(function(){
  const saved = localStorage.getItem('wc2026_lang') || 'zh';
  applyLanguage(saved);
})();

// ─── 赛前推送 ────────────────────────
async function loadPushQueue() {
  try {
    const resp = await fetch('/api/push/queue');
    const data = await resp.json();
    let html = '';
    const pushes = data.pushes || [];
    if (pushes.length === 0) {
      html = '<p style="color:var(--text-dim);text-align:center;">暂无待推送比赛</p>';
    } else {
      pushes.forEach(p => {
        const maxProb = Math.max(p.prob_win_a || 0, p.prob_draw || 0, p.prob_win_b || 0);
        const favStr = maxProb === (p.prob_win_a || 0) ? `${p.team_a} ${p.prob_win_a}%`
                     : maxProb === (p.prob_win_b || 0) ? `${p.team_b} ${p.prob_win_b}%`
                     : `平局 ${p.prob_draw}%`;
        html += `<div class="push-row">
          <span class="pr-time">${p.time || '?'}</span>
          <span class="pr-teams">${p.team_a} vs ${p.team_b}</span>
          <span class="pr-group">${p.group || ''}</span>
          <span class="pr-probs">
            <span class="pr-high">${flagImg(p.team_a)}${p.team_a} ${p.prob_win_a || 0}%</span>
            <span class="pr-mid">平 ${p.prob_draw || 0}%</span>
            <span class="pr-low">${flagImg(p.team_b)}${p.team_b} ${p.prob_win_b || 0}%</span>
          </span>
          <span style="color:var(--gold);font-size:.75rem;">${favStr}</span>
          <span class="pr-actions">
            <button class="push-btn" onclick="viewPushAlert('${p.match_id}')">推送</button>
            <button class="push-btn copy" onclick="copyPushAlert('${p.match_id}')">复制</button>
          </span>
        </div>`;
      });
    }
    html += `<div style="margin-top:1rem;text-align:right;">
      <button class="push-btn" style="font-size:.78rem;padding:.4rem 1.2rem;" onclick="generateAllPushes()">生成全部推送</button>
    </div>`;
    document.getElementById('pushContent').innerHTML = html;
  } catch(e) {
    document.getElementById('pushContent').innerHTML = '<p style="color:var(--red);">推送数据加载失败</p>';
  }
}

async function viewPushAlert(matchId) {
  try {
    const resp = await fetch(`/api/push/alert/${matchId}`);
    const html = await resp.text();
    const w = window.open('', `push_${matchId}`, 'width=480,height=700');
    w.document.write(html);
    w.document.close();
  } catch(e) {
    console.error(e);
  }
}

async function copyPushAlert(matchId) {
  try {
    const resp = await fetch(`/api/push/alert/${matchId}`);
    const html = await resp.text();
    await navigator.clipboard.writeText(html.replace(/<[^>]*>/g, ''));
    alert('已复制推送文本到剪贴板');
  } catch(e) {
    alert('复制失败');
  }
}

async function generateAllPushes() {
  try {
    document.getElementById('pushContent').innerHTML = '<div class="loading">正在生成推送...</div>';
    const resp = await fetch('/api/push/generate_all');
    const data = await resp.json();
    loadPushQueue();
  } catch(e) {
    console.error(e);
  }
}


// ─── 预测排行榜 ─────────────────────────
async function loadLeaderboard(tab='models') {
  try {
    if (tab === 'models') {
      const resp = await fetch('/api/leaderboard/models');
      const data = await resp.json();
      let html = '<table class="lb-table"><thead><tr><th>#</th><th>模型</th><th>正确</th><th>准确率</th><th>Brier</th><th>样本</th></tr></thead><tbody>';
      const models = data.ranking || [];
      models.forEach((m,i) => {
        html += `<tr${i===0?' class="top-row"':''}>
          <td class="lb-rank">${i+1}</td>
          <td class="lb-name">${m.name}</td>
          <td style="color:var(--green);">${m.correct || 0}</td>
          <td class="lb-acc">${(m.accuracy || 0).toFixed(1)}%</td>
          <td class="lb-brier">${(m.brier || 0).toFixed(4)}</td>
          <td class="lb-samples">${m.total || 0}</td>
        </tr>
        <tr>
          <td colspan="6"><div class="lb-bar"><div class="lb-fill" style="width:${Math.min(100,(m.accuracy||0))}%;background:${i===0?'var(--gold)':i===1?'#4ade80':'var(--blue)'};"></div></div></td>
        </tr>`;
      });
      html += '</tbody></table>';
      document.getElementById('lbContent').innerHTML = html;
    } else if (tab === 'experts') {
      const resp = await fetch('/api/leaderboard/experts');
      const data = await resp.json();
      let html = '<table class="lb-table"><thead><tr><th>#</th><th>专家</th><th>正确</th><th>准确率</th><th>样本</th></tr></thead><tbody>';
      const experts = data.ranking || [];
      experts.forEach((e,i) => {
        html += `<tr${i===0?' class="top-row"':''}>
          <td class="lb-rank">${i+1}</td>
          <td class="lb-name">${e.name}</td>
          <td style="color:var(--green);">${e.correct || 0}</td>
          <td class="lb-acc">${(e.accuracy || 0).toFixed(1)}%</td>
          <td class="lb-samples">${e.total || 0}</td>
        </tr>`;
      });
      html += '</tbody></table>';
      document.getElementById('lbContent').innerHTML = html;
    } else if (tab === 'compare') {
      document.getElementById('lbContent').innerHTML = '<div class="loading">加载对比数据...</div>';
      const resp = await fetch('/api/leaderboard');
      const data = await resp.json();
      let html = '<h4 style="color:var(--text-dim);margin-bottom:.8rem;">模型 vs 专家 汇总对比</h4>';
      html += '<table class="lb-table"><thead><tr><th>预测方</th><th>类型</th><th>准确率</th><th>Brier</th><th>样本</th></tr></thead><tbody>';
      const models = data.models || {};
      Object.entries(models).forEach(([name, m]) => {
        html += `<tr><td class="lb-name">${name}</td><td style="color:var(--blue);">模型</td><td class="lb-acc">${(m.accuracy || 0).toFixed(1)}%</td><td class="lb-brier">${(m.brier || 0).toFixed(4)}</td><td class="lb-samples">${m.total || 0}</td></tr>`;
      });
      const experts = data.experts || {};
      Object.entries(experts).forEach(([name, e]) => {
        html += `<tr><td class="lb-name">${name}</td><td style="color:var(--gold);">专家</td><td class="lb-acc">${(e.accuracy || 0).toFixed(1)}%</td><td class="lb-brier">-</td><td class="lb-samples">${e.total || 0}</td></tr>`;
      });
      html += '</tbody></table>';
      document.getElementById('lbContent').innerHTML = html;
    }
  } catch(e) {
    document.getElementById('lbContent').innerHTML = '<p style="color:var(--red);">排行榜加载失败</p>';
  }
}

function showLeaderboardTab(tab) {
  document.querySelectorAll('.lb-tab').forEach((t,i,a) => {
    t.classList.toggle('active', t.textContent.toLowerCase().includes(tab) || (tab==='models'&&i===0)||(tab==='experts'&&i===1)||(tab==='compare'&&i===2));
  });
  loadLeaderboard(tab);
}


// ─── 投注擂台 ──────────────────────────
async function loadArena() {
  try {
    const resp = await fetch('/api/arena/ranking');
    const data = await resp.json();
    let html = '<div class="arena-grid">';
    const ranking = data.ranking || [];
    ranking.forEach(p => {
      const color = p.roi > 0 ? 'var(--green)' : p.roi < 0 ? 'var(--red)' : 'var(--text-dim)';
      html += `<div class="arena-card">
        <div class="ac-header">
          <span class="ac-name">${p.name}${p.auto ? '<span class="ac-badge ai">AI</span>' : '<span class="ac-badge human">玩家</span>'}</span>
        </div>
        <div class="ac-bank" style="color:${color};">$${p.bank.toLocaleString()}</div>
        <div class="ac-roi" style="color:${color};">ROI ${p.roi > 0 ? '+' : ''}${p.roi}%</div>
        <div class="ac-stats">
          <span>投注: ${p.total_bets}</span>
          <span>胜率: ${p.win_rate}%</span>
          <span>结算: ${p.settled}</span>
        </div>
      </div>`;
    });
    html += '</div>';

    // AI 日志
    html += '<h4 style="color:var(--text-dim);margin:.5rem 0;">AI 自动投注日志（最新）</h4>';
    html += '<div class="arena-log" id="arenaLogs">加载中...</div>';
    document.getElementById('arenaContent').innerHTML = html;
    loadAILogs();
  } catch(e) {
    document.getElementById('arenaContent').innerHTML = '<p style="color:var(--red);">擂台数据加载失败</p>';
  }
}

async function loadAILogs() {
  try {
    const resp = await fetch('/api/arena/ai_logs?limit=10');
    const data = await resp.json();
    let html = '';
    const latest = data.latest || [];
    if (latest.length === 0) {
      html = '<p style="color:var(--text-dim);">暂无 AI 投注记录</p>';
    } else {
      latest.reverse().forEach(log => {
        html += `<div class="al-item"><strong>${log.match_date || ''} ${log.team_a} vs ${log.team_b}</strong></div>`;
        (log.actions || []).forEach(a => {
          const act = a.action === 'bet' ? `<span class="al-action">投注</span>` : `<span style="color:var(--text-dim);">跳过</span>`;
          html += `<div class="al-item" style="padding-left:1rem;">
            <span class="al-ai">${a.ai}</span> ${act}
            ${a.strategy ? ' <span style="color:var(--gold);">('+a.strategy+')</span>' : ''}
            ${a.reason ? ' <span style="color:var(--text-dim);">'+a.reason+'</span>' : ''}
          </div>`;
        });
      });
    }
    document.getElementById('arenaLogs').innerHTML = html;
  } catch(e) {
    document.getElementById('arenaLogs').innerHTML = '<p style="color:var(--red);">日志加载失败</p>';
  }
}

async function joinArena() {
  const name = document.getElementById('arenaPlayerName').value.trim();
  if (!name) { alert('请输入玩家名称'); return; }
  try {
    const resp = await fetch('/api/arena/join', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name})
    });
    const data = await resp.json();
    if (data.status === 'ok') {
      loadArena();
      document.getElementById('arenaPlayerName').value = '';
    } else {
      alert(data.message || '加入失败');
    }
  } catch(e) {
    console.error(e);
  }
}

// ─── Scenario Simulator ───
function populateScenarioGroups(){
  const sel=document.getElementById('scenarioGroup');
  if(!sel)return;
  fetch('/api/groups').then(r=>r.json()).then(data=>{
    const groups=data.groups||{};
    for(const [g,teams] of Object.entries(groups)){
      const opt=document.createElement('option');
      opt.value=g;
      opt.textContent=`小组 ${g} (${teams.join(', ')})`;
      sel.appendChild(opt);
    }
  }).catch(e=>console.error(e));
}

function renderScenarioMatches(data){
  const container=document.getElementById('scenarioMatches');
  if(!data||!data.matches){container.innerHTML='';return;}
  let html='';
  data.matches.forEach(mk=>{
    const parts=mk.split('_vs_');
    const label=mk;
    html+=`<div class="scenario-match" data-label="${label}">
      <span class="sm-teams">${parts[0]} vs ${parts[1]}</span>
      <span class="sm-score">
        <select class="sh"><option value="_">?</option>${Array.from({length:10},(_,i)=>`<option value="${i}">${i}</option>`).join('')}</select>
        <span>-</span>
        <select class="sa"><option value="_">?</option>${Array.from({length:10},(_,i)=>`<option value="${i}">${i}</option>`).join('')}</select>
      </span>
      <span class="sm-status">设置比分</span>
    </div>`;
  });
  container.innerHTML=html;
}

function renderScenarioResult(data){
  const container=document.getElementById('scenarioResult');
  if(!data)return;
  let html='';

  // 积分表
  if(data.standings){
    html+='<h4 style="margin-top:1rem;margin-bottom:.5rem;">当前积分表</h4>';
    html+='<table class="scenario-standings"><thead><tr><th>#</th><th>球队</th><th>积分</th><th>净胜球</th><th>进球</th><th>状态</th></tr></thead><tbody>';
    data.standings.forEach(s=>{
      const cls=s.status==='qualified'?'st-q':s.status==='eliminated'?'st-e':'st-p';
      const statusText=s.status==='qualified'?'✅出线':s.status==='eliminated'?'❌淘汰':'⏳待定';
      html+=`<tr><td>${s.rank}</td><td>${s.team}</td><td><strong>${s.pts}</strong></td><td>${s.gd>0?'+':''}${s.gd}</td><td>${s.gf}</td><td class="${cls}">${statusText}</td></tr>`;
    });
    html+='</tbody></table>';
  }

  // 出线概率
  if(data.team_stats){
    html+='<h4 style="margin-top:1.5rem;margin-bottom:.5rem;">出线概率 (总场景: '+data.total_scenarios+')</h4>';
    for(const [team,stats] of Object.entries(data.team_stats)){
      const pct=stats.qualify_pct;
      const color=pct>=70?'var(--green)':pct>=40?'var(--gold)':'var(--red)';
      html+=`<div class="scenario-prob-row">
        <span class="spr-name">${team}</span>
        <div class="spr-bar"><div class="spr-fill" style="width:${Math.min(pct,100)}%;background:${color};"></div></div>
        <span class="spr-pct" style="color:${color}">${pct}%</span>
      </div>`;
    }
  }

  // 关键比赛
  if(data.critical_matches&&data.critical_matches.length>0){
    html+='<div class="scenario-critical"><h4>🔑 关键比赛</h4>';
    data.critical_matches.forEach(cm=>{
      html+=`<div style="margin-bottom:.4rem;"><strong>${cm.home_team} vs ${cm.away_team}</strong> — 重要性: ${(cm.importance*100).toFixed(0)}%`;
      if(cm.key_scores&&cm.key_scores.length>0){
        html+=` (关键比分: ${cm.key_scores.slice(0,3).map(k=>k.score).join(', ')})`;
      }
      html+='</div>';
    });
    html+='</div>';
  }

  // 文字说明
  if(data.summary_texts){
    html+='<div style="margin-top:1rem;font-size:.82rem;line-height:1.8;">';
    data.summary_texts.forEach(t=>{html+='<div>'+t+'</div>';});
    html+='</div>';
  }

  container.innerHTML=html;
}

async function loadScenario(){
  const g=document.getElementById('scenarioGroup').value;
  if(!g){document.getElementById('scenarioResult').innerHTML='<p style="color:var(--text-dim)">请选择小组</p>';return;}
  try{
    const resp=await fetch('/api/scenario/'+g);
    const data=await resp.json();
    renderScenarioMatches(data);
    renderScenarioResult(data);
  }catch(e){console.error(e);}
}

async function runScenarioAnalysis(){
  const g=document.getElementById('scenarioGroup').value;
  if(!g)return;
  const matches=document.querySelectorAll('.scenario-match');
  const results={};
  matches.forEach(m=>{
    const label=m.dataset.label;
    const sh=m.querySelector('.sh').value;
    const sa=m.querySelector('.sa').value;
    if(sh!=='_'&&sa!=='_') results[label]={home:parseInt(sh),away:parseInt(sa)};
  });
  try{
    const resp=await fetch('/api/scenario/'+g+'/enumerate?results='+encodeURIComponent(JSON.stringify(results)));
    const data=await resp.json();
    renderScenarioResult(data);
  }catch(e){console.error(e);}
}

