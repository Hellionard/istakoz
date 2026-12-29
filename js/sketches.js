/* =========================================================
   Bir Zamanlar Sıradandı — p5.js sahneleri
   1) Açılış denizi (imleçle dalgalanır)
   2) 1880: av nereye gitti?
   3) 1900: 1 dolar = 100 sent
   4) Bugünün 10 dolarıyla iskeleden kaç pound?
   5) Kırmızı nereden geliyor? (şematik)

   Kurallar:
   - Sayılar metinde de yazılıdır; çizimler ekran okuyucudan gizlidir.
   - Sahne ekranda değilse VEYA değişen bir şey yoksa çizim durur.
   - Hareketli sahneler saniyede en çok 30 kare çizer.
   - "Hareketi azalt" açıksa yalnızca etkileşimde yeniden çizilir.
   - p5.js yüklenemezse (internet yoksa) sayfa çizimsiz çalışır.
   main.js'ten priceData ve reduceMotion kullanılır.
   ========================================================= */
(function () {
  if (!window.p5) {
    document.documentElement.classList.add('no-p5');
    return;
  }
  p5.disableFriendlyErrors = true;
  const still = reduceMotion.matches;

  /* Ortak kurulum.
     scene: { height(w, el), setup(p), draw(p), enter(), busy(), density }
     busy() false dönerse son kare ekranda kalır ve döngü durur.
     Dönen "wake" fonksiyonu, bir şey değişince çizimi yeniden başlatır. */
  function mount(id, scene) {
    const el = document.getElementById(id);
    let instance;
    let visible = false;
    const busy = () => (scene.busy ? scene.busy() : true);

    function wake() {
      if (!instance || !instance.canvas) return;
      if (visible && !still) {
        if (!instance.isLooping()) instance.loop();
      } else if (visible) {
        instance.redraw();
      }
    }

    new p5((p) => {
      instance = p;
      const size = () => {
        const w = Math.max(240, el.clientWidth);
        return [w, Math.round(scene.height(w, el))];
      };
      p.setup = () => {
        p.createCanvas(...size());
        p.pixelDensity(scene.density || Math.min(1.5, window.devicePixelRatio || 1));
        p.frameRate(30);
        p.textFont('Source Sans 3, Segoe UI, sans-serif');
        if (scene.setup) scene.setup(p);
        p.noLoop();

        new ResizeObserver(() => {
          const [w, h] = size();
          if (Math.abs(w - p.width) > 1 || Math.abs(h - p.height) > 1) {
            p.resizeCanvas(w, h);
            if (scene.setup) scene.setup(p);
            p.redraw();
          }
        }).observe(el);

        let entered = false;
        new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (!visible) { p.noLoop(); return; }
          if (!entered && entry.intersectionRatio >= .35) {
            entered = true;
            if (scene.enter) scene.enter();
          }
          p.redraw();
          if (busy()) wake();
        }, { threshold: [0, .35] }).observe(el);
      };
      p.draw = () => {
        // Uyandıktan sonraki ilk karede sıçrama olmasın diye üst sınır
        frames = Math.min(4, Math.max(1, p.deltaTime / 16.7));
        p.clear();
        scene.draw(p);
        if (p.isLooping() && !busy()) p.noLoop();
      };
    }, el);
    return wake;
  }

  // Değeri hedefe yumuşakça yaklaştırır; hareket azaltmada anında geçer
  // (hız ekranın kare hızından bağımsız: k, 60 kare/sn için tanımlı)
  let frames = 1;
  const ease = (from, to, k = .08) => (still ? to : from + (to - from) * (1 - Math.pow(1 - k, frames)));
  const cssVar = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();


  /* ---------------------------------------------------------
     1) AÇILIŞ DENİZİ
     Gravür çizgileri gibi üst üste dalgalar. İmleç veya parmak
     geçtiği yerde halka bırakır.
     --------------------------------------------------------- */
  (function sea() {
    const ROWS = 20;
    const hero = document.getElementById('acilis');
    const ripples = [];
    let motes = [];
    let last = 0;

    function addRipple(e, strength) {
      const box = hero.getBoundingClientRect();
      ripples.push({ x: e.clientX - box.left, y: e.clientY - box.top, age: 0, strength });
      if (ripples.length > 10) ripples.shift();
    }
    if (!still) {
      hero.addEventListener('pointermove', (e) => {
        if (performance.now() - last > 110) { last = performance.now(); addRipple(e, .6); }
      });
      hero.addEventListener('pointerdown', (e) => addRipple(e, 1.6));
    }

    let rowColours = [];
    mount('seaSketch', {
      density: 1,
      height: (w, el) => el.clientHeight || 600,
      setup(p) {
        p.randomSeed(1605); // her açılışta aynı deniz
        motes = Array.from({ length: Math.round(Math.min(75, p.width / 18)) }, () => ({
          x: p.random(p.width), y: p.random(p.height), r: p.random(1, 3.2), s: p.random(.15, .6)
        }));
        rowColours = Array.from({ length: ROWS }, (_, i) => {
          const k = Math.pow(i / (ROWS - 1), 3);
          const mix = (a, b) => Math.round(a + (b - a) * k);
          return `rgba(${mix(110, 255)}, ${mix(170, 138)}, ${mix(190, 107)}, ${(.12 + .27 * i / (ROWS - 1)).toFixed(3)})`;
        });
      },
      draw(p) {
        const t = still ? 0 : p.millis() / 1000;
        const ctx = p.drawingContext;
        const step = Math.max(22, p.width / 56);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < ROWS; i++) {
          const k = i / (ROWS - 1);
          const baseY = p.height * (.12 + .84 * k);
          ctx.strokeStyle = rowColours[i];
          ctx.beginPath();
          let px = 0, py = 0;
          for (let x = -step, n = 0; x <= p.width + step * 2; x += step, n++) {
            let y = baseY + (p.noise(x * .004, i * .55, t * .23) - .5) * (34 + 62 * k);
            for (const r of ripples) {
              const gap = Math.hypot(x - r.x, baseY - r.y) - r.age * 190;
              if (Math.abs(gap) < 110) {
                y += Math.sin(gap * .09) * Math.exp(-((gap / 42) ** 2)) * 18 * r.strength * Math.max(0, 1 - r.age / 2.2);
              }
            }
            // Noktalar arası yumuşak eğri
            if (n === 0) ctx.moveTo(x, y); else ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
            px = x; py = y;
          }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(185, 203, 211, .38)';
        ctx.beginPath();
        motes.forEach((m) => {
          if (!still) {
            m.y -= m.s * frames;
            if (m.y < -4) { m.y = p.height + 4; m.x = p.random(p.width); }
          }
          ctx.moveTo(m.x + m.r, m.y);
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        });
        ctx.fill();
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += Math.min(.05, p.deltaTime / 1000);
          if (ripples[i].age > 2.2) ripples.splice(i, 1);
        }
        hero.classList.add('has-sea');
      }
    });
  })();


  /* ---------------------------------------------------------
     BÖLÜM ARKA PLANLARI
     Her bölüm, açılış denizi gibi sürekli hareket eder ve
     imlece / dokunuşa güçlü tepki verir. İmleç yazının
     üzerindeyken etki yumuşar; metin öne çıkar.
     Tuval ekran boyundadır ve bölüm boyunca yapışık kalır.
     Hız için çizgiler tuvalin kendi komutlarıyla toplu
     çizilir; yalnızca ekrandaki bölüm çizilir. Çizim yavaş
     kalan cihazlarda sürekli hareket kendiliğinden kapanır.
     Bunlar dekordur; veri anlatmaz.
     --------------------------------------------------------- */
  function backdrop(sectionId, scene) {
    const section = document.getElementById(sectionId);
    const layer = document.createElement('div');
    layer.className = 'bg-sketch';
    layer.setAttribute('aria-hidden', 'true');
    const stick = document.createElement('div');
    stick.id = `bg-${sectionId}`;
    stick.className = 'bg-stick';
    layer.append(stick);
    section.prepend(layer);

    // İmleç durumu: konum, güç (hareket edince yükselir, sonra söner) ve halkalar
    const ptr = { x: -999, y: -999, sx: -999, sy: -999, power: 0, goal: 1, ripples: [] };
    let clock = 0; // yalnızca çizim sürerken ilerler; uyanınca desen sıçramaz
    let cost = 0, samples = 0, ambient = true;
    let colours;

    const wake = mount(stick.id, {
      density: 1,
      height: (w, el) => el.clientHeight || window.innerHeight,
      busy: () => ambient || ptr.power > 0 || ptr.ripples.length > 0,
      setup(p) {
        colours = { accent: cssVar(section, '--accent'), text: cssVar(section, '--text') };
        p.randomSeed(sectionId.length * 97);
        p.noiseSeed(1880);
        if (scene.setup) scene.setup(p);
      },
      draw(p) {
        const started = performance.now();
        const dt = Math.min(.05, p.deltaTime / 1000);
        if (p.isLooping()) clock += dt;
        ptr.sx = ease(ptr.sx, ptr.x, .18);
        ptr.sy = ease(ptr.sy, ptr.y, .18);
        ptr.goal *= Math.pow(.988, frames);
        ptr.power = ease(ptr.power, ptr.goal, .14);
        if (ptr.power < .02 && ptr.goal < .02) ptr.power = 0;
        for (let i = ptr.ripples.length - 1; i >= 0; i--) {
          ptr.ripples[i].age += dt;
          if (ptr.ripples[i].age > 1.8) ptr.ripples.splice(i, 1);
        }
        const ctx = p.drawingContext;
        ctx.save();
        scene.draw(p, ctx, ptr, clock, colours);
        ctx.restore();
        // Hız koruması: ortalama kare süresi yüksekse sürekli hareketi bırak
        if (ambient && p.isLooping()) {
          cost += performance.now() - started;
          if (++samples === 45) {
            if (cost / samples > 12) ambient = false;
            cost = 0; samples = 0;
          }
        }
      }
    });

    if (!still) {
      const track = (e) => {
        const box = stick.getBoundingClientRect();
        ptr.x = e.clientX - box.left;
        ptr.y = e.clientY - box.top;
        if (ptr.power === 0) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
        const overText = e.target.closest && e.target.closest('p, h1, h2, h3, li');
        ptr.goal = overText ? .45 : 1;
        wake();
      };
      section.addEventListener('pointermove', track, { passive: true });
      section.addEventListener('pointerdown', (e) => {
        track(e);
        ptr.ripples.push({ x: ptr.x, y: ptr.y, age: 0 });
        if (ptr.ripples.length > 4) ptr.ripples.shift();
        wake();
      }, { passive: true });
    }
  }

  // Bir noktanın imlece yakınlığı (0–1)
  const near = (ptr, x, y, radius) => {
    if (!ptr.power) return 0;
    const d2 = (x - ptr.sx) ** 2 + (y - ptr.sy) ** 2;
    return d2 > radius * radius * 5 ? 0 : Math.exp(-d2 / (radius * radius)) * ptr.power;
  };
  // Dokunuşla yayılan halkaların bu noktadaki etkisi (0–1)
  const wave = (ptr, x, y) => {
    let sum = 0;
    for (const r of ptr.ripples) {
      const gap = Math.hypot(x - r.x, y - r.y) - r.age * 340;
      if (Math.abs(gap) < 100) sum += Math.exp(-((gap / 42) ** 2)) * (1 - r.age / 1.8);
    }
    return Math.min(1, sum);
  };
  const TAU = Math.PI * 2;
  const addDot = (ctx, x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
  const dot = (ctx, x, y, r) => { ctx.beginPath(); addDot(ctx, x, y, r); ctx.fill(); };

  // Bolluk: gravür taraması. Çizgiler akar, imlecin çevresinde girdap olur.
  backdrop('bolluk', {
    draw(p, ctx, ptr, t, c) {
      const gap = p.width < 700 ? 30 : 34;
      // Parlayan çizgiler dört güç kademesine ayrılır; her kademe tek seferde çizilir
      const steps = [[], [], [], []];
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.text; ctx.lineWidth = 1.1; ctx.globalAlpha = .17;
      ctx.beginPath();
      for (let y = gap / 2; y < p.height; y += gap) {
        for (let x = gap / 2; x < p.width; x += gap) {
          const n = near(ptr, x, y, 160);
          const w = wave(ptr, x, y);
          const lift = Math.min(1, n + w);
          let angle = (p.noise(x * .004, y * .006, t * .12) - .5) * 3;
          if (n > .01) {
            const around = Math.atan2(y - ptr.sy, x - ptr.sx) + Math.PI / 2;
            angle += Math.atan2(Math.sin(around - angle), Math.cos(around - angle)) * Math.min(1, n * 1.5);
          }
          const len = gap * (.3 + n * .45 + w * .5);
          const dx = Math.cos(angle) * len, dy = Math.sin(angle) * len;
          if (lift > .08) steps[Math.min(3, Math.floor(lift * 4))].push(x - dx, y - dy, x + dx, y + dy);
          else { ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); }
        }
      }
      ctx.stroke();
      ctx.strokeStyle = c.accent;
      steps.forEach((lines, k) => {
        ctx.globalAlpha = .28 + k * .16; ctx.lineWidth = 1.4 + k * .6;
        ctx.beginPath();
        for (let i = 0; i < lines.length; i += 4) { ctx.moveTo(lines[i], lines[i + 1]); ctx.lineTo(lines[i + 2], lines[i + 3]); }
        ctx.stroke();
      });
    }
  });

  // Konserve: iki renk baskı. Noktalar nefes alır; imleç altında büyür, ikinci kalıp kayar.
  backdrop('konserve', {
    draw(p, ctx, ptr, t, c) {
      const gap = p.width < 700 ? 26 : 30;
      const active = [];
      ctx.fillStyle = c.accent; ctx.globalAlpha = .17;
      ctx.beginPath();
      let row = 0;
      for (let y = gap / 2; y < p.height; y += gap, row++) {
        for (let x = (row % 2) * gap / 2; x < p.width + gap; x += gap) {
          const lift = Math.min(1, near(ptr, x, y, 135) + wave(ptr, x, y));
          const r = .7 + p.noise(x * .006, y * .006, t * .24) * 2.4;
          if (lift > .07) active.push(x, y, r, lift);
          else addDot(ctx, x, y, r);
        }
      }
      ctx.fill();
      // İkinci baskı kalıbı (mürekkep), sonra kırmızı kalıp
      ctx.fillStyle = c.text; ctx.globalAlpha = .16;
      ctx.beginPath();
      for (let i = 0; i < active.length; i += 4) {
        const [x, y, r, lift] = active.slice(i, i + 4);
        addDot(ctx, x + lift * 6, y + lift * 6, r + lift * 7);
      }
      ctx.fill();
      ctx.fillStyle = c.accent;
      for (let i = 0; i < active.length; i += 4) {
        const [x, y, r, lift] = active.slice(i, i + 4);
        ctx.globalAlpha = .2 + lift * .36;
        dot(ctx, x, y, r + lift * 7);
      }
    }
  });

  // Lüks: salon ışıkları. Altın ışıklar süzülür, imleç sahne ışığı gibi parlatır.
  let lamps = [];
  backdrop('luks', {
    setup(p) {
      lamps = Array.from({ length: Math.round(p.constrain(p.width / 20, 24, 64)) }, () => ({
        x: p.random(p.width), y: p.random(p.height), r: p.random(3, 24), speed: p.random(.2, 1), phase: p.random(TAU)
      }));
    },
    draw(p, ctx, ptr, t, c) {
      ctx.fillStyle = c.accent;
      ctx.strokeStyle = c.accent;
      if (ptr.power > .02) {
        const glow = ctx.createRadialGradient(ptr.sx, ptr.sy, 0, ptr.sx, ptr.sy, 240);
        glow.addColorStop(0, c.accent);
        glow.addColorStop(1, 'rgba(224, 184, 102, 0)');
        ctx.fillStyle = glow; ctx.globalAlpha = .2 * ptr.power;
        ctx.fillRect(ptr.sx - 240, ptr.sy - 240, 480, 480);
        ctx.fillStyle = c.accent;
      }
      lamps.forEach((l) => {
        if (p.isLooping()) {
          l.y -= l.speed * frames * .55;
          if (l.y < -40) l.y = p.height + 40;
        }
        const x = l.x + Math.sin(t * .6 + l.phase) * 16;
        const lift = Math.min(1, near(ptr, x, l.y, 180) + wave(ptr, x, l.y));
        const twinkle = .6 + Math.sin(t * 1.8 + l.phase) * .4;
        ctx.globalAlpha = .045 + lift * .17;
        dot(ctx, x, l.y, l.r * (1.25 + lift * .5));
        ctx.globalAlpha = .06 + .14 * twinkle + lift * .5;
        dot(ctx, x, l.y, l.r * (.42 + lift * .18));
        if (lift > .3) {
          const s = l.r * (1 + lift);
          ctx.globalAlpha = lift * .6; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - s, l.y); ctx.lineTo(x + s, l.y);
          ctx.moveTo(x, l.y - s); ctx.lineTo(x, l.y + s);
          ctx.stroke();
        }
      });
    }
  });

  // İniş çıkış: yükselip alçalan çizgiler akar; imleç çizgileri yukarı çeker.
  backdrop('inis-cikis', {
    draw(p, ctx, ptr, t, c) {
      const step = Math.max(18, p.width / 72);
      const rows = 12;
      for (let i = 0; i < rows; i++) {
        const base = (i + .5) * p.height / rows;
        const pull = Math.exp(-(((base - ptr.sy) / 140) ** 2)) * ptr.power;
        ctx.strokeStyle = i % 3 === 0 ? c.accent : c.text;
        ctx.globalAlpha = (i % 3 === 0 ? .24 : .14) + pull * .3;
        ctx.lineWidth = 1.1 + pull * 1.5;
        ctx.beginPath();
        for (let x = -step, n = 0; x <= p.width + step; x += step, n++) {
          const bump = Math.exp(-(((x - ptr.sx) / 115) ** 2)) * pull;
          const y = base + (p.noise(x * .009 - t * .28, i * 1.7) - .5) * 72 - bump * 64 - wave(ptr, x, base) * 30;
          if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
  });

  // Değer: sudaki altıgenler. İmlecin yanında soğuk mavi, sıcak mercana döner (renk kimyasına gönderme).
  let cells = [];
  backdrop('deger', {
    setup(p) {
      cells = Array.from({ length: Math.round(p.constrain(p.width / 26, 20, 48)) }, () => ({
        x: p.random(p.width), y: p.random(p.height), r: p.random(8, 30), phase: p.random(TAU), heat: 0
      }));
    },
    draw(p, ctx, ptr, t) {
      ctx.lineJoin = 'round';
      cells.forEach((cell) => {
        const x = cell.x + Math.sin(t * .35 + cell.phase) * 30;
        const y = cell.y + Math.cos(t * .28 + cell.phase * 2) * 24;
        const touch = Math.min(1, near(ptr, x, y, 165) * 1.4 + wave(ptr, x, y));
        cell.heat = ease(cell.heat, touch, touch > cell.heat ? .2 : .02);
        const mix = (a, b) => Math.round(a + (b - a) * cell.heat);
        const colour = `rgb(${mix(86, 255)}, ${mix(156, 104)}, ${mix(235, 62)})`;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const angle = a * Math.PI / 3 + cell.phase + t * .16;
          const r = cell.r * (1 + cell.heat * .38 * Math.sin(a * 2.3 + t * 3));
          ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
        }
        ctx.closePath();
        if (cell.heat > .15) {
          ctx.fillStyle = colour; ctx.globalAlpha = cell.heat * .14; ctx.fill();
        }
        ctx.globalAlpha = .24 + cell.heat * .55;
        ctx.lineWidth = 1.5 + cell.heat * 2;
        ctx.stroke();
      });
    }
  });

  // Kaynaklar: balık ağı akıntıda salınır; imleç ağı gerer.
  backdrop('kaynaklar', {
    draw(p, ctx, ptr, t, c) {
      const gap = 48;
      const cols = Math.ceil(p.width / gap) + 1;
      const rows = Math.ceil(p.height / gap) + 1;
      const knots = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let x = i * gap + Math.sin(t * .9 + j * .7) * 5;
          let y = j * gap + Math.cos(t * .75 + i * .6) * 5;
          const lift = near(ptr, x, y, 125);
          const push = lift * 34 + wave(ptr, x, y) * 20;
          if (push > .1) {
            const a = Math.atan2(y - ptr.sy, x - ptr.sx);
            x += Math.cos(a) * push;
            y += Math.sin(a) * push;
          }
          knots.push({ x, y, lift: Math.min(1, push / 30) });
        }
      }
      ctx.strokeStyle = c.text; ctx.globalAlpha = .13; ctx.lineWidth = 1;
      ctx.beginPath();
      knots.forEach((k, n) => {
        const right = (n + 1) % cols ? knots[n + 1] : null;
        const down = knots[n + cols];
        if (right) { ctx.moveTo(k.x, k.y); ctx.lineTo(right.x, right.y); }
        if (down) { ctx.moveTo(k.x, k.y); ctx.lineTo(down.x, down.y); }
      });
      ctx.stroke();
      ctx.fillStyle = c.accent; ctx.globalAlpha = .32;
      ctx.beginPath();
      knots.forEach((k) => { if (k.lift <= .1) addDot(ctx, k.x, k.y, 1.8); });
      ctx.fill();
      knots.forEach((k) => {
        if (k.lift > .1) { ctx.globalAlpha = .32 + k.lift * .5; dot(ctx, k.x, k.y, 1.8 + k.lift * 3); }
      });
    }
  });


  /* ---------------------------------------------------------
     2) 1880: AV NEREYE GİTTİ?
     142 nokta, her biri 100.000 pound (toplam 14,2 milyon).
     Yaklaşık üçte ikisi (95 nokta) konserve fabrikalarına.
     --------------------------------------------------------- */
  (function catch1880() {
    const TOTAL = 142, CANNED = 95;
    const section = document.getElementById('konserve');
    const btn = document.getElementById('sortCatch');
    let sorted = false;
    let dots = [];

    function layout(p) {
      p.randomSeed(1880);
      const gap = 20;
      const half = (p.width - gap) / 2;
      const cell = Math.min(18, half / 10);
      const cols = Math.floor(half / cell);
      dots = Array.from({ length: TOTAL }, (_, i) => {
        const canned = i < CANNED;
        const n = canned ? i : i - CANNED;
        const x0 = canned ? 0 : half + gap;
        const old = dots[i];
        const sea = { x: p.random(10, p.width - 10), y: p.random(14, p.height - 14) };
        const bin = {
          x: x0 + (half - cols * cell) / 2 + (n % cols) * cell + cell / 2,
          y: p.height - 14 - Math.floor(n / cols) * cell
        };
        const target = sorted ? bin : sea;
        return { canned, sea, bin, cell, x: old ? target.x : sea.x, y: old ? target.y : sea.y, phase: p.random(p.TWO_PI) };
      });
    }

    const refresh = mount('catchSketch', {
      height: (w) => (w < 500 ? 330 : 280),
      setup: layout,
      busy: () => !sorted || dots.some((d) => Math.abs(d.x - d.bin.x) + Math.abs(d.y - d.bin.y) > .6),
      draw(p) {
        const t = still ? 0 : p.millis() / 1000;
        const accent = p.color(cssVar(section, '--accent'));
        const ink = p.color(cssVar(section, '--text'));
        dots.forEach((d, i) => {
          const target = sorted ? d.bin : d.sea;
          const k = .05 + (i % 12) * .006;
          const drift = sorted ? 0 : 7;
          d.x = ease(d.x, target.x + Math.sin(t * .9 + d.phase) * drift, k);
          d.y = ease(d.y, target.y + Math.cos(t * .7 + d.phase) * drift, k);
          p.noStroke();
          p.fill(sorted && !d.canned ? ink : accent);
          p.circle(d.x, d.y, d.cell * .68);
        });
      },
      enter() { if (!sorted) setTimeout(() => toggle(true), still ? 0 : 900); }
    });

    function toggle(next) {
      sorted = next;
      btn.textContent = sorted ? 'Avı yeniden denize dök' : 'Avı ayır';
      document.getElementById('catchLegend').classList.toggle('on', sorted);
      refresh();
    }
    btn.addEventListener('click', () => toggle(!sorted));
  })();


  /* ---------------------------------------------------------
     3) BİR TABAĞIN PARASI İSKELEDE KAÇ POUND? (Herrick 1911)
     Aynı ölçekte iki çubuk: balıkçıya 7¢/pound ve lokantada
     tek tabak (60¢ ya da 1 $). Tabak çubuğu 7¢'lik dilimlere
     bölünür, dilimler tek tek sayılır.
     --------------------------------------------------------- */
  (function plateBars() {
    const section = document.getElementById('luks');
    const PER_LB = 7, MAX = 100, GROW = .9, STEP = .13;
    let cents = 100, start = performance.now();
    const elapsed = () => (still ? 99 : (performance.now() - start) / 1000);
    const fmt = (n, d) => n.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });
    const money = (c) => (c >= 100 ? (c / 100) + ' $' : c + '¢');

    const refresh = mount('coinSketch', {
      height: (w) => (w < 520 ? Math.max(260, w * .78) : Math.min(300, w * .3)),
      busy: () => elapsed() < GROW + Math.ceil(cents / PER_LB) * STEP + .6,
      draw(p) {
        const W = p.width, H = p.height, t = elapsed();
        const gold = p.color(cssVar(section, '--accent'));
        const cream = p.color(cssVar(section, '--text'));
        const coral = p.color(255, 138, 107);
        const dark = p.color(28, 12, 16);
        const narrow = W < 520;
        const bx = narrow ? 14 : 200, bw = W - bx - (narrow ? 14 : 70);
        const bh = narrow ? 30 : 36;
        const y1 = narrow ? 34 : 30, y2 = narrow ? y1 + bh + 52 : y1 + bh + 42;
        const sx = (c) => bx + bw * c / MAX;
        const g = 1 - Math.pow(1 - p.constrain(t / GROW, 0, 1), 3);

        // ızgara: 0, 25¢, 50¢, 75¢, 1 $
        p.textSize(12); p.textAlign(p.CENTER, p.TOP);
        for (let c = 0; c <= MAX; c += 25) {
          p.stroke(p.red(cream), p.green(cream), p.blue(cream), 40); p.strokeWeight(1);
          p.line(sx(c), y1 - 8, sx(c), y2 + bh + 8);
          p.noStroke(); p.fill(p.red(cream), p.green(cream), p.blue(cream), 150);
          p.text(c === 0 ? '0' : money(c), sx(c), y2 + bh + 12);
        }

        // etiketler
        p.noStroke(); p.fill(cream); p.textSize(narrow ? 13 : 15);
        if (narrow) {
          p.textAlign(p.LEFT, p.BOTTOM);
          p.text('İskelede 1 pound (balıkçıya)', bx, y1 - 6);
          p.text('Lokantada 1 tabak', bx, y2 - 6);
        } else {
          p.textAlign(p.RIGHT, p.CENTER);
          p.text('İskelede 1 pound', bx - 16, y1 + bh / 2 - 8);
          p.text('Lokantada 1 tabak', bx - 16, y2 + bh / 2 - 8);
          p.textSize(12.5); p.fill(p.red(cream), p.green(cream), p.blue(cream), 160);
          p.text('balıkçıya ödenen', bx - 16, y1 + bh / 2 + 10);
          p.text('ızgara ıstakoz', bx - 16, y2 + bh / 2 + 10);
        }

        // çubuklar
        p.fill(coral); p.rect(bx, y1, (sx(PER_LB) - bx) * g, bh, 0, 4, 4, 0);
        const bEnd = bx + (sx(cents) - bx) * g;
        p.fill(gold); p.rect(bx, y2, bEnd - bx, bh, 0, 4, 4, 0);
        p.textStyle(p.BOLD); p.textSize(narrow ? 15 : 17); p.textAlign(p.LEFT, p.CENTER);
        p.fill(cream);
        p.text('7¢', sx(PER_LB) * 1 + 8 - (1 - g) * (sx(PER_LB) - bx), y1 + bh / 2);
        if (!narrow || cents < 90) p.text(money(cents), bEnd + 8, y2 + bh / 2);
        p.textStyle(p.NORMAL);

        // dilimler
        const lbs = cents / PER_LB, full = Math.floor(lbs);
        const shown = t < GROW ? 0 : Math.min(full, Math.floor((t - GROW) / STEP) + 1);
        const segW = sx(PER_LB) - bx;
        for (let i = 1; i <= shown; i++) {
          const x0 = sx((i - 1) * PER_LB);
          if (i % 2 === 0) { p.noStroke(); p.fill(0, 0, 0, 34); p.rect(x0, y2, segW, bh); }
          p.stroke(dark); p.strokeWeight(1.5);
          p.line(sx(i * PER_LB), y2 + 3, sx(i * PER_LB), y2 + bh - 3);
          if (segW > 13) {
            p.noStroke(); p.fill(dark); p.textAlign(p.CENTER, p.CENTER); p.textSize(Math.min(13, segW * .55));
            p.text(i, x0 + segW / 2, y2 + bh / 2 + 1);
          }
        }

        // sonuç
        const done = shown >= full && t > GROW;
        const count = done ? lbs : shown;
        const ry = y2 + bh + (narrow ? 44 : 42);
        p.noStroke(); p.textAlign(p.CENTER, p.TOP);
        p.fill(gold); p.textStyle(p.BOLD); p.textSize(narrow ? 22 : 26);
        p.text(done ? '≈ ' + fmt(lbs, 1) + ' pound' : count + ' pound', W / 2, ry);
        p.textStyle(p.NORMAL); p.fill(cream); p.textSize(narrow ? 13 : 14);
        p.text('Bir tabağın parasıyla iskelede alınabilecek ıstakoz (1900)', W / 2, ry + (narrow ? 30 : 34));
      },
      enter() { start = performance.now(); refresh(); }
    });

    document.querySelectorAll('[data-plate]').forEach((b) => b.addEventListener('click', () => {
      cents = +b.dataset.plate;
      document.querySelectorAll('[data-plate]').forEach((o) => o.setAttribute('aria-pressed', o === b ? 'true' : 'false'));
      const out = document.getElementById('plateLbs');
      if (out) out.textContent = (cents === 100 ? '14' : '8,6') + ' pound';
      start = performance.now(); refresh();
    }));
  })();


  /* ---------------------------------------------------------
     4) BUGÜNÜN 10 DOLARIYLA İSKELEDEN KAÇ POUND?
     Hesap: 10 / (o yılın iskele fiyatı, 2024 dolarıyla).
     Her kare 1 pound; son kare kesirli dolar.
     --------------------------------------------------------- */
  (function basket() {
    const section = document.getElementById('inis-cikis');
    const range = document.getElementById('basketRange');
    const pounds = (i) => 10 / priceData[i].real;
    const SLOTS = Math.ceil(Math.max(...priceData.map((d) => 10 / d.real)));
    let shown = 0;
    let index = 0;

    const refresh = mount('basketSketch', {
      height: (w) => (w < 520 ? 210 : 150),
      busy: () => Math.abs(shown - pounds(index)) > .004,
      draw(p) {
        shown = ease(shown, pounds(index), .14);
        if (Math.abs(shown - pounds(index)) <= .004) shown = pounds(index);
        const cols = p.width < 520 ? Math.ceil(SLOTS / 4) : Math.ceil(SLOTS / 2);
        const rows = Math.ceil(SLOTS / cols);
        const cell = Math.min(p.width / cols, p.height / rows);
        const offset = (p.width - cell * cols) / 2;
        const accent = p.color(cssVar(section, '--accent'));
        for (let i = 0; i < SLOTS; i++) {
          const x = offset + (i % cols) * cell + 4;
          const y = Math.floor(i / cols) * cell + 4;
          const s = cell - 8;
          const fill = p.constrain(shown - i, 0, 1);
          p.stroke(cssVar(section, '--line')); p.strokeWeight(1.5); p.noFill();
          p.rect(x, y, s, s, 8);
          if (fill > .005) {
            p.noStroke(); p.fill(accent);
            p.rect(x, y + s * (1 - fill), s, s * fill, fill > .95 ? 8 : 2);
          }
          if (fill > .6) {
            p.noStroke(); p.fill(255); p.textAlign(p.CENTER, p.CENTER);
            p.textSize(s * .27); p.text('1 lb', x + s / 2, y + s * .66);
          }
        }
      }
    });

    function select(i) {
      index = i;
      range.value = i;
      const d = priceData[i];
      const amount = pounds(i).toFixed(1).replace('.', ',');
      const text = `${d.year} fiyatıyla ${amount} pound`;
      document.getElementById('basketYear').textContent = d.year;
      document.getElementById('basketAmount').textContent = amount;
      range.setAttribute('aria-valuetext', text);
      document.querySelectorAll('[data-basket]').forEach((b) => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.basket) === d.year));
      });
      refresh();
    }
    range.max = priceData.length - 1;
    range.addEventListener('input', () => select(Number(range.value)));
    document.querySelectorAll('[data-basket]').forEach((b) => {
      b.addEventListener('click', () => select(priceData.findIndex((d) => d.year === Number(b.dataset.basket))));
    });
    select(0);
  })();


  /* ---------------------------------------------------------
     5) KIRMIZI NEREDEN GELİYOR? (ŞEMATİK, ÖLÇEKLİ DEĞİL)
     Protein (krustasiyanin) pigmenti (astaksantin) sarıp
     düzleştirir: mavi. Isı proteini bozar, pigment serbest
     kalır: kırmızı-turuncu.
     --------------------------------------------------------- */
  (function colour() {
    const range = document.getElementById('heatRange');
    const state = document.getElementById('heatState');
    let target = 0, heat = 0;

    const refresh = mount('colourSketch', {
      height: (w) => Math.min(360, Math.max(250, w * .5)),
      draw(p) {
        heat = ease(heat, target, .09);
        if (Math.abs(heat - target) <= .004) heat = target;
        const t = still ? 0 : p.millis() / 1000;
        const cx = p.width / 2, cy = p.height / 2;
        const len = Math.min(p.width * .56, 380);
        const blue = p.color(86, 156, 235), red = p.color(255, 104, 62);
        const tone = p.lerpColor(blue, red, heat);

        // Ayrı bir renk nesnesi: p.color(tone) aynı nesneyi döndürüp pigmenti de saydamlaştırır
        const halo = p.lerpColor(blue, red, heat);
        p.noStroke();
        for (let i = 6; i > 0; i--) {
          halo.setAlpha(14);
          p.fill(halo);
          p.ellipse(cx, cy, len * (.5 + i * .17), p.height * (.28 + i * .12));
        }

        // Protein: pigmenti iki yandan saran yaylar; ısındıkça açılır ve bozulur
        const open = 24 + heat * p.height * .24;
        [-1, 1].forEach((side) => {
          p.noFill(); p.stroke(214, 231, 232, 230 - heat * 130); p.strokeWeight(15 - heat * 6);
          p.beginShape();
          for (let i = 0; i <= 40; i++) {
            const u = i / 40;
            const wobble = (p.noise(u * 6, side + 3, t * (.2 + heat * 1.4)) - .5) * heat * 80;
            p.vertex(cx - len * .34 + u * len * .68, cy + side * (open + Math.sin(u * Math.PI) * 26) + wobble);
          }
          p.endShape();
        });

        // Pigment: bağlıyken düz, serbestken kıvrılan zincir
        const points = [];
        for (let i = 0; i <= 22; i++) {
          const u = i / 22;
          points.push({
            x: cx - len / 2 + u * len,
            y: cy + (i % 2 ? -5 : 5) + Math.sin(u * Math.PI * 2.4 + t * 1.6) * heat * 30
          });
        }
        p.stroke(tone); p.strokeWeight(7); p.noFill();
        p.beginShape(); points.forEach((q) => p.vertex(q.x, q.y)); p.endShape();
        [points[0], points[points.length - 1]].forEach((q) => {
          p.fill(cssVar(document.getElementById('deger'), '--surface'));
          p.stroke(tone); p.strokeWeight(7);
          p.push(); p.translate(q.x, q.y); p.rotate(heat * Math.sin(t * 1.3) * .5);
          p.beginShape();
          for (let a = 0; a < 6; a++) p.vertex(Math.cos(a * Math.PI / 3) * 19, Math.sin(a * Math.PI / 3) * 19);
          p.endShape(p.CLOSE);
          p.pop();
        });
      }
    });

    function setHeat(value) {
      target = value / 100;
      const text = value < 35
        ? 'Canlı kabuk: protein pigmenti sarıp düzleştiriyor; mavimsi görünüyor.'
        : value < 70
          ? 'Isınıyor: proteinin yapısı bozuluyor, pigmenti tutuşu gevşiyor.'
          : 'Pişmiş kabuk: pigment serbest kaldı; kırmızı-turuncu görünüyor.';
      if (state.textContent !== text) state.textContent = text;
      range.setAttribute('aria-valuetext', text);
      refresh();
    }
    range.addEventListener('input', () => setHeat(Number(range.value)));
    setHeat(Number(range.value));
  })();
})();
