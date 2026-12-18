/* A touch on the building selects a floor; the explicit action opens its plan. */
(function () {
  'use strict';
  const landscape = matchMedia('(min-width:501px) and (max-height:500px)');
  const card = document.createElement('section');
  card.id = 'sr-floor-choice';
  card.hidden = true;
  card.setAttribute('aria-label', 'Tầng đang chọn');
  card.innerHTML = '<div class="sr-floor-choice-label" role="status" aria-live="polite"><small>Đang chọn</small><strong></strong></div><button type="button" data-floor-open>Xem mặt bằng</button><button type="button" data-floor-cancel aria-label="Bỏ chọn tầng">×</button>';
  document.body.append(card);

  function compact() { return CHAM && NGAN.matches; }
  function clear() { card.hidden = true; }
  function pick(id, k) {
    const tower = toaDL(id), floor = tower && tower.tang.find(f => f.k === +k);
    if (!floor) return;
    if (S.toa !== id) chonToa(id);
    if (document.querySelector('#mb').classList.contains('mo')) dongMB();
    if (S.tang) toTANG(S.toa, S.tang, 0);
    S.tang = floor.k;
    S.can = null;
    toTANG(id, floor.k, 2);
    anNhan();
    veDuong();
    card.querySelector('strong').textContent = tower.ten + ' · Tầng ' + floor.ten;
    card.querySelector('[data-floor-open]').textContent = floor.mb ? 'Xem mặt bằng' : 'Xem thông tin';
    card.hidden = false;
    document.querySelector('#goiy').style.display = 'none';
  }
  function cancel() {
    if (S.toa && S.tang) toTANG(S.toa, S.tang, 0);
    S.tang = S.can = null;
    clear();
    veDuong();
    const hint = document.querySelector('#goiy');
    hint.textContent = 'Chạm một tầng trên tháp để chọn';
    hint.style.display = '';
  }
  function closeDetails() {
    const id = S.toa, floor = S.tang;
    dongMB();
    if (compact() && id && floor) pick(id, floor);
  }
  card.querySelector('[data-floor-open]').addEventListener('click', function () {
    if (S.toa && S.tang) {
      moTang(S.toa, S.tang);
      // The row was hidden while moTang built it. Centre the selected floor after layout.
      requestAnimationFrame(function () {
        const row = document.querySelector('#tang-ds'), active = row.querySelector('.on');
        if (!active) return;
        const a = active.getBoundingClientRect(), r = row.getBoundingClientRect();
        row.scrollLeft += a.left - r.left - (row.clientWidth - a.width) / 2;
      });
    }
  });
  card.querySelector('[data-floor-cancel]').addEventListener('click', cancel);
  landscape.addEventListener('change', function () {
    if (S.toa && document.querySelector('#mb').classList.contains('mo')) nhinToa(S.toa, true);
  });
  window.SolariaFloorTouch = {compact, pick, clear, closeDetails, sidePanel: () => landscape.matches};
}());
