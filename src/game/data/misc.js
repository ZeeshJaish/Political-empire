/* ── Parties / ideologies ── */
export const PARTIES = [
  { id: 'left', name: 'Progressive Alliance', icon: '🌹', lean: 'left',
    desc: 'Public services, workers\' rights, climate action. Your base marches; business frets.',
    fx: 'Left-leaning bills pass easier · welfare cuts hurt more' },
  { id: 'center', name: 'National Unity Party', icon: '🕊', lean: 'center',
    desc: 'Pragmatism over ideology. Broad appeal, shallow loyalty — everyone\'s second choice.',
    fx: 'Centrist bills pass easier · smaller swings both ways' },
  { id: 'right', name: 'Conservative Front', icon: '🦅', lean: 'right',
    desc: 'Low taxes, strong defense, firm borders. Markets cheer; unions sharpen placards.',
    fx: 'Right-leaning bills pass easier · tax hikes hurt more' },
];

/* ── Manifesto pledges — pick 3 at onboarding, judged at each election ── */
export const PLEDGES = [
  { id: 'jobs', icon: '🛠', name: 'Full Employment Drive', target: 'Unemployment below 5% at election',
    check: s => s.unemployment < 5 },
  { id: 'growth', icon: '📈', name: 'Growth Engine', target: 'GDP growth above 2.5% at election',
    check: s => s.growthEff > 2.5 },
  { id: 'prices', icon: '🧺', name: 'Cost-of-Living Shield', target: 'Inflation below 3% at election',
    check: s => s.inflation < 3 },
  { id: 'debt', icon: '⚖', name: 'Debt Discipline', target: 'Debt/GDP no higher than when you took office',
    check: s => s.debt / s.gdp <= s.startDebtRatio + 0.001 },
  { id: 'health_bill', icon: '✚', name: 'Healthcare for All', target: 'A Health-category bill in force at election',
    check: s => s.activeCats.includes('Health') },
  { id: 'green', icon: '🌍', name: 'Climate Leadership', target: 'A Climate-category bill in force at election',
    check: s => s.activeCats.includes('Climate') },
  { id: 'trade3', icon: '📦', name: 'Open for Business', target: '3 or more trade deals in force at election',
    check: s => s.tradeDeals.length >= 3 },
  { id: 'peace', icon: '🕊', name: 'Global Statesman', target: 'Reputation 78+ at election',
    check: s => s.reputation >= 78 },
  { id: 'order', icon: '🏛', name: 'Stability First', target: 'Stability 70+ at election',
    check: s => s.stability >= 70 },
  { id: 'strong', icon: '🛡', name: 'Strong Nation', target: 'Military strength higher than at inauguration',
    check: s => s.military > s.startMilitary },
  { id: 'lawmaker', icon: '📜', name: 'Reform Government', target: '5+ bills passed into law by election',
    check: s => s.billsPassed >= 5 },
  { id: 'unity', icon: '🤝', name: 'Unite the Nation', target: 'Approval 55%+ at election',
    check: s => s.approval >= 55 },
];

/* ── Budget departments — share of baseline spending, funding 50–150% ──
   Weekly drift per 10 points away from 100 (applied via engine). */
export const DEPARTMENTS = [
  { id: 'health', name: 'Health', icon: '✚', share: 0.21,
    note: 'Hospitals, clinics, public health. Underfund it and voters feel it in waiting rooms.',
    drift: { approval: 0.010, stability: 0.006 } },
  { id: 'welfare', name: 'Welfare & Pensions', icon: '❖', share: 0.27,
    note: 'Pensions, unemployment support, disability. The biggest line and the most loyal voters.',
    drift: { approval: 0.012, stability: 0.008 } },
  { id: 'education', name: 'Education', icon: '✎', share: 0.12,
    note: 'Schools and universities. Slow-burning: today\'s classrooms are 2035\'s economy.',
    drift: { growth: 0.0016, approval: 0.004 } },
  { id: 'defense', name: 'Defense', icon: '✪', share: 0.11,
    note: 'Armed forces readiness. Generals always want more; bankers always want less.',
    drift: { military: 0.030 } },
  { id: 'infrastructure', name: 'Infrastructure', icon: '⌂', share: 0.08,
    note: 'Roads, rail, grid, water. Invisible when funded, unmissable when not.',
    drift: { growth: 0.0022 } },
  { id: 'security', name: 'Police & Justice', icon: '⛨', share: 0.06,
    note: 'Policing, courts, prisons. Order on the streets, order in the polls.',
    drift: { stability: 0.012 } },
  { id: 'science', name: 'Science & Tech', icon: '⚗', share: 0.04,
    note: 'Research grants, labs, space. Cheap by budget standards, mighty by decade standards.',
    drift: { growth: 0.0025, reputation: 0.006 } },
  { id: 'diplomacy', name: 'Foreign Service', icon: '🌐', share: 0.03,
    note: 'Embassies, aid administration, cultural mission. Soft power runs on jet fuel and canapés.',
    drift: { reputation: 0.012 } },
];
// remaining 0.08 share = general administration (fixed)

/* ── Cabinet ── */
export const PORTFOLIOS = [
  { id: 'finance', role: 'Finance Minister', icon: '◆' },
  { id: 'foreign', role: 'Foreign Minister', icon: '🌐' },
  { id: 'defense', role: 'Defense Minister', icon: '✪' },
  { id: 'interior', role: 'Interior Minister', icon: '⛨' },
  { id: 'health', role: 'Health Minister', icon: '✚' },
  { id: 'education', role: 'Education Minister', icon: '✎' },
  { id: 'science', role: 'Technology Minister', icon: '⚗' },
  { id: 'press', role: 'Press Secretary', icon: '📣' },
];

export const MINISTER_NAMES = [
  'Amara Okafor', 'Viktor Lindqvist', 'Priya Raman', 'Diego Fuentes', 'Yuki Tanaka',
  'Fatima el-Sayed', 'Marcus Webb', 'Ingrid Bauer', 'Rafael Costa', 'Zainab Hussain',
  'Tomás Silva', 'Elena Petrova', 'Kwame Mensah', 'Sofia Marchetti', 'Arjun Kapoor',
  'Leila Nasser', 'Owen Gallagher', 'Mei-Ling Chen', 'Andrés Vargas', 'Nadia Kowalski',
  'Samuel Adeyemi', 'Clara Johansson', 'Hassan Demir', 'Beatriz Moreau', 'Daniel Kim',
];

/* Minister advice templates by stance. {opt} = option label. */
export const ADVICE = {
  bold:     ['My strong recommendation: “{opt}.” Fortune favors the decisive, {title}.',
             'I\'ve run the scenarios. “{opt}” is the play — and history will thank you.',
             'The ministry is unanimous for once: “{opt}.” We should move today.'],
  cautious: ['If I may urge caution — “{opt}” carries the least downside for us.',
             'My department leans toward “{opt}.” The alternatives age badly, in my view.',
             '“{opt}” keeps our options open, {title}. The others close doors we may want.'],
  worried:  ['Honestly? None of these are good. “{opt}” is merely the least bad.',
             'I\'ll support whatever you choose, but “{opt}” is the one I can defend on television.',
             'The politics are ugly either way. “{opt}” at least contains the damage.'],
};

/* ── Public Pulse — citizen reaction templates ──
   {leader}, {nation}, {topic} substituted. */
export const PULSE_HANDLES = [
  ['Maya', '@maya_reads'], ['Tom', '@tomfromlogistics'], ['Aisha', '@aisha.codes'], ['Bern', '@bern_taxi'],
  ['Rosa', '@rosa.gardens'], ['Dev', '@devspeaks'], ['Karin', '@karin_nurse'], ['Sam', '@sam_farmhand'],
  ['Lena', '@lena.econ'], ['Femi', '@femi_hoops'], ['Petra', '@petra_teaches'], ['Iker', '@iker_docks'],
  ['Noor', '@noor.designs'], ['Gus', '@gus_grills'], ['Yara', '@yara_premed'], ['Olan', '@olan_rides'],
];

export const PULSE = {
  love: [
    'Say what you want about {leader}, but this is what leadership looks like. 👏',
    'Finally a government that actually DOES things. Credit where due.',
    'My mum called just to say she\'s proud of the country today. That\'s rare.',
    'Historic week. Screenshot this — we\'ll tell the grandkids.',
    'I don\'t even support the party and I\'ll admit: well played, {leader}.',
  ],
  like: [
    'Cautiously optimistic about this one. Don\'t make me regret it, {leader}.',
    'Decent move tbh. The replies will hate it because of course they will.',
    'Not perfect but better than the usual nothing. Progress is progress.',
    'OK this is actually sensible? Checking the calendar for the apocalypse.',
  ],
  neutral: [
    'Can someone explain what this actually means for normal people? Asking for me.',
    'Big announcement energy, small detail energy. As usual.',
    'The commentators are split, which means nobody knows anything. Classic.',
    'Wake me when it reaches my street.',
  ],
  angry: [
    'Absolutely fuming. Who is advising {leader}?? WHO?',
    'They think we\'ll forget by the election. Write it down, people. WRITE IT DOWN.',
    'My grocery bill says the government is lying to me.',
    'Petition time. Again. Link in bio. AGAIN.',
    'Imagine campaigning on change and delivering… this. Couldn\'t be {nation}. Oh wait.',
  ],
  despair: [
    'Selling everything and moving to a cabin. This country is unserious.',
    'Genuinely can\'t afford another year of this. And I mean literally, financially.',
    'The queue at the food bank was around the block today. But sure, tell me about GDP.',
  ],
};

/* ── Diplomatic actions ── */
export const DIPLO_ACTIONS = [
  { id: 'summit', name: 'Hold Summit', icon: '🤝', cost: 5, cooldown: 8,
    desc: "Leaders' summit. Warms relations, small prestige bump." },
  { id: 'aid', name: 'Send Aid', icon: '🎁', cost: 20, cooldown: 10,
    desc: 'Development aid package. Strong goodwill, costs treasury.' },
  { id: 'trade', name: 'Trade Deal', icon: '📦', cost: 10, cooldown: 0, minRel: 60,
    desc: 'Preferential trade agreement. Boosts bilateral trade 60% permanently. Needs warm relations (60+).' },
  { id: 'alliance', name: 'Form Alliance', icon: '🛡', cost: 15, cooldown: 0, minRel: 78,
    desc: 'Mutual defense pact. Big stability & prestige. Needs strong ties (78+).' },
  { id: 'sanction', name: 'Impose Sanctions', icon: '⛔', cost: 0, cooldown: 12,
    desc: 'Economic sanctions. Punishes them, chills relations, halts bilateral trade.' },
  { id: 'denounce', name: 'Denounce', icon: '📢', cost: 0, cooldown: 6,
    desc: 'Public condemnation. Cheap signal; plays well domestically vs rivals.' },
];

/* ── Achievements ── */
export const ACHIEVEMENTS = [
  { id: 'first100', name: 'The First Hundred Days', desc: 'Survive your first 14 weeks in office.' },
  { id: 'beloved', name: 'Beloved', desc: 'Reach 75% approval.' },
  { id: 'surplus', name: 'Balanced the Books', desc: 'Run a budget surplus.' },
  { id: 'peacemaker', name: 'Peacemaker', desc: 'Reach 90 relations with any nation.' },
  { id: 'reformer', name: 'Reformer', desc: 'Pass 5 bills into law.' },
  { id: 'reelected', name: 'Four More Years', desc: 'Win re-election.' },
  { id: 'alliance', name: 'Coalition Builder', desc: 'Form a new alliance.' },
  { id: 'boom', name: 'Boom Times', desc: 'Reach 4% growth (established) or 8% (emerging).' },
  { id: 'promise_keeper', name: 'Promise Keeper', desc: 'Keep all 3 manifesto pledges at an election.' },
  { id: 'trade_titan', name: 'Trade Titan', desc: 'Have 5 trade deals in force at once.' },
  { id: 'landslide', name: 'Landslide', desc: 'Win an election with 60%+ of the vote.' },
  { id: 'iron_whip', name: 'Iron Whip', desc: 'Pass a bill after whipping the vote.' },
];

/* ── Ambient flavor news ── */
export const FLAVOR_NEWS = [
  { tone: 'neutral', text: 'National weather service upgrades forecasting supercomputer; picnics remain unpredictable.' },
  { tone: 'neutral', text: 'Census bureau reports slight uptick in urban population as rural towns court remote workers.' },
  { tone: 'good', text: 'Tech startup scene posts record quarter; ministers claim credit within minutes.' },
  { tone: 'neutral', text: 'National museum unveils restored antiquities wing to sold-out crowds.' },
  { tone: 'bad', text: 'Commuter rail delays spark viral fury; transport minister "aware of the memes."' },
  { tone: 'good', text: 'National football side advances in qualifiers; productivity dips are forgiven.' },
  { tone: 'neutral', text: 'Farmers\' almanac predicts a hard winter; energy officials say reserves are adequate.' },
  { tone: 'bad', text: 'Hospital wait times edge up in provincial capitals, health ministry pledges review.' },
  { tone: 'good', text: 'Tourism arrivals hit five-year high; hoteliers toast the exchange rate.' },
  { tone: 'neutral', text: 'Supreme court opens new term with docket heavy on digital privacy cases.' },
  { tone: 'bad', text: 'Youth unemployment ticks up in industrial belt; opposition schedules rally.' },
  { tone: 'good', text: 'Scientists announce breakthrough in drought-resistant wheat at national lab.' },
  { tone: 'neutral', text: 'Mint unveils new banknote design; debate over which poet made the cut turns spicy.' },
  { tone: 'bad', text: 'Cost of the weekly grocery basket rises for third straight month.' },
  { tone: 'good', text: 'Literacy program graduates its millionth adult learner.' },
  { tone: 'neutral', text: 'Parliament cafeteria switches to locally sourced menu; reviews mixed, portions praised.' },
  { tone: 'neutral', text: 'State broadcaster\'s period drama breaks streaming records; costume budget questioned in committee.' },
  { tone: 'good', text: 'Port authority reports fastest container turnaround in its history.' },
  { tone: 'bad', text: 'Regional airline strands holidaymakers after software glitch; refunds promised "promptly."' },
  { tone: 'neutral', text: 'National chess prodigy, 11, defeats visiting grandmaster; school grants day off.' },
];
