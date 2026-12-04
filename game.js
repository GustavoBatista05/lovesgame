const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Telas
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const victoryScreen = document.getElementById('victory-screen');

// HUD
const monthDisplay = document.getElementById('month-display');
const livesDisplay = document.getElementById('lives-display');
const progressBar = document.getElementById('progress-bar');
const monthBanner = document.getElementById('month-banner');
const failMonthSpan = document.getElementById('fail-month');
const gameoverReason = document.getElementById('gameover-reason');

// Botões
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('retry-btn').addEventListener('click', startGame);
document.getElementById('play-again-btn').addEventListener('click', startGame);

// Controles
const touchLeft = document.getElementById('touch-left');
const touchRight = document.getElementById('touch-right');

let moveLeft = false;
let moveRight = false;

// Eventos de toque (Mobile)
touchLeft.addEventListener('touchstart', (e) => { e.preventDefault(); moveLeft = true; }, { passive: false });
touchLeft.addEventListener('touchend', (e) => { e.preventDefault(); moveLeft = false; });
touchRight.addEventListener('touchstart', (e) => { e.preventDefault(); moveRight = true; }, { passive: false });
touchRight.addEventListener('touchend', (e) => { e.preventDefault(); moveRight = false; });

// Suporte a mouse e teclado também para testes
touchLeft.addEventListener('mousedown', () => moveLeft = true);
touchLeft.addEventListener('mouseup', () => moveLeft = false);
touchLeft.addEventListener('mouseleave', () => moveLeft = false);

touchRight.addEventListener('mousedown', () => moveRight = true);
touchRight.addEventListener('mouseup', () => moveRight = false);
touchRight.addEventListener('mouseleave', () => moveRight = false);

window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight = true;
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight = false;
});

// Nomes dos 12 meses de espera
const monthLabels = [
    "Mês 1: Só ficando...",
    "Mês 2: 'Não tô pronto ainda'",
    "Mês 3: 'Vamos com calma'",
    "Mês 4: Sinais mistos do Gustavo",
    "Mês 5: Amigas perguntando 'e aí?'",
    "Mês 6: Meio ano de paciência!",
    "Mês 7: 'Gosto muito de você, mas...'",
    "Mês 8: Haja coração, Letícia!",
    "Mês 9: Quase lá, respira fundo",
    "Mês 10: O Gustavo pensando demais",
    "Mês 11: Últimos testes de paciência",
    "Mês 12: Janeiro chegou! Coragem!"
];

// Frases dos obstáculos (Indecisões do Gustavo) e Bônus (Carinho/Paciência)
const obstaclesCatalog = [
    { emoji: "🤔", label: "Indecisão" },
    { emoji: "😰", label: "Insegurança" },
    { emoji: "🐢", label: "'Vamos com calma'" },
    { emoji: "💭", label: "Medo de errar" },
    { emoji: "🙈", label: "Enrolação" }
];

const bonusCatalog = [
    { emoji: "🌻", label: "Girassol (+Paciência)", points: 4 },
    { emoji: "💛", label: "Carinho (+Coragem)", points: 5 },
    { emoji: "🐱", label: "Mimo (+Amor)", points: 4 }
];

// Estado do Jogo
let gameRunning = false;
let animationId = null;
let lastTime = 0;
let spawnTimer = 0;
let progress = 0; // 0 a 120 (cada 10 = 1 mês)
let lives = 3;
let items = [];
let floatingTexts = [];
let gustavoPulse = 0;

const player = {
    x: 0,
    y: 0,
    width: 54,
    height: 54,
    speed: 330,
    invulnerable: 0
};

function resizeCanvas() {
    const container = document.getElementById('game-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    player.y = canvas.height - 95;
    if (player.x === 0) {
        player.x = canvas.width / 2;
    }
}

window.addEventListener('resize', resizeCanvas);

function showScreen(screen) {
    [startScreen, gameScreen, gameoverScreen, victoryScreen].forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
}

function startGame() {
    resizeCanvas();
    showScreen(gameScreen);

    progress = 0;
    lives = 3;
    items = [];
    floatingTexts = [];
    spawnTimer = 0;
    moveLeft = false;
    moveRight = false;

    player.x = canvas.width / 2;
    player.y = canvas.height - 95;
    player.invulnerable = 0;

    updateHUD();
    gameRunning = true;
    lastTime = performance.now();

    if (animationId) cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
}

function updateHUD() {
    const currentMonth = Math.min(12, Math.floor(progress / 10) + 1);
    monthDisplay.textContent = `${currentMonth} / 12`;
    monthBanner.textContent = monthLabels[currentMonth - 1];

    const hearts = "💛".repeat(Math.max(0, lives)) + "🤍".repeat(Math.max(0, 3 - lives));
    livesDisplay.textContent = hearts;

    const pct = Math.min(100, (progress / 120) * 100);
    progressBar.style.width = `${pct}%`;
}

function spawnItem() {
    const currentMonth = Math.floor(progress / 10) + 1;
    // Chance de 32% de vir um item bom (girassol/coração) e 68% obstáculo de indecisão
    const isBonus = Math.random() < 0.32;
    const margin = 36;
    const x = margin + Math.random() * (canvas.width - margin * 2);

    // Velocidade aumenta suavemente conforme os meses passam
    const baseSpeed = 190 + currentMonth * 16 + Math.random() * 60;

    if (isBonus) {
        const template = bonusCatalog[Math.floor(Math.random() * bonusCatalog.length)];
        items.push({
            x,
            y: -30,
            radius: 22,
            speed: baseSpeed * 0.9,
            type: 'bonus',
            emoji: template.emoji,
            label: template.label,
            points: template.points
        });
    } else {
        const template = obstaclesCatalog[Math.floor(Math.random() * obstaclesCatalog.length)];
        items.push({
            x,
            y: -30,
            radius: 23,
            speed: baseSpeed,
            type: 'obstacle',
            emoji: template.emoji,
            label: template.label
        });
    }
}

function addFloatingText(x, y, text, color) {
    floatingTexts.push({
        x,
        y,
        text,
        color,
        alpha: 1,
        vy: -55
    });
}

function update(dt) {
    // Avanço natural do tempo (1 ano = ~30 segundos jogando + bônus aceleram)
    progress += dt * 3.6;

    if (progress >= 120) {
        winGame();
        return;
    }

    // Movimento da Letícia
    if (moveLeft) player.x -= player.speed * dt;
    if (moveRight) player.x += player.speed * dt;

    // Limites da tela
    const halfW = player.width / 2;
    if (player.x < halfW + 10) player.x = halfW + 10;
    if (player.x > canvas.width - halfW - 10) player.x = canvas.width - halfW - 10;

    if (player.invulnerable > 0) {
        player.invulnerable -= dt;
    }

    // Spawn de itens
    const currentMonth = Math.floor(progress / 10) + 1;
    const spawnInterval = Math.max(0.42, 0.85 - currentMonth * 0.032);
    spawnTimer += dt;
    if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnItem();
    }

    // Atualiza itens caindo
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        item.y += item.speed * dt;

        // Colisão simples por distância
        const dx = item.x - player.x;
        const dy = item.y - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < item.radius + 24) {
            if (item.type === 'bonus') {
                progress += item.points;
                if (lives < 3 && Math.random() < 0.35) {
                    lives++;
                    addFloatingText(player.x, player.y - 35, "+1 Paciência 💛", "#E64980");
                } else {
                    addFloatingText(player.x, player.y - 35, item.label, "#D97706");
                }
                if (navigator.vibrate) navigator.vibrate(25);
            } else if (player.invulnerable <= 0) {
                lives--;
                player.invulnerable = 1.1;
                addFloatingText(player.x, player.y - 35, item.label + "!", "#C92A2A");
                if (navigator.vibrate) navigator.vibrate([80, 40, 80]);

                if (lives <= 0) {
                    loseGame(currentMonth, item.label);
                    return;
                }
            }
            items.splice(i, 1);
            continue;
        }

        if (item.y > canvas.height + 40) {
            items.splice(i, 1);
        }
    }

    // Atualiza textos flutuantes
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.alpha -= dt * 1.1;
        if (ft.alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }

    gustavoPulse += dt * 4;
    updateHUD();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fundo decorativo suave (linhas de calendário/tempo)
    ctx.strokeStyle = "rgba(245, 159, 0, 0.08)";
    ctx.lineWidth = 2;
    for (let y = 110; y < canvas.height; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Gustavo lá no topo esperando tomar coragem (fica mais perto nos últimos meses!)
    const ratio = Math.min(1, progress / 120);
    const gustavoY = 118 + ratio * 35;
    const scale = 1 + Math.sin(gustavoPulse) * 0.05;

    ctx.save();
    ctx.translate(canvas.width / 2, gustavoY);
    ctx.scale(scale, scale);

    // Aura de amor crescendo
    ctx.fillStyle = `rgba(252, 196, 25, ${0.18 + ratio * 0.25})`;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + ratio * 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "34px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ratio > 0.8 ? "🥹💍" : "🧑🏻", 0, -2);

    ctx.font = "bold 12px Nunito, sans-serif";
    ctx.fillStyle = "#5C4200";
    ctx.fillText(ratio > 0.8 ? "Gustavo (Quase pedindo!)" : "Gustavo (Pensando...)", 0, 26);
    ctx.restore();

    // Desenha itens caindo
    items.forEach(item => {
        ctx.save();
        ctx.translate(item.x, item.y);

        // Círculo de fundo para boa leitura no celular
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fillStyle = item.type === 'bonus' ? "rgba(255, 249, 219, 0.95)" : "rgba(255, 235, 238, 0.95)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = item.type === 'bonus' ? "#FCC419" : "#FF8787";
        ctx.stroke();

        ctx.font = "24px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.emoji, 0, 1);
        ctx.restore();
    });

    // Desenha a Letícia (Jogadora)
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) {
        ctx.globalAlpha = 0.45;
    }

    // Base luminosa
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fillStyle = "#FFF3BF";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#F59F00";
    ctx.stroke();

    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👩🏻‍🎨", 0, -2);

    // Etiqueta com nome
    ctx.fillStyle = "#F59F00";
    ctx.beginPath();
    ctx.roundRect(-30, 22, 60, 18, 9);
    ctx.fill();

    ctx.fillStyle = "#3B2800";
    ctx.font = "bold 11px Nunito, sans-serif";
    ctx.fillText("Letícia 🌻", 0, 31);
    ctx.restore();

    // Desenha textos flutuantes
    floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = "800 14px Nunito, sans-serif";
        ctx.fillStyle = ft.color;
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    });
}

function gameLoop(timestamp) {
    if (!gameRunning) return;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    if (gameRunning) {
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

function loseGame(month, reason) {
    gameRunning = false;
    failMonthSpan.textContent = month;
    gameoverReason.innerHTML = `O Gustavo travou com <strong>"${reason}"</strong> no <strong>mês ${month}</strong> e a paciência esgotou.`;
    showScreen(gameoverScreen);
}

function winGame() {
    gameRunning = false;
    updateHUD();
    showScreen(victoryScreen);
}
