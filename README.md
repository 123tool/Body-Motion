## ⚡ BodyMotion AI — Real-Time Body Motion Detector

**BodyMotion AI** adalah aplikasi berbasis web (*client-side*) modern untuk mendeteksi gerakan dan pemetaan titik koordinat seluruh tubuh manusia secara *real-time*. Terinspirasi dari performa sistem deteksi berbasis OpenCV, aplikasi ini dibangun menggunakan murni teknologi Web (**HTML5, CSS3, JavaScript**) dan ditenagai oleh model AI **BlazePose (MediaPipe Pose via TensorFlow.js)** yang super ringan, cepat, dan stabil.

Aplikasi ini dapat langsung dijalankan langsung melalui browser tanpa memerlukan instalasi perangkat lunak tambahan, setup server, ataupun konfigurasi *dependency* yang rumit. Sangat optimal dijalankan bahkan pada perangkat berspesifikasi rendah (*low-end*) seperti laptop jadul, netbook lama, hingga minicomputer seperti Raspberry Pi.

---

## ✨ Fitur

*   🚀 **Super Cepat & Ringan:** Pemrosesan gambar dilakukan sepenuhnya di sisi klien (*edge computing*), menghemat bandwidth dan ramah untuk perangkat berspesifikasi kentang.
*   📦 **Zero Installation:** Cukup buka tautan web (GitHub Pages) dan jalankan langsung menggunakan kamera bawaan atau eksternal.
*   👤 **Pemetaan 33 Titik Tubuh Komprehensif:** Mendeteksi posisi presisi mulai dari kepala, bahu, siku, tangan, pinggul, lutut, hingga pergelangan kaki beserta keterangan fungsinya dalam Bahasa Indonesia.
*   ⚙️ **Ambang Batas Fleksibel (Noise Reduction):** Slider parameter *threshold* dinamis untuk memfilter kesalahan deteksi positif (*false positive*) akibat kamera yang buram atau bergoyang.
*   🔍 **Visual Debug Mode:** Menampilkan garis rangka (*skeleton loop*) neon yang presisi untuk memantau bagaimana model kecerdasan buatan membaca lekuk tubuh di setiap frame.
*   ⏱️ **Watermark Kamera Otomatis:** Dilengkapi cetakan label kamera dan *timestamp* (tanggal & waktu) lokal yang terus berdetak pada kanvas video untuk kebutuhan rekam log medis/forensik.
*   🎨 **Desain Antarmuka Glassmorphism:** Layout UI berkelas premium, responsif, dan mudah dibaca di layar monitor maupun *smartphone*.
