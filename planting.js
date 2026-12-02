(() => {
  const catalog = [
    {name: 'ベニバスモモ', aliases: '紅葉李 スモモ プラム 紫葉 prunus plum', file: 'plum'},
    {name: 'セイヨウトチノキ', aliases: '西洋栃の木 マロニエ aesculus chestnut', file: 'chestnut'},
    {name: 'シダ', aliases: '羊歯 しだ fern', file: 'fern'},
    {name: 'スイセン', aliases: '水仙 すいせん narcissus daffodil', file: 'daffodil'},
    {name: 'クローバー', aliases: 'シロツメクサ 三つ葉 clover trifolium', file: 'clover'},
    {name: 'デイジー（花）', aliases: 'デージー ヒナギク 雛菊 daisy', file: 'daisy'},
    {name: 'ヒマワリ（花）', aliases: 'ひまわり 向日葵 sunflower helianthus', file: 'sunflower'}
  ];
  const get = (name) => document.getElementById('planting-' + name);
  const fileInput = get('file');
  const status = get('status');
  const editor = get('editor');
  const search = get('search');
  const list = get('list');
  const stage = get('stage');
  const photo = get('photo');
  const overlay = get('overlay');
  const tree = get('tree');
  const handle = get('handle');
  const adjust = get('adjust');
  const x = get('x');
  const y = get('y');
  const size = get('size');
  const asset = plant => './images/planting/' + plant.file + '.webp';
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
      photo.src = nextUrl;
      editor.hidden = false;
      showStatus('');
    };
    candidate.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      if (version !== revision) return;
      fileInput.value = '';
      showStatus('写真を読み込めませんでした。JPEGやPNGなど、別の写真を選んでください。');
    };
    candidate.src = nextUrl;
  });

  function limit(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  overlay.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0) return;
    const bounds = stage.getBoundingClientRect();
    const resizing = handle.contains(event.target);
    const originX = bounds.left + bounds.width * Number(x.value) / 100;
    const originY = bounds.top + bounds.height * Number(y.value) / 100;
    gesture = {id: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: Number(x.value), y: Number(y.value), size: Number(size.value),
      width: bounds.width, height: bounds.height, resizing, originX, originY,
      distance: Math.max(1, Math.hypot(event.clientX - originX, event.clientY - originY))};
    overlay.setPointerCapture(event.pointerId);
  });

  overlay.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture?.id) return;
    if (gesture.resizing) {
      const distance = Math.hypot(event.clientX - gesture.originX, event.clientY - gesture.originY);
      size.value = limit(gesture.size * distance / gesture.distance, 8, 95);
    } else {
      x.value = limit(gesture.x + (event.clientX - gesture.startX) / gesture.width * 100, 0, 100);
      y.value = limit(gesture.y + (event.clientY - gesture.startY) / gesture.height * 100, 0, 100);
    }
    render();
  });

  overlay.addEventListener('lostpointercapture', event => {
    if (gesture?.id === event.pointerId) gesture = undefined;
  });
  handle.addEventListener('keydown', event => {
    const step = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[event.key];
    if (!step) return;
    event.preventDefault();
    size.value = limit(Number(size.value) + step, 8, 95);
    render();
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
