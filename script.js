const screens = {
  menu: document.getElementById('menuscreen'),
  game: document.getElementById('gamescreen'),
  over: document.getElementById('gameoverscreen')
};

function showscreen(id) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[id].classList.add('active');
}

const playbtn = document.getElementById('playbtn');
const restartbtn = document.getElementById('restartbtn');
const backtomenubtn = document.getElementById('backtomenu');
const timerel = document.getElementById('timer');
const finalscoreel = document.getElementById('finalscore');

let birdcolor = 'black';
const coloroptions = document.querySelectorAll('.coloroption');
coloroptions.forEach(opt => {
  opt.addEventListener('click', () => {
    coloroptions.forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    birdcolor = opt.dataset.color;
  });
});
document.querySelector('.coloroption[data-color="black"]').classList.add('selected');

let timerinterval = null;
let starttime = null;
let isplaying = false;

playbtn.addEventListener('click', startgame);
restartbtn.addEventListener('click', () => { resetgame(); startgame(); });
backtomenubtn.addEventListener('click', () => { resetgame(); showscreen('menu'); });

function startgame() {
  if (isplaying) return;
  isplaying = true;
  showscreen('game');
  starttime = Date.now();
  updatetimer();
  timerinterval = setInterval(updatetimer, 200);
  startflappy();
  checkButtons(); // מתחילים לבדוק כפתורים מה-ESP
}

function updatetimer() {
  const seconds = Math.floor((Date.now() - starttime) / 1000);
  timerel.textContent = seconds;
}

function endgame() {
  if (!isplaying) return;
  isplaying = false;
  clearInterval(timerinterval);
  const final = Math.floor((Date.now() - starttime) / 1000);
  finalscoreel.textContent = final;
  showscreen('over');
}

function resetgame() {
  clearInterval(timerinterval);
  timerinterval = null;
  starttime = null;
  isplaying = false;
  timerel.textContent = '0';
  finalscoreel.textContent = '0';
  cancelAnimationFrame(gameloopid);
}

window.gameend = endgame;

const canvas = document.getElementById('gamecanvas');
const ctx = canvas.getContext('2d');

let bird = {
  x: 80,
  y: canvas.height / 2,
  width: 34,
  height: 24
};

let tail = [];
let movingup = false;
let movingdown = false;
const movespeed = 4;

let pipes = [];
const pipewidth = 60;
let pipegap = 200; 
let pipespeed = 2;
let spawnrate = 100; 
let lastspeedincrease = 0;
let framecount = 0;

const backgrounds = [
  "#ce7070ff", "#00b3ffb4", "#ffffffff", "#0400ffff", "#cc99ff", "#ff9966"
];
let currentbg = 0;
let lastbgtime = 0;

let gameloopid = null;

// ================= FETCH מה-ESP =================
async function checkButtons() {
  if (!isplaying) return;

  try {
    let res = await fetch("http://192.168.4.1:8080"); 
    let data = await res.json();


    movingup = data.up;
    movingdown = data.down;
  } catch (err) {

  }

  setTimeout(checkButtons, 50);
}

// ================= מקלדת =================
document.addEventListener('keydown', (e) => {
  if (!isplaying) return;
  if (e.code === 'ArrowUp') movingup = true;
  if (e.code === 'ArrowDown') movingdown = true;
});

document.addEventListener('keyup', (e) => {
  if (!isplaying) return;
  if (e.code === 'ArrowUp') movingup = false;
  if (e.code === 'ArrowDown') movingdown = false;
});

// ================= משחק =================
function startflappy() {
  cancelAnimationFrame(gameloopid);
  bird.y = canvas.height / 2;
  pipes = [];
  tail = [];
  framecount = 0;
  movingup = false;
  movingdown = false;
  pipespeed = 2;
  lastspeedincrease = 0;
  lastbgtime = 0;
  currentbg = 0;
  gameloop();
}

function gameloop() {
  gameloopid = requestAnimationFrame(gameloop);

  let elap = Math.floor((Date.now() - starttime) / 100);

  if (elap - lastbgtime >= 20 && isplaying) {
    currentbg = (currentbg + 1) % backgrounds.length;
    lastbgtime = elap;
  }

  ctx.fillStyle = backgrounds[currentbg];
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (movingup) bird.y -= movespeed;
  if (movingdown) bird.y += movespeed;

  if (bird.y < 0) bird.y = 0;
  if (bird.y + bird.height > canvas.height) bird.y = canvas.height - bird.height;

  ctx.fillStyle = birdcolor;
  ctx.fillRect(bird.x, bird.y, bird.width, bird.height);

  tail.push({
    x: bird.x - 5,
    y: bird.y + bird.height / 2,
    size: Math.random() * 4 + 2,
    alpha: 1
  });

  for (let t = tail.length - 1; t >= 0; t--) {
    let p = tail[t];
    p.x -= 2;
    p.alpha -= 0.02;
    ctx.fillStyle = `rgba(200,200,200,${p.alpha})`; 
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    if (p.alpha <= 0) tail.splice(t, 1);
  }

  framecount++;
  if (framecount % spawnrate === 0) {
    const topheight = Math.random() * (canvas.height - pipegap - 100) + 50;
    pipes.push({ x: canvas.width, top: topheight, bottom: topheight + pipegap, passed: false });
  }

  ctx.fillStyle = 'black';
  for (let k = pipes.length - 1; k >= 0; k--) {
    const p = pipes[k];
    p.x -= pipespeed;
    ctx.fillRect(p.x, 0, pipewidth, p.top);
    ctx.fillRect(p.x, p.bottom, pipewidth, canvas.height - p.bottom);

    if (!p.passed && bird.x > p.x + pipewidth) {
      pipespeed += 0.5;
      p.passed = true;
    }

    if (
      bird.x < p.x + pipewidth &&
      bird.x + bird.width > p.x &&
      (bird.y < p.top || bird.y + bird.height > p.bottom)
    ) {
      endgame();
    }

    if (p.x + pipewidth < 0) pipes.splice(k, 1);
  }
}
