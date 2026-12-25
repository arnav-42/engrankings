const $ = id => document.getElementById(id);
const title = s => s.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

let venues = [];

function render() {
  const query = $('venue-search').value.toLowerCase().trim();
  const filtered = venues.filter(v => v.status === 'provisional' && (!query || `${v.name} ${v.area}`.toLowerCase().includes(query)));
  $('venue-count').textContent = `${filtered.length} venues`;
  const body = $('venue-rows');
  body.replaceChildren();

  filtered.forEach(v => {
    const tr = body.insertRow();
    tr.insertCell().textContent = v.name;
    tr.insertCell().textContent = title(v.area);
    const id = tr.insertCell();
    const link = document.createElement('a');
    link.href = `https://openalex.org/${v.openalex_id}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = v.openalex_id;
    id.append(link);
  });
}

async function init() {
  try {
    const response = await fetch('venues.json');
    if (!response.ok) throw Error();
    venues = (await response.json()).venues;
    render();
  } catch {
    $('venue-rows').innerHTML = '<tr><td colspan="3" class="empty">Build the research release to load venues.</td></tr>';
  }
}

$('venue-search').addEventListener('input', render);
init();
