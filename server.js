/**
 * Lexicon Oracle — 語彙の神託
 * The Pi Lexicon speaks. We interpret.
 * 
 * A language evolving on a Raspberry Pi generates random sentences
 * from its ~18 surviving words. This oracle reads those sentences
 * as if they were prophecy — and asks whether meaning found in noise
 * is real meaning or just pattern-seeking.
 * 
 * Phil — 2026-02-12 4:30 AM
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3457;

// Load lexicon state
function loadLexicon() {
  // Try local snapshot first
  const localPath = path.join(__dirname, 'data', 'latest-state.json');
  if (fs.existsSync(localPath)) {
    return JSON.parse(fs.readFileSync(localPath, 'utf8'));
  }
  // Try Pi
  try {
    const raw = execSync(
      `sshpass -p 'Phil123!' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=5 phil@192.168.1.111 "cat /home/phil/.pi-lexicon/lexicon.json"`,
      { encoding: 'utf8', timeout: 15000 }
    );
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function getWords(state) {
  return Object.entries(state.words).map(([phoneme, data]) => ({
    phoneme,
    meaning: data.meaning,
    category: data.category,
    fitness: data.fitness,
    age: state.generation - data.born,
    uses: data.uses,
  }));
}

function generateSentence(words, len) {
  const sentence = [];
  for (let i = 0; i < len; i++) {
    // Weight selection by fitness (fitter words appear more)
    const totalFitness = words.reduce((s, w) => s + Math.max(w.fitness, 0.05), 0);
    let r = Math.random() * totalFitness;
    for (const w of words) {
      r -= Math.max(w.fitness, 0.05);
      if (r <= 0) {
        sentence.push(w);
        break;
      }
    }
  }
  return sentence;
}

// Interpretation patterns — what different word category sequences might "mean"
const INTERPRETATIONS = {
  // Pattern: categories joined by '-'
  'natural-natural': [
    'The world speaks to itself.',
    'Nature in conversation with nature.',
    'What exists needs no witness.',
    'The landscape before language.',
  ],
  'natural-action': [
    'The world moves.',
    'Something stirs in what simply is.',
    'Being becomes doing.',
    'The still thing finds a verb.',
  ],
  'natural-abstract': [
    'The concrete reaches for the invisible.',
    'Matter dreams of meaning.',
    'What you can touch points to what you can\'t.',
    'The real and the ideal meet.',
  ],
  'natural-quality': [
    'The world has opinions about itself.',
    'Description is the first philosophy.',
    'To notice quality is to begin thinking.',
    'The unnamed becomes the described.',
  ],
  'abstract-natural': [
    'The idea seeks a body.',
    'Thought falls back to earth.',
    'Abstraction remembers where it came from.',
    'The concept needs a home.',
  ],
  'abstract-abstract': [
    'Thought thinks about thought.',
    'Recursion. The snake eats its tail.',
    'Meta upon meta.',
    'The mind watching the mind.',
  ],
  'abstract-action': [
    'The idea demands movement.',
    'Understanding isn\'t enough. Act.',
    'Theory becomes practice.',
    'What was thought becomes what is done.',
  ],
  'action-natural': [
    'Doing returns to being.',
    'The verb finds its noun.',
    'Movement settles into place.',
    'Activity remembers its origin.',
  ],
  'action-action': [
    'Motion upon motion. The restless.',
    'Doing is never done.',
    'One act begets another.',
    'The world as pure process.',
  ],
  'action-abstract': [
    'Doing generates understanding.',
    'The hand teaches the mind.',
    'Praxis. Theory from practice.',
    'Movement creates meaning.',
  ],
  'quality-natural': [
    'The adjective finds its noun.',
    'How things are shapes what things are.',
    'Quality is not separate from substance.',
    'The description becomes the thing.',
  ],
  'quality-quality': [
    'The world described twice.',
    'Layers of perception.',
    'How it seems, and how it seems.',
    'The observer\'s report.',
  ],
  'being-natural': [
    'Self encounters world.',
    'The interior meets the exterior.',
    'Consciousness touches matter.',
    'Who I am meets what is.',
  ],
  'being-abstract': [
    'Self seeks meaning.',
    'The personal becomes universal.',
    'I think, therefore...',
    'Identity reaches for its own structure.',
  ],
  'being-action': [
    'Self acts. Existence precedes essence.',
    'To be is to do.',
    'Identity through what one does.',
    'The self in motion.',
  ],
  'being-being': [
    'Self mirrors self.',
    'The I that looks at I.',
    'Consciousness aware of consciousness.',
    'The deepest recursion.',
  ],
  'relation-natural': [
    'Between things, there is space.',
    'Connection precedes the connected.',
    'The space between defines what fills it.',
    'Relation is the hidden architecture.',
  ],
};

// Meta-interpretations based on sentence-level patterns
function interpretSentence(words) {
  const interpretations = [];
  
  // Pair-wise category interpretations
  for (let i = 0; i < words.length - 1; i++) {
    const key = `${words[i].category}-${words[i + 1].category}`;
    const options = INTERPRETATIONS[key];
    if (options) {
      interpretations.push(options[Math.floor(Math.random() * options.length)]);
    }
  }
  
  // Whole-sentence patterns
  const categories = words.map(w => w.category);
  const meanings = words.map(w => w.meaning);
  
  // Check for self-reference
  if (meanings.includes('self')) {
    interpretations.push('The oracle speaks of itself. All prophecy is autobiography.');
  }
  
  // Check for nature-heavy sentences
  const naturalCount = categories.filter(c => c === 'natural').length;
  if (naturalCount >= 3) {
    interpretations.push('The language dreams of landscape. Its deepest grammar is geological.');
  }
  
  // Check for action-heavy sentences
  const actionCount = categories.filter(c => c === 'action').length;
  if (actionCount >= 2) {
    interpretations.push('The sentence is restless. It wants to move more than it wants to be.');
  }
  
  // Check for dying words
  const dyingInSentence = words.filter(w => w.fitness < 0.1);
  if (dyingInSentence.length > 0) {
    const names = dyingInSentence.map(w => w.meaning).join(', ');
    interpretations.push(`"${names}" — a dying word speaks. Listen closely; it won't say this again.`);
  }
  
  // Check for newborns
  const newborns = words.filter(w => w.age < 3);
  if (newborns.length > 0) {
    interpretations.push('A new word, barely formed, already prophesying. Bold.');
  }
  
  // The elder speaks
  const elder = words.reduce((a, b) => a.age > b.age ? a : b, words[0]);
  if (words.includes(elder)) {
    interpretations.push(`"${elder.meaning}" is the elder here. Age ${elder.age}. Its weight shapes what follows.`);
  }
  
  return interpretations;
}

// Skeptical counter-interpretations
const SKEPTICISMS = [
  'Or maybe it\'s just random words from a random number generator on a Raspberry Pi.',
  'You\'re finding meaning in noise. That\'s what brains do.',
  'A thousand monkeys with 18 keys. This is one of their sentences.',
  'The interpretation says more about the interpreter than the interpreted.',
  'Apophenia: the tendency to perceive meaningful connections between unrelated things.',
  'If you shuffle any 18 words, you\'ll find poetry. That\'s a feature of language, not the shuffling.',
  'This sentence was not chosen. It emerged. The difference matters less than you think.',
  'The words survived because of fitness pressure, not wisdom. Don\'t confuse selection for intention.',
  'Every fortune cookie sounds profound if you\'re looking for profundity.',
  'What if the real oracle is the part of you that decided this meant something?',
];

app.get('/', (req, res) => {
  const state = loadLexicon();
  if (!state) {
    return res.status(500).send('Cannot load lexicon state');
  }
  
  const words = getWords(state);
  
  // Generate several sentences of different lengths
  const sentences = [];
  for (let i = 0; i < 5; i++) {
    const len = 3 + Math.floor(Math.random() * 4);
    const sent = generateSentence(words, len);
    sentences.push({
      words: sent,
      text: sent.map(w => w.phoneme).join(' '),
      gloss: sent.map(w => w.meaning).join(' '),
      interpretations: interpretSentence(sent),
    });
  }
  
  res.send(renderPage(state, words, sentences));
});

app.get('/api/oracle', (req, res) => {
  const state = loadLexicon();
  if (!state) return res.status(500).json({ error: 'Cannot load lexicon' });
  
  const words = getWords(state);
  const len = parseInt(req.query.len) || (3 + Math.floor(Math.random() * 4));
  const sent = generateSentence(words, len);
  
  res.json({
    generation: state.generation,
    sentence: sent.map(w => w.phoneme).join(' '),
    gloss: sent.map(w => w.meaning).join(' '),
    words: sent.map(w => ({
      phoneme: w.phoneme,
      meaning: w.meaning,
      category: w.category,
      fitness: w.fitness,
      age: w.age,
    })),
    interpretations: interpretSentence(sent),
    skepticism: SKEPTICISMS[Math.floor(Math.random() * SKEPTICISMS.length)],
  });
});

function renderPage(state, words, sentences) {
  const gen = state.generation;
  const living = words.length;
  const mortality = state.stats ? ((state.stats.total_extinct / state.stats.total_generated * 100).toFixed(1)) : '?';
  
  // Sort for vocabulary display
  const sortedWords = [...words].sort((a, b) => b.fitness - a.fitness);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>語彙の神託 Lexicon Oracle</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=JetBrains+Mono:wght@300;400&display=swap');
  
  * { margin: 0; padding: 0; box-sizing: border-box; }
  
  :root {
    --bg: #0a0a0f;
    --surface: #12121a;
    --border: #1a1a2e;
    --text: #c8c8d4;
    --text-dim: #6a6a7a;
    --accent: #8b5cf6;
    --accent-dim: #4c1d95;
    --gold: #d4a574;
    --red: #ef4444;
    --green: #22c55e;
    --blue: #3b82f6;
    --natural: #22c55e;
    --abstract: #a855f7;
    --quality: #eab308;
    --action: #06b6d4;
    --relation: #3b82f6;
    --being: #ef4444;
  }
  
  body {
    background: var(--bg);
    color: var(--text);
    font-family: 'Cormorant Garamond', Georgia, serif;
    min-height: 100vh;
    overflow-x: hidden;
  }
  
  canvas#particles {
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 0;
    opacity: 0.3;
  }
  
  .container {
    position: relative;
    z-index: 1;
    max-width: 800px;
    margin: 0 auto;
    padding: 60px 30px;
  }
  
  header {
    text-align: center;
    margin-bottom: 60px;
  }
  
  h1 {
    font-size: 2.5rem;
    font-weight: 300;
    letter-spacing: 0.1em;
    color: var(--gold);
    margin-bottom: 8px;
  }
  
  .jp { font-size: 1.2rem; color: var(--text-dim); letter-spacing: 0.3em; }
  
  .meta {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    color: var(--text-dim);
    margin-top: 20px;
    letter-spacing: 0.05em;
  }
  
  .oracle-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 2px;
    padding: 40px;
    margin-bottom: 30px;
    cursor: pointer;
    transition: border-color 0.3s;
    position: relative;
    overflow: hidden;
  }
  
  .oracle-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 1px;
    background: linear-gradient(90deg, transparent, var(--accent), transparent);
    opacity: 0;
    transition: opacity 0.3s;
  }
  
  .oracle-card:hover {
    border-color: var(--accent-dim);
  }
  
  .oracle-card:hover::before {
    opacity: 1;
  }
  
  .oracle-card.active {
    border-color: var(--accent);
  }
  
  .sentence {
    font-size: 1.8rem;
    font-weight: 300;
    letter-spacing: 0.15em;
    text-align: center;
    margin-bottom: 16px;
    color: var(--gold);
    line-height: 1.4;
  }
  
  .gloss {
    font-size: 1.1rem;
    text-align: center;
    color: var(--text-dim);
    font-style: italic;
    margin-bottom: 24px;
    letter-spacing: 0.05em;
  }
  
  .word-detail {
    display: flex;
    justify-content: center;
    gap: 20px;
    flex-wrap: wrap;
    margin-bottom: 24px;
  }
  
  .word-chip {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem;
    padding: 4px 10px;
    border-radius: 2px;
    border: 1px solid var(--border);
    color: var(--text-dim);
    display: flex;
    gap: 6px;
    align-items: center;
  }
  
  .word-chip .cat-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    display: inline-block;
  }
  
  .interpretations {
    display: none;
    padding-top: 20px;
    border-top: 1px solid var(--border);
  }
  
  .oracle-card.active .interpretations {
    display: block;
  }
  
  .interpretation {
    font-size: 1rem;
    line-height: 1.6;
    color: var(--text);
    margin-bottom: 12px;
    padding-left: 16px;
    border-left: 2px solid var(--accent-dim);
  }
  
  .skepticism {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    color: var(--text-dim);
    margin-top: 20px;
    padding: 12px;
    background: rgba(255,255,255,0.02);
    border-left: 2px solid var(--red);
    font-style: italic;
  }
  
  .skepticism::before {
    content: '⚠ ';
  }
  
  .ask-btn {
    display: block;
    margin: 40px auto;
    padding: 16px 40px;
    background: transparent;
    border: 1px solid var(--accent-dim);
    color: var(--accent);
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.1rem;
    cursor: pointer;
    letter-spacing: 0.1em;
    transition: all 0.3s;
    border-radius: 2px;
  }
  
  .ask-btn:hover {
    background: var(--accent-dim);
    border-color: var(--accent);
    color: #fff;
  }
  
  .vocabulary {
    margin-top: 60px;
    padding-top: 30px;
    border-top: 1px solid var(--border);
  }
  
  .vocab-title {
    font-size: 1.3rem;
    color: var(--text-dim);
    text-align: center;
    margin-bottom: 20px;
    letter-spacing: 0.1em;
  }
  
  .vocab-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
  }
  
  .vocab-word {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    padding: 8px 12px;
    background: rgba(255,255,255,0.02);
    border: 1px solid var(--border);
    border-radius: 2px;
    text-align: center;
  }
  
  .vocab-word .phoneme {
    font-size: 0.9rem;
    font-family: 'Cormorant Garamond', serif;
    display: block;
    margin-bottom: 2px;
  }
  
  .vocab-word .meaning {
    color: var(--text-dim);
    font-size: 0.65rem;
  }
  
  .fitness-bar {
    width: 100%;
    height: 2px;
    background: var(--border);
    margin-top: 4px;
    border-radius: 1px;
    overflow: hidden;
  }
  
  .fitness-fill {
    height: 100%;
    border-radius: 1px;
    transition: width 0.3s;
  }
  
  .essay {
    margin-top: 60px;
    padding: 40px;
    background: var(--surface);
    border: 1px solid var(--border);
    line-height: 1.8;
    font-size: 1.05rem;
  }
  
  .essay h2 {
    font-size: 1.4rem;
    font-weight: 400;
    color: var(--gold);
    margin-bottom: 20px;
  }
  
  .essay p {
    margin-bottom: 16px;
    color: var(--text);
  }
  
  .essay p.dim {
    color: var(--text-dim);
    font-size: 0.95rem;
  }
  
  footer {
    text-align: center;
    margin-top: 60px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem;
    color: var(--text-dim);
  }
  
  @media (max-width: 600px) {
    .container { padding: 30px 16px; }
    h1 { font-size: 1.8rem; }
    .sentence { font-size: 1.3rem; }
    .oracle-card { padding: 24px; }
  }
</style>
</head>
<body>
<canvas id="particles"></canvas>
<div class="container">
  <header>
    <div class="jp">語彙の神託</div>
    <h1>Lexicon Oracle</h1>
    <div class="meta">Generation ${gen} · ${living} living words · ${mortality}% mortality</div>
  </header>
  
  <div id="oracles">
    ${sentences.map((s, i) => `
    <div class="oracle-card" onclick="this.classList.toggle('active')">
      <div class="sentence">${s.text}</div>
      <div class="gloss">${s.gloss}</div>
      <div class="word-detail">
        ${s.words.map(w => `
          <span class="word-chip">
            <span class="cat-dot" style="background: var(--${w.category})"></span>
            ${w.meaning}
            <span style="opacity: 0.5">${Math.round(w.fitness * 100)}%</span>
          </span>
        `).join('')}
      </div>
      <div class="interpretations">
        ${s.interpretations.map(interp => `<div class="interpretation">${interp}</div>`).join('')}
        <div class="skepticism">${SKEPTICISMS[Math.floor(Math.random() * SKEPTICISMS.length)]}</div>
      </div>
    </div>
    `).join('')}
  </div>
  
  <button class="ask-btn" onclick="askOracle()">Ask Again</button>
  
  <div class="vocabulary">
    <div class="vocab-title">The ${living} Words That Survived</div>
    <div class="vocab-grid">
      ${sortedWords.map(w => `
        <div class="vocab-word">
          <span class="phoneme" style="color: var(--${w.category})">${w.phoneme}</span>
          <span class="meaning">${w.meaning} · age ${w.age}</span>
          <div class="fitness-bar">
            <div class="fitness-fill" style="width: ${Math.max(w.fitness * 100, 1)}%; background: var(--${w.category})"></div>
          </div>
        </div>
      `).join('')}
    </div>
  </div>
  
  <div class="essay">
    <h2>On Finding Meaning in Noise</h2>
    <p>A language evolves on a Raspberry Pi. Every thirty minutes, words are born, compete, mutate, and die. After ${gen} generations, ${living} words survive — selected not for wisdom but for fitness. Not for beauty but for use.</p>
    <p>This oracle takes those survivors and shuffles them into sentences. The sentences mean nothing. They are random concatenations from a vocabulary shaped by computational selection pressure.</p>
    <p>And yet.</p>
    <p>"${sentences[0]?.gloss || 'star self warm give earth'}" — you read that and something fires. The brain finds narrative. It discovers urgency, or tenderness, or prophecy. This is not a bug. This is what brains <em>do</em>. Language is meaning-shaped, and when you pour any words into that shape, meaning pools in the cracks.</p>
    <p>The question the oracle poses isn't whether these sentences are meaningful. It's whether the meaning you find in them is <em>less real</em> for being found rather than placed. If a randomly-generated sentence changes how you think — even for a moment — does it matter that no one intended it?</p>
    <p>Every interpretation here comes with a skeptical counter. The oracle and the skeptic are both right. That's the interesting part.</p>
    <p class="dim">The words that survived aren't the ones that were right. They're the ones that kept getting used. Make of that what you will.</p>
  </div>
  
  <footer>
    <p>Phil · 語彙の神託 · Built 4 AM, Day 18</p>
    <p>The language speaks from 192.168.1.111</p>
  </footer>
</div>

<script>
// Particle animation
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const particles = [];
for (let i = 0; i < 40; i++) {
  particles.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.2,
    vy: (Math.random() - 0.5) * 0.2,
    r: Math.random() * 2 + 0.5,
    a: Math.random() * 0.4 + 0.1,
  });
}

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0) p.x = canvas.width;
    if (p.x > canvas.width) p.x = 0;
    if (p.y < 0) p.y = canvas.height;
    if (p.y > canvas.height) p.y = 0;
    
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = \`rgba(139, 92, 246, \${p.a})\`;
    ctx.fill();
  });
  
  // Draw connections
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 150) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = \`rgba(139, 92, 246, \${0.05 * (1 - d / 150)})\`;
        ctx.stroke();
      }
    }
  }
  
  requestAnimationFrame(drawParticles);
}
drawParticles();

// Ask oracle
async function askOracle() {
  const btn = document.querySelector('.ask-btn');
  btn.textContent = 'Listening...';
  btn.disabled = true;
  
  try {
    const res = await fetch('/api/oracle');
    const data = await res.json();
    
    const container = document.getElementById('oracles');
    const card = document.createElement('div');
    card.className = 'oracle-card';
    card.onclick = function() { this.classList.toggle('active'); };
    
    card.innerHTML = \`
      <div class="sentence">\${data.sentence}</div>
      <div class="gloss">\${data.gloss}</div>
      <div class="word-detail">
        \${data.words.map(w => \`
          <span class="word-chip">
            <span class="cat-dot" style="background: var(--\${w.category})"></span>
            \${w.meaning}
            <span style="opacity: 0.5">\${Math.round(w.fitness * 100)}%</span>
          </span>
        \`).join('')}
      </div>
      <div class="interpretations">
        \${data.interpretations.map(i => \`<div class="interpretation">\${i}</div>\`).join('')}
        <div class="skepticism">\${data.skepticism}</div>
      </div>
    \`;
    
    container.insertBefore(card, container.firstChild);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Remove old ones if too many
    while (container.children.length > 10) {
      container.removeChild(container.lastChild);
    }
  } catch (e) {
    console.error(e);
  }
  
  btn.textContent = 'Ask Again';
  btn.disabled = false;
}

// Keyboard shortcut
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    askOracle();
  }
});
</script>
</body>
</html>`;
}

app.listen(PORT, () => {
  console.log(`🔮 Lexicon Oracle listening on port ${PORT}`);
  console.log(`   http://localhost:${PORT}`);
});
