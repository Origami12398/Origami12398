const fileInput = document.getElementById('fileInput');
const audio = document.getElementById('audio');
const trackList = document.getElementById('trackList');
const trackTitle = document.getElementById('trackTitle');
const trackMeta = document.getElementById('trackMeta');
const playPauseBtn = document.getElementById('playPauseBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const seekBar = document.getElementById('seekBar');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const volumeBar = document.getElementById('volumeBar');
const lyricsStatus = document.getElementById('lyricsStatus');
const lyricsLines = document.getElementById('lyricsLines');

const audioExtensions = ['.mp3', '.wav', '.flac'];
let tracks = [];
let lrcByBaseName = new Map();
let currentTrackIndex = -1;
let currentLyrics = [];
let activeLyricIndex = -1;

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${mins}:${secs}`;
};

const getBaseName = (filename) => filename.replace(/\.[^/.]+$/, '').toLowerCase();

const parseLrc = (text) => {
  const lines = text.split(/\r?\n/);
  const parsed = [];

  for (const line of lines) {
    const matches = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    const lyricText = line.replace(/\[[^\]]+\]/g, '').trim();

    if (!matches.length || !lyricText) continue;

    for (const match of matches) {
      const min = Number(match[1]);
      const sec = Number(match[2]);
      const fraction = Number((match[3] ?? '0').padEnd(3, '0'));
      parsed.push({
        time: min * 60 + sec + fraction / 1000,
        text: lyricText,
      });
    }
  }

  return parsed.sort((a, b) => a.time - b.time);
};

const renderTrackList = () => {
  trackList.innerHTML = '';

  tracks.forEach((track, index) => {
    const li = document.createElement('li');
    li.textContent = track.name;
    if (index === currentTrackIndex) li.classList.add('active');
    li.addEventListener('click', () => loadTrack(index, true));
    trackList.appendChild(li);
  });
};

const renderLyrics = () => {
  lyricsLines.innerHTML = '';

  if (!currentLyrics.length) {
    lyricsStatus.textContent = 'No matched .lrc found for this track.';
    return;
  }

  lyricsStatus.textContent = 'Synced lyrics loaded';
  currentLyrics.forEach((line, idx) => {
    const li = document.createElement('li');
    li.textContent = line.text;
    li.dataset.index = String(idx);
    lyricsLines.appendChild(li);
  });
};

const updateActiveLyric = () => {
  if (!currentLyrics.length) return;

  const now = audio.currentTime;
  let idx = -1;

  for (let i = 0; i < currentLyrics.length; i += 1) {
    if (now >= currentLyrics[i].time) idx = i;
    else break;
  }

  if (idx === activeLyricIndex) return;
  activeLyricIndex = idx;

  const items = lyricsLines.querySelectorAll('li');
  items.forEach((item) => item.classList.remove('active'));

  if (idx >= 0) {
    items[idx]?.classList.add('active');
    items[idx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
};

const loadTrack = (index, autoplay = false) => {
  if (index < 0 || index >= tracks.length) return;

  currentTrackIndex = index;
  const track = tracks[index];
  audio.src = track.url;
  trackTitle.textContent = track.name;
  trackMeta.textContent = track.extension.toUpperCase().replace('.', '');
  activeLyricIndex = -1;

  const lrcText = lrcByBaseName.get(getBaseName(track.name));
  currentLyrics = lrcText ? parseLrc(lrcText) : [];
  renderTrackList();
  renderLyrics();

  if (autoplay) {
    audio.play().catch(() => {
      // Ignore autoplay restrictions.
    });
  }
};

const loadFiles = async (files) => {
  tracks = [];
  lrcByBaseName = new Map();

  for (const file of files) {
    const lower = file.name.toLowerCase();

    if (lower.endsWith('.lrc')) {
      const text = await file.text();
      lrcByBaseName.set(getBaseName(file.name), text);
      continue;
    }

    const extension = audioExtensions.find((ext) => lower.endsWith(ext));
    if (!extension) continue;

    tracks.push({
      name: file.name,
      extension,
      url: URL.createObjectURL(file),
    });
  }

  tracks.sort((a, b) => a.name.localeCompare(b.name));

  if (!tracks.length) {
    trackTitle.textContent = 'No supported files selected';
    trackMeta.textContent = 'Please select .flac, .mp3, or .wav files';
    currentTrackIndex = -1;
    renderTrackList();
    currentLyrics = [];
    renderLyrics();
    return;
  }

  loadTrack(0, false);
};

fileInput.addEventListener('change', async (event) => {
  const files = [...(event.target.files ?? [])];
  await loadFiles(files);
});

playPauseBtn.addEventListener('click', () => {
  if (!audio.src) return;

  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
});

prevBtn.addEventListener('click', () => {
  if (!tracks.length) return;
  const nextIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
  loadTrack(nextIndex, true);
});

nextBtn.addEventListener('click', () => {
  if (!tracks.length) return;
  const nextIndex = (currentTrackIndex + 1) % tracks.length;
  loadTrack(nextIndex, true);
});

volumeBar.addEventListener('input', () => {
  audio.volume = Number(volumeBar.value);
});

seekBar.addEventListener('input', () => {
  if (!Number.isFinite(audio.duration)) return;
  audio.currentTime = (Number(seekBar.value) / 100) * audio.duration;
});

audio.addEventListener('play', () => {
  playPauseBtn.textContent = '⏸';
});

audio.addEventListener('pause', () => {
  playPauseBtn.textContent = '▶';
});

audio.addEventListener('loadedmetadata', () => {
  durationEl.textContent = formatTime(audio.duration);
});

audio.addEventListener('timeupdate', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    seekBar.value = String((audio.currentTime / audio.duration) * 100);
  }
  currentTimeEl.textContent = formatTime(audio.currentTime);
  updateActiveLyric();
});

audio.addEventListener('ended', () => {
  if (!tracks.length) return;
  const nextIndex = (currentTrackIndex + 1) % tracks.length;
  loadTrack(nextIndex, true);
});
