(() => {
  const MAX_DIM = 1024;
  const $ = (id) => document.getElementById(id);

  const form = $('form');
  const fotoInput = $('foto');
  const preview = $('preview');
  const uploadHint = $('uploadHint');
  const gantiFoto = $('gantiFoto');
  const hargaInput = $('harga');
  const submitBtn = $('submitBtn');
  const errorBox = $('error');
  const hasil = $('hasil');
  const cards = $('cards');

  let compressed = null; // { dataUrl, mimeType }

  // --- Gaya Saya: tersimpan di localStorage ---
  const gayaSayaBox = $('gayaSayaBox');
  const gayaKustom = $('gayaKustom');
  const gayaCount = $('gayaCount');
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* mode privat */ } },
  };

  function selectedGaya() {
    return form.querySelector('input[name="gaya"]:checked').value;
  }
  function syncGayaUI() {
    const isSaya = selectedGaya() === 'Saya';
    gayaSayaBox.hidden = !isSaya;
    gayaCount.textContent = `${gayaKustom.value.length}/800`;
  }

  gayaKustom.value = store.get('gayaKustom') || '';
  const savedGaya = store.get('gaya');
  const savedRadio = savedGaya && form.querySelector(`input[name="gaya"][value="${CSS.escape(savedGaya)}"]`);
  if (savedRadio) savedRadio.checked = true;
  syncGayaUI();

  form.querySelectorAll('input[name="gaya"]').forEach((r) =>
    r.addEventListener('change', () => {
      store.set('gaya', selectedGaya());
      syncGayaUI();
      if (selectedGaya() === 'Saya' && !gayaKustom.value) gayaKustom.focus();
    })
  );
  gayaKustom.addEventListener('input', () => {
    store.set('gayaKustom', gayaKustom.value);
    syncGayaUI();
  });

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }
  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load')); };
      img.src = url;
    });
  }

  async function compressImage(file) {
    const img = await loadImage(file);
    const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // latar putih untuk PNG transparan
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: canvas.toDataURL('image/jpeg', 0.85), mimeType: 'image/jpeg' };
  }

  fotoInput.addEventListener('change', async () => {
    clearError();
    const file = fotoInput.files && fotoInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showError('File yang dipilih bukan gambar. Coba pilih foto produk ya.');
      return;
    }
    try {
      compressed = await compressImage(file);
      preview.src = compressed.dataUrl;
      preview.hidden = false;
      uploadHint.hidden = true;
      gantiFoto.hidden = false;
    } catch {
      compressed = null;
      showError('Foto tidak bisa dibuka. Coba foto lain (format JPG/PNG).');
    }
  });

  gantiFoto.addEventListener('click', () => fotoInput.click());

  // Format ribuan saat mengetik harga
  hargaInput.addEventListener('input', () => {
    const digits = hargaInput.value.replace(/\D/g, '').slice(0, 12);
    hargaInput.value = digits ? Number(digits).toLocaleString('id-ID') : '';
  });

  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
    submitBtn.querySelector('.label').textContent = on ? 'Sedang menulis caption… (±30 detik)' : 'Buat Caption';
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    btn.textContent = 'Tersalin ✓';
    btn.classList.add('done');
    setTimeout(() => { btn.textContent = 'Salin'; btn.classList.remove('done'); }, 1500);
  }

  function makeCard(title, copyValue, bodyEl, meta) {
    const card = document.createElement('article');
    card.className = 'card';
    const head = document.createElement('div');
    head.className = 'card-head';
    const h = document.createElement('h3');
    h.textContent = title;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Salin';
    btn.addEventListener('click', () => copyText(copyValue, btn));
    head.append(h, btn);
    card.append(head, bodyEl);
    if (meta) {
      const m = document.createElement('div');
      m.className = 'card-meta';
      m.textContent = meta;
      card.append(m);
    }
    return card;
  }

  function textBody(text) {
    const d = document.createElement('div');
    d.className = 'card-body';
    d.textContent = text;
    return d;
  }

  function render(data) {
    cards.innerHTML = '';
    const add = (title, value, meta) => {
      if (value) cards.append(makeCard(title, value, textBody(value), meta));
    };
    add('Nama Produk', data.nama_produk);
    add('Deskripsi Singkat', data.deskripsi_singkat);
    add('Caption WhatsApp', data.caption_whatsapp);
    add('Judul Marketplace', data.judul_marketplace, `${data.judul_marketplace.length}/70 karakter`);

    if (Array.isArray(data.hashtag) && data.hashtag.length) {
      const tags = document.createElement('div');
      tags.className = 'tags';
      data.hashtag.forEach((t) => {
        const s = document.createElement('span');
        s.textContent = t;
        tags.append(s);
      });
      cards.append(makeCard('Hashtag', data.hashtag.join(' '), tags));
    }
    add('Saran Harga Jual', data.saran_harga_jual);

    hasil.hidden = false;
    hasil.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    if (!compressed) {
      showError('Unggah atau ambil foto produk dulu ya 📷');
      return;
    }
    if (selectedGaya() === 'Saya' && !gayaKustom.value.trim()) {
      showError('Kolom "Gaya Saya" masih kosong. Tulis gayamu atau tempel contoh caption dulu ya ✍️');
      gayaKustom.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: compressed.dataUrl,
          mimeType: compressed.mimeType,
          namaProduk: $('nama').value.trim(),
          hargaModal: hargaInput.value.replace(/\D/g, ''),
          gaya: selectedGaya(),
          gayaKustom: selectedGaya() === 'Saya' ? gayaKustom.value.trim() : '',
        }),
      });
      let data = {};
      try { data = await res.json(); } catch { /* respon bukan JSON */ }
      if (!res.ok) throw new Error(data.error || 'Maaf, caption gagal dibuat. Silakan coba lagi.');
      render(data);
    } catch (err) {
      const msg = err instanceof TypeError
        ? 'Koneksi internet bermasalah. Periksa sinyal lalu coba lagi.'
        : err.message;
      showError(msg);
    } finally {
      setLoading(false);
    }
  });
})();
