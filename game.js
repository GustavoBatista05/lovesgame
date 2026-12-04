const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Elementos de UI
const monthDisplay = document.getElementById('month-display');
const patienceBar = document.getElementById('patience-bar');
const courageBar = document.getElementById('courage-bar');
const statusMessage = document.getElementById('status-message');

const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const victoryScreen = document.getElementById('victory-screen');
const finalScoreEl = document.getElementById('final-score');

const startBtn = document.getElementById('start-btn');
const retryBtn = document.getElementById('retry-btn');
const replayBtn = document.getElementById('replay-btn');

// Controles Mobile
const btnUp = document.getElementById('btn-up');
const btnDown = document.getElementById('btn-down');
const btnHug = document.getElementById('btn-hug');

// Narrativa dos 12 meses de "apenas ficantes"
const monthStories = [
    { month: 1, title: "Mês 1 — Primeiros Encontros", text: "Gustavo: 'A gente tá só ficando, né? Sem rótulos...' | Letícia apenas sorri com calma." },
    { month: 2, title: "Mês 2 — Conversas de Madrugada", text: "Eles conversam todos os dias, mas o Gustavo ainda trava na hora de falar sério." },
    { month: 3, title: "Mês 3 — Ciúmes Disfarçado", text: "Gustavo age como namorado, mas diz que 'ainda precisa pensar melhor'." },
    { month: 4, title: "Mês 4 — Rotina de Casal", text: "Todo mundo já acha que eles namoram... menos o próprio Gustavo." },
    { month: 5, title: "Mês 5 — O Medo de Errar", text: "A insegurança bate forte, mas a presença leve da Letícia acalma tudo." },
    { month: 6, title: "Mês 6 — Meio Ano Ficando!", text: "6 meses! Qualquer outra teria desistido, mas a Letícia continua ali, firme." },
    { month: 7, title: "Mês 7 — Olhares que Dizem Tudo", text: "Cada saída deixa mais óbvio que o sentimento já é gigante." },
    { month: 8, title: "Mês 8 — Quase Lá...", text: "Gustavo ensaia o pedido no espelho, mas a timidez vence de novo." },
    { month: 9, title: "Mês 9 — Paciência de Ouro", text: "Letícia mostra que amor de verdade não apressa, apenas acolhe." },
    { month: 10, title: "Mês 10 — As Dúvidas Diminuem", text: "As inseguranças do Gustavo finalmente começam a perder força." },
    { month: 11, title: "Mês 11 — Contagem Regressiva", text: "Falta pouco! O coração do Gustavo já sabe a resposta." },
    { month: 12, title: "Mês 12 — 365 Dias Depois!", text: "Último mês! Hora de vencer a insegurança de vez e pedir em namoro!" }
];

// Estado do jogo
let gameState = 'START'; // START, PLAYING, GAMEOVER, VICTORY
let animationId = null;
let lastTime = 0;

const state = {
    elapsedSeconds: 0,
    totalDuration: 60, // 60 segundos = 12 meses (5s por mês)
    currentMonth: 1,
    patience: 100,
    courage: 10,
    memoriesCollected: 0,
    hugCooldown: 0,
    spawnTimer: 0,
    particles: [],
    items: [],
    waves: []
};

// Personagem Letícia (controlável)
const leticia = {
    x: 115,
    y: 220,
    radius: 26,
    speed: 310,
    vy: 0
};

// Personagem Gustavo (do lado direito, esperando coragem)
const gustavo = {
    x: 745,
    y: 220,
    radius: 28,
    bobOffset: 0
};

// Controles de teclado
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    KeyW: false,
    KeyS: false
};

window.addEventListener('keydown', (e) => {
    if (e.code in keys) {
        keys[e.code] = true;
        e.preventDefault();
    }
    if (e.code === 'Space' && gameState === 'PLAYING') {
        e.preventDefault();
        triggerPatienceWave();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code in keys) {
        keys[e.code] = false;
    }
});

// Botões mobile
btnUp.addEventListener('touchstart', (e) => { e.preventDefault(); keys.ArrowUp = true; });
btnUp.addEventListener('touchend', () => { keys.ArrowUp = false; });
btnDown.addEventListener('touchstart', (e) => { e.preventDefault(); keys.ArrowDown = true; });
btnDown.addEventListener('touchend', () => { keys.ArrowDown = false; });
btnHug.addEventListener('click', () => {
    if (gameState === 'PLAYING') triggerPatienceWave();
});

// Iniciar / Reiniciar
startBtn.addEventListener('click', startGame);
retryBtn.addEventListener('click', startGame);
replayBtn.addEventListener('click', startGame);

function startGame() {
    state.elapsedSeconds = 0;
    state.currentMonth = 1;
    state.patience = 100;
    state.courage = 10;
    state.memoriesCollected = 0;
    state.hugCooldown = 0;
    state.spawnTimer = 0;
    state.particles = [];
    state.items = [];
    state.waves = [];

    leticia.y = canvas.height / 2;
    gustavo.y = canvas.height / 2;

    startScreen.classList.remove('active');
    gameoverScreen.classList.remove('active');
    victoryScreen.classList.remove('active');

    updateMonthUI(1);
    updateHUD();

    gameState = 'PLAYING';
    lastTime = performance.now();
    if (animationId) cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
}

function triggerPatienceWave() {
    if (state.hugCooldown > 0) return;

    state.hugCooldown = 1.6; // 1.6s de recarga
    state.waves.push({
        x: leticia.x + 20,
        y: leticia.y,
        radius: 15,
        maxRadius: 210,
        alpha: 0.9
    });

    spawnFloatingText(leticia.x, leticia.y - 35, "Calma, eu espero 💛", "#d97706");
}

function spawnItem() {
    const margin = 52;
    const y = margin + Math.random() * (canvas.height - margin * 2);
    const difficulty = 1 + (state.currentMonth * 0.06);

    // 55% chances de item bom, 45% de dúvida/insegurança do Gustavo
    const isPositive = Math.random() < 0.55;

    if (isPositive) {
        const goodTypes = [
            { kind: 'sunflower', emoji: '🌻', label: '+Coragem', speed: 190 * difficulty, radius: 20 },
            { kind: 'heart', emoji: '💛', label: '+Paciência', speed: 210 * difficulty, radius: 19 },
            { kind: 'date', emoji: '🍦', label: 'Rolê Juntos!', speed: 200 * difficulty, radius: 20 }
        ];
        const chosen = goodTypes[Math.floor(Math.random() * goodTypes.length)];
        state.items.push({
            x: gustavo.x - 30,
            y,
            positive: true,
            ...chosen
        });
    } else {
        const doubtTypes = [
            { kind: 'indecision', emoji: '💭', text: 'E se...?', speed: 215 * difficulty, radius: 22 },
            { kind: 'insecurity', emoji: '🌧️', text: 'Insegurança', speed: 235 * difficulty, radius: 22 },
            { kind: 'excuse', emoji: '🐢', text: 'Sem rótulos', speed: 195 * difficulty, radius: 22 }
        ];
        const chosen = doubtTypes[Math.floor(Math.random() * doubtTypes.length)];
        state.items.push({
            x: gustavo.x - 30,
            y,
            positive: false,
            ...chosen
        });
    }
}

function spawnFloatingText(x, y, text, color) {
    state.particles.push({
        x,
        y,
        text,
        color,
        alpha: 1,
        vy: -38
    });
}

function updateMonthUI(month) {
    const info = monthStories[Math.min(month - 1, 11)];
    monthDisplay.textContent = `Mês ${month} / 12`;
    statusMessage.textContent = `${info.title}: ${info.text}`;
}

function updateHUD() {
    patienceBar.style.width = `${Math.max(0, Math.min(100, state.patience))}%`;
    courageBar.style.width = `${Math.max(0, Math.min(100, state.courage))}%`;
}

function update(dt) {
    state.elapsedSeconds += dt;

    if (state.hugCooldown > 0) {
        state.hugCooldown = Math.max(0, state.hugCooldown - dt);
    }

    // Cálculo do mês atual (1 a 12)
    const computedMonth = Math.min(12, Math.floor((state.elapsedSeconds / state.totalDuration) * 12) + 1);
    if (computedMonth !== state.currentMonth) {
        state.currentMonth = computedMonth;
        updateMonthUI(state.currentMonth);
        spawnFloatingText(canvas.width / 2, 70, `📅 Chegamos ao Mês ${state.currentMonth}!`, "#b45309");
    }

    // Movimento da Letícia
    let moveDir = 0;
    if (keys.ArrowUp || keys.KeyW) moveDir -= 1;
    if (keys.ArrowDown || keys.KeyS) moveDir += 1;

    leticia.y += moveDir * leticia.speed * dt;
    leticia.y = Math.max(45, Math.min(canvas.height - 45, leticia.y));

    // Movimento suave do Gustavo (acompanha levemente a altura da Letícia, mas hesita)
    gustavo.bobOffset += dt * 3;
    const targetY = canvas.height / 2 + Math.sin(gustavo.bobOffset * 0.7) * 95;
    gustavo.y += (targetY - gustavo.y) * 2.2 * dt;

    // Spawn de itens e pensamentos
    state.spawnTimer += dt;
    const spawnInterval = Math.max(0.55, 1.05 - state.currentMonth * 0.035);
    if (state.spawnTimer >= spawnInterval) {
        state.spawnTimer = 0;
        spawnItem();
    }

    // Atualizar ondas de paciência
    for (let i = state.waves.length - 1; i >= 0; i--) {
        const w = state.waves[i];
        w.radius += 340 * dt;
        w.alpha -= 1.3 * dt;

        // Dissipa nuvens de insegurança no alcance
        for (let j = state.items.length - 1; j >= 0; j--) {
            const item = state.items[j];
            if (!item.positive) {
                const dist = Math.hypot(item.x - w.x, item.y - w.y);
                if (dist <= w.radius + item.radius) {
                    spawnFloatingText(item.x, item.y, "Dúvida dissipada! ✨", "#10b981");
                    state.courage = Math.min(100, state.courage + 3);
                    state.items.splice(j, 1);
                }
            }
        }

        if (w.alpha <= 0 || w.radius >= w.maxRadius) {
            state.waves.splice(i, 1);
        }
    }

    // Atualizar itens
    for (let i = state.items.length - 1; i >= 0; i--) {
        const item = state.items[i];
        item.x -= item.speed * dt;

        // Colisão com a Letícia
        const dist = Math.hypot(item.x - leticia.x, item.y - leticia.y);
        if (dist < item.radius + leticia.radius) {
            if (item.positive) {
                state.memoriesCollected += 1;
                state.courage = Math.min(100, state.courage + 6.5);
                state.patience = Math.min(100, state.patience + 4);
                spawnFloatingText(leticia.x + 25, leticia.y - 20, item.label, "#ec4899");
            } else {
                state.patience -= 16;
                spawnFloatingText(leticia.x + 25, leticia.y - 20, `Ai! ${item.text}`, "#64748b");
            }
            state.items.splice(i, 1);
            continue;
        }

        if (item.x < -40) {
            state.items.splice(i, 1);
        }
    }

    // Atualizar textos flutuantes
    for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.y += p.vy * dt;
        p.alpha -= 0.9 * dt;
        if (p.alpha <= 0) {
            state.particles.splice(i, 1);
        }
    }

    updateHUD();

    // Verificar derrota
    if (state.patience <= 0) {
        gameState = 'GAMEOVER';
        gameoverScreen.classList.add('active');
        return;
    }

    // Verificar vitória (completou os 12 meses ou 100% de coragem no último trimestre)
    if (state.elapsedSeconds >= state.totalDuration || (state.currentMonth >= 11 && state.courage >= 100)) {
        state.courage = 100;
        updateHUD();
        gameState = 'VICTORY';
        finalScoreEl.textContent = `Memórias & Girassóis Coletados: ${state.memoriesCollected} 🌻`;
        victoryScreen.classList.add('active');
    }
}

function drawBackground() {
    // Céu suave em degradê
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#fffbeb');
    grad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Linha tracejada conectando Letícia e Gustavo (fio invisível do destino)
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.moveTo(leticia.x, leticia.y);
    ctx.lineTo(gustavo.x, gustavo.y);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Marca d'água do mês atual ao fundo
    ctx.save();
    ctx.font = '700 84px Fredoka, sans-serif';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.09)';
    ctx.textAlign = 'center';
    ctx.fillText(`MÊS ${state.currentMonth}`, canvas.width / 2, canvas.height / 2 + 28);
    ctx.restore();
}

function drawCharacter(x, y, radius, name, roleTag, bgColor, borderColor, emoji) {
    ctx.save();

    // Sombra
    ctx.beginPath();
    ctx.ellipse(x, y + radius + 8, radius * 0.75, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 90, 50, 0.15)';
    ctx.fill();

    // Círculo do personagem
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Emoji central
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, x, y + 1);

    // Nome acima
    ctx.font = '700 14px Fredoka, sans-serif';
    ctx.fillStyle = '#3f2e18';
    ctx.fillText(name, x, y - radius - 18);

    // Subtítulo/status abaixo
    ctx.font = '600 11px Nunito, sans-serif';
    ctx.fillStyle = '#785a32';
    ctx.fillText(roleTag, x, y + radius + 22);

    ctx.restore();
}

function draw() {
    drawBackground();

    // Ondas de Paciência
    for (const w of state.waves) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 158, 11, ${w.alpha})`;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
    }

    // Personagens
    drawCharacter(
        leticia.x,
        leticia.y,
        leticia.radius,
        "Letícia 🌻",
        state.hugCooldown > 0 ? "Acolhendo..." : "Esperando com calma",
        "#fef08a",
        "#f59e0b",
        "👩🏻"
    );

    const gustavoStatus = state.courage < 45
        ? "Indeciso..."
        : state.courage < 80
            ? "Criando coragem..."
            : "Pronto pro pedido! 💍";

    drawCharacter(
        gustavo.x,
        gustavo.y,
        gustavo.radius,
        "Gustavo",
        gustavoStatus,
        "#e0f2fe",
        "#0284c7",
        "🧑🏻"
    );

    // Itens e Dúvidas
    for (const item of state.items) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        ctx.fillStyle = item.positive ? '#ffffff' : '#f1f5f9';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = item.positive ? '#fbbf24' : '#94a3b8';
        ctx.stroke();

        ctx.font = '21px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.emoji, item.x, item.y + 1);

        if (!item.positive && item.text) {
            ctx.font = '700 10px Nunito, sans-serif';
            ctx.fillStyle = '#475569';
            ctx.fillText(item.text, item.x, item.y + item.radius + 11);
        }
        ctx.restore();
    }

    // Partículas de texto
    for (const p of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '700 14px Fredoka, sans-serif';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
    }
}

function gameLoop(timestamp) {
    if (gameState !== 'PLAYING') return;

    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    draw();

    if (gameState === 'PLAYING') {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// Renderiza cenário inicial atrás do modal
draw();
