// ===== Game Configuration =====
const CONFIG = {
    canvas: {
        width: 600,
        height: 800
    },
    bird: {
        x: 150,
        width: 50,
        height: 50,
        gravity: 0.5,
        jumpStrength: -9,
        maxFallSpeed: 10,
        rotation: 0
    },
    pipes: {
        width: 80,
        gap: 200,
        speed: 3,
        spawnInterval: 1500,
        minHeight: 100,
        maxHeight: 400
    },
    ground: {
        height: 100,
        speed: 3
    }
};

// ===== Game State =====
let gameState = {
    current: 'start', // 'start', 'playing', 'gameOver'
    score: 0,
    bestScore: localStorage.getItem('bestScore') || 0,
    birdY: CONFIG.canvas.height / 2,
    birdVelocity: 0,
    birdRotation: 0,
    pipes: [],
    groundOffset: 0,
    lastPipeTime: 0,
    customBirdImage: null,
    backgroundMusic: null,
    isMuted: false
};

// ===== DOM Elements =====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const hud = document.getElementById('hud');
const currentScoreEl = document.getElementById('currentScore');
const finalScoreEl = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');
const birdImageInput = document.getElementById('birdImage');
const bgMusicInput = document.getElementById('bgMusic');
const birdImageNameEl = document.getElementById('birdImageName');
const musicNameEl = document.getElementById('musicName');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const menuBtn = document.getElementById('menuBtn');
const muteBtn = document.getElementById('muteBtn');
const soundOnIcon = document.getElementById('soundOnIcon');
const soundOffIcon = document.getElementById('soundOffIcon');
const backgroundMusicEl = document.getElementById('backgroundMusic');

// ===== Canvas Setup =====
function resizeCanvas() {
    const wrapper = canvas.parentElement;
    const rect = wrapper.getBoundingClientRect();
    canvas.width = CONFIG.canvas.width;
    canvas.height = CONFIG.canvas.height;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ===== File Upload Handlers =====
birdImageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                gameState.customBirdImage = img;
                birdImageNameEl.textContent = file.name;
                birdImageNameEl.style.color = '#4facfe';
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

bgMusicInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        backgroundMusicEl.src = url;
        gameState.backgroundMusic = backgroundMusicEl;
        musicNameEl.textContent = file.name;
        musicNameEl.style.color = '#4facfe';
    }
});

// ===== Default Bird Image =====
function createDefaultBird() {
    const birdCanvas = document.createElement('canvas');
    birdCanvas.width = 50;
    birdCanvas.height = 50;
    const birdCtx = birdCanvas.getContext('2d');
    
    // Draw a simple bird
    birdCtx.fillStyle = '#FFD700';
    birdCtx.beginPath();
    birdCtx.arc(25, 25, 20, 0, Math.PI * 2);
    birdCtx.fill();
    
    // Eye
    birdCtx.fillStyle = '#000';
    birdCtx.beginPath();
    birdCtx.arc(30, 20, 3, 0, Math.PI * 2);
    birdCtx.fill();
    
    // Beak
    birdCtx.fillStyle = '#FF6347';
    birdCtx.beginPath();
    birdCtx.moveTo(40, 25);
    birdCtx.lineTo(50, 22);
    birdCtx.lineTo(50, 28);
    birdCtx.closePath();
    birdCtx.fill();
    
    // Wing
    birdCtx.fillStyle = '#FFA500';
    birdCtx.beginPath();
    birdCtx.ellipse(20, 30, 10, 5, Math.PI / 4, 0, Math.PI * 2);
    birdCtx.fill();
    
    const img = new Image();
    img.src = birdCanvas.toDataURL();
    return img;
}

// ===== Drawing Functions =====
function drawBackground() {
    // Sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    
    // Clouds
    drawClouds();
}

function drawClouds() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    
    const clouds = [
        { x: 100, y: 100, size: 40 },
        { x: 350, y: 150, size: 50 },
        { x: 500, y: 80, size: 35 }
    ];
    
    clouds.forEach(cloud => {
        ctx.beginPath();
        ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.size * 0.7, cloud.y, cloud.size * 0.8, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.size * 1.4, cloud.y, cloud.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawGround() {
    const groundY = CONFIG.canvas.height - CONFIG.ground.height;
    
    // Ground
    ctx.fillStyle = '#DEB887';
    ctx.fillRect(0, groundY, CONFIG.canvas.width, CONFIG.ground.height);
    
    // Ground pattern
    ctx.fillStyle = '#D2691E';
    for (let i = 0; i < CONFIG.canvas.width; i += 40) {
        const x = (i + gameState.groundOffset) % CONFIG.canvas.width;
        ctx.fillRect(x, groundY, 30, 10);
        ctx.fillRect(x + 10, groundY + 15, 10, 10);
    }
    
    // Grass
    ctx.fillStyle = '#228B22';
    for (let i = 0; i < CONFIG.canvas.width; i += 20) {
        const x = (i + gameState.groundOffset) % CONFIG.canvas.width;
        ctx.fillRect(x, groundY - 5, 2, 10);
        ctx.fillRect(x + 5, groundY - 8, 2, 13);
        ctx.fillRect(x + 10, groundY - 6, 2, 11);
    }
}

function drawBird() {
    ctx.save();
    ctx.translate(CONFIG.bird.x + CONFIG.bird.width / 2, gameState.birdY + CONFIG.bird.height / 2);
    
    // Rotate bird based on velocity
    const rotation = Math.min(Math.max(gameState.birdVelocity * 0.05, -0.5), 0.5);
    ctx.rotate(rotation);
    
    const birdImage = gameState.customBirdImage || createDefaultBird();
    ctx.drawImage(
        birdImage,
        -CONFIG.bird.width / 2,
        -CONFIG.bird.height / 2,
        CONFIG.bird.width,
        CONFIG.bird.height
    );
    
    ctx.restore();
}

function drawPipes() {
    gameState.pipes.forEach(pipe => {
        // Top pipe
        const topGradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + CONFIG.pipes.width, 0);
        topGradient.addColorStop(0, '#5cb85c');
        topGradient.addColorStop(0.5, '#6cd66c');
        topGradient.addColorStop(1, '#5cb85c');
        
        ctx.fillStyle = topGradient;
        ctx.fillRect(pipe.x, 0, CONFIG.pipes.width, pipe.topHeight);
        
        // Top pipe cap
        ctx.fillStyle = '#4a9d4a';
        ctx.fillRect(pipe.x - 5, pipe.topHeight - 30, CONFIG.pipes.width + 10, 30);
        
        // Bottom pipe
        const bottomY = pipe.topHeight + CONFIG.pipes.gap;
        const bottomGradient = ctx.createLinearGradient(pipe.x, bottomY, pipe.x + CONFIG.pipes.width, CONFIG.canvas.height);
        bottomGradient.addColorStop(0, '#5cb85c');
        bottomGradient.addColorStop(0.5, '#6cd66c');
        bottomGradient.addColorStop(1, '#5cb85c');
        
        ctx.fillStyle = bottomGradient;
        ctx.fillRect(pipe.x, bottomY, CONFIG.pipes.width, CONFIG.canvas.height - bottomY);
        
        // Bottom pipe cap
        ctx.fillStyle = '#4a9d4a';
        ctx.fillRect(pipe.x - 5, bottomY, CONFIG.pipes.width + 10, 30);
        
        // Pipe highlights
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(pipe.x + 5, 0, 10, pipe.topHeight);
        ctx.fillRect(pipe.x + 5, bottomY, 10, CONFIG.canvas.height - bottomY);
    });
}

// ===== Game Logic =====
function jump() {
    if (gameState.current === 'playing') {
        gameState.birdVelocity = CONFIG.bird.jumpStrength;
    }
}

function updateBird() {
    gameState.birdVelocity += CONFIG.bird.gravity;
    gameState.birdVelocity = Math.min(gameState.birdVelocity, CONFIG.bird.maxFallSpeed);
    gameState.birdY += gameState.birdVelocity;
    
    // Check ground collision
    const groundY = CONFIG.canvas.height - CONFIG.ground.height;
    if (gameState.birdY + CONFIG.bird.height >= groundY) {
        gameOver();
    }
    
    // Check ceiling collision
    if (gameState.birdY <= 0) {
        gameState.birdY = 0;
        gameState.birdVelocity = 0;
    }
}

function updatePipes(timestamp) {
    // Spawn new pipes
    if (timestamp - gameState.lastPipeTime > CONFIG.pipes.spawnInterval) {
        const topHeight = Math.random() * (CONFIG.pipes.maxHeight - CONFIG.pipes.minHeight) + CONFIG.pipes.minHeight;
        gameState.pipes.push({
            x: CONFIG.canvas.width,
            topHeight: topHeight,
            scored: false
        });
        gameState.lastPipeTime = timestamp;
    }
    
    // Move and check pipes
    gameState.pipes.forEach((pipe, index) => {
        pipe.x -= CONFIG.pipes.speed;
        
        // Check collision
        if (checkCollision(pipe)) {
            gameOver();
        }
        
        // Update score
        if (!pipe.scored && pipe.x + CONFIG.pipes.width < CONFIG.bird.x) {
            pipe.scored = true;
            gameState.score++;
            currentScoreEl.textContent = gameState.score;
        }
        
        // Remove off-screen pipes
        if (pipe.x + CONFIG.pipes.width < 0) {
            gameState.pipes.splice(index, 1);
        }
    });
}

function checkCollision(pipe) {
    const birdLeft = CONFIG.bird.x;
    const birdRight = CONFIG.bird.x + CONFIG.bird.width;
    const birdTop = gameState.birdY;
    const birdBottom = gameState.birdY + CONFIG.bird.height;
    
    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + CONFIG.pipes.width;
    
    // Check if bird is within pipe's x range
    if (birdRight > pipeLeft && birdLeft < pipeRight) {
        // Check if bird hits top or bottom pipe
        if (birdTop < pipe.topHeight || birdBottom > pipe.topHeight + CONFIG.pipes.gap) {
            return true;
        }
    }
    
    return false;
}

function updateGround() {
    gameState.groundOffset -= CONFIG.ground.speed;
    if (gameState.groundOffset <= -40) {
        gameState.groundOffset = 0;
    }
}

// ===== Game States =====
function startGame() {
    gameState.current = 'playing';
    gameState.score = 0;
    gameState.birdY = CONFIG.canvas.height / 2;
    gameState.birdVelocity = 0;
    gameState.pipes = [];
    gameState.lastPipeTime = 0;
    gameState.groundOffset = 0;
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    
    currentScoreEl.textContent = '0';
    
    // Play music
    if (gameState.backgroundMusic && !gameState.isMuted) {
        gameState.backgroundMusic.play().catch(e => console.log('Audio play failed:', e));
    }
    
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    if (gameState.current !== 'playing') return;
    
    gameState.current = 'gameOver';
    
    // Update best score
    if (gameState.score > gameState.bestScore) {
        gameState.bestScore = gameState.score;
        localStorage.setItem('bestScore', gameState.bestScore);
    }
    
    finalScoreEl.textContent = gameState.score;
    bestScoreEl.textContent = gameState.bestScore;
    
    hud.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
    
    // Pause music
    if (gameState.backgroundMusic) {
        gameState.backgroundMusic.pause();
    }
}

function returnToMenu() {
    gameState.current = 'start';
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    
    if (gameState.backgroundMusic) {
        gameState.backgroundMusic.pause();
        gameState.backgroundMusic.currentTime = 0;
    }
}

// ===== Game Loop =====
function gameLoop(timestamp) {
    if (gameState.current !== 'playing') return;
    
    // Clear canvas
    ctx.clearRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    
    // Draw everything
    drawBackground();
    drawPipes();
    drawGround();
    drawBird();
    
    // Update game state
    updateBird();
    updatePipes(timestamp);
    updateGround();
    
    // Continue loop
    requestAnimationFrame(gameLoop);
}

// ===== Event Listeners =====
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
menuBtn.addEventListener('click', returnToMenu);

// Jump controls
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        jump();
    }
});

canvas.addEventListener('click', jump);

// Mute button
muteBtn.addEventListener('click', () => {
    gameState.isMuted = !gameState.isMuted;
    
    if (gameState.isMuted) {
        soundOnIcon.classList.add('hidden');
        soundOffIcon.classList.remove('hidden');
        if (gameState.backgroundMusic) {
            gameState.backgroundMusic.pause();
        }
    } else {
        soundOnIcon.classList.remove('hidden');
        soundOffIcon.classList.add('hidden');
        if (gameState.backgroundMusic && gameState.current === 'playing') {
            gameState.backgroundMusic.play().catch(e => console.log('Audio play failed:', e));
        }
    }
});

// ===== Initialize =====
bestScoreEl.textContent = gameState.bestScore;

// Draw initial frame
drawBackground();
drawGround();
ctx.save();
ctx.translate(CONFIG.bird.x + CONFIG.bird.width / 2, CONFIG.canvas.height / 2 + CONFIG.bird.height / 2);
const defaultBird = createDefaultBird();
defaultBird.onload = () => {
    ctx.drawImage(
        defaultBird,
        -CONFIG.bird.width / 2,
        -CONFIG.bird.height / 2,
        CONFIG.bird.width,
        CONFIG.bird.height
    );
};
ctx.restore();
