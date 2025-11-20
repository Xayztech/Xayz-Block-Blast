const gridBoard = document.getElementById('gridBoard');
const shapeContainer = document.getElementById('shapeContainer');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const messageEl = document.getElementById('message');
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let grid = Array(8).fill().map(() => Array(8).fill(0));
let score = 0;
let highScore = localStorage.getItem('blockBlastHighScore') || 0;
highScoreEl.innerText = highScore;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const colors = ['#ff0055', '#00f2ff', '#7700ff', '#00ff00', '#ffaa00'];
const themes = ['', 'theme-fire', 'theme-ice', 'theme-nature'];

const shapes = [
    [[1,1,1,1]], 
    [[1,1],[1,1]], 
    [[1,1,1],[0,1,0]], 
    [[1,1,0],[0,1,1]], 
    [[1,0],[1,0],[1,1]], 
    [[1]]
];

function init() {
    renderGrid();
    generateNewShapes();
}

function renderGrid() {
    gridBoard.innerHTML = '';
    grid.forEach((row, r) => {
        row.forEach((val, c) => {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;
            if (val) {
                cell.classList.add('filled');
                cell.style.backgroundColor = val;
                cell.style.boxShadow = `0 0 10px ${val}`;
            }
            gridBoard.appendChild(cell);
        });
    });
}

function generateNewShapes() {
    shapeContainer.innerHTML = '';
    for(let i=0; i<3; i++) {
        createShapeElement();
    }
}

function createShapeElement() {
    const shapeIdx = Math.floor(Math.random() * shapes.length);
    const shapeMatrix = shapes[shapeIdx];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    const shapeWrapper = document.createElement('div');
    shapeWrapper.classList.add('draggable-shape');
    shapeWrapper.style.gridTemplateColumns = `repeat(${shapeMatrix[0].length}, 20px)`;
    
    shapeMatrix.forEach(row => {
        row.forEach(cell => {
            const block = document.createElement('div');
            if(cell) {
                block.classList.add('shape-block');
                block.style.backgroundColor = color;
            }
            shapeWrapper.appendChild(block);
        });
    });

    shapeWrapper.onclick = () => selectShape(shapeWrapper, shapeMatrix, color);
    shapeContainer.appendChild(shapeWrapper);
}

let selectedShape = null;
let selectedColor = null;

function selectShape(el, matrix, color) {
    document.querySelectorAll('.draggable-shape').forEach(e => e.style.opacity = '1');
    if (selectedShape === matrix) {
        selectedShape = null;
        return;
    }
    el.style.opacity = '0.4';
    selectedShape = matrix;
    selectedColor = color;
}

gridBoard.addEventListener('click', (e) => {
    if (!selectedShape) return;
    const target = e.target;
    if (!target.classList.contains('cell')) return;
    
    const startR = parseInt(target.dataset.r);
    const startC = parseInt(target.dataset.c);

    if (canPlace(selectedShape, startR, startC)) {
        placeShape(selectedShape, startR, startC, selectedColor);
        
        const shapeEls = document.querySelectorAll('.draggable-shape');
        shapeEls.forEach(el => {
            if(el.style.opacity === '0.4') el.remove();
        });
        
        selectedShape = null;
        checkLines();
        
        if (shapeContainer.children.length === 0) generateNewShapes();
    } else {
        gridBoard.animate([
            { transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
            { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }
        ], { duration: 200 });
    }
});

function canPlace(matrix, r, c) {
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[0].length; j++) {
            if (matrix[i][j] === 1) {
                let newR = r + i;
                let newC = c + j;
                if (newR >= 8 || newC >= 8 || grid[newR][newC] !== 0) return false;
            }
        }
    }
    return true;
}

function placeShape(matrix, r, c, color) {
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[0].length; j++) {
            if (matrix[i][j] === 1) grid[r + i][c + j] = color;
        }
    }
    updateScore(10);
    renderGrid();
}

function checkLines() {
    let rowsToRemove = [];
    let colsToRemove = [];

    for (let r = 0; r < 8; r++) {
        if (grid[r].every(c => c !== 0)) rowsToRemove.push(r);
    }
    
    for (let c = 0; c < 8; c++) {
        let colFull = true;
        for (let r = 0; r < 8; r++) {
            if (grid[r][c] === 0) colFull = false;
        }
        if (colFull) colsToRemove.push(c);
    }

    if (rowsToRemove.length > 0 || colsToRemove.length > 0) {
        const total = rowsToRemove.length + colsToRemove.length;
        spawnParticles(window.innerWidth/2, window.innerHeight/2, total * 25);

        rowsToRemove.forEach(r => grid[r].fill(0));
        colsToRemove.forEach(c => { for(let r=0; r<8; r++) grid[r][c] = 0; });

        updateScore(total * 100);
        renderGrid();
        checkEmptyBoard();
    }
}

function checkEmptyBoard() {
    let isEmpty = true;
    for(let r=0; r<8; r++) {
        for(let c=0; c<8; c++) {
            if(grid[r][c] !== 0) isEmpty = false;
        }
    }
    if(isEmpty) triggerCoolEffect();
}

function triggerCoolEffect() {
    messageEl.classList.add('show');
    updateScore(1000);
    
    const randomTheme = themes[Math.floor(Math.random() * themes.length)];
    document.body.className = randomTheme;

    spawnParticles(window.innerWidth/2, window.innerHeight/2, 150);

    setTimeout(() => { messageEl.classList.remove('show'); }, 2000);
}

function updateScore(points) {
    score += points;
    scoreEl.innerText = score;
    if (score > highScore) {
        highScore = score;
        highScoreEl.innerText = highScore;
        localStorage.setItem('blockBlastHighScore', highScore);
    }
}

const particles = [];
function spawnParticles(x, y, count) {
    for(let i=0; i<count; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12,
            life: 1.0,
            color: colors[Math.floor(Math.random() * colors.length)]
        });
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for(let i=0; i<particles.length; i++) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy;
        p.life -= 0.02;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI*2);
        ctx.fill();
        if(p.life <= 0) { particles.splice(i, 1); i--; }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(animateParticles);
}
animateParticles();
init();

let deferredPrompt;
const installPopup = document.getElementById('installPopup');
const btnInstall = document.getElementById('btnInstall');
const btnClose = document.getElementById('btnClosePopup');
const sysInfoEl = document.getElementById('sysInfo');

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
});

setTimeout(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (!isStandalone) {
        detectSystem();
        installPopup.classList.remove('hidden');
    }
}, 120000); 

btnClose.addEventListener('click', () => installPopup.classList.add('hidden'));

btnInstall.addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response: ${outcome}`);
        deferredPrompt = null;
    } else {
        alert("Browser ini mungkin memblokir install otomatis.\nCoba cari menu 'Install App' atau 'Add to Home Screen' di browser kamu.");
    }
    installPopup.classList.add('hidden');
});

function detectSystem() {
    let os = "System";
    let arch = "32-bit";
    const ua = navigator.userAgent;

    if (ua.indexOf("Win") !== -1) os = "Windows";
    else if (ua.indexOf("Android") !== -1) os = "Android";
    else if (ua.indexOf("Linux") !== -1) os = "Linux";
    else if (ua.indexOf("Mac") !== -1) os = "MacOS/iOS";
    else if (ua.indexOf("iPhone") !== -1) os = "iOS";

    if (ua.indexOf("Win64") !== -1 || ua.indexOf("x64") !== -1 || ua.indexOf("aarch64") !== -1) {
        arch = "64-bit";
    } else if (navigator.deviceMemory && navigator.deviceMemory > 4) {
        arch = "64-bit";
    }

    sysInfoEl.innerText = `Terdeteksi: ${os} | ${arch}`;
}

function resetGame() {
    if(confirm("Hapus skor dan ulang?")) {
        localStorage.removeItem('blockBlastHighScore');
        location.reload();
    }
}