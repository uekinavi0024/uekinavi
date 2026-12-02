(() => {
  const catalog = [
    {name: 'ベニバスモモ', aliases: '紅葉李 スモモ プラム 紫葉 prunus plum', file: 'plum'},
    {name: 'セイヨウトチノキ', aliases: '西洋栃の木 マロニエ aesculus chestnut', file: 'chestnut'},
    {name: 'シダ', aliases: '羊歯 しだ fern', file: 'fern'},
    {name: 'スイセン', aliases: '水仙 すいせん narcissus daffodil', file: 'daffodil'},
    {name: 'オリーブ', aliases: 'オリーヴ 橄欖 olive olea europaea', file: 'olive'},
    {name: 'イロハモミジ（紅葉）', aliases: 'イロハカエデ 紅葉 もみじ acer palmatum japanese maple', file: 'maple'}
  ];
  const get = (name) => document.getElementById('planting-' + name);
  const fileInput = get('file');
  const status = get('status');
  const editor = get('editor');
  const search = get('search');
  const list = get('list');
  const stage = get('stage');
  const before = get('before');
  const photo = get('photo');
  const overlay = get('overlay');
  const tree = get('tree');
  const adjust = get('adjust');
  const x = get('x');
  const y = get('y');
  const size = get('size');
  const asset = plant => './images/planting/' + plant.file + '.webp';
  const generateForm = get('generate-form');
  const generateButton = get('generate');
  const generateStatus = get('generate-status');
  const result = get('result');
  const generated = get('generated');
  const onPages = location.hostname === 'uekinavi0024.github.io';
  get('live-link').hidden = !onPages;
  if (location.hash === '#sim') goPlant('sim');
  let photoUrl;
  let revision = 0;
  let treeRevision = 0;
  let selected;
  let gesture;

  function normalize(value) {
    return value.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, letter =>
      String.fromCharCode(letter.charCodeAt(0) + 0x60));
  }

  function updateChoices() {
    const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const matches = catalog.filter(plant => {
      const words = normalize(plant.name + ' ' + plant.aliases);
      return terms.every(term => words.includes(term));
    });
    const choices = matches.map(plant => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'plant-choice';
      button.setAttribute('aria-pressed', String(plant === selected));
      const image = new Image();
      image.src = asset(plant);
      image.alt = '';
      const label = document.createElement('span');
      label.textContent = plant.name;
      button.append(image, label);
      button.addEventListener('click', () => selectPlant(plant));
      return button;
    });
    list.replaceChildren(...choices);
    get('empty').hidden = matches.length !== 0;
  }

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function selectPlant(plant) {
    const version = ++treeRevision;
    const preview = new Image();
    preview.onload = () => {
      if (version !== treeRevision) return;
      selected = plant;
      tree.src = preview.src;
      tree.alt = plant.name;
      overlay.hidden = false;
      adjust.hidden = false;
      generateForm.hidden = onPages;
      const scroll = list.scrollLeft;
      const restoreFocus = list.contains(document.activeElement);
      updateChoices();
      list.scrollLeft = scroll;
      if (restoreFocus) list.querySelector('[aria-pressed=true]')?.focus({preventScroll: true});
      showStatus('');
      render();
    };
    preview.onerror = () => {
      if (version === treeRevision) showStatus('植木の写真を読み込めませんでした。');
    };
    preview.src = asset(plant);
  }

  function render() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height || !selected) return;
    overlay.style.left = x.value + '%';
    overlay.style.top = y.value + '%';
    overlay.style.width = Math.min(width, height) * Number(size.value) / 100 + 'px';
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    const version = ++revision;
    const nextUrl = URL.createObjectURL(file);
    const candidate = new Image();
    showStatus('写真を読み込み中…');
    candidate.onload = () => {
      if (version !== revision) {
        URL.revokeObjectURL(nextUrl);
        return;
      }
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = nextUrl;
      before.src = nextUrl;
      photo.src = nextUrl;
      editor.hidden = false;
      result.hidden = true;
      generated.removeAttribute('src');
      generateStatus.textContent = '';
      showStatus('');
      if (!selected && treeRevision === 0) {
        selectPlant(catalog.find(plant => plant.file === 'olive'));
      }
    };
    candidate.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      if (version !== revision) return;
      fileInput.value = '';
      showStatus('写真を読み込めませんでした。JPEGやPNGなど、別の写真を選んでください。');
    };
    candidate.src = nextUrl;
  });

  generateForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!selected || !photo.naturalWidth || generateButton.disabled) return;
    const sourceRevision = revision;
    generateButton.disabled = true;
    generateStatus.textContent = 'AIが庭のイメージを作成中です…';
    try {
      const scale = Math.min(1, 1536 / Math.max(photo.naturalWidth, photo.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
      const response = await fetch('/api/planting', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'X-Access-Code': get('code').value.trim()},
        body: JSON.stringify({
          image: canvas.toDataURL('image/jpeg', 0.85),
          plant: selected.name,
          x: Number(x.value),
          y: Number(y.value),
          size: Number(size.value)
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (sourceRevision !== revision) return;
      generated.src = 'data:image/png;base64,' + data.image;
      result.hidden = false;
      generateStatus.textContent = '植栽イメージができました。';
    } catch (error) {
      if (sourceRevision === revision) {
        generateStatus.textContent = error.message.startsWith('AI') || error.message.includes('アクセスコード')
          ? error.message : '画像を作成できませんでした。少し時間をおいてお試しください。';
      }
    } finally {
      generateButton.disabled = false;
    }
  });

  function limit(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  overlay.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0) return;
    const bounds = stage.getBoundingClientRect();
    const resizing = event.target.classList.contains('plant-handle');
    const originX = bounds.left + bounds.width * Number(x.value) / 100;
    const originY = bounds.top + bounds.height * Number(y.value) / 100;
    gesture = {id: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: Number(x.value), y: Number(y.value), size: Number(size.value),
      width: bounds.width, height: bounds.height, resizing,
      dx: event.clientX - originX, dy: event.clientY - originY};
    overlay.setPointerCapture(event.pointerId);
  });

  overlay.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture?.id) return;
    if (gesture.resizing) {
      const {dx, dy, startX, startY} = gesture;
      const delta = ((event.clientX - startX) * dx + (event.clientY - startY) * dy)
        / Math.max(1, dx * dx + dy * dy);
      size.value = limit(gesture.size * (1 + delta), 8, 95);
    } else {
      x.value = limit(gesture.x + (event.clientX - gesture.startX) / gesture.width * 100, 0, 100);
      y.value = limit(gesture.y + (event.clientY - gesture.startY) / gesture.height * 100, 0, 100);
    }
    render();
  });

  overlay.addEventListener('lostpointercapture', event => {
    if (gesture?.id === event.pointerId) gesture = undefined;
  });
  search.addEventListener('input', () => {
    updateChoices();
    list.scrollLeft = 0;
  });
  [x, y, size].forEach(control => control.addEventListener('input', render));
  photo.addEventListener('load', render);
  new ResizeObserver(render).observe(stage);
  updateChoices();
})();
