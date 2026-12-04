import {calculateLayout} from './planting-layout-core.js';

const byId = id => document.getElementById(id);
const form = byId('layout-form');
const result = byId('result');
const canvas = byId('diagram');
const context = canvas.getContext('2d');
const mobileNumber = new Intl.NumberFormat('ja-JP', {maximumFractionDigits: 3});
const measure = (metres, unit) => {
  const value = unit === 'cm' ? metres * 100 : metres;
  return (value && value < 0.001 ? value.toPrecision(3) : mobileNumber.format(value)) + ' ' + unit;
};
const spacing = value => value === null ? '—' : measure(value, 'cm');

function draw(layout, unit) {
  const {width, height, margin, staggered, points, rows, pitchX, pitchY} = layout;
  const horizontal = '横 ' + measure(width, unit);
  const vertical = '縦 ' + measure(height, unit);
  const total = mobileNumber.format(points.length) + '株';
  const plantSpacing = '横の株間 ' + spacing(pitchX) + '　｜　縦の株間 ' + spacing(pitchY);
  const details = (staggered ? '千鳥植え' : '格子植え') + '　｜　離隔 ' + measure(margin, unit) + '　｜　' + rows + '列';
  byId('summary').textContent = total + '　' + plantSpacing;
  canvas.setAttribute('aria-label', [horizontal, vertical, total, plantSpacing, details].join('、'));

  const scale = Math.min(720 / width, 660 / height);
  const plotWidth = width * scale;
  const plotHeight = height * scale;
  const left = (960 - plotWidth) / 2 + 25;
  const top = (660 - plotHeight) / 2 + 178;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 960, 1000);
  context.fillStyle = '#234b36';
  context.font = 'bold 36px system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText('植栽割付図　合計 ' + total, 480, 60, 900);
  context.font = '28px system-ui, sans-serif';
  context.fillText(details, 480, 106, 900);
  context.fillText(horizontal, 480, top - 16, 900);
  context.save();
  context.translate(left - 22, top + plotHeight / 2);
  context.rotate(-Math.PI / 2);
  context.fillText(vertical, 0, 0, 670);
  context.restore();

  context.fillStyle = '#edf5ed';
  context.fillRect(left, top, plotWidth, plotHeight);
  context.lineWidth = 2;
  context.strokeStyle = '#607e67';
  context.strokeRect(left, top, plotWidth, plotHeight);
  if (margin) {
    const inset = margin * scale;
    context.setLineDash([6, 5]);
    context.strokeRect(left + inset, top + inset, plotWidth - 2 * inset, plotHeight - 2 * inset);
    context.setLineDash([]);
  }
  const step = Math.min(pitchX ?? Infinity, pitchY ?? Infinity);
  const radius = Math.max(0.7, Math.min(10, step * scale * 0.2));
  context.fillStyle = '#206142';
  context.beginPath();
  for (const point of points) {
    const x = left + point.x * scale;
    const y = top + point.y * scale;
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, 2 * Math.PI);
  }
  context.fill();
  context.fillText(plantSpacing, 480, 903, 900);
  context.fillText('● 株の中心', 480, 952);
}

function saveFile(blob, extension) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'uekinavi-planting-layout.' + extension;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Place the same diagram in a one-page A4 PDF. The JPEG keeps Japanese labels intact.
async function createPdf(jpeg) {
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let length = 0;
  function append(value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    length += bytes.byteLength;
    parts.push(bytes);
  }
  function object(value, stream) {
    append(offsets.push(length) - 1 + ' 0 obj\n');
    append(value);
    if (stream) {
      append('\nstream\n');
      append(stream);
      append('\nendstream');
    }
    append('\nendobj\n');
  }

  append('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Diagram 4 0 R >> >> /Contents 5 0 R >>');
  const image = await jpeg.arrayBuffer();
  object(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.byteLength} >>`, image);
  const content = 'q 547 0 0 569.79 24 136 cm /Diagram Do Q';
  object(`<< /Length ${content.length} >>`, content);
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n');
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, {type: 'application/pdf'});
}

function exportDiagram(extension) {
  const status = byId('export-status');
  status.hidden = true;
  canvas.toBlob(async blob => {
    try {
      if (!blob) throw new Error();
      saveFile(extension === 'pdf' ? await createPdf(blob) : blob, extension);
    } catch {
      status.hidden = false;
      status.textContent = '保存できませんでした。もう一度お試しください。';
    }
  }, extension === 'pdf' ? 'image/jpeg' : 'image/png', 0.95);
}

function updateMode() {
  const countMode = byId('mode').value === 'count';
  byId('count-field').hidden = !countMode;
  byId('count').disabled = !countMode;
  for (const field of form.querySelectorAll('.pitch-field')) {
    field.hidden = countMode;
    field.querySelector('input').disabled = countMode;
  }
}

const read = id => byId(id).valueAsNumber;
byId('unit').addEventListener('change', event => {
  const next = event.target.value;
  const factor = next === 'cm' ? 100 : 0.01;
  for (const id of ['width', 'height', 'margin']) {
    const value = read(id);
    if (Number.isFinite(value)) byId(id).value = Number((value * factor).toPrecision(15));
  }
});
byId('mode').addEventListener('change', updateMode);
form.addEventListener('input', () => {
  result.hidden = true;
  byId('message').textContent = '';
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const unit = byId('unit').value;
  const divisor = unit === 'cm' ? 100 : 1;
  try {
    const layout = calculateLayout({
      width: read('width') / divisor,
      height: read('height') / divisor,
      margin: byId('margin').value === '' ? 0 : read('margin') / divisor,
      staggered: byId('pattern').value === 'staggered',
      count: byId('mode').value === 'count' ? read('count') : undefined,
      pitchX: read('pitch-x') / 100,
      pitchY: read('pitch-y') / 100
    });
    draw(layout, unit);
    byId('message').textContent = '';
    byId('export-status').hidden = true;
    result.hidden = false;
    result.scrollIntoView({block: 'nearest'});
  } catch (error) {
    result.hidden = true;
    byId('message').textContent = error.message;
  }
});
byId('save-png').addEventListener('click', () => exportDiagram('png'));
byId('save-pdf').addEventListener('click', () => exportDiagram('pdf'));
updateMode();
