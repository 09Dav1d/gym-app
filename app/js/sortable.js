// Reihenfolge per Ziehen ändern – wie im iOS-Bearbeiten-Modus am Griff ≡.
//
// So funktioniert es:
//  1. Finger auf den Griff (pointerdown) → diese Zeile "hängt" am Finger.
//  2. Beim Bewegen (pointermove) wird sie mit transform verschoben. Die
//     anderen Zeilen rutschen zur Seite, sobald die gezogene Zeile über
//     ihrer Mitte ist.
//  3. Loslassen (pointerup) → die Zeile wird an der neuen Stelle ins HTML
//     eingesetzt und onReorder(neueReihenfolgeDerIds) aufgerufen.
//
// "Pointer Events" funktionieren für Maus und Finger gleich. Damit das
// iPhone beim Ziehen nicht die Seite scrollt, hat der Griff im CSS
// touch-action: none.

export function makeSortable(list, onReorder) {
  list.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.drag-handle');
    if (!handle || !list.contains(handle)) return;
    e.preventDefault();

    const row = handle.closest('[data-id]');
    const rows = [...list.querySelectorAll(':scope > [data-id]')];
    const from = rows.indexOf(row);
    // Mitte jeder Zeile merken (Position innerhalb der Liste)
    const middles = rows.map((r) => r.offsetTop + r.offsetHeight / 2);
    const height = row.offsetHeight;
    const minDy = rows[0].offsetTop - row.offsetTop;
    const maxDy = rows.at(-1).offsetTop - row.offsetTop;
    const startY = e.clientY;
    let to = from;

    handle.setPointerCapture(e.pointerId);   // Bewegungen kommen weiter hier an
    row.classList.add('dragging');
    list.classList.add('sorting');

    function move(ev) {
      const dy = Math.max(minDy, Math.min(maxDy, ev.clientY - startY));
      row.style.transform = `translateY(${dy}px)`;
      const center = middles[from] + dy;

      to = from;
      rows.forEach((other, i) => {
        let shift = 0;
        // ">=" statt ">": ganz oben/unten am Rand steht die Zeile genau auf
        // der Mitte der ersten/letzten Zeile – das soll auch zählen.
        if (i > from && center >= middles[i]) { shift = -height; to++; }
        if (i < from && center <= middles[i]) { shift = height; to--; }
        if (other !== row) other.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    }

    function end() {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      row.classList.remove('dragging');
      list.classList.remove('sorting');
      rows.forEach((r) => { r.style.transform = ''; });

      if (to === from) return;
      // Zeile an die neue Stelle im HTML verschieben
      const reference = to > from ? rows[to].nextSibling : rows[to];
      list.insertBefore(row, reference);
      const ids = [...list.querySelectorAll(':scope > [data-id]')].map((r) => r.dataset.id);
      onReorder(ids);
    }

    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });
}
