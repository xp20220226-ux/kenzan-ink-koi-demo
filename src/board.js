export function boardUI(release) {
  const board = document.querySelector('#board'),
    ctx = board.getContext('2d');
  const dlg = document.querySelector('dialog'),
    send = document.querySelector('#release');
  const strokes = [];
  let stroke,
    weight = 18,
    color;
  function line(s, a, b) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = s.width;
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function redraw() {
    ctx.clearRect(0, 0, 512, 256);
    for (const s of strokes)
      s.points.forEach((v, i) => line(s, s.points[i - 1] || v, v));
    send.disabled = strokes.length === 0;
  }
  function move(e) {
    if (!stroke || !e.isPrimary) return;
    const r = board.getBoundingClientRect(),
      v = [
        ((e.clientX - r.left) * 512) / r.width,
        ((e.clientY - r.top) * 256) / r.height,
      ];
    line(stroke, stroke.points.at(-1) || v, v);
    stroke.points.push(v);
  }
  const $ = (id) => document.getElementById(id);
  for (const [name, ink] of Object.entries({
    Vermilion: '#cd4026',
    Ink: '#1e2221',
    Ash: '#858984',
  })) {
    const b = document.createElement('button');
    b.setAttribute('aria-label', name);
    b.style.setProperty('--ink', ink);
    b.onclick = () => {
      color = ink;
      for (const other of $('inks').children)
        other.setAttribute('aria-pressed', other === b);
    };
    $('inks').append(b);
  }
  $('inks').firstChild.click();
  $('weight').onclick = () => {
    weight = weight === 18 ? 6 : 18;
    $('weight').textContent = weight === 18 ? 'Thick' : 'Thin';
  };
  board.onpointerdown = (e) => {
    if (!e.isPrimary || e.button) return;
    board.setPointerCapture(e.pointerId);
    stroke = { width: weight, color, points: [] };
    strokes.push(stroke);
    move(e);
    send.disabled = false;
  };
  board.onpointermove = move;
  board.onlostpointercapture = () => {
    stroke = null;
  };
  $('undo').onclick = () => {
    strokes.pop();
    redraw();
  };
  $('clear').onclick = () => {
    strokes.length = 0;
    redraw();
  };
  $('draw').onclick = () => dlg.showModal();
  $('close').onclick = () => dlg.close();
  // Some embedded browsers suppress the synthetic click after a drag.
  send.onpointerup = (e) => {
    if (
      e.pointerType === 'touch' &&
      e.isPrimary &&
      document.elementFromPoint(e.clientX, e.clientY) === send
    )
      send.click();
  };
  send.onclick = () => {
    if (!dlg.open || !strokes.length) return;
    const copy = board.cloneNode();
    copy.getContext('2d').drawImage(board, 0, 0);
    release(copy);
    dlg.close();
    $('clear').click();
  };
}
