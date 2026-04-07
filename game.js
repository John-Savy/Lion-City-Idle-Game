// Game State
const state = {
    sgd: 10,
    lifetimeSgd: 0,
    prestigePoints: 0,
    clickValue: 1,
    perSecValue: 0,
    globalMultiplier: 1,
    clickCount: 0,
    upgrades: { hawker: 0, kaya: 0, birdpark: 0, tampines: 0, sentosa: 0, esplanade: 0, gardens: 0, mbs: 0, changi: 0 },
    research: { digital: 0, smartcity: 0, tourism: 0, automation: 0, lionguard: 0 },
    lastUpdated: Date.now()
};

// Landmarks Data
const landmarks = [
    { id: 'hawker', name: 'Maxwell Hawker Stall', desc: 'Chicken Rice steady income.', baseCost: 15, baseIncome: 0.5, icon: '🍱', district: 'res' },
    { id: 'kaya', name: 'Ya Kun Kaya Toast', desc: 'Iconic breakfast boost.', baseCost: 120, baseIncome: 3.2, icon: '🍞', district: 'res' },
    { id: 'birdpark', name: 'Jurong Bird Park', desc: 'Tropical avian paradise.', baseCost: 650, baseIncome: 14, icon: '🦜', district: 'res' },
    { id: 'tampines', name: 'Our Tampines Hub', desc: 'Massive community hub.', baseCost: 2800, baseIncome: 55, icon: '⚽', district: 'res' },
    { id: 'sentosa', name: 'Sentosa Island', desc: 'State of Fun thrills!', baseCost: 15000, baseIncome: 250, icon: '🎢', district: 'tour' },
    { id: 'esplanade', name: 'Esplanade Theater', desc: 'High-end arts venue.', baseCost: 85000, baseIncome: 1500, icon: '🎭', district: 'tour' },
    { id: 'gardens', name: 'Gardens by the Bay', desc: 'Futuristic Supertrees.', baseCost: 380000, baseIncome: 7500, icon: '🌳', district: 'hub' },
    { id: 'mbs', name: 'Marina Bay Sands', desc: 'Skyline crown jewel.', baseCost: 2500000, baseIncome: 45000, icon: '🚢', district: 'tour' },
    { id: 'changi', name: 'Jewel Changi', desc: 'Global transit waterfall.', baseCost: 25000000, baseIncome: 350000, icon: '✈️', district: 'hub' }
];

const researchTasks = [
    { id: 'digital', name: 'Hawker Digitalization', desc: 'Double Hawker production.', baseCost: 500, icon: '📱' },
    { id: 'smartcity', name: 'Smart Nation', desc: 'Global income +10%.', baseCost: 5000, icon: '⚡' },
    { id: 'tourism', name: 'Luxury Tourism', desc: 'Tourism district +50%.', baseCost: 40000, icon: '📸' },
    { id: 'automation', name: 'Global Logistics', desc: 'Click power +100%.', baseCost: 150000, icon: '📠' },
    { id: 'lionguard', name: 'Spirit of the Lion', desc: 'Auto-clicks 1x/sec.', baseCost: 250000, icon: '♌' }
];

const events = [
    { id: 'gp', name: 'Grand Prix Weekend', desc: 'Hype is real! Tourism x3.', multiplier: 3, duration: 20, icon: '🏎️', targets: ['mbs', 'sentosa', 'esplanade'] },
    { id: 'ndp', name: 'National Day', desc: 'Unite for SG! Global x2.', multiplier: 2, duration: 30, icon: '🎆', targets: 'all' },
    { id: 'sale', name: 'GSS Shopping', desc: 'Retail therapy! x2.5.', multiplier: 2.5, duration: 25, icon: '🛍️', targets: ['hawker', 'tampines', 'kaya'] }
];

const wealthRanks = [
    { threshold: 0, name: 'Newcomer' },
    { threshold: 5000, name: 'Local Resident' },
    { threshold: 50000, name: 'Entrepreneur' },
    { threshold: 1000000, name: 'Lion City Tycoon' },
    { threshold: 50000000, name: 'Founding Billionaire' },
    { threshold: 1000000000, name: 'Sovereign Magnate' }
];

let activeEvent = null;
let eventTimer = 0;

// Relative Shared Paths
const ASSETS = { merlion: 'assets/merlion.png', bg: 'assets/bg.png' };

// UI Elements
const sgdDisplay = document.getElementById('sgd-count');
const prestigeDisplay = document.getElementById('prestige-count');
const multiplierDisplay = document.getElementById('active-multiplier');
const incomeDisplay = document.getElementById('sgd-per-sec');
const clickerBtn = document.getElementById('clicker-btn');
const wealthRankDisplay = document.getElementById('wealth-rank');
const autoStatusDisplay = document.getElementById('auto-click-status');

const formatCurrency = (val) => new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD' }).format(val);

function updateUI() {
    sgdDisplay.textContent = formatCurrency(state.sgd);
    prestigeDisplay.textContent = `${state.prestigePoints} ✨`;
    incomeDisplay.textContent = `${formatCurrency(state.perSecValue)}/s`;
    
    const pulseTime = Math.max(500, 5000 - (state.perSecValue / 10)); 
    clickerBtn.style.animationDuration = `${pulseTime}ms`;
    
    autoStatusDisplay.textContent = state.research.lionguard > 0 ? "STATIONED" : "OFF";
    autoStatusDisplay.style.color = state.research.lionguard > 0 ? "#55efc4" : "#8b949e";

    checkDistricts();
    updateGridHighlights();
    updateBuffHUD();
}

function checkDistricts() {
    const districts = { res: 0, tour: 0, hub: 0 };
    landmarks.forEach(l => { if(state.upgrades[l.id] > 0) districts[l.district]++; });
    state.districts = { res: districts.res >= 4, tour: districts.tour >= 3, hub: districts.hub >= 2 };
    ['res', 'tour', 'hub'].forEach(id => {
        const chip = document.getElementById(`dist-${id}`);
        chip.classList.toggle('active', state.districts[id]);
        chip.querySelector('.status').textContent = state.districts[id] ? "ACTIVE (2x)" : "INACTIVE";
    });
}

function updateBuffHUD() {
    const hud = document.getElementById('buff-hud');
    hud.innerHTML = '';
    if (activeEvent) hud.innerHTML += `<div class="buff-chip" title="${activeEvent.name}">${activeEvent.icon}</div>`;
    if (state.research.digital) hud.innerHTML += `<div class="buff-chip" style="background:#55efc4">🍱</div>`;
    if (state.research.smartcity) hud.innerHTML += `<div class="buff-chip" style="background:#a29bfe">⚡</div>`;
}

function updateGridHighlights() {
    landmarks.forEach(l => {
        const card = document.getElementById(`upgrade-${l.id}`);
        if(card) {
            const cost = Math.floor(l.baseCost * Math.pow(1.15, state.upgrades[l.id]));
            card.classList.toggle('locked', state.sgd < cost);
            card.setAttribute('data-dist', l.district);
            card.classList.toggle('active-dist', state.districts[l.district]);
            card.querySelector('.upgrade-count').textContent = state.upgrades[l.id];
            card.querySelector('.upgrade-cost').textContent = formatCurrency(cost);
        }
    });
    researchTasks.forEach(r => {
        const card = document.getElementById(`research-${r.id}`);
        if(card) {
            const cost = Math.floor(r.baseCost * Math.pow(4, state.research[r.id]));
            card.classList.toggle('locked', state.sgd < cost);
            card.querySelector('.upgrade-count').textContent = `Lv ${state.research[r.id]}`;
            card.querySelector('.upgrade-cost').textContent = formatCurrency(cost);
        }
    });
}

function calculateIncome() {
    let income = 0;
    landmarks.forEach(item => {
        let base = state.upgrades[item.id] * item.baseIncome;
        if (state.districts[item.district]) base *= 2;
        if (item.id === 'hawker') base *= (1 + state.research.digital);
        if (item.district === 'tour') base *= (1 + (state.research.tourism * 0.5));
        if (activeEvent && (activeEvent.targets === 'all' || activeEvent.targets.includes(item.id))) base *= activeEvent.multiplier;
        income += base;
    });
    state.globalMultiplier = 1 + (state.prestigePoints * 0.1) + (state.research.smartcity * 0.1);
    state.perSecValue = income * state.globalMultiplier;
    state.clickValue = (1 + (state.perSecValue * 0.05)) * (1 + state.research.automation);
}

function handleClick(e) {
    state.clickCount++;
    const isCritical = state.clickCount % 10 === 0;
    const finalVal = isCritical ? state.clickValue * 10 : state.clickValue;
    state.sgd += finalVal;
    state.lifetimeSgd += finalVal;

    const particle = document.createElement('div');
    particle.className = `click-particle ${isCritical ? 'critical' : ''}`;
    particle.textContent = isCritical ? "LION ROAR! x10" : `+${formatCurrency(finalVal).split('$')[1]}`;
    const x = e ? e.clientX : window.innerWidth / 2;
    const y = e ? e.clientY : window.innerHeight / 2;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 800);
    if (isCritical) {
        document.querySelector('.merlion-wrapper').classList.add('roar');
        setTimeout(() => document.querySelector('.merlion-wrapper').classList.remove('roar'), 300);
    }
    updateUI();
}

// Engines
setInterval(() => { state.sgd += state.perSecValue / 10; state.lifetimeSgd += state.perSecValue / 10; updateUI(); }, 100);
setInterval(() => { if (state.research.lionguard > 0) handleClick(null); }, 1000);
setInterval(() => {
    if (Math.random() < 0.05) {
        const ev = events[Math.floor(Math.random() * events.length)];
        activeEvent = ev;
        eventTimer = ev.duration;
        document.getElementById('event-banner').classList.remove('hidden');
        document.getElementById('event-title').textContent = ev.name;
        document.getElementById('event-desc').textContent = ev.desc;
        document.querySelector('.event-icon').textContent = ev.icon;
        calculateIncome();
    }
    if(activeEvent) {
        eventTimer--;
        document.getElementById('event-timer').textContent = `${eventTimer}s`;
        if(eventTimer <= 0) { activeEvent = null; document.getElementById('event-banner').classList.add('hidden'); calculateIncome(); }
    }
}, 1000);

// Persistence
function saveGame() { localStorage.setItem('lion_save_final', JSON.stringify(state)); }
function loadGame() { const saved = localStorage.getItem('lion_save_final'); if(saved) Object.assign(state, JSON.parse(saved)); calculateIncome(); updateUI(); }

function initGrids() {
    const list = document.getElementById('upgrades-list');
    landmarks.forEach(item => {
        const card = document.createElement('div');
        card.className = 'upgrade-card';
        card.id = `upgrade-${item.id}`;
        card.innerHTML = `<div class="icon">${item.icon}</div><div class="upgrade-info"><div class="upgrade-name">${item.name}</div><div class="upgrade-desc">${item.desc}</div><div class="upgrade-cost">${formatCurrency(item.baseCost)}</div></div><div class="upgrade-count">0</div>`;
        card.onclick = () => {
            const cost = Math.floor(item.baseCost * Math.pow(1.15, state.upgrades[item.id]));
            if (state.sgd >= cost) { state.sgd -= cost; state.upgrades[item.id]++; calculateIncome(); updateUI(); }
        };
        list.appendChild(card);
    });

    const resList = document.getElementById('research-list');
    researchTasks.forEach(r => {
        const card = document.createElement('div');
        card.className = 'upgrade-card';
        card.id = `research-${r.id}`;
        card.innerHTML = `<div class="icon">${r.icon}</div><div class="upgrade-info"><div class="upgrade-name">${r.name}</div><div class="upgrade-desc">${r.desc}</div><div class="upgrade-cost">${formatCurrency(r.baseCost)}</div></div><div class="upgrade-count">Lv 0</div>`;
        card.onclick = () => {
            const cost = Math.floor(r.baseCost * Math.pow(4, state.research[r.id]));
            if (state.sgd >= cost) { state.sgd -= cost; state.research[r.id]++; calculateIncome(); calculateIncome(); updateUI(); }
        };
        resList.appendChild(card);
    });
}

document.getElementById('tab-landmarks').onclick = () => { document.getElementById('landmarks-panel').classList.add('active'); document.getElementById('research-panel').classList.remove('active'); document.getElementById('tab-landmarks').classList.add('active'); document.getElementById('tab-research').classList.remove('active'); };
document.getElementById('tab-research').onclick = () => { document.getElementById('research-panel').classList.add('active'); document.getElementById('landmarks-panel').classList.remove('active'); document.getElementById('tab-research').classList.add('active'); document.getElementById('tab-landmarks').classList.remove('active'); };

clickerBtn.onclick = handleClick;
document.getElementById('save-btn').onclick = () => { saveGame(); alert("Cloud Saved!"); };
document.getElementById('reset-btn').onclick = () => { if(confirm("Start anew?")) { localStorage.clear(); location.reload(); }};
document.getElementById('prestige-btn').onclick = () => {
    const gain = Math.floor(state.lifetimeSgd / 1000000) - state.prestigePoints;
    if (gain > 0 && confirm(`Ascend for ${gain} Spirit?`)) {
        state.prestigePoints += gain; state.sgd = 0; Object.keys(state.upgrades).forEach(k => state.upgrades[k] = 0);
        calculateIncome(); updateUI();
    }
};

window.onload = () => { initGrids(); loadGame(); };
