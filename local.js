// Backend tiruan untuk demo. Data disimpan di localStorage browser.
(function () {
  const KEY = "dataTamu", LOGIN = "adminLogin";
  const USER = "admin", PASS = "12345"; // ganti di sini

  const baca = () => JSON.parse(localStorage.getItem(KEY) || "[]");
  const tulis = d => localStorage.setItem(KEY, JSON.stringify(d));
  const dua = n => String(n).padStart(2, "0");
  const tgl = t => t ? new Date(t).toLocaleDateString("en-GB") : "";
  const iso = t => { const d = new Date(t); return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate()); };
  const jam = t => t ? [new Date(t).getHours(), new Date(t).getMinutes(), new Date(t).getSeconds()].map(dua).join(":") : "";
  const hariIni = d => d.filter(x => iso(x.datang) === iso(Date.now()));

  // Karakter ini bisa merusak tabel dan tombol di halaman, jadi diganti
  const bersih = s => String(s).replace(/[<>"'`\\]/g, c => ({"<": "‹", ">": "›", '"': "”", "'": "’", "`": "’", "\\": "/"}[c]));

  const baris = x => ({
    id: x.id, nomor: x.nomor, nama: x.nama, instansi: x.instansi,
    keperluan: x.keperluan, nomorHp: x.nomorHp,
    tanggalDatang: tgl(x.datang), waktuDatang: jam(x.datang),
    tanggalSelesai: tgl(x.selesai), waktuSelesai: jam(x.selesai)
  });

  const server = {
    simpanTamu(nama, instansi, nomorHp, keperluan) {
      const d = baca(), now = Date.now();
      const nomor = Math.max(0, ...hariIni(d).map(x => x.nomor)) + 1;
      d.push({
        id: now.toString(36) + Math.random().toString(36).slice(2, 7),
        nomor, datang: now,
        nama: bersih(nama), instansi: bersih(instansi),
        nomorHp: bersih(nomorHp), keperluan: bersih(keperluan)
      });
      tulis(d);
      return { berhasil: true, nomor, tanggal: tgl(now), waktu: jam(now) };
    },
    getStatistik() {
      const d = baca();
      return { total: d.length, hariIni: hariIni(d).length };
    },
    getStatistikPengunjung() {
      const d = baca(), h = hariIni(d), selesai = h.filter(x => x.selesai).length;
      return { totalHariIni: h.length, menunggu: h.length - selesai, selesai, totalKunjungan: d.length };
    },
    getPengunjungHariIni: () => hariIni(baca()).map(baris),
    getSemuaPengunjung: () => baca().map(baris),
    getPengunjungByTanggal: (a, b) =>
      baca().filter(x => iso(x.datang) >= a && iso(x.datang) <= b).map(baris),
    selesaikanPengunjung(id) {
      const d = baca(), x = d.find(y => y.id === id);
      if (!x) return false;
      x.selesai = Date.now();
      tulis(d);
      return true;
    },
    cekLogin(u, p) {
      const ok = u === USER && p === PASS;
      if (ok) localStorage.setItem(LOGIN, "1");
      return ok;
    },
    logoutAdmin() { localStorage.removeItem(LOGIN); return true; },
    verifikasiPasswordExport: p => p === PASS,
    getWebAppUrl: () => location.href.split(/[?#]/)[0].replace(/[^/]*$/, "index.html")
  };

  // Data contoh (fiktif) saat demo pertama kali dibuka
  if (localStorage.getItem(KEY) === null) {
    const now = Date.now();
    tulis([["Tamu Contoh A", "Universitas Contoh", "Konsultasi"], ["Tamu Contoh B", "Umum", "Mengantar berkas"], ["Tamu Contoh C", "PT Contoh", "Rapat"]]
      .map(([nama, instansi, keperluan], i) => ({
        id: "demo" + i, nomor: i + 1, datang: now - (2 - i) * 60000,
        selesai: i ? undefined : now, nama, instansi, keperluan, nomorHp: "080000000000"
      })));
  }

  // Meniru google.script.run
  const runner = (ok, gagal) => new Proxy({}, {
    get(_, nama) {
      if (nama === "withSuccessHandler") return f => runner(f, gagal);
      if (nama === "withFailureHandler") return f => runner(ok, f);
      return (...args) => setTimeout(() => {
        let hasil;
        try { hasil = server[nama](...args); }
        catch (e) { return gagal ? gagal(e) : console.error(e); }
        if (ok) ok(hasil);
      });
    }
  });
  window.google = { script: { get run() { return runner(); } } };

  // Meniru doGet: perpindahan halaman
  const page = new URLSearchParams(location.search).get("page");
  if (page === "login" || page === "petugas") location.replace(page + ".html");
  else if (location.pathname.endsWith("petugas.html") && !localStorage.getItem(LOGIN)) location.replace("login.html");
})();
