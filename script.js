// Inisialisasi ikon Lucide & worker PDF.js
lucide.createIcons();
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const inputText = document.getElementById('inputText');
const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('dropZone');
const dragOverlay = document.getElementById('dragOverlay');

// Pengaturan Tema Gelap / Terang
const themeToggle = document.getElementById('themeToggle');
if (localStorage.getItem('theme') === 'dark') {
  document.documentElement.classList.add('dark');
}
themeToggle.addEventListener('click', () => {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
});

// Manajemen Gemini API Key di LocalStorage
function updateApiStatus() {
  const key = localStorage.getItem('gemini_api_key');
  document.getElementById('apiStatusLabel').textContent = key ? 'Gemini AI Aktif' : 'Mode Lokal';
}
updateApiStatus();

function toggleApiModal(show) {
  const modal = document.getElementById('apiModal');
  document.getElementById('apiKeyInput').value = localStorage.getItem('gemini_api_key') || '';
  modal.classList.toggle('hidden', !show);
}
document.getElementById('apiKeyBtn').addEventListener('click', () => toggleApiModal(true));

function saveApiKey() {
  const val = document.getElementById('apiKeyInput').value.trim();
  if (val) localStorage.setItem('gemini_api_key', val);
  else localStorage.removeItem('gemini_api_key');
  updateApiStatus();
  toggleApiModal(false);
}

function clearApiKey() {
  localStorage.removeItem('gemini_api_key');
  document.getElementById('apiKeyInput').value = '';
  updateApiStatus();
  toggleApiModal(false);
}

// Penghitung Kata, Karakter, & Kalimat Real-Time
function updateStats() {
  const text = inputText.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const chars = inputText.value.length;
  const sentences = text ? text.split(/[.!?]+/).filter(s => s.trim().length > 0).length : 0;

  document.getElementById('wordCount').textContent = words;
  document.getElementById('charCount').textContent = chars;
  document.getElementById('sentenceCount').textContent = sentences;
}
inputText.addEventListener('input', updateStats);

// Upload & Drag-and-Drop File (.txt, .md, .csv, .docx, .pdf)
fileInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) handleFileUpload(e.target.files[0]);
});

['dragenter', 'dragover'].forEach(evt => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dragOverlay.classList.remove('hidden');
  });
});

['dragleave', 'drop'].forEach(evt => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dragOverlay.classList.add('hidden');
  });
});

dropZone.addEventListener('drop', (e) => {
  if (e.dataTransfer.files.length > 0) handleFileUpload(e.dataTransfer.files[0]);
});

async function handleFileUpload(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  const scanOverlay = document.getElementById('scanOverlay');
  const scanStatus = document.getElementById('scanStatusText');

  scanStatus.textContent = `Membaca file ${file.name}...`;
  scanOverlay.classList.remove('hidden');

  try {
    let extractedText = '';
    if (['txt', 'md', 'csv'].includes(ext)) {
      extractedText = await file.text();
    } else if (ext === 'docx') {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      extractedText = result.value;
    } else if (ext === 'pdf') {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText.push(content.items.map(item => item.str).join(' '));
      }
      extractedText = fullText.join('\n\n');
    } else {
      alert('Format file tidak didukung. Gunakan file .txt, .md, .docx, atau .pdf.');
      return;
    }

    if (!extractedText.trim()) {
      alert('File kosong atau teks tidak dapat diekstrak.');
    } else {
      inputText.value = extractedText.trim();
      updateStats();
      const sizeKB = (file.size / 1024).toFixed(1);
      document.getElementById('uploadedFileName').textContent = file.name;
      document.getElementById('uploadedFileSize').textContent = `(${sizeKB} KB)`;
      document.getElementById('fileBanner').classList.remove('hidden');
    }
  } catch (err) {
    console.error(err);
    alert('Gagal membaca file. Pastikan file tidak rusak atau terkunci password.');
  } finally {
    scanOverlay.classList.add('hidden');
    scanStatus.textContent = 'Memindai struktur kalimat...';
    fileInput.value = '';
  }
}

function removeUploadedFile() {
  document.getElementById('fileBanner').classList.add('hidden');
}

async function pasteText() {
  try {
    const text = await navigator.clipboard.readText();
    inputText.value = text;
    updateStats();
  } catch {
    alert('Izinkan akses clipboard di browser Anda atau tekan Ctrl+V.');
  }
}

function clearText() {
  inputText.value = '';
  removeUploadedFile();
  updateStats();
  document.getElementById('resultPanel').classList.add('hidden');
  document.getElementById('emptyState').classList.remove('hidden');
}

function loadSample(type) {
  removeUploadedFile();
  const samples = {
    ai: "Dalam era transformasi digital yang semakin pesat, kecerdasan buatan memainkan peran yang sangat krusial dalam meningkatkan efisiensi operasional di berbagai sektor industri. Selain itu, integrasi teknologi ini memungkinkan perusahaan untuk mengoptimalkan pengambilan keputusan berbasis data secara komprehensif. Oleh karena itu, adaptasi terhadap inovasi digital menjadi kunci utama dalam mempertahankan daya saing di pasar global yang dinamis.",
    human: "Kemarin sore hujan turun deras banget pas aku baru mau pulang dari kampus. Untungnya sempat berteduh di warung kopi depan gang sambil nunggu reda, eh malah ketemu teman lama yang udah hampir tiga tahun nggak ketemu. Kami ngobrol ngalor-ngidul sampai nggak sadar ternyata udah jam delapan malam.",
    mixed: "Penerapan energi terbarukan merupakan langkah strategis untuk mengurangi emisi karbon secara berkelanjutan dan menjaga keseimbangan ekosistem global. Tapi jujur aja, kalau dilihat dari biaya pemasangan panel surya di rumah sekarang, masih banyak tetangga yang mikir dua kali karena modal awalnya lumayan kerasa di kantong."
  };
  inputText.value = samples[type];
  updateStats();
}

// Mesin Analisis Heuristik Lokal
function runLocalAnalysis(text) {
  const rawSentences = text.match(/[^.!?]+[.!?]*/g) || [text];
  const sentences = rawSentences.map(s => s.trim()).filter(s => s.length > 0);

  const aiMarkers = [
    'dalam era', 'semakin pesat', 'sangat krusial', 'selain itu', 'oleh karena itu',
    'secara komprehensif', 'secara signifikan', 'di sisi lain', 'penting untuk dicatat',
    'berbagai sektor', 'daya saing', 'inovasi digital', 'langkah strategis',
    'berkelanjutan', 'mengoptimalkan', 'transformasi', 'kesimpulannya', 'pada dasarnya',
    'furthermore', 'moreover', 'in conclusion', 'crucial role', 'delve into', 'tapestry'
  ];

  const humanMarkers = [
    'banget', 'nggak', 'gak', 'udah', 'sih', 'deh', 'dong', 'nih', 'tuh',
    'kayak', 'pas', 'eh', 'malah', 'jujur', 'lumayan', 'aku', 'gue', 'kamu', 'kemarin'
  ];

  let totalScore = 0;
  const lengths = sentences.map(s => s.split(/\s+/).length);
  const avgLen = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((acc, l) => acc + Math.pow(l - avgLen, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);

  const analyzedSentences = sentences.map(sentence => {
    const lower = sentence.toLowerCase();
    const words = sentence.split(/\s+/);
    let score = 45;
    let reasons = [];

    aiMarkers.forEach(marker => {
      if (lower.includes(marker)) {
        score += 18;
        reasons.push(`frasa transisi formal "${marker}"`);
      }
    });

    humanMarkers.forEach(marker => {
      const regex = new RegExp(`\\b${marker}\\b`, 'i');
      if (regex.test(lower)) {
        score -= 22;
        reasons.push(`diksi kasual/ekspresif "${marker}"`);
      }
    });

    if (words.length >= 16 && words.length <= 28 && !reasons.length) {
      score += 12;
      reasons.push('struktur kalimat panjang & seragam');
    }

    score = Math.max(5, Math.min(98, score));
    totalScore += score;

    let label = 'human';
    if (score >= 65) label = 'ai';
    else if (score >= 42) label = 'mixed';

    return {
      text: sentence,
      score,
      label,
      reason: reasons.length
        ? `Terdeteksi ${reasons.slice(0, 2).join(' dan ')}.`
        : (label === 'human' ? 'Variasi ritme dan pilihan kata alami.' : 'Pola sintaksis terstruktur rapi.')
    };
  });

  let aiProbability = Math.round(totalScore / analyzedSentences.length);
  if (stdDev < 3.5 && sentences.length >= 3) aiProbability = Math.min(97, aiProbability + 10);
  if (stdDev > 7) aiProbability = Math.max(8, aiProbability - 10);

  return {
    aiProbability,
    perplexity: aiProbability > 60 ? 'Rendah (Terprediksi)' : aiProbability > 38 ? 'Sedang' : 'Tinggi (Alami)',
    burstiness: stdDev < 4 ? 'Rendah (Monoton)' : stdDev < 7 ? 'Sedang' : 'Tinggi (Dinamis)',
    summary: aiProbability >= 65
      ? 'Teks memiliki struktur kalimat yang sangat teratur, transisi formal yang berulang, dan variasi panjang kalimat yang rendah.'
      : aiProbability >= 40
      ? 'Teks menunjukkan perpaduan antara kerangka kalimat terstruktur khas AI dan sentuhan gaya bahasa alami manusia.'
      : 'Teks memiliki variasi ritme kalimat yang dinamis serta pilihan kosakata kontekstual yang kuat mencerminkan tulisan manusia.',
    sentences: analyzedSentences
  };
}

// Analisis Mendalam dengan Gemini API
async function runGeminiAnalysis(text, apiKey) {
  const prompt = `Analisis teks berikut untuk mendeteksi kemungkinan ditulis oleh AI vs Manusia. Balas HANYA dalam format JSON valid tanpa markdown dengan struktur:
  {
    "aiProbability": number (0-100),
    "perplexity": "Rendah" | "Sedang" | "Tinggi",
    "burstiness": "Rendah" | "Sedang" | "Tinggi",
    "summary": "ringkasan analisis 2 kalimat dalam Bahasa Indonesia",
    "sentences": [
      { "text": "kalimat asli", "label": "ai" | "mixed" | "human", "reason": "alasan singkat bahasa Indonesia" }
    ]
  }
  Teks: """${text.slice(0, 6000)}"""`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });

  if (!response.ok) throw new Error('API request failed');
  const data = await response.json();
  return JSON.parse(data.candidates[0].content.parts[0].text);
}

// Eksekusi Pemindaian
async function analyzeText() {
  const text = inputText.value.trim();
  const wordCount = text ? text.split(/\s+/).length : 0;

  if (wordCount < 15) {
    alert('Masukkan minimal 15 kata agar hasil analisis lebih akurat.');
    return;
  }

  const scanOverlay = document.getElementById('scanOverlay');
  const analyzeBtn = document.getElementById('analyzeBtn');
  scanOverlay.classList.remove('hidden');
  analyzeBtn.disabled = true;

  try {
    const apiKey = localStorage.getItem('gemini_api_key');
    let result;
    if (apiKey) {
      try {
        result = await runGeminiAnalysis(text, apiKey);
      } catch {
        result = runLocalAnalysis(text);
      }
    } else {
      await new Promise(r => setTimeout(r, 900));
      result = runLocalAnalysis(text);
    }
    renderResults(result);
  } finally {
    scanOverlay.classList.add('hidden');
    analyzeBtn.disabled = false;
  }
}

// Menampilkan Hasil ke Dashboard
function renderResults(result) {
  document.getElementById('emptyState').classList.add('hidden');
  const panel = document.getElementById('resultPanel');
  panel.classList.remove('hidden');
  panel.classList.add('flex');

  const aiScore = Math.max(0, Math.min(100, Math.round(result.aiProbability)));
  const humanScore = 100 - aiScore;

  document.getElementById('aiScoreValue').textContent = `${aiScore}%`;
  document.getElementById('aiPercentText').textContent = `${aiScore}%`;
  document.getElementById('humanPercentText').textContent = `${humanScore}%`;
  document.getElementById('aiBar').style.width = `${aiScore}%`;
  document.getElementById('humanBar').style.width = `${humanScore}%`;

  const circumference = 251.2;
  const offset = circumference - (aiScore / 100) * circumference;
  const ring = document.getElementById('progressRing');
  ring.style.strokeDashoffset = offset;

  const badge = document.getElementById('verdictBadge');
  if (aiScore >= 65) {
    ring.setAttribute('class', 'stroke-rose-500 transition-all duration-700');
    badge.className = 'text-xs font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300';
    badge.textContent = 'Kemungkinan Besar AI';
  } else if (aiScore >= 40) {
    ring.setAttribute('class', 'stroke-amber-500 transition-all duration-700');
    badge.className = 'text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
    badge.textContent = 'Campuran AI & Manusia';
  } else {
    ring.setAttribute('class', 'stroke-emerald-500 transition-all duration-700');
    badge.className = 'text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    badge.textContent = 'Ditulis Manusia';
  }

  document.getElementById('perplexityLabel').textContent = result.perplexity;
  document.getElementById('burstinessLabel').textContent = result.burstiness;
  document.getElementById('summaryNotes').textContent = result.summary;

  const container = document.getElementById('highlightedSentences');
  const reasonBox = document.getElementById('sentenceReasonBox');
  container.innerHTML = '';

  result.sentences.forEach(item => {
    const span = document.createElement('span');
    span.textContent = item.text + ' ';
    let colorClass = 'bg-emerald-100/80 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200';
    if (item.label === 'ai') {
      colorClass = 'bg-rose-100/90 text-rose-950 dark:bg-rose-950/70 dark:text-rose-200';
    } else if (item.label === 'mixed') {
      colorClass = 'bg-amber-100/90 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200';
    }
    span.className = `sentence-chip ${colorClass}`;
    span.onclick = () => {
      reasonBox.textContent = `Analisis kalimat: ${item.reason}`;
      reasonBox.classList.remove('italic');
    };
    container.appendChild(span);
  });
}
