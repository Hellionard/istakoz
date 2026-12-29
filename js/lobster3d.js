/* =========================================================
   Bir Zamanlar Sıradandı — 3D ıstakoz
   Aynı model sayfada dört işte kullanılır:
     1) Tanı     : açılışta tıklanabilir anatomi noktaları
     2) Etiket   : fiyat grafiğinin yanında kıskaçtan sarkan fiyat
     3) Isı      : #heatRange ile leke leke kızarma
     4) Yolculuk : köşede her dönemin görsel diline bürünen ıstakoz

   - three.js internetten (esm.sh) gelir; gelmezse 3D kutular gizlenir.
   - Sürekli döngü yoktur: yalnızca bir şey değişince çizilir.
   - main.js'ten priceData, selected, mode, formatPrice kullanılır.
   ========================================================= */
(function () {
  const CDN = 'https://esm.sh/three@0.170.0';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEG = Math.PI / 180;

  /* ---------- Ortak yükleme ---------- */
  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.body.append(s);
  });

  let THREE, GLTFLoader, RoomEnvironment;
  const cache = {};

  function once(name, make) {
    if (!cache[name]) cache[name] = make();
    return cache[name];
  }
  const library = () => once('library', async () => {
    const [three, gltf, room] = await Promise.all([
      import(CDN),
      import(`${CDN}/examples/jsm/loaders/GLTFLoader.js`),
      import(`${CDN}/examples/jsm/environments/RoomEnvironment.js`)
    ]);
    THREE = three;
    GLTFLoader = gltf.GLTFLoader;
    RoomEnvironment = room.RoomEnvironment;
  });
  const model = (file, key) => once(file, async () => {
    await Promise.all([library(), loadScript(file)]);
    const data = await (await fetch(window[key])).arrayBuffer();
    return new GLTFLoader().parseAsync(data, '');
  });
  const rawModel = () => model('model/istakoz.js', 'ISTAKOZ_GLB');
  const cookedModel = () => model('model/istakoz-pismis.js', 'ISTAKOZ_PISMIS_GLB');

  // Tasarım koordinatı (Blender, desimetre) -> sahnedeki yer
  const onModel = (view, x, y, z) =>
    new THREE.Vector3((x - .55) * .1, z * .1, -y * .1).sub(view.centre);

  /* ---------- Görüntüleyici: her kutu için bir tane ---------- */
  async function createViewer(box, options = {}) {
    const raw = await rawModel();
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    box.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = .75;
    const sun = new THREE.DirectionalLight(0xfff1de, 1.6);
    sun.position.set(1, 2, 1);
    scene.add(sun);

    const lobster = raw.scene.clone(true);
    lobster.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); });
    const bounds = new THREE.Box3().setFromObject(lobster);
    const centre = bounds.getCenter(new THREE.Vector3());
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
    lobster.position.sub(centre);
    scene.add(lobster);

    if (options.shadow !== false) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      fade.addColorStop(0, 'rgba(0,0,0,.5)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, 128, 128);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 2, radius * 1.5),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = bounds.min.y - centre.y - .001;
      scene.add(shadow);
    }

    const camera = new THREE.PerspectiveCamera(28, 1, .02, 20);
    const view = {
      box, renderer, scene, camera, lobster, centre, radius,
      yaw: (options.yaw ?? 55) * DEG,
      pitch: (options.pitch ?? 56) * DEG,
      zoom: options.zoom ?? .68,
      target: new THREE.Vector3(),
      listeners: [],
      render: () => renderer.render(scene, camera)
    };

    view.draw = () => {
      const fit = radius / Math.sin(14 * DEG);
      // width verilirse görünen genişlik sabittir (yakın plan); yoksa model kutuya sığdırılır
      const distance = options.width
        ? options.width / (2 * Math.tan(14 * DEG) * camera.aspect)
        : fit * view.zoom / Math.min(1, camera.aspect / 1.25);
      if (options.lift) {
        const w = box.clientWidth, h = box.clientHeight;
        camera.setViewOffset(w, h, 0, h * options.lift, w, h);
      }
      camera.position.set(
        Math.sin(view.yaw) * Math.sin(view.pitch), Math.cos(view.pitch), Math.cos(view.yaw) * Math.sin(view.pitch)
      ).multiplyScalar(distance).add(view.target);
      camera.lookAt(view.target);
      camera.updateMatrixWorld();
      view.render();
      view.listeners.forEach((fn) => fn());
    };

    // 3D noktanın kutu içindeki piksel konumu
    view.project = (point) => {
      const p = point.clone().project(camera);
      return { x: (p.x + 1) / 2 * box.clientWidth, y: (1 - p.y) / 2 * box.clientHeight };
    };

    // Sürükleyerek / ok tuşlarıyla döndürme (dikey kaydırma sayfaya kalır: CSS touch-action)
    if (options.drag !== false) {
      let lastX = null;
      box.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        lastX = e.clientX;
        box.setPointerCapture(e.pointerId);
      });
      box.addEventListener('pointermove', (e) => {
        if (lastX === null) return;
        view.yaw -= (e.clientX - lastX) * .01;
        lastX = e.clientX;
        view.draw();
      });
      ['pointerup', 'pointercancel'].forEach((t) => box.addEventListener(t, () => { lastX = null; }));
      box.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        view.yaw += e.key === 'ArrowLeft' ? .2 : -.2;
        view.draw();
      });
    }

    new ResizeObserver(() => {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (view.onResize) view.onResize();
      view.draw();
    }).observe(box);

    box.classList.add('ready');
    return view;
  }

  // Kutu ekrana yaklaşınca bir kez kurar; olmazsa onFail çalışır
  function whenNear(box, setup, onFail) {
    if (!box) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      setup(box).catch((error) => {
        console.warn('3D ıstakoz yüklenemedi:', error);
        onFail(box);
      });
    }, { rootMargin: '800px' });
    io.observe(box);
  }

  const tween = (duration, step) => {
    if (still) { step(1); return; }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      step(t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };


  /* ---------------------------------------------------------
     1) ISTAKOZU TANI: tıklanabilir noktalar
     --------------------------------------------------------- */
  const PARTS = [
    { name: 'Ezici kıskaç', at: [2.24, .81, .55], yaw: 120, pitch: 40,
      text: 'İri ve yuvarlak dişli kıskaç. Midye ve yengeç gibi sert kabuklu avı kırar. Sağda mı solda mı olacağı bireyden bireye değişir.',
      eat: 'yes', note: 'Kıskacın ve hemen gerisindeki boğumların eti yumuşak ve lezzetlidir; kabuk kırılarak çıkarılır.' },
    { name: 'Kesici kıskaç', at: [2.26, -.82, .50], yaw: 50, pitch: 42,
      text: 'Daha ince, sivri dişli kıskaç. Avı hızla yakalayıp parçalara ayırmaya yarar.',
      eat: 'yes', note: 'Daha ince olduğu için eti ezici kıskaca göre azdır; boğumlarıyla birlikte çıkarılır.' },
    { name: 'Antenler', at: [1.90, 1.02, 1.30], yaw: 75, pitch: 55, zoom: .5,
      text: 'Uzun antenlerle dokunarak çevreyi yoklar; ortadaki kısa, çatallı antenler sudaki kokuları algılar.',
      eat: 'no', note: 'Antenlerde yenecek et yoktur.' },
    { name: 'Gözler', at: [1.45, -.24, .70], yaw: 70, pitch: 58, zoom: .25,
      text: 'Sapların ucunda bileşik gözler. Loş deniz dibinde ıstakoz yolunu daha çok koku ve dokunmayla bulur.',
      eat: 'no', note: 'Gözler ve sapları ayıklanır.' },
    { name: 'Yürüme bacakları', at: [.30, -.80, .45], yaw: 8, pitch: 55,
      text: 'Dört çift yürüme bacağı; kıskaçlarla birlikte on bacak eder. İlk iki çiftin ucunda minik kıskaçlar vardır.',
      eat: 'some', note: 'İnce boğumlardaki az miktarda et sıkılarak ya da emilerek çıkarılır.' },
    { name: 'Kabuk ve gövde', at: [.40, 0, .92], yaw: 40, pitch: 35,
      text: 'Sert dış iskelet. Kabuk büyümediği için ıstakoz büyürken eskisini atıp yenisini sertleştirir.',
      eat: 'some', note: 'Kabuk yenmez ama et suyuna ve çorbaya tat verir; gövdede az et bulunur. Dişilerin yumurtalığı (mercan) geleneksel olarak yenir; gıda güvenliği kurumları ise pişirmeden önce ayıklanmasını önerir. Gövdedeki yeşil ezme (tomalley) için ise ABD Gıda ve İlaç Dairesi (FDA) 2008’de yenmemesini önerdi: zehir biriktirebilir, pişirmek de bunu yok etmez.' },
    { name: 'Kuyruk', at: [-1.70, 0, .20], yaw: -55, pitch: 42,
      text: 'Güçlü kaslı kuyruğunu hızla kıvırarak geriye doğru kaçar.',
      eat: 'yes', note: 'En büyük ve en sıkı et parçası. Ortasından geçen koyu bağırsak çizgisi ayıklanır.' }
  ];

  const BADGE = { yes: 'Yenir', some: 'Az et', no: 'Yenmez' };

  // Yenen yerleri model üzerinde boyar (tasarım koordinatına göre bölgeler)
  function paintEdible(root, uEat) {
    root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.material.onBeforeCompile = (shader) => {
        shader.uniforms.uEat = uEat;
        shader.vertexShader = 'varying vec3 vPart;\n' + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvPart = vec3(position.x / 0.1 + 0.55, -position.z / 0.1, position.y / 0.1);');
        shader.fragmentShader = 'uniform float uEat;\nvarying vec3 vPart;\n' +
          shader.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
            float side = abs(vPart.y);
            bool claw = vPart.x > 1.12 && side > 0.38 && vPart.z < 0.74;
            bool tail = vPart.x < 0.06 && side < 0.62 && vPart.z < 0.9;
            bool legs = vPart.x > -0.75 && vPart.x < 1.55 && side > 0.34 && side < 1.25 && vPart.z < 0.62;
            float light = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15));
            vec3 shown = vec3(light * 0.32);                                  // yenmez
            if (claw || tail) shown = vec3(1.0, 0.72, 0.22) * (0.35 + light); // bol et
            else if (legs) shown = vec3(0.85, 0.74, 0.55) * (0.2 + light);    // az et
            gl_FragColor.rgb = mix(gl_FragColor.rgb, shown, uEat);`);
      };
      mesh.material.needsUpdate = true;
    });
  }

  whenNear(document.getElementById('anatomyView'), async (box) => {
    const view = await createViewer(box, { yaw: 55, pitch: 42, zoom: .74 });
    const list = document.getElementById('anatomyList');
    const info = document.getElementById('anatomyInfo');
    const intro = info.innerHTML;
    const home = { yaw: view.yaw, pitch: view.pitch, zoom: view.zoom };
    const uEat = { value: 0 };
    paintEdible(view.lobster, uEat);

    const spots = PARTS.map((part, i) => {
      const point = onModel(view, ...part.at);
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'spot';
      dot.textContent = i + 1;
      dot.setAttribute('aria-label', part.name);
      box.append(dot);

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'viz-btn';
      chip.textContent = `${i + 1} · ${part.name}`;
      chip.setAttribute('aria-pressed', 'false');
      list.append(chip);
      [dot, chip].forEach((b) => b.addEventListener('click', () => show(i)));
      return { part, point, dot, chip };
    });

    const eatButton = document.createElement('button');
    eatButton.type = 'button';
    eatButton.className = 'viz-btn eat-btn';
    eatButton.textContent = 'Yenen kısımlar';
    eatButton.setAttribute('aria-pressed', 'false');
    eatButton.addEventListener('click', () => show(-1, true));
    list.append(eatButton);

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'viz-btn';
    reset.textContent = 'Tümünü gör';
    reset.addEventListener('click', () => show(-1));
    list.append(reset);

    view.listeners.push(() => spots.forEach((s) => {
      const p = view.project(s.point);
      s.dot.style.transform = `translate(${p.x}px, ${p.y}px)`;
      s.dot.hidden = p.x < 12 || p.y < 12 || p.x > box.clientWidth - 12 || p.y > box.clientHeight - 12;
    }));

    const eatSummary = '<h4>Neresi yenir?</h4><ul class="eat-key">' +
      '<li><i class="eat-yes"></i><b>Bol et:</b> kıskaçlar, boğumlar ve kuyruk</li>' +
      '<li><i class="eat-some"></i><b>Az et:</b> yürüme bacakları (gövdede de biraz bulunur)</li>' +
      '<li><i class="eat-no"></i><b>Yenmez:</b> kabuk, antenler, gözler</li></ul>' +
      '<p>Ayrıntı için bir numara seçin.</p>';

    function show(i, eating = false) {
      const stamp = Symbol();
      show.latest = stamp;
      const fromEat = uEat.value;
      const goal = i < 0 ? home : spots[i].part;
      const goalTarget = i < 0 ? new THREE.Vector3() : spots[i].point;
      const toYaw = i < 0 ? home.yaw : goal.yaw * DEG;
      const toPitch = i < 0 ? home.pitch : goal.pitch * DEG;
      const toZoom = i < 0 ? home.zoom : (goal.zoom ?? .38);
      const from = { yaw: view.yaw, pitch: view.pitch, zoom: view.zoom, target: view.target.clone() };
      // En kısa yoldan dön
      const turn = Math.atan2(Math.sin(toYaw - from.yaw), Math.cos(toYaw - from.yaw));

      spots.forEach((s, k) => {
        s.chip.setAttribute('aria-pressed', String(k === i));
        s.dot.classList.toggle('on', k === i);
      });
      eatButton.setAttribute('aria-pressed', String(eating));
      spots.forEach((s) => { s.dot.dataset.eat = eating ? s.part.eat : ''; });
      if (eating) info.innerHTML = eatSummary;
      else if (i < 0) info.innerHTML = intro;
      else {
        const part = spots[i].part;
        info.innerHTML = `<h4>${part.name}</h4><p>${part.text}</p>` +
          `<p class="eat-note"><span class="eat-badge eat-${part.eat}">${BADGE[part.eat]}</span> ${part.note}</p>`;
      }

      tween(800, (t) => {
        if (show.latest !== stamp) return;
        uEat.value = fromEat + ((eating ? 1 : 0) - fromEat) * t;
        view.yaw = from.yaw + turn * t;
        view.pitch = from.pitch + (toPitch - from.pitch) * t;
        view.zoom = from.zoom + (toZoom - from.zoom) * t;
        view.target.lerpVectors(from.target, goalTarget, t);
        view.draw();
      });
    }
    view.draw();
  }, (box) => box.closest('.anatomy').classList.add('no-3d'));


  /* ---------------------------------------------------------
     2) FİYAT ETİKETİ: kesici kıskaç, seçilen yılın fiyatını tutar
     Gövdenin geri kalanı çizilmez; kol kutunun solundan girer.
     --------------------------------------------------------- */
  // Tasarım koordinatıyla sağ kolun bölgesi (antenler ve bacaklar dışarıda kalır)
  const isClaw = (x, y, z) => x > 1.42 && y < -.45 && z > .2 && z < .72;

  function keepOnly(root, inside) {
    root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const source = mesh.geometry;
      const at = source.getAttribute('position');
      const keep = (i) => inside(at.getX(i) / .1 + .55, -at.getZ(i) / .1, at.getY(i) / .1);
      const index = source.index.array;
      const kept = [];
      for (let i = 0; i < index.length; i += 3) {
        if (keep(index[i]) && keep(index[i + 1]) && keep(index[i + 2])) kept.push(index[i], index[i + 1], index[i + 2]);
      }
      const part = new THREE.BufferGeometry();
      Object.entries(source.attributes).forEach(([name, value]) => part.setAttribute(name, value));
      part.setIndex(kept);
      mesh.geometry = part;
      mesh.visible = kept.length > 0;
      mesh.frustumCulled = false;
    });
  }

  whenNear(document.getElementById('tagView'), async (box) => {
    // width: görünen genişlik (m); lift: kıskacı kutunun üst yarısına alır
    const view = await createViewer(box, { yaw: 0, pitch: 32, drag: false, shadow: false, width: .185, lift: .2 });
    const tag = document.getElementById('priceTag');
    const string = box.querySelector('.tag-string path');
    keepOnly(view.lobster, isClaw);
    view.target.copy(onModel(view, 2.54, -.78, .38));
    const pinch = onModel(view, 3.06, -.69, .35); // iki parmağın birleştiği uç

    view.listeners.push(() => {
      const p = view.project(pinch);
      const half = tag.offsetWidth / 2;
      const left = Math.min(box.clientWidth - tag.offsetWidth - 4, Math.max(4, p.x - half));
      const top = Math.min(box.clientHeight - tag.offsetHeight - 4, p.y + 44);
      tag.style.left = `${left}px`;
      tag.style.top = `${top}px`;
      string.setAttribute('d', `M${p.x} ${p.y} Q${p.x + 10} ${(p.y + top) / 2} ${left + half} ${top + 12}`);
    });

    function write() {
      const d = priceData[selected];
      document.getElementById('tagYear').textContent = d.year;
      document.getElementById('tagPrice').textContent = formatPrice(mode === 'real' ? d.real : d.nominal);
      document.getElementById('tagKind').textContent = mode === 'real' ? 'bugünün parasıyla' : 'o yılın parasıyla';
      view.draw(); // etiketin genişliği değişebilir: ip yeniden bağlanır
      tag.classList.remove('swing');
      void tag.offsetWidth; // animasyonu baştan başlat
      tag.classList.add('swing');
    }
    document.addEventListener('lobster:price', write);
    write();
  }, (box) => box.classList.add('no-3d'));


  /* ---------------------------------------------------------
     3) ISI: kaydırıcıyla kızarma
     Canlı ve pişmiş modelin geometrisi aynıdır; renkleri
     ekran kartında leke leke karıştırılır.
     --------------------------------------------------------- */
  whenNear(document.getElementById('lobster3d'), async (box) => {
    const range = document.getElementById('heatRange');
    const [cooked, view] = await Promise.all([cookedModel(), createViewer(box)]);
    const uHeat = { value: 0 };
    const meshes = (root) => {
      const list = [];
      root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) list.push(o); });
      return list;
    };
    const cookedMeshes = meshes(cooked.scene);
    const flat = []; // renk dokusu olmayan parçalar (diş, göz, tüy)

    meshes(view.lobster).forEach((mesh, i) => {
      const other = cookedMeshes[i];
      const material = mesh.material;
      const colour = other.geometry.getAttribute('color');
      if (!mesh.geometry.getAttribute('color') || !colour) {
        flat.push({ material, from: material.color.clone(), to: other.material.color.clone() });
        return;
      }
      mesh.geometry = mesh.geometry.clone();
      mesh.geometry.setAttribute('cookedColor', colour);
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uHeat = uHeat;
        shader.vertexShader = 'attribute vec3 cookedColor;\nvarying vec3 vCooked;\nvarying vec3 vSpot;\n' +
          shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nvCooked = cookedColor;\nvSpot = position;');
        shader.fragmentShader = `uniform float uHeat;
          varying vec3 vCooked;
          varying vec3 vSpot;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float noise3(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
          }
        ` + shader.fragmentShader.replace('#include <color_fragment>', `
          float spot = noise3(vSpot * 22.0) * 0.7 + noise3(vSpot * 70.0) * 0.3;
          float done = clamp((uHeat * 1.7 - 0.45 - spot) / 0.4, 0.0, 1.0);
          diffuseColor.rgb *= mix(vColor.rgb, vCooked, done);
        `);
      };
      material.needsUpdate = true;
    });

    let target = Number(range.value) / 100;
    let frame = 0;
    function apply() {
      const cookedShare = Math.min(1, Math.max(0, (uHeat.value - .35) / .45));
      flat.forEach((f) => f.material.color.lerpColors(f.from, f.to, cookedShare));
      view.draw();
    }
    function step() {
      frame = 0;
      uHeat.value += (target - uHeat.value) * (still ? 1 : .06);
      if (Math.abs(target - uHeat.value) < .003) uHeat.value = target;
      apply();
      if (uHeat.value !== target) frame = requestAnimationFrame(step);
    }
    range.addEventListener('input', () => {
      target = Number(range.value) / 100;
      if (!frame) frame = requestAnimationFrame(step);
    });
    step();
  }, (box) => box.closest('.heat-stage').classList.add('no-3d'));


  /* ---------------------------------------------------------
     4) DÖNEM YOLCULUĞU: aynı ıstakoz, her dönemde başka görünüm
     Önce normal çizilir, sonra dönemin "baskı tekniği"
     ekran üstünde bir filtreyle uygulanır.
     --------------------------------------------------------- */
  const ERAS = {
    bolluk: { style: 1, label: 'Gravür: bol ve sıradan' },
    konserve: { style: 2, label: 'Konserve etiketi: ucuz gıda' },
    luks: { style: 3, label: 'Altın yaldız: lüks sofra' },
    'inis-cikis': { style: 4, label: 'Gazete baskısı: dalgalanan fiyat' },
    deger: { style: 0, label: 'Bugün: değeri kim belirliyor?' },
    kaynaklar: { style: 0, label: 'Hep aynı hayvan' }
  };

  const FILTER = `
    uniform sampler2D map;
    uniform vec2 size;
    uniform float style, scale;
    varying vec2 vUv;
    float luma(vec4 c) { return pow(clamp(dot(c.rgb, vec3(.3, .55, .15)), 0.0, 1.0), 1.0 / 2.2); }
    void main() {
      vec4 c = texture2D(map, vUv);
      vec2 px = vUv * size / scale;
      float a = c.a;
      // Dış çizgi: saydamlığın değiştiği yer
      vec2 o = 1.3 * scale / size;
      float around = (texture2D(map, vUv + vec2(o.x, 0)).a + texture2D(map, vUv - vec2(o.x, 0)).a +
                      texture2D(map, vUv + vec2(0, o.y)).a + texture2D(map, vUv - vec2(0, o.y)).a) / 4.0;
      float edge = clamp(abs(a - around) * 3.0, 0.0, 1.0);
      float l = clamp((luma(c) - .12) * 1.7, 0.0, 1.0);
      vec3 col; float alpha = max(a, edge);

      if (style < 1.5) {            // gravür: mürekkeple tarama
        float h1 = step(fract((px.x + px.y) / 4.0), (1.0 - l) * .95);
        float h2 = step(fract((px.x - px.y) / 4.0), (.55 - l) * 1.4);
        float ink = max(max(h1, h2), edge);
        col = mix(vec3(.96, .92, .83), vec3(.14, .10, .06), ink);
      } else if (style < 2.5) {     // iki renk baskı: krem + kırmızı nokta
        vec2 cell = fract(mat2(.87, -.5, .5, .87) * px / 4.5) - .5;
        float dot_ = step(length(cell), (1.0 - l) * .72);
        col = mix(vec3(1.0, .96, .90), vec3(.70, .19, .11), max(dot_, step(l, .28)));
        col = mix(col, vec3(.16, .08, .06), edge);
      } else if (style < 3.5) {     // altın
        col = mix(vec3(.20, .11, .03), vec3(.80, .60, .24), smoothstep(0.0, .6, l));
        col = mix(col, vec3(1.0, .93, .68), smoothstep(.6, 1.0, l));
        col = mix(col, vec3(.98, .82, .45), edge);
      } else {                      // gazete: siyah tram
        vec2 cell = fract(mat2(.71, -.71, .71, .71) * px / 3.8) - .5;
        float dot_ = step(length(cell), (1.0 - l) * .70);
        col = mix(vec3(.98, .97, .93), vec3(.06, .09, .11), max(dot_, edge));
      }
      gl_FragColor = vec4(col, alpha);
    }`;

  const journey = document.getElementById('journey');
  const header = document.getElementById('siteHeader');
  if (journey && header) {
    const box = document.getElementById('journeyView');
    const label = document.getElementById('journeyLabel');
    const others = new Set(); // ekranda görünen diğer 3D kutular
    let view = null, loading = false, dismissed = false, style = 0, frame = 0;

    function update() {
      const era = ERAS[header.dataset.era];
      const show = !!era && !others.size && !dismissed;
      journey.classList.toggle('on', show);
      if (!show) return;
      label.textContent = era.label;
      style = era.style;
      journey.dataset.style = style;
      if (view) {
        if (!frame) frame = requestAnimationFrame(() => {
          frame = 0;
          view.yaw = 55 * DEG + window.scrollY / 700; // kaydırdıkça döner
          view.draw();
        });
      } else if (!loading) {
        loading = true;
        start().catch((error) => {
          console.warn('Dönem ıstakozu yüklenemedi:', error);
          journey.remove();
        });
      }
    }

    async function start() {
      const v = await createViewer(box, { drag: false, shadow: false, zoom: .66, pitch: 38 });
      const buffer = new THREE.WebGLRenderTarget(2, 2, { samples: 4 });
      const flatScene = new THREE.Scene();
      const flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          map: { value: buffer.texture }, size: { value: new THREE.Vector2(2, 2) },
          style: { value: 0 }, scale: { value: v.renderer.getPixelRatio() }
        },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: FILTER,
        transparent: true
      });
      flatScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
      v.onResize = () => {
        v.renderer.getDrawingBufferSize(material.uniforms.size.value);
        buffer.setSize(material.uniforms.size.value.x, material.uniforms.size.value.y);
      };
      v.onResize();
      v.render = () => {
        if (!style) { v.renderer.render(v.scene, v.camera); return; }
        material.uniforms.style.value = style;
        v.renderer.setRenderTarget(buffer);
        v.renderer.render(v.scene, v.camera);
        v.renderer.setRenderTarget(null);
        v.renderer.render(flatScene, flatCamera);
      };
      view = v;
      update();
    }

    // Başka bir ıstakoz ekrandayken köşedeki çekilir
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? others.add(e.target) : others.delete(e.target)));
      update();
    }, { threshold: .15 });
    document.querySelectorAll('#anatomyView, #tagView, #lobster3d').forEach((el) => io.observe(el));

    new MutationObserver(update).observe(header, { attributes: true, attributeFilter: ['data-era'] });
    window.addEventListener('scroll', update, { passive: true });
    document.getElementById('journeyClose').addEventListener('click', () => { dismissed = true; update(); });
    update();
  }
})();
