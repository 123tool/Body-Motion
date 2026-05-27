// Konfigurasi Element DOM
const video = document.getElementById('webcam');
const canvas = document.getElementById('output_canvas');
const ctx = canvas.getContext('2d');
const loadingOverlay = document.getElementById('loading-overlay');
const btnToggleCam = document.getElementById('btn-toggle-cam');
const statusText = document.getElementById('status-text');
const thresholdRange = document.getElementById('threshold-range');
const thresholdVal = document.getElementById('threshold-val');
const checkDebug = document.getElementById('check-debug');
const checkTimestamp = document.getElementById('check-timestamp');
const bodyPartsList = document.getElementById('body-parts-list');

let detector;
let isCameraOpen = false;
let localStream = null;
let animationFrameId = null;

// Kamus translasi & keterangan bagian tubuh dari keypoints MediaPipe (0-32)
const bodyPartsMapping = {
    0: { name: "Hidung", desc: "Pusat wajah, mendeteksi posisi kepala" },
    11: { name: "Bahu Kiri", desc: "Batasan tubuh bagian atas kiri" },
    12: { name: "Bahu Kanan", desc: "Batasan tubuh bagian atas kanan" },
    13: { name: "Siku Kiri", desc: "Sendi lengan kiri" },
    14: { name: "Siku Kanan", desc: "Sendi lengan kanan" },
    15: { name: "Pergelangan Tangan Kiri", desc: "Titik kontrol tangan kiri" },
    16: { name: "Pergelangan Tangan Kanan", desc: "Titik kontrol tangan kanan" },
    23: { name: "Pinggul Kiri", desc: "Batasan tubuh bagian bawah kiri" },
    24: { name: "Pinggul Kanan", desc: "Batasan tubuh bagian bawah kanan" },
    25: { name: "Lutut Kiri", desc: "Sendi kaki kiri" },
    26: { name: "Lutut Kanan", desc: "Sendi kaki kanan" },
    27: { name: "Pergelangan Kaki Kiri", desc: "Titik bawah kaki kiri" },
    28: { name: "Pergelangan Kaki Kanan", desc: "Titik bawah kaki kanan" }
};

// Pasangan titik untuk membentuk garis rangka tubuh (Visual Debug Mode)
const poseConnections = [
    [11, 12], // Bahu ke Bahu
    [11, 13], [13, 15], // Lengan Kiri
    [12, 14], [14, 16], // Lengan Kanan
    [11, 23], [12, 24], // Bahu ke Pinggul
    [23, 24], // Pinggul ke Pinggul
    [23, 25], [25, 27], // Kaki Kiri
    [24, 26], [26, 28]  // Kaki Kanan
];

// 1. Inisialisasi Detektor Saat Halaman Dimuat
async function initPoseDetection() {
    try {
        // Menggunakan model MediaPipe Pose (BlazePose Lite agar sangat ringan dan cepat)
        const model = poseDetection.SupportedModels.BlazePose;
        const detectorConfig = {
            runtime: 'mediapipe',
            modelType: 'lite', // 'lite' sangat cocok untuk netbook/Raspberry Pi
            solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/pose'
        };
        detector = await poseDetection.createDetector(model, detectorConfig);
        
        // Hilangkan loading overlay setelah model siap
        loadingOverlay.style.opacity = '0';
        setTimeout(() => loadingOverlay.style.display = 'none', 300);
        statusText.innerText = "Siap Digunakan";
        statusText.className = "status-on";
    } catch (error) {
        console.error("Gagal memuat model:", error);
        alert("Gagal memuat AI Model. Pastikan koneksi internet stabil.");
    }
}

// 2. Kontrol Kamera (Buka / Tutup Stream)
async function toggleCamera() {
    if (isCameraOpen) {
        stopCamera();
    } else {
        await startCamera();
    }
}

async function startCamera() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, frameRate: { ideal: 30 } },
            audio: false
        });
        video.srcObject = localStream;
        
        video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            video.play();
            isCameraOpen = true;
            btnToggleCam.innerText = "Hentikan Kamera";
            btnToggleCam.style.background = "#f87171";
            statusText.innerText = "Streaming...";
            
            // Mulai loop deteksi gerakan
            detectMotionLoop();
        };
    } catch (err) {
        console.error("Akses kamera ditolak/gagal:", err);
        alert("Tidak dapat mengakses kamera perangkat.");
    }
}

function stopCamera() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    video.srcObject = null;
    isCameraOpen = false;
    btnToggleCam.innerText = "Mulai Kamera";
    btnToggleCam.style.background = "#38bdf8";
    statusText.innerText = "Offline";
    statusText.className = "status-off";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    bodyPartsList.innerHTML = '<div class="part-item empty">Kamera belum aktif</div>';
}

// 3. Loop Fungsi Deteksi & Render Gerakan
async function detectMotionLoop() {
    if (!isCameraOpen) return;

    const minConfidence = parseFloat(thresholdRange.value);

    try {
        const poses = await detector.estimatePoses(video, {
            flipHorizontal: true // Sesuaikan karena kamera di-mirror di CSS
        });

        // Bersihkan canvas setiap frame
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (poses && poses.length > 0) {
            const keypoints = poses[0].keypoints;
            renderDetectionData(keypoints, minConfidence);
        } else {
            // Jika tidak ada tubuh terdeteksi sama sekali
            bodyPartsList.innerHTML = '<div class="part-item empty">Tidak ada tubuh terdeteksi di area kamera</div>';
        }
    } catch (err) {
        console.error("Error pada loop deteksi:", err);
    }

    // Tambahkan Watermark Waktu jika diaktifkan (Fitur Tambahan)
    if (checkTimestamp.checked) {
        drawTimestamp();
    }

    // Loop berlanjut secara real-time mengikuti refresh rate layar
    animationFrameId = requestAnimationFrame(detectMotionLoop);
}

// 4. Render Garis Rangka dan Update Keterangan Bagian Tubuh
function renderDetectionData(keypoints, minConfidence) {
    let htmlContent = '';
    const activeParts = new Set();

    // Loop koordinat titik tubuh untuk visualisasi titik
    keypoints.forEach((keypoint, index) => {
        // Cek apakah score di atas ambang batas (Fitur Pengurangan Kebisingan/Noise)
        if (keypoint.score >= minConfidence) {
            activeParts.add(index);

            // Jika mengaktifkan mode debug visual, gambar titik di canvas
            if (checkDebug.checked) {
                ctx.beginPath();
                ctx.arc(keypoint.x, keypoint.y, 5, 0, 2 * Math.PI);
                ctx.fillStyle = "#4ade80"; // Hijau terang untuk titik valid
                ctx.fill();
            }
        }
    });

    // Menggambar Garis Rangka (Skeleton) jika debug aktif
    if (checkDebug.checked) {
        ctx.strokeStyle = "#38bdf8"; // Warna Biru neon untuk garis penghubung
        ctx.lineWidth = 3;

        poseConnections.forEach(([p1, p2]) => {
            const kp1 = keypoints[p1];
            const kp2 = keypoints[p2];

            // Hanya gambar garis jika kedua titik penyusunnya valid/terdeteksi tinggi
            if (kp1 && kp2 && kp1.score >= minConfidence && kp2.score >= minConfidence) {
                ctx.beginPath();
                ctx.moveTo(kp1.x, kp1.y);
                ctx.lineTo(kp2.x, kp2.y);
                ctx.stroke();
            }
        });
    }

    // Generate List Nama Keterangan Bagian Tubuh Terdeteksi untuk UI Kanan
    Object.keys(bodyPartsMapping).forEach(id => {
        const pointId = parseInt(id);
        const info = bodyPartsMapping[pointId];
        const kp = keypoints[pointId];

        if (kp && kp.score >= minConfidence) {
            const percentage = Math.round(kp.score * 100);
            htmlContent += `
                <div class="part-item active">
                    <span class="part-name">🟢 ${info.name}</span>
                    <span style="font-size: 0.8rem; margin: 2px 0;">${info.desc}</span>
                    <span class="part-score">Akurasi: ${percentage}% | Pos X:${Math.round(kp.x)} Y:${Math.round(kp.y)}</span>
                </div>
            `;
        } else {
            htmlContent += `
                <div class="part-item" style="opacity: 0.4;">
                    <span class="part-name" style="color: #94a3b8;">🔴 ${info.name}</span>
                    <span style="font-size: 0.8rem; margin: 2px 0;">${info.desc}</span>
                    <span class="part-score">Tidak Terdeteksi</span>
                </div>
            `;
        }
    });

    bodyPartsList.innerHTML = htmlContent || '<div class="part-item empty">Mencari bagian tubuh...</div>';
}

// 5. Fungsi Utility Pendukung (Watermark Jam & Tanggal)
function drawTimestamp() {
    const sekarang = new Date();
    const teksWaktu = sekarang.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' });
    
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(10, canvas.height - 35, 230, 25);
    
    ctx.font = "14px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`CAM01 | ${teksWaktu}`, 18, canvas.height - 18);
}

// 6. Event Listeners UI
thresholdRange.addEventListener('input', (e) => {
    thresholdVal.innerText = e.target.value;
});

btnToggleCam.addEventListener('click', toggleCamera);

// Jalankan inisialisasi AI saat browser selesai memuat struktur dasar halaman
window.addEventListener('DOMContentLoaded', initPoseDetection);
