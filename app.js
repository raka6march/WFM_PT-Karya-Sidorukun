const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 2 });
const dateLabel = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const formatDate = day => dateLabel.format(new Date(day));
const rate = (part, total) => total ? percent.format(part / total) : '—';
const hours = minutes => number.format(minutes / 60);
const shiftNames = { S1: 'S1 · Pagi', S2: 'S2 · Sore', S3: 'S3 · Malam', OFF: 'OFF · Libur' };
const rows = wfmData.map(([date, shift, unit, location, planned, present, planMinutes, workMinutes, overtime, late, sick, permit, leave, unexcused, off]) =>
  ({ date, shift, unit, location, planned, present, planMinutes, workMinutes, overtime, late, sick, permit, leave, unexcused, off }));
const measures = ['planned', 'present', 'planMinutes', 'workMinutes', 'overtime', 'late', 'sick', 'permit', 'leave', 'unexcused', 'off'];

function summarize(source) {
  const result = Object.fromEntries(measures.map(key => [key, 0]));
  for (const row of source) {
    for (const key of measures) result[key] += row[key];
  }
  return result;
}

function group(source, field) {
  const groups = new Map();
  for (const row of source) {
    if (!groups.has(row[field])) groups.set(row[field], []);
    groups.get(row[field]).push(row);
  }
  return groups;
}

for (const field of ['shift', 'unit', 'location']) {
  const values = [...new Set(rows.map(row => row[field]))];
  values.sort((a, b) => field === 'shift' ? Object.keys(shiftNames).indexOf(a) - Object.keys(shiftNames).indexOf(b) : a.localeCompare(b, 'id'));
  for (const value of values) byId(field).add(new Option(field === 'shift' ? shiftNames[value] : value, value));
}

function renderBars(container, bars) {
  container.replaceChildren();
  for (const { label, value, fraction } of bars) {
    const row = document.createElement('div');
    row.className = 'bar-row';
    const heading = document.createElement('div');
    heading.className = 'bar-label';
    const name = document.createElement('span');
    name.textContent = label;
    const amount = document.createElement('strong');
    amount.textContent = value;
    heading.append(name, amount);
    const track = document.createElement('div');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('div');
    fill.className = 'fill';
    fill.style.width = `${fraction * 100}%`;
    track.append(fill);
    row.append(heading, track);
    container.append(row);
  }
}

function renderTrend(daily) {
  const canvas = byId('trend');
  const { width, height } = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.font = '12px system-ui';
  ctx.fillStyle = '#4d6562';
  const points = daily.filter(day => day.planned);
  if (!points.length) {
    ctx.fillText('Tidak ada shift aktif pada pilihan ini.', 5, 25);
    return;
  }
  const rates = points.map(day => day.present / day.planned);
  const low = Math.max(0, Math.min(.95, Math.floor(Math.min(...rates) * 20) / 20));
  const x = index => 52 + (points.length === 1 ? (width - 74) / 2 : index * (width - 78) / (points.length - 1));
  const y = value => 18 + (1 - value) / (1 - low) * (height - 51);

  for (let tick = 0; tick <= 4; tick++) {
    const value = 1 - tick * (1 - low) / 4;
    ctx.strokeStyle = '#dce6df';
    ctx.beginPath();
    ctx.moveTo(50, y(value));
    ctx.lineTo(width - 13, y(value));
    ctx.stroke();
    ctx.fillText(percent.format(value), 1, y(value) + 4);
  }
  ctx.strokeStyle = '#007869';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  rates.forEach((value, index) => index ? ctx.lineTo(x(index), y(value)) : ctx.moveTo(x(index), y(value)));
  ctx.stroke();
  rates.forEach((value, index) => {
    ctx.fillStyle = '#007869';
    ctx.beginPath();
    ctx.arc(x(index), y(value), 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#4d6562';
  ctx.textAlign = 'center';
  const step = Math.max(1, Math.ceil((points.length - 1) / Math.max(1, Math.floor((width - 78) / 68))));
  for (let index = 0; index < points.length; index += step) {
    if (index && index < points.length - 1 && x(points.length - 1) - x(index) < 48) break;
    ctx.fillText(formatDate(points[index].date), x(index), height - 8);
  }
  if (points.length > 1 && (points.length - 1) % step) {
    ctx.fillText(formatDate(points.at(-1).date), x(points.length - 1), height - 8);
  }
}

function renderDaily(daily) {
  const table = byId('daily');
  table.replaceChildren();
  for (const day of daily) {
    const tr = table.insertRow();
    const values = [formatDate(day.date), number.format(day.planned), number.format(day.present),
      number.format(day.planned - day.present), rate(day.present, day.planned), hours(day.overtime)];
    for (const value of values) tr.insertCell().textContent = value;
  }
}

function renderCoverage(total, start, end, shift) {
  const minimum = byId('minimum');
  const output = byId('coverage');
  if (start !== end || !shift || shift === 'OFF') {
    output.textContent = 'Pilih tanggal awal dan akhir yang sama, lalu pilih S1, S2, atau S3.';
    return;
  }
  if (!total.planned) {
    output.textContent = 'Tidak ada jadwal aktif pada pilihan ini.';
    return;
  }
  if (!minimum.validity.valid || minimum.value === '') {
    output.textContent = 'Masukkan jumlah orang minimum dalam bilangan bulat, mulai dari 0.';
    return;
  }
  const needed = minimum.valueAsNumber;
  const result = total.present < needed
    ? `Kurang ${number.format(needed - total.present)} orang.`
    : 'Kebutuhan minimum terpenuhi.';
  output.textContent = `${number.format(total.present)} hadir dari ${number.format(needed)} orang minimum. ${result}`;
}

let displayedDays = [];
function render() {
  const [start, end, shift, unit, location] = ['start', 'end', 'shift', 'unit', 'location'].map(id => byId(id).value);
  const valid = byId('start').validity.valid && byId('end').validity.valid && start <= end;
  const error = byId('filter-error');
  error.hidden = valid;
  error.textContent = valid ? '' : 'Pilih rentang tanggal yang urut dalam 1–30 September 2026.';
  const chosen = valid ? rows.filter(row => row.date >= start && row.date <= end
    && (!shift || row.shift === shift) && (!unit || row.unit === unit) && (!location || row.location === location)) : [];
  const total = summarize(chosen);
  const absent = total.planned - total.present;
  const gap = total.workMinutes - total.planMinutes;
  byId('attendance').textContent = rate(total.present, total.planned);
  byId('attendance-detail').textContent = `${number.format(total.present)} hadir dari ${number.format(total.planned)} giliran aktif`;
  byId('absence').textContent = number.format(absent);
  byId('absence-detail').textContent = `${number.format(total.off)} giliran OFF di luar hitungan absen`;
  byId('overtime').textContent = hours(total.overtime);
  byId('gap').textContent = `${gap > 0 ? '+' : ''}${hours(gap)}`;
  byId('gap-detail').textContent = `${hours(total.workMinutes)} jam tercatat / ${hours(total.planMinutes)} jam rencana`;

  const reasons = { sick: 'Sakit', permit: 'Izin', leave: 'Cuti', unexcused: 'Alpa' };
  renderBars(byId('reasons'), Object.keys(reasons).sort((a, b) => total[b] - total[a]).map(key => ({
    label: reasons[key], value: number.format(total[key]), fraction: absent ? total[key] / absent : 0,
  })));
  const shifts = group(chosen, 'shift');
  renderBars(byId('shifts'), ['S1', 'S2', 'S3'].filter(key => !shift || shift === key).map(key => {
    const stats = summarize(shifts.get(key) ?? []);
    return {
      label: shiftNames[key], value: rate(stats.present, stats.planned),
      fraction: stats.planned ? stats.present / stats.planned : 0,
    };
  }));
  byId('shifts').hidden = shift === 'OFF';
  byId('shifts').closest('section').hidden = shift === 'OFF';
  displayedDays = [...group(chosen, 'date')].map(([date, entries]) => ({ date, ...summarize(entries) }));
  const lowest = displayedDays.filter(day => day.planned).reduce((min, day) =>
    !min || day.present / day.planned < min.present / min.planned ? day : min, null);
  byId('trend-note').textContent = lowest
    ? `Kehadiran terendah pada pilihan ini: ${formatDate(lowest.date)} · ${rate(lowest.present, lowest.planned)}.`
    : 'Tingkat kehadiran dihitung ketika ada giliran kerja aktif.';
  renderDaily(displayedDays);
  renderTrend(displayedDays);
  renderCoverage(total, start, end, shift);
}

byId('filters').addEventListener('submit', event => event.preventDefault());
byId('filters').addEventListener('change', render);
byId('filters').addEventListener('reset', () => {
  byId('minimum').value = '';
  requestAnimationFrame(render);
});
byId('minimum').addEventListener('input', render);
window.addEventListener('resize', () => renderTrend(displayedDays));
render();
