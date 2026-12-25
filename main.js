const $ = id => document.getElementById(id);
const fmt = (n, digits = 1) => Number(n || 0).toLocaleString(undefined, {maximumFractionDigits: digits});
const money = n => '$' + Number(n).toLocaleString();
const title = s => s.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

let data = null;
let page = 0;
const size = 40;

const metrics = {
  overall_score: {
    label: 'Overall score',
    score: true,
    explanation: '45% research percentile plus 45% industry percentile plus 10% earnings percentile, combined on a 0–100 scale.'
  },
  research_index: {
    label: 'Research score',
    score: true,
    explanation: 'The school’s research score converted to a percentile among the complete-data schools.'
  },
  earnings_index: {
    label: 'Earnings score',
    score: true,
    explanation: 'The median percentile of the school’s published earnings rows, compared within CIP field and degree level.'
  },
  industry_index: {
    label: 'Industry score',
    score: true,
    explanation: 'Industry credit I converted to a percentile among the complete-data schools.'
  }
};

function currentMetric() {
  return metrics[$('sort').value] || metrics.overall_score;
}

function ranked() {
  const sort = $('sort').value;
  const rows = [...data.schools];
  rows.sort((a, b) => (b[sort] || 0) - (a[sort] || 0) || b.research_score - a.research_score || a.name.localeCompare(b.name));
  return rows;
}

function filtered(rows) {
  const query = $('search').value.trim().toLowerCase();
  return rows.filter(row => !query || row.name.toLowerCase().includes(query) || row.scorecard_name.toLowerCase().includes(query));
}

function metricText(row) {
  const metric = currentMetric();
  const value = row[$('sort').value] || 0;
  return metric.score ? `${fmt(value, 2)} / 100` : fmt(value, 2);
}

function updateMetricHeading() {
  const heading = $('metric-heading');
  const metric = currentMetric();
  heading.replaceChildren();

  const label = document.createElement('span');
  label.className = 'metric-label';
  label.textContent = metric.label;

  const help = document.createElement('span');
  help.className = 'metric-help';
  help.tabIndex = 0;
  help.setAttribute('aria-label', `How is ${metric.label} calculated?`);
  help.textContent = '?';

  const tooltip = document.createElement('span');
  tooltip.className = 'metric-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.textContent = `${metric.explanation} Refer to Methodology for more info.`;
  help.append(tooltip);
  heading.append(label, ' ', help);
}

function render() {
  if (!data) return;
  updateMetricHeading();
  const rankedRows = ranked();
  const rows = filtered(rankedRows);
  const rankByRow = new Map(rankedRows.map((row, index) => [row, index + 1]));
  page = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
  if ($('result-count')) $('result-count').textContent = `${fmt(rows.length, 0)} schools`;
  const body = $('rows');
  body.replaceChildren();

  if (!rows.length) {
    const tr = body.insertRow();
    const td = tr.insertCell();
    td.colSpan = 3;
    td.className = 'empty';
    td.textContent = 'No schools match those filters.';
  }

  rows.slice(page * size, (page + 1) * size).forEach((row, offset) => {
    const tr = body.insertRow();
    const rank = tr.insertCell();
    rank.className = 'rank';
    rank.textContent = rankByRow.get(row);

    const school = tr.insertCell();
    school.className = 'school';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = row.name;
    button.addEventListener('click', () => detail(row));
    school.append(button);
    const location = document.createElement('small');
    location.textContent = `${row.city}, ${row.state}`;
    school.append(location);

    const value = tr.insertCell();
    value.className = 'num';
    value.textContent = metricText(row);
  });

  $('previous').disabled = page === 0;
  $('next').disabled = (page + 1) * size >= rows.length;
  $('page-status').textContent = `Page ${page + 1} of ${Math.max(1, Math.ceil(rows.length / size))}`;
}

function appendStat(label, value) {
  const div = document.createElement('div');
  const strong = document.createElement('strong');
  const span = document.createElement('span');
  strong.textContent = value;
  span.textContent = label;
  div.append(strong, span);
  $('detail-stats').append(div);
}

async function detail(row) {
  $('detail-name').textContent = row.name;
  $('detail-meta').textContent = `${row.scorecard_name} · ${row.city}, ${row.state} · UNITID ${row.unitid}`;
  $('detail-stats').replaceChildren();
  appendStat('Overall score', fmt(row.overall_score, 1));
  appendStat('Research percentile', fmt(row.research_index, 1));
  appendStat('Industry percentile', fmt(row.industry_index, 1));
  appendStat('Earnings index', fmt(row.earnings_index, 1));
  $('detail-summary').textContent = `P ${fmt(row.P, 2)} · I ${fmt(row.I, 2)} · I/P ${fmt(row.I_over_P * 100, 1)}% · ${row.earnings.length} published program rows`;
  $('detail-areas').replaceChildren();
  Object.entries(row.areas).sort((a, b) => b[1].P - a[1].P).forEach(([area, value]) => {
    const div = document.createElement('div');
    div.className = 'area-row';
    const name = document.createElement('span');
    const counts = document.createElement('span');
    name.textContent = title(area);
    counts.textContent = `P ${fmt(value.P, 2)} · I ${fmt(value.I, 2)} · ${fmt(value.papers, 0)} papers`;
    div.append(name, counts);
    $('detail-areas').append(div);
  });

  const programs = $('detail-programs');
  programs.replaceChildren();
  row.earnings.forEach(item => {
    const div = document.createElement('div');
    div.className = 'work';
    div.textContent = `${item.program} · ${item.degree} · ${money(item.earnings)} · cohort ${item.cohort_count == null ? '—' : item.cohort_count.toLocaleString()}`;
    programs.append(div);
  });

  $('detail-works').textContent = 'Loading papers…';
  $('detail').showModal();
  try {
    const response = await fetch(`works/${encodeURIComponent(row.id)}.json`);
    if (!response.ok) throw Error();
    const works = await response.json();
    $('detail-works').replaceChildren();
    works.forEach(work => {
      const item = document.createElement('div');
      item.className = 'work';
      const link = document.createElement('a');
      link.href = work.doi || work.id;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = work.title || work.id;
      const meta = document.createElement('small');
      meta.textContent = `${work.year} · ${work.source} · P ${fmt(work.P, 3)} · I ${fmt(work.I, 3)}`;
      item.append(link, meta);
      $('detail-works').append(item);
    });
  } catch {
    $('detail-works').textContent = 'Paper evidence could not be loaded.';
  }
}

async function init() {
  try {
    const response = await fetch('main.json');
    if (!response.ok) throw Error();
    data = await response.json();
    const counts = data.metadata.counts;
    if ($('stat-schools')) $('stat-schools').textContent = fmt(counts.schools, 0);
    if ($('stat-venues')) $('stat-venues').textContent = '43';
    if ($('stat-works')) $('stat-works').textContent = '120,603';
    if ($('stat-earnings')) $('stat-earnings').textContent = fmt(counts.with_published_earnings, 0);
    render();
  } catch {
    $('rows').innerHTML = '<tr><td colspan="3" class="empty">The canonical release has not been built yet. See the README.</td></tr>';
    if ($('result-count')) $('result-count').textContent = 'Data unavailable';
  }
}

for (const id of ['search', 'sort']) {
  $(id).addEventListener(id === 'search' ? 'input' : 'change', () => {
    page = 0;
    render();
  });
}
$('previous').addEventListener('click', () => { page--; render(); });
$('next').addEventListener('click', () => { page++; render(); });
$('close-detail').addEventListener('click', () => $('detail').close());
init();
