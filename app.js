const VERSION = 'fuel-os-v1';
const situations = ['Normal meal','Post-workout','Pre-workout','Long activity / heat','Social meal','Convenience / travel','Craving / impulse','Late-night eating'];
const outcomes = ['Stable energy','Satiety','Recovery','Leanness','Performance','Social flexibility','Sleep support','Craving control'];
const state = { situation: '', outcome: '' };
const $ = (id) => document.getElementById(id);

function isoToday(){ return new Date().toISOString().slice(0,10); }
function renderClock(){
  const now = new Date();
  $('todayLabel').textContent = now.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
  $('currentTime').textContent = now.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
}
function makeChoices(items, targetId, key){
  const target = $(targetId);
  target.innerHTML = '';
  items.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.textContent = item;
    btn.onclick = () => { state[key] = item; [...target.children].forEach(c=>c.classList.remove('active')); btn.classList.add('active'); updateRecommendation(); };
    target.appendChild(btn);
  });
}
function checked(id){ return $(id).checked; }
function updateRecommendation(){
  const protein = checked('protein'), fiber = checked('fiber'), fast = checked('fastEnergy'), trigger = checked('triggerFood'), liquid = checked('liquidSugar');
  let title = 'Bean-first default';
  let text = 'Use a foundation carb: beans, lentils, chickpeas, vegetables, berries, Greek yogurt + fruit, oats, or quinoa.';
  const tags = [];

  if(state.situation) tags.push(state.situation);
  if(state.outcome) tags.push(state.outcome);
  if(!protein) tags.push('add protein');
  if(!fiber) tags.push('add fiber');

  if(fast || ['Post-workout','Pre-workout','Long activity / heat'].includes(state.situation) || state.outcome === 'Performance'){
    title = 'Fast carb may be appropriate';
    text = 'Faster carbs can make sense for performance, heat, long duration activity, or recovery. Still pair with protein when possible and avoid turning liquid sugar into a default.';
    tags.push('situational fast-carb window');
  }
  if(trigger || liquid || state.situation === 'Craving / impulse'){
    title = 'Stability gate recommended';
    text = 'Known momentum-loop risk detected. Start with protein + beans or Greek yogurt + berries, pre-portion any fast carb, and reassess after 10 minutes.';
    tags.push('portion-control guardrail');
  }
  if(state.outcome === 'Leanness' || state.outcome === 'Satiety' || state.outcome === 'Craving control'){
    title = trigger || liquid ? title : 'Bean-first strategy';
    text = trigger || liquid ? text : 'Prioritize beans or legumes with protein and high-volume vegetables. This supports fullness, slower digestion, and cleaner decision momentum.';
    tags.push('slow carb favored');
  }
  if(!state.situation && !state.outcome){ tags.length = 0; }

  $('recommendationTitle').textContent = title;
  $('recommendationText').textContent = text;
  $('tags').innerHTML = tags.map(t=>`<span class="tag">${t}</span>`).join('');
}
function getEntries(){ return JSON.parse(localStorage.getItem(VERSION) || '[]'); }
function setEntries(entries){ localStorage.setItem(VERSION, JSON.stringify(entries)); }
function saveDecision(){
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    date: $('entryDate').value || isoToday(),
    createdAt: new Date().toISOString(),
    situation: state.situation,
    outcome: state.outcome,
    gates: { protein: checked('protein'), fiber: checked('fiber'), fastEnergy: checked('fastEnergy'), triggerFood: checked('triggerFood'), liquidSugar: checked('liquidSugar') },
    recommendation: $('recommendationTitle').textContent,
    note: $('note').value.trim()
  };
  const entries = [entry, ...getEntries()].slice(0,50);
  setEntries(entries);
  renderHistory();
}
function renderHistory(){
  const entries = getEntries();
  const h = $('history');
  if(!entries.length){ h.className='history empty'; h.textContent='No saved decisions yet.'; return; }
  h.className='history';
  h.innerHTML = entries.slice(0,8).map(e=>`<div class="entry"><strong>${e.recommendation}</strong><small>${e.date} · ${e.situation || 'No situation'} · ${e.outcome || 'No outcome'}</small><p>${e.note || 'No note.'}</p></div>`).join('');
}
function resetForm(){
  state.situation=''; state.outcome='';
  document.querySelectorAll('.choice').forEach(c=>c.classList.remove('active'));
  ['protein','fiber','fastEnergy','triggerFood','liquidSugar'].forEach(id=>$(id).checked=false);
  $('note').value=''; $('entryDate').value=isoToday(); updateRecommendation();
}
function exportJson(){
  const blob = new Blob([JSON.stringify(getEntries(), null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `fuel-os-decisions-${isoToday()}.json`; a.click(); URL.revokeObjectURL(url);
}
function init(){
  $('entryDate').value = isoToday();
  renderClock(); setInterval(renderClock, 30000);
  makeChoices(situations,'situationGrid','situation');
  makeChoices(outcomes,'outcomeGrid','outcome');
  ['protein','fiber','fastEnergy','triggerFood','liquidSugar'].forEach(id=>$(id).addEventListener('change', updateRecommendation));
  $('saveBtn').onclick = saveDecision; $('clearBtn').onclick = resetForm; $('exportBtn').onclick = exportJson;
  renderHistory(); updateRecommendation();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('service-worker.js'); }
}
init();
