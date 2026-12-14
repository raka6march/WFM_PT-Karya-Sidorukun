# Dashboard WFM PT Karya Sidorukun Santosa

Dashboard interaktif untuk latihan **Workforce Management (WFM)** dengan skenario penempatan tenaga kerja di Wilmar pada 1–30 September 2026. Data seluruhnya simulasi. Dashboard membantu meninjau kehadiran, lembur, selisih jam kerja, dan kebutuhan tenaga cadangan per tanggal, shift, unit, dan lokasi.

## Ringkasan hasil

| Indikator | Hasil simulasi |
| --- | ---: |
| Kehadiran | 94,36% (23.608 dari 25.020 giliran aktif) |
| Ketidakhadiran | 1.412 giliran |
| Lembur | 2.964 jam |
| Selisih jam kerja aktual terhadap rencana | −7.446 jam (dibulatkan) |

Shift malam memiliki tingkat kehadiran bulanan terendah (93,51%). Pada tingkat harian, kehadiran terendah untuk seluruh shift terjadi pada 24 September (93,29%). Gunakan kedua sudut pandang saat memutuskan kapan tenaga cadangan perlu disiapkan.

![KPI bulanan, tren kehadiran harian, dan alasan ketidakhadiran](docs/ringkasan-dashboard.png)

## Latihan kebutuhan minimum

Pilih tanggal awal dan akhir **2 September 2026**, shift **S1 · Pagi**, dan biarkan unit serta lokasi pada pilihan **Semua**. Masukkan **260** pada kolom kebutuhan minimum. Dashboard menunjukkan **252 orang hadir dan kekurangan 8 orang** terhadap asumsi kebutuhan tersebut.

![Kehadiran per shift, uji kebutuhan minimum, dan ringkasan harian](docs/detail-dashboard.png)

## Cara menjalankan

Buka `index.html` di browser. Untuk menjalankan lewat terminal Visual Studio Code, buka folder repositori lalu jalankan:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Buka [dashboard lokal](http://127.0.0.1:8000/). Tekan `Ctrl+C` untuk menghentikan server.

## Data dan perhitungan

- Data pada `data.js` merupakan agregasi tab **Jadwal Absensi** dan **Master Karyawan** dari workbook simulasi, dikelompokkan per tanggal, shift, unit, dan lokasi.
- Kehadiran dihitung dari jumlah giliran hadir dibagi giliran aktif. OFF dikecualikan dari penyebut dan dari jumlah absen.
- Jam kerja tercatat sudah mencakup lembur. Selisih jam kerja adalah jam tercatat dikurangi jam rencana.
- Kebutuhan minimum dimasukkan sebagai asumsi latihan untuk satu tanggal dan satu shift. Tanggal mengikuti waktu mulai shift dalam WIB.
