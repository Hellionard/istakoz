/* =========================================================
   Bir Zamanlar Sıradandı — etkileşimler
   Bu dosyadaki parçalar:
   1) Zaman çizelgesi, dönem teması, ilerleme, sıradaki bölüm
   2) Giriş animasyonları, sayaçlar, kabarcıklar
   3) Fiyat grafiği (geçiş animasyonu + yıl gezgini)
   4) "Efsane mi, gerçek mi?" kartları (damga + skor)
   5) Sürükle-karşılaştır
   6) Sesli anlatım düğmeleri
   Hiçbir dış kütüphane kullanılmıyor (saf JavaScript).
   ========================================================= */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// 0'dan 1'e giden basit animasyon; hareket azaltma açıksa doğrudan sona gider
function animate(duration, step) {
  if (reduceMotion.matches) { step(1); return () => {}; }
  let frame;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    step(t);
    if (t < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// Öğe ekrana ilk kez girdiğinde bir kez çalışır
function onFirstView(el, callback, threshold = .2) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); callback(el); }
  }, { threshold });
  io.observe(el);
}

/* ---------------------------------------------------------
   1) ZAMAN ÇİZELGESİ GEZİNMESİ
   Ekranda hangi bölüm görünüyorsa üstteki menüde o yıl
   aralığı vurgulanır ve menü o dönemin renklerini alır.
   --------------------------------------------------------- */
const header = document.getElementById('siteHeader');
const navList = document.getElementById('timelineNav');
const navLinks = [...document.querySelectorAll('.timeline-nav a')];
const sections = [...document.querySelectorAll('main .section')];
const nextBtn = document.getElementById('nextChapter');
const progressBar = document.getElementById('progressBar');
let activeId = '';

function setActive(index) {
  const section = sections[index];
  if (section.id === activeId) return;
  activeId = section.id;
  header.dataset.era = section.dataset.era;
  document.body.dataset.era = section.dataset.era;

  navLinks.forEach((link) => {
    const on = link.dataset.section === activeId;
    link.classList.toggle('active', on);
    if (on) {
      link.setAttribute('aria-current', 'true');
      // Dar ekranda aktif dönem menünün ortasına kayar (sayfayı oynatmaz)
      const a = link.getBoundingClientRect();
      const b = navList.getBoundingClientRect();
      navList.scrollBy({ left: a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
    } else {
      link.removeAttribute('aria-current');
    }
  });

  const next = sections[index + 1];
  const label = next
    ? `Sıradaki: ${navLinks[index + 1].querySelector('.tn-label').textContent}`
    : 'Başa dön';
  nextBtn.href = `#${next ? next.id : sections[0].id}`;
  nextBtn.querySelector('.nc-text').textContent = label;
  nextBtn.querySelector('.nc-arrow').textContent = next ? '↓' : '↑';
  // Açılışta zaten "Hikâyeye başla" düğmesi var
  nextBtn.classList.toggle('hide', index === 0);
}

function onScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  // Ekranın ortasındaki bölüm aktiftir; sayfa sonunda son bölüm seçilir
  const middle = window.innerHeight * .45;
  let index = 0;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= middle) index = i; });
  if (max > 0 && window.scrollY >= max - 2) index = sections.length - 1;
  setActive(index);
}
// Kaydırma olayları kare başına en çok bir kez işlenir
let scrollQueued = false;
window.addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => { scrollQueued = false; onScroll(); });
}, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();


/* ---------------------------------------------------------
   2) GİRİŞ ANİMASYONLARI, SAYAÇLAR, KABARCIKLAR
   --------------------------------------------------------- */
function addReveal(selector, className, stagger = 0) {
  document.querySelectorAll(selector).forEach((el, i) => {
    el.classList.add('reveal');
    if (className) el.classList.add(className);
    el.style.setProperty('--delay', `${(i % 3) * stagger}s`);
    onFirstView(el, () => el.classList.add('in'), .12);
  });
}
addReveal('.section-hero .section-text > *', '', .12);
addReveal('.section > .period, .section > h2, .section > .section-intro, .sources li');
addReveal('.two-col > :first-child', 'from-left');
addReveal('.two-col > :last-child', 'from-right');
addReveal('.illus-top > .illus, .illus-top > .section-text');
addReveal('.card', '', .15);
addReveal('.myth, .chart-card, .compare, .viz, .clipping');

// Sayılar ekrana girince 0'dan gerçek değerine sayar
document.querySelectorAll('[data-count]').forEach((el) => {
  const target = Number(el.dataset.count);
  onFirstView(el, () => animate(1400, (t) => {
    el.textContent = Math.round(target * easeInOut(t));
  }), .6);
});

const bubbleBox = document.getElementById('bubbles');
for (let i = 0; i < 22; i++) {
  const b = document.createElement('span');
  const size = 6 + Math.random() * 22;
  b.className = 'bubble';
  b.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;` +
    `animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s`;
  bubbleBox.append(b);
}


/* ---------------------------------------------------------
   3) FİYAT GRAFİĞİ
   Veri: Maine Deniz Kaynakları Dairesi tarihsel av tablosu
   (pound başına iskele fiyatı, $). 2024: Island Institute.
   "real" = Minneapolis Fed TÜFE ile 2024 dolarına çevrilmiş
   değer: fiyat × (TÜFE 2024 / TÜFE o yıl).
   Yeni yıl eklemek için bu listeye satır eklemeniz yeterli.
   --------------------------------------------------------- */
const CPI_2024 = 942.7; // Minneapolis Fed, 1967 = 100
const priceData = [
  // yıl, o yılın fiyatı ($/pound), o yılın TÜFE değeri, kısa not
  { year: 1880, nominal: 0.02, cpi: 29,    note: '' },
  { year: 1899, nominal: 0.08, cpi: 25,    note: '' },
  { year: 1919, nominal: 0.24, cpi: 52.1,  note: '' },
  { year: 1924, nominal: 0.33, cpi: 51.5,  note: '1920’ler zirvesi' },
  { year: 1929, nominal: 0.30, cpi: 51.6,  note: '' },
  { year: 1933, nominal: 0.17, cpi: 38.9,  note: 'Buhran' },
  { year: 1939, nominal: 0.15, cpi: 41.8,  note: '' },
  { year: 1945, nominal: 0.40, cpi: 54.1,  note: 'Savaş' },
  { year: 1950, nominal: 0.35, cpi: 72.3,  note: '' },
  { year: 1960, nominal: 0.46, cpi: 88.9,  note: '' },
  { year: 1970, nominal: 0.95, cpi: 116.7, note: '' },
  { year: 1980, nominal: 1.90, cpi: 247.6, note: '' },
  { year: 1990, nominal: 2.20, cpi: 392.6, note: '' },
  { year: 2000, nominal: 3.28, cpi: 517.5, note: '' },
  { year: 2010, nominal: 3.31, cpi: 655.3, note: '' },
  { year: 2012, nominal: 2.69, cpi: 689.9, note: '2012 rekor av' },
  { year: 2019, nominal: 4.82, cpi: 768.3, note: '' },
  { year: 2021, nominal: 6.71, cpi: 814.3, note: '' },
  { year: 2024, nominal: 6.14, cpi: 942.7, note: '' }
];
priceData.forEach((d) => { d.real = d.nominal * CPI_2024 / d.cpi; });

// 0.5 -> "0,50 $"
const formatPrice = (v) => `${v.toFixed(2).replace('.', ',')} $`;

// Ekran okuyucu tablosu: aynı veriden bir kez doldurulur
document.getElementById('chartTableBody').innerHTML = priceData.map((d) =>
  `<tr><th scope="row">${d.year}</th><td>${formatPrice(d.nominal)}</td><td>${formatPrice(d.real)}</td></tr>`).join('');

// Her mod için başlık ve açıklama metni
const chartTexts = {
  nominal: {
    title: 'O yılın parasıyla: 1880’de 2 sent, 2024’te 6,14 $ — yaklaşık 300 kat artış',
    note: 'İlk bakışta ıstakoz sürekli pahalanmış gibi görünüyor. Şimdi “Bugünün parasıyla” düğmesine basın.'
  },
  real: {
    title: 'Bugünün parasıyla: 1920’lerden beri pound başına 3,4–7,8 $ arasında',
    note: 'Enflasyon çıkarılınca asıl sıçramanın 1880–1924 arasında olduğu görülüyor. Sonrasında fiyat dalgalanıyor ama yükselmiyor: ıstakozun “lüks” anlamı balıkçının fiyatından gelmiyor.'
  }
};
const scales = { nominal: { max: 7, ticks: [0, 1, 2, 3, 4, 5, 6, 7] }, real: { max: 9, ticks: [0, 2, 4, 6, 8] } };

const chartEl = document.getElementById('priceChart');
const yearRange = document.getElementById('yearRange');
const playBtn = document.getElementById('playBtn');
const L = 44, R = 14, T = 26, B = 34; // kenar boşlukları
let W = 760, H = 360;                 // gerçek boyut ekrana göre hesaplanır
let mode = 'nominal';
let mix = 0;                          // 0 = o yılın parası, 1 = bugünün parası
let selected = priceData.length - 1;
let stopMorph = () => {};
let parts = {};

const x = (yr) => L + (yr - 1880) / (2024 - 1880) * (W - L - R);
const yIn = (v, m) => H - B - (v / scales[m].max) * (H - T - B);
// İki görünüm arasındaki ara konum
const yOf = (d) => yIn(d.nominal, 'nominal') * (1 - mix) + yIn(d.real, 'real') * mix;

// İskeleti kurar; ekran genişliği değişince yeniden çağrılır (yazılar küçülmesin)
function buildChart() {
  W = Math.max(260, Math.round(chartEl.clientWidth) || 760);
  H = Math.round(Math.min(400, Math.max(270, W * .46)));
  const decades = W < 560 ? [1880, 1920, 1960, 2000] : [1880, 1900, 1920, 1940, 1960, 1980, 2000, 2020];
  const years = decades.map((yr) => `<text x="${x(yr)}" y="${H - B + 22}" text-anchor="middle">${yr}</text>`).join('');
  const labelled = W < 560 ? [] : priceData.filter((d) => d.note);

  chartEl.innerHTML =
    `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect class="band"></rect>
      <g class="grid"></g>
      <g>${years}</g>
      <polygon class="area"></polygon>
      <line class="guide" y1="${T}" y2="${H - B}"></line>
      <polyline class="line" pathLength="1"></polyline>
      ${priceData.map(() => '<circle class="dot" r="4"></circle>').join('')}
      ${labelled.map((d) => `<text class="label" data-year="${d.year}">${d.note}</text>`).join('')}
    </svg>`;

  parts = {
    grid: chartEl.querySelector('.grid'),
    band: chartEl.querySelector('.band'),
    area: chartEl.querySelector('.area'),
    line: chartEl.querySelector('.line'),
    guide: chartEl.querySelector('.guide'),
    dots: [...chartEl.querySelectorAll('.dot')],
    labels: [...chartEl.querySelectorAll('.label')]
  };
  drawGrid();
  paintChart();
}

function drawGrid() {
  parts.grid.innerHTML = scales[mode].ticks.map((t) =>
    `<line x1="${L}" x2="${W - R}" y1="${yIn(t, mode)}" y2="${yIn(t, mode)}"></line>` +
    `<text x="${L - 8}" y="${yIn(t, mode) + 4}" text-anchor="end">${t} $</text>`).join('');
}

// Çizgi, nokta ve etiketleri o anki "mix" değerine göre yerleştirir
function paintChart() {
  const points = priceData.map((d) => `${x(d.year)},${yOf(d)}`).join(' ');
  parts.line.setAttribute('points', points);
  parts.area.setAttribute('points', `${x(1880)},${H - B} ${points} ${x(2024)},${H - B}`);
  parts.dots.forEach((dot, i) => {
    dot.setAttribute('cx', x(priceData[i].year));
    dot.setAttribute('cy', yOf(priceData[i]));
    dot.setAttribute('r', i === selected ? 8 : 4);
    dot.classList.toggle('on', i === selected);
  });
  parts.labels.forEach((label) => {
    const d = priceData.find((p) => p.year === Number(label.dataset.year));
    // Buhran ve 2012 etiketleri çizgiyle çakışmasın diye noktanın altında
    const below = d.year === 1933 || d.year === 2012;
    label.setAttribute('x', x(d.year) + (d.year === 1933 ? -8 : 0));
    label.setAttribute('y', yOf(d) + (below ? 24 : -14));
    label.setAttribute('text-anchor', d.year === 1933 ? 'end' : 'middle');
  });
  // 1924 sonrası bant yalnızca "bugünün parası" görünümünde belirir
  Object.entries({
    x: x(1924), y: yIn(7.8, 'real'), width: x(2024) - x(1924),
    height: yIn(3.4, 'real') - yIn(7.8, 'real'), opacity: .08 * mix
  }).forEach(([k, v]) => parts.band.setAttribute(k, v));
  parts.guide.setAttribute('x1', x(priceData[selected].year));
  parts.guide.setAttribute('x2', x(priceData[selected].year));
}

function selectYear(index) {
  selected = index;
  const d = priceData[index];
  yearRange.value = index;
  yearRange.setAttribute('aria-valuetext',
    `${d.year}: o yılın parasıyla ${formatPrice(d.nominal)}, bugünün parasıyla ${formatPrice(d.real)}`);
  document.getElementById('scrubYear').textContent = d.year;
  document.getElementById('scrubNominal').textContent = formatPrice(d.nominal);
  document.getElementById('scrubReal').textContent = formatPrice(d.real);
  paintChart();
  document.dispatchEvent(new Event('lobster:price')); // 3D fiyat etiketi
}

function setMode(newMode) {
  mode = newMode;
  document.querySelectorAll('.chart-toggle button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  });
  document.querySelectorAll('.scrub-item').forEach((el) => {
    el.classList.toggle('current', el.dataset.for === mode);
  });
  document.getElementById('chartTitle').textContent = chartTexts[mode].title;
  document.getElementById('chartNote').textContent = chartTexts[mode].note;
  drawGrid();
  document.dispatchEvent(new Event('lobster:price'));
  const from = mix;
  const to = mode === 'real' ? 1 : 0;
  stopMorph();
  stopMorph = animate(900, (t) => { mix = from + (to - from) * easeInOut(t); paintChart(); });
}

// Yılları sırayla gezen oynatma düğmesi
let playTimer = null;
function stopPlay() {
  clearInterval(playTimer);
  playTimer = null;
  playBtn.textContent = '▶ Yılları oynat';
}
playBtn.addEventListener('click', () => {
  if (playTimer) { stopPlay(); return; }
  if (selected === priceData.length - 1) selectYear(0);
  playBtn.textContent = '❚❚ Duraklat';
  playTimer = setInterval(() => {
    if (selected >= priceData.length - 1) { stopPlay(); return; }
    selectYear(selected + 1);
  }, 700);
});

yearRange.max = priceData.length - 1;
yearRange.addEventListener('input', () => { stopPlay(); selectYear(Number(yearRange.value)); });

// Grafiğin üzerinde gezinince veya dokununca en yakın yıl seçilir
function pickFromPointer(event) {
  const box = chartEl.getBoundingClientRect();
  const px = (event.clientX - box.left) / box.width * W;
  let best = 0;
  priceData.forEach((d, i) => {
    if (Math.abs(x(d.year) - px) < Math.abs(x(priceData[best].year) - px)) best = i;
  });
  stopPlay();
  if (best !== selected) selectYear(best);
}
chartEl.addEventListener('pointermove', pickFromPointer);
chartEl.addEventListener('pointerdown', pickFromPointer);

document.querySelectorAll('.chart-toggle button').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

buildChart();
setMode('nominal');
selectYear(selected);
onFirstView(chartEl, () => chartEl.classList.add('drawn'), .4);
new ResizeObserver(() => {
  if (Math.abs(chartEl.clientWidth - W) > 2) buildChart();
}).observe(chartEl);


/* ---------------------------------------------------------
   4) EFSANE Mİ, GERÇEK Mİ?
   Kullanıcı tahminini seçer; damga basılır, cevap ve kaynak
   açılır, skor güncellenir.
   Doğru cevap HTML'deki data-answer özelliğinde yazılı.
   --------------------------------------------------------- */
const mythCards = [...document.querySelectorAll('.myth')];
let answered = 0, score = 0;

mythCards.forEach((card) => {
  const buttons = card.querySelectorAll('[data-guess]');
  const result = card.querySelector('.myth-result');
  const verdict = card.querySelector('.myth-verdict');
  result.setAttribute('tabindex', '-1');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const correct = btn.dataset.guess === card.dataset.answer;
      const isTrue = card.dataset.answer === 'gercek';
      const answer = isTrue ? 'gerçek' : 'bir efsane';
      verdict.textContent = correct ? `Doğru tahmin, bu ${answer}.` : `Aslında bu ${answer}.`;
      buttons.forEach((b) => { b.disabled = true; });
      btn.classList.add('chosen');

      answered += 1;
      if (correct) score += 1;
      const scoreLine = document.createElement('p');
      scoreLine.className = 'myth-score';
      scoreLine.textContent = `Skorunuz: ${answered} soruda ${score} doğru (toplam ${mythCards.length} soru).`;
      result.append(scoreLine);

      const stamp = document.createElement('span');
      stamp.className = 'stamp';
      stamp.setAttribute('aria-hidden', 'true');
      stamp.textContent = isTrue ? 'GERÇEK' : 'EFSANE';
      card.append(stamp);

      result.hidden = false;
      // Düğmeler kapandığı için klavye odağı cevaba taşınır
      result.focus({ preventScroll: true });
    });
  });
});


/* ---------------------------------------------------------
   5) SÜRÜKLE-KARŞILAŞTIR
   Görünmez bir kaydırıcı (input range) üstteki görseli
   soldan kırpar. Klavye ile de (ok tuşları) çalışır.
   Ekrana ilk girişte çizgi bir kez sallanarak ipucu verir.
   --------------------------------------------------------- */
const compare = document.getElementById('compare');
const compareRange = document.getElementById('compareRange');
const compareAfter = document.getElementById('compareAfter');
const compareHandle = document.getElementById('compareHandle');
let stopHint = () => {};

function updateCompare() {
  const v = compareRange.value;
  compareAfter.style.clipPath = `inset(0 0 0 ${v}%)`;
  compareHandle.style.left = v + '%';
}
compareRange.addEventListener('input', updateCompare);
['pointerdown', 'keydown'].forEach((type) => compareRange.addEventListener(type, () => stopHint()));
updateCompare();

onFirstView(compare, () => {
  if (reduceMotion.matches) return;
  stopHint = animate(2200, (t) => {
    compareRange.value = 50 + Math.sin(t * Math.PI * 2) * 22 * (1 - t * .4);
    if (t === 1) compareRange.value = 50;
    updateCompare();
  });
}, .6);


/* ---------------------------------------------------------
   6) SESLİ ANLATIM
   Her bölümdeki .audio-player kutusuna bir düğme eklenir.
   Ses kendiliğinden başlamaz. Dosya henüz yoksa kullanıcıya
   bilgi verilir. Kayıtlar audio/ klasörüne konacak.
   --------------------------------------------------------- */
let currentAudio = null; // aynı anda tek ses çalsın

document.querySelectorAll('.audio-player').forEach((box) => {
  const audio = new Audio();
  audio.preload = 'none';
  audio.src = box.dataset.audio;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'audio-btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<span aria-hidden="true">▶</span> Sesli dinle';

  const bars = document.createElement('span');
  bars.className = 'audio-bars';
  bars.setAttribute('aria-hidden', 'true');
  bars.innerHTML = '<i></i><i></i><i></i><i></i>';

  const status = document.createElement('span');
  status.className = 'audio-status';
  status.setAttribute('aria-live', 'polite');

  function setPlaying(playing) {
    btn.setAttribute('aria-pressed', String(playing));
    box.classList.toggle('playing', playing);
    btn.innerHTML = playing
      ? '<span aria-hidden="true">❚❚</span> Duraklat'
      : '<span aria-hidden="true">▶</span> Sesli dinle';
  }

  btn.addEventListener('click', () => {
    if (!audio.paused) { audio.pause(); return; }
    if (currentAudio && currentAudio !== audio) currentAudio.pause();
    currentAudio = audio;
    audio.play().catch(() => {
      status.textContent = 'Ses kaydı henüz eklenmedi.';
      setPlaying(false);
    });
  });
  audio.addEventListener('playing', () => { status.textContent = ''; setPlaying(true); });
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('ended', () => setPlaying(false));
  audio.addEventListener('error', () => { status.textContent = 'Ses kaydı henüz eklenmedi.'; setPlaying(false); });

  box.append(btn, bars, status);
});
