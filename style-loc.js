// Lọc và xếp clip theo style, người làm. Nạp ngay sau app.js. Chỉ đổi cách hiện trên trình duyệt, không gọi máy chủ.
{
  // Style = chữ ký chung của cả video: kiểu chữ + cách làm icon, thẻ. [tên, mô tả, mã video]
  const STYLES = [
    ['Bold Glow', 'Chữ không chân rất đậm, 2 dòng trước ngực: 1 dòng trắng, 1 dòng màu phát sáng. Icon, thẻ bo góc viền sáng cùng màu, nền tối.',
      'DghyCjAThlZ DX0MuRvSFV2 DXo0c5bkn53 DMQN4tms68V DQ2ALrNjjP6 DM5X-WgxK27 DKmiBdfRfW3 DKzYQNkuQo9 DKe3d7cRr4N DHgVUG3x5YV DIwG4gBO36a DCCDVROxzxd DA5yVfuOYtd DBeOvifRURf DG8V0iuRQgv DKE6rFJunpK DbS2vcfyQxx DUDyNkajSDl DhfpYepx2hU'],
    ['Jayce', 'Chữ in hoa nghiêng rất đậm, 1 màu nhấn (vàng, xanh ngọc, đỏ khi nói vấn đề), dòng phụ trắng nhỏ hoặc viên đen bo tròn. Thẻ bo góc viền trắng, icon lóe sáng khi bật.',
      'DhiNOXATcM1 DhVVD_RzuDy DgxSXQuzBCu DgaDr4VT7em Df4rc-IzW8N DfxCKDHT5gT DfpJwRgTUA1 DfACLmNzL4B DehE4EtTz79 DeoxE1HzIRb Det9JqFzNp1 DezF6L6TmNM'],
    ['Neon Serif', 'Chữ trắng mảnh xen một từ chữ có chân nghiêng, màu xanh neon phát sáng. Icon trắng đơn giản, nền đen ngả xanh neon.', '1118863101209858069'],
    ['Green Glass', 'Caption nhỏ từng từ giữa ngực. Bảng kính, thẻ và lưới ảnh ánh xanh lá nằm trên đầu hoặc trước ngực.', 'Dhjfk3oIIP2 DhiMJ2OBDAQ Dhgq0Ortvac DgfwOLBoNTO'],
    ['Blue Glass', 'Chữ trắng xen một dòng nghiêng, tông xanh dương. Bảng kính xanh đêm viền mảnh hoặc vật thể 3D xanh kim loại.', 'DhFl9QBt78P DhEicXPtQZ-'],
    ['Real Estate', 'Video môi giới nhà: chữ nhiều cỡ xếp chồng sau đầu và trước ngực, một từ nghiêng màu chuyển sắc. Chữ gắn lên mái nhà trong cảnh flycam, viên kính mờ, chuyển cảnh nhòe hoặc lóe nắng.',
      'DgpYLI-RCwA DbLDJGzRNLv DgcuGVrRSiD Deg3CWyRy4C DbX8Aa1RJ-Q DafU-rnRiEx Daz6s1XxjWw DZ7R-D8xNhT DYo-hRqRJI4'],
    ['Bryan Fahim', 'Nền tối ánh xanh tím. Chữ trắng gọn kèm một dòng vàng phát sáng, có lúc là chữ có chân, nằm trước ngực. Thẻ và icon vàng phát sáng.',
      'DhbElfZvU60 DhqURlXgIrN DhBPO9MIyyV Dg0TCsChKHC DgsoAPWhDGu DgQZn0-vvFm DgNv0gIPshW DgIiVyVvriK DgA2bOQvlJE Df-FLj9grLg Df7n_fXA3AI DfpsRqJv8op DffY3hSgDyi DfVLgbYvBrc DfSilSQgpwg'],
    ['Kallaway', 'Nền đen, người nói trong khung bo góc nửa dưới. Tiêu đề trắng đậm kèm dòng nghiêng có chân và gạch đỏ. Thẻ viền trắng phát sáng, nhãn đỏ.',
      'Dhsb3O5vg1P Dhrk5WCviyZ Dhq7sqsvoHU DhqSf6QPYzw DhpAGd0PeFc Dho3muYOUVv DhoW5y0PpWy DhmbUP7PtJF DhlyHiePaxv DhlI61NvgN4 Dhj2hYCvzKx DhjNUrDvqMt Dhfj2umvSKt DhQMchFOcH_ DhNsLK8xmeT DhK9eeIMoxt DhFzKszMuKQ DhAwXIis3AK'],
    ['Block Poster', 'Chữ khối hẹp, in hoa thật to, trắng và xanh dương. Nền giấy sáng, ảnh đen trắng, khối 3D đơn giản.', 'DhV1pxdT_s0'],
    ['Paper Collage', 'Chữ không chân xen chữ có chân nghiêng. Ảnh đen trắng cắt dán trên nền giấy, nhãn cam.', 'DhPQJfvtYjf'],
    ['Clean White', 'Chữ đen gọn, một từ xanh dương, caption trong hộp đen nhỏ. Nền trắng, thẻ trắng bo góc, nhân vật 3D.', 'DhXr_ahiK0W'],
  ];
  const NONE = 'Chưa xếp style', styleByVideo = new Map(STYLES.flatMap(([name, , videos]) => videos.split(' ').map(v => [v, name])));
  const styleOf = c => styleByVideo.get(c.sourceId) || NONE;
  const GROUPS = [['Style', styleOf], ['Người làm', c => src(c).author || 'Không rõ']];
  const order = [...STYLES.map(s => s[0]), NONE];
  // Nhãn có tiền tố để không trùng với 7 mục sẵn có trong sel; nút "Bỏ lọc" xóa sel nên xóa luôn cả các mục này.
  const id = (group, label) => group + ':' + label;
  const passes = (c, skip) => GROUPS.every(([g, of]) => g === skip || ![...sel].some(s => s.startsWith(g + ':')) || sel.has(id(g, of(c))));
  const base = { ...IN };
  let on = false, skip = '', byStyle = localStorage.xepStyle !== '0';
  // Chỉ lọc lúc vẽ lưới và tải trước; bảng "Gửi link" cũng dùng IN nhưng phải thấy đủ clip.
  for (const v in base) IN[v] = c => base[v](c) && (!on || passes(c, skip));

  const bar = el('div'), sort = el('button', { className: 'link', hidden: true, onclick: () => { byStyle = !byStyle; localStorage.xepStyle = byStyle ? '1' : '0'; render(); } });
  $('#filters').before(bar);
  $('#clear').before(sort);

  const filtered = f => () => { on = true; try { return f(); } finally { on = false; } };
  pump = filtered(pump);
  const draw = render;
  render = filtered(() => {
    draw();
    const user = !lib.me.guest;
    // Số ở "Tất cả", "Yêu thích", "Thùng rác" là tổng, không đổi theo bộ lọc.
    (user ? ['all', 'fav', 'trash'] : ['all']).forEach((v, i) => { $('#views').children[i].lastChild.textContent = lib.clips.filter(base[v]).length; });
    // Khách không được thấy tên người (chủ web đã chốt).
    bar.replaceChildren(...GROUPS.filter(([g]) => user || g === 'Style').map(([g, of]) => {
      skip = g;
      const n = new Map();
      for (const c of lib.clips) if (base[view](c)) n.set(of(c), (n.get(of(c)) || 0) + (match(c) ? 1 : 0));
      skip = '';
      for (const s of sel) if (s.startsWith(g + ':') && !n.has(s.slice(g.length + 1))) n.set(s.slice(g.length + 1), 0);
      const labels = [...n.keys()].sort((a, b) => g === 'Style' ? order.indexOf(a) - order.indexOf(b) : n.get(b) - n.get(a) || a.localeCompare(b));
      return el('div', { className: 'group' }, el('span', { className: 'dim', style: 'white-space:nowrap', textContent: g }), ...labels.map(l => {
        const k = id(g, l), b = el('button', { className: 'tag', onclick: () => { sel.has(k) ? sel.delete(k) : sel.add(k); render(); pump(); } }, el('span', { textContent: l }), el('span', { textContent: n.get(l) }));
        b.setAttribute('aria-pressed', sel.has(k));
        return b;
      }));
    }));
    // Đang gõ tìm thì giữ thứ tự khớp nhất của app.js.
    const searching = !!$('#q').value;
    sort.hidden = searching;
    sort.textContent = byStyle ? 'Xếp theo mới nhất' : 'Xếp theo style';
    if (!byStyle || searching) return;
    const clips = new Map(lib.clips.map(c => [c.id, c])), groups = new Map();
    for (const card of document.querySelectorAll('#grid > .card')) {
      const s = styleOf(clips.get(card.querySelector('.shot').dataset.k.split('/')[1]));
      groups.set(s, [...(groups.get(s) || []), card]);
    }
    for (const s of order) if (groups.has(s)) {
      const head = el('div', {}, el('h2', { textContent: `${s} (${groups.get(s).length})` }), el('span', { className: 'dim', textContent: STYLES.find(x => x[0] === s)?.[1] || 'Clip từ video mới, cần thêm mã video vào danh sách style.' }));
      head.style.gridColumn = '1 / -1';
      head.firstChild.style.margin = '14px 0 2px';
      $('#grid').append(head, ...groups.get(s));
    }
    // app.js tải ảnh bìa theo thứ tự cũ, nên tải trước 12 ảnh đang nằm đầu lưới.
    const top = [...document.querySelectorAll('#grid > .card .shot')].slice(0, 12).map(x => clips.get(x.dataset.k.split('/')[1]));
    if (top.length) files('p', top).catch(() => {});
  });
  if (lib.clips.length) render();
}
