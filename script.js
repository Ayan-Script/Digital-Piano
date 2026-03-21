const keyToNoteMap = {
    // Lower Octave (White keys on Middle Row)
    'a': 'C4', 'w': 'C#4', 's': 'D4', 'e': 'D#4', 'd': 'E4', 'f': 'F4',
    't': 'F#4', 'g': 'G4', 'y': 'G#4', 'h': 'A4', 'u': 'A#4', 'j': 'B4',
    // Upper Octave (White keys on Bottom Row)
    'z': 'C5', 'q': 'C#5', 'x': 'D5', '2': 'D#5', 'c': 'E5', 'v': 'F5',
    'r': 'F#5', 'b': 'G5', '5': 'G#5', 'n': 'A5', '6': 'A#5', 'm': 'B5'
};

const noteFrequencies = {
    'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63,
    'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00,
    'A#4': 466.16, 'B4': 493.88,
    'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25,
    'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00,
    'A#5': 932.33, 'B5': 987.77
};

const noteToKeyMap = {};
for (const [key, note] of Object.entries(keyToNoteMap)) {
    noteToKeyMap[note] = key;
}

// ====== AUDIO SYSTEM (REALISTIC PIANO SYNTHESIS) ======
const activeOscillators = {};
const activeKeys = new Set();
let audioContext = null;

function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playNote(note, aiDuration = 0) {
    initAudio();

    if (activeOscillators[note]) {
        stopNote(note); // Cut off quickly to restart
    }

    const freq = noteFrequencies[note];
    if (!freq) return;

    // We use two oscillators to create a richer piano-like timbre
    const osc1 = audioContext.createOscillator(); // Body
    const osc2 = audioContext.createOscillator(); // Attack/Harmonics
    const gainNode = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    osc1.type = 'triangle'; 
    osc2.type = 'sine'; // Sine adds mellow fundamental
    
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2; // Octave harmonic

    // Lowpass filter to simulate acoustic string damping
    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    
    // Envelope
    const now = audioContext.currentTime;
    const attackTime = 0.01;
    const decayTime = aiDuration > 0 ? (aiDuration/1000) * 0.8 : 0.8; 
    
    osc1.connect(gainNode);
    osc2.connect(gainNode); // Mix them together
    gainNode.connect(filter);
    filter.connect(audioContext.destination);

    // Realistic exponential decay of a struck string
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.8, now + attackTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + attackTime + decayTime);
    
    // Filter envelope (starts bright, gets duller)
    filter.frequency.setValueAtTime(3000, now);
    filter.frequency.exponentialRampToValueAtTime(800, now + decayTime);

    osc1.start(now);
    osc2.start(now);
    
    activeOscillators[note] = { osc1, osc2, gainNode };
    updateNoteDisplay(note);

    // Automatically stop if AI sets a duration
    if (aiDuration > 0) {
        setTimeout(() => stopNote(note), aiDuration);
    }
}

function stopNote(note) {
    const active = activeOscillators[note];
    if (active) {
        const { osc1, osc2, gainNode } = active;
        const now = audioContext.currentTime;
        const releaseTime = 0.2; // Damped by felt

        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + releaseTime);

        osc1.stop(now + releaseTime);
        osc2.stop(now + releaseTime);
        
        delete activeOscillators[note];
        updateNoteDisplay();
    }
}

// ====== VISUAL UI STATE UPDATES ======
function updateNoteDisplay(newNote = null) {
    const currentNoteValue = document.getElementById('currentNoteValue');
    if (!currentNoteValue) return;

    const activeNoteNames = Object.keys(activeOscillators);
    if (activeNoteNames.length > 0) {
        currentNoteValue.innerText = activeNoteNames.join(' ');
        if (newNote) {
            currentNoteValue.classList.remove('pop');
            void currentNoteValue.offsetWidth; // trigger reflow
            currentNoteValue.classList.add('pop');
        }
    } else {
        currentNoteValue.innerText = '-';
        currentNoteValue.classList.remove('pop');
    }
}

function highlightKey(keyElement) { if (keyElement) keyElement.classList.add('active'); }
function unhighlightKey(keyElement) { if (keyElement) keyElement.classList.remove('active'); }

// ====== SONGS DATABASE ======
const songs = {
    'twinkle': [
        // Star light, star bright (Full length)
        {note: 'C4', dur: 400}, {note: 'C4', dur: 400}, {note: 'G4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'A4', dur: 400}, {note: 'A4', dur: 400}, {note: 'G4', dur: 800},
        {note: 'F4', dur: 400}, {note: 'F4', dur: 400}, {note: 'E4', dur: 400}, {note: 'E4', dur: 400},
        {note: 'D4', dur: 400}, {note: 'D4', dur: 400}, {note: 'C4', dur: 800},
        {note: 'G4', dur: 400}, {note: 'G4', dur: 400}, {note: 'F4', dur: 400}, {note: 'F4', dur: 400},
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'D4', dur: 800},
        {note: 'G4', dur: 400}, {note: 'G4', dur: 400}, {note: 'F4', dur: 400}, {note: 'F4', dur: 400},
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'D4', dur: 800},
        {note: 'C4', dur: 400}, {note: 'C4', dur: 400}, {note: 'G4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'A4', dur: 400}, {note: 'A4', dur: 400}, {note: 'G4', dur: 800},
        {note: 'F4', dur: 400}, {note: 'F4', dur: 400}, {note: 'E4', dur: 400}, {note: 'E4', dur: 400},
        {note: 'D4', dur: 400}, {note: 'D4', dur: 400}, {note: 'C4', dur: 800}
    ],
    'ode': [
        // Full Ode to Joy
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'F4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'G4', dur: 400}, {note: 'F4', dur: 400}, {note: 'E4', dur: 400}, {note: 'D4', dur: 400},
        {note: 'C4', dur: 400}, {note: 'C4', dur: 400}, {note: 'D4', dur: 400}, {note: 'E4', dur: 500},
        {note: 'D4', dur: 300}, {note: 'D4', dur: 800},
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'F4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'G4', dur: 400}, {note: 'F4', dur: 400}, {note: 'E4', dur: 400}, {note: 'D4', dur: 400},
        {note: 'C4', dur: 400}, {note: 'C4', dur: 400}, {note: 'D4', dur: 400}, {note: 'E4', dur: 500},
        {note: 'C4', dur: 300}, {note: 'C4', dur: 800}
    ],
    'mary': [
        // Deeper extended version
        {note: 'E4', dur: 400}, {note: 'D4', dur: 400}, {note: 'C4', dur: 400}, {note: 'D4', dur: 400},
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'E4', dur: 800},
        {note: 'D4', dur: 400}, {note: 'D4', dur: 400}, {note: 'D4', dur: 800},
        {note: 'E4', dur: 400}, {note: 'G4', dur: 400}, {note: 'G4', dur: 800},
        {note: 'E4', dur: 400}, {note: 'D4', dur: 400}, {note: 'C4', dur: 400}, {note: 'D4', dur: 400},
        {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'E4', dur: 400}, {note: 'E4', dur: 400},
        {note: 'D4', dur: 400}, {note: 'D4', dur: 400}, {note: 'E4', dur: 400}, {note: 'D4', dur: 400},
        {note: 'C4', dur: 1200}
    ],
    'furelise': [
        // Full classic Beethoven Theme (A-B-A structure mapped to 2 octaves)
        // Part A1
        {note: 'E5', dur: 250}, {note: 'D#5', dur: 250}, {note: 'E5', dur: 250}, {note: 'D#5', dur: 250},
        {note: 'E5', dur: 250}, {note: 'B4', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 250},
        {note: 'A4', dur: 600}, {note: 'C4', dur: 250}, {note: 'E4', dur: 250}, {note: 'A4', dur: 250},
        {note: 'B4', dur: 600}, {note: 'E4', dur: 250}, {note: 'G#4', dur: 250}, {note: 'B4', dur: 250},
        {note: 'C5', dur: 600}, {note: 'E4', dur: 250}, 
        {note: 'E5', dur: 250}, {note: 'D#5', dur: 250}, {note: 'E5', dur: 250}, {note: 'D#5', dur: 250},
        {note: 'E5', dur: 250}, {note: 'B4', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 250},
        {note: 'A4', dur: 600}, {note: 'C4', dur: 250}, {note: 'E4', dur: 250}, {note: 'A4', dur: 250},
        {note: 'B4', dur: 600}, {note: 'E4', dur: 250}, {note: 'C5', dur: 250}, {note: 'B4', dur: 250},
        {note: 'A4', dur: 800},
        
        // Part B (Bridge)
        {note: 'B4', dur: 250}, {note: 'C5', dur: 250}, {note: 'D5', dur: 250}, {note: 'E5', dur: 600},
        {note: 'G4', dur: 250}, {note: 'F5', dur: 250}, {note: 'E5', dur: 250}, {note: 'D5', dur: 600},
        {note: 'F4', dur: 250}, {note: 'E5', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 600},
        {note: 'E4', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 250}, {note: 'B4', dur: 800},
        {note: 'E4', dur: 250}, {note: 'E5', dur: 250}, {note: 'E4', dur: 250}, {note: 'E5', dur: 250},
        {note: 'E5', dur: 250}, {note: 'E4', dur: 250}, {note: 'E5', dur: 250}, {note: 'D#5', dur: 250},
        
        // Return to Part A
        {note: 'E5', dur: 250}, {note: 'D#5', dur: 250}, {note: 'E5', dur: 250}, {note: 'D#5', dur: 250},
        {note: 'E5', dur: 250}, {note: 'B4', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 250},
        {note: 'A4', dur: 600}, {note: 'C4', dur: 250}, {note: 'E4', dur: 250}, {note: 'A4', dur: 250},
        {note: 'B4', dur: 600}, {note: 'E4', dur: 250}, {note: 'G#4', dur: 250}, {note: 'B4', dur: 250},
        {note: 'C5', dur: 600}, {note: 'E4', dur: 250}, 
        {note: 'E5', dur: 250}, {note: 'D#5', dur: 250}, {note: 'E5', dur: 250}, {note: 'D#5', dur: 250},
        {note: 'E5', dur: 250}, {note: 'B4', dur: 250}, {note: 'D5', dur: 250}, {note: 'C5', dur: 250},
        {note: 'A4', dur: 600}, {note: 'C4', dur: 250}, {note: 'E4', dur: 250}, {note: 'A4', dur: 250},
        {note: 'B4', dur: 600}, {note: 'E4', dur: 250}, {note: 'C5', dur: 250}, {note: 'B4', dur: 250},
        {note: 'A4', dur: 1200}
    ],
    'jingle': [
        // Fun winter classic
        {note: 'E4', dur: 300}, {note: 'E4', dur: 300}, {note: 'E4', dur: 600}, 
        {note: 'E4', dur: 300}, {note: 'E4', dur: 300}, {note: 'E4', dur: 600}, 
        {note: 'E4', dur: 300}, {note: 'G4', dur: 300}, {note: 'C4', dur: 450}, {note: 'D4', dur: 150},
        {note: 'E4', dur: 1200},
        {note: 'F4', dur: 300}, {note: 'F4', dur: 300}, {note: 'F4', dur: 450}, {note: 'F4', dur: 150},
        {note: 'F4', dur: 300}, {note: 'E4', dur: 300}, {note: 'E4', dur: 300}, 
        {note: 'E4', dur: 150}, {note: 'E4', dur: 150},
        {note: 'G4', dur: 300}, {note: 'G4', dur: 300}, {note: 'F4', dur: 300}, {note: 'D4', dur: 300},
        {note: 'C4', dur: 1200}
    ],
    'arpeggio': [
        // Extended 2-octave sweep
        {note: 'C4', dur: 200}, {note: 'E4', dur: 200}, {note: 'G4', dur: 200}, {note: 'C5', dur: 200},
        {note: 'E5', dur: 200}, {note: 'G5', dur: 200}, {note: 'B5', dur: 200}, {note: 'G5', dur: 200},
        {note: 'E5', dur: 200}, {note: 'C5', dur: 200}, {note: 'G4', dur: 200}, {note: 'E4', dur: 200},
        {note: 'C4', dur: 800}
    ],
    'happy': [
        // Happy Birthday
        {note: 'G4', dur: 300}, {note: 'G4', dur: 100}, {note: 'A4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'C5', dur: 400}, {note: 'B4', dur: 800},
        {note: 'G4', dur: 300}, {note: 'G4', dur: 100}, {note: 'A4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'D5', dur: 400}, {note: 'C5', dur: 800},
        {note: 'G4', dur: 300}, {note: 'G4', dur: 100}, {note: 'G5', dur: 400}, {note: 'E5', dur: 400},
        {note: 'C5', dur: 400}, {note: 'B4', dur: 400}, {note: 'A4', dur: 600},
        {note: 'F5', dur: 300}, {note: 'F5', dur: 100}, {note: 'E5', dur: 400}, {note: 'C5', dur: 400},
        {note: 'D5', dur: 400}, {note: 'C5', dur: 1000}
    ],
    'bach': [
        // Minuet in G Major (J.S. Bach)
        {note: 'D5', dur: 400}, {note: 'G4', dur: 200}, {note: 'A4', dur: 200}, {note: 'B4', dur: 200}, {note: 'C5', dur: 200},
        {note: 'D5', dur: 400}, {note: 'G4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'E5', dur: 400}, {note: 'C5', dur: 200}, {note: 'D5', dur: 200}, {note: 'E5', dur: 200}, {note: 'F#5', dur: 200},
        {note: 'G5', dur: 400}, {note: 'G4', dur: 400}, {note: 'G4', dur: 400},
        {note: 'C5', dur: 400}, {note: 'D5', dur: 200}, {note: 'C5', dur: 200}, {note: 'B4', dur: 200}, {note: 'A4', dur: 200},
        {note: 'B4', dur: 400}, {note: 'C5', dur: 200}, {note: 'B4', dur: 200}, {note: 'A4', dur: 200}, {note: 'G4', dur: 200},
        {note: 'F#4', dur: 400}, {note: 'G4', dur: 200}, {note: 'A4', dur: 200}, {note: 'B4', dur: 200}, {note: 'G4', dur: 200},
        {note: 'A4', dur: 1200}
    ]
};

// ====== AI LOGIC & STATE CONTROL ======
let isAiPlaying = false;
let isAiTeaching = false;
let teachIndex = 0;
let currentSongData = [];

const statusTxt = document.getElementById('statusDisplay');
const btnAutoPlay = document.getElementById('btnAutoPlay');
const btnTeach = document.getElementById('btnTeach');
const btnStop = document.getElementById('btnStop');
const songSelect = document.getElementById('songSelect');

function renderSongSheet() {
    const songId = songSelect.value;
    const songData = songs[songId];
    const sheetEl = document.getElementById('songSheet');
    if (!sheetEl) return;
    
    sheetEl.innerHTML = '';
    songData.forEach((item, index) => {
        const keyChar = noteToKeyMap[item.note] || '?';
        const span = document.createElement('span');
        span.className = 'sheet-note';
        span.id = `sheet-note-${index}`;
        span.innerText = keyChar.toUpperCase();
        sheetEl.appendChild(span);
    });
}
songSelect.addEventListener('change', (e) => {
    e.target.blur();
    renderSongSheet();
});

function getKeyElementByNote(note) {
    const entry = Object.entries(keyToNoteMap).find(([k, v]) => v === note);
    if (entry) return document.querySelector(`.key[data-key="${entry[0]}"]`);
    return null;
}

// 1. AI Auto Play Tune
async function aiAutoPlay() {
    stopAiProcess();
    isAiPlaying = true;
    currentSongData = songs[songSelect.value];
    statusTxt.innerText = `🤖 AI is playing "${songSelect.options[songSelect.selectedIndex].text}"... Sit back and watch!`;
    
    // Give time to read status
    await new Promise(r => setTimeout(r, 600));

    for (let i = 0; i < currentSongData.length; i++) {
        if (!isAiPlaying) break; // User stopped it
        
        const noteStruct = currentSongData[i];
        const keyEl = getKeyElementByNote(noteStruct.note);
        
        // Physically press UI
        if (keyEl) highlightKey(keyEl);
        const sheetSpan = document.getElementById(`sheet-note-${i}`);
        if (sheetSpan) {
            // center it in scroll view
            sheetSpan.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            sheetSpan.classList.add('active-sheet-note');
        }
        
        playNote(noteStruct.note, noteStruct.dur); // Auto-decaying note
        
        // Wait duration of the note minus a small gap for mechanical realism
        await new Promise(r => setTimeout(r, noteStruct.dur - 50));
        
        if (keyEl) unhighlightKey(keyEl);
        if (sheetSpan) sheetSpan.classList.remove('active-sheet-note');
        
        // Gap between notes
        await new Promise(r => setTimeout(r, 50));
    }
    
    if (isAiPlaying) {
        statusTxt.innerText = "Wow! Good song right? Ready for another.";
        isAiPlaying = false;
    }
}

// 2. AI Teaching Module
function aiTeachStart() {
    stopAiProcess();
    isAiTeaching = true;
    teachIndex = 0;
    currentSongData = songs[songSelect.value];
    statusTxt.innerText = `🎓 Teacher Mode: Play the GOLD glowing key!`;
    
    highlightNextTeachKey();
}

function highlightNextTeachKey() {
    // Remove all previous highlights
    document.querySelectorAll('.teaching-highlight').forEach(el => el.classList.remove('teaching-highlight'));
    document.querySelectorAll('.active-sheet-note').forEach(el => el.classList.remove('active-sheet-note'));
    
    if (teachIndex >= currentSongData.length) {
        // Finished!
        statusTxt.innerText = "🎓 A+! You played the whole song perfectly!";
        isAiTeaching = false;
        return;
    }
    
    const noteStruct = currentSongData[teachIndex];
    if (!noteStruct) return;
    const nextNote = noteStruct.note;
    const keyEl = getKeyElementByNote(nextNote);
    if (keyEl) {
        keyEl.classList.add('teaching-highlight');
    }
    
    const sheetSpan = document.getElementById(`sheet-note-${teachIndex}`);
    if (sheetSpan) {
        sheetSpan.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        sheetSpan.classList.add('active-sheet-note');
    }
}

// Core hook for teaching: When a note is played by human, check if it's the required one
function checkTeachProgress(playedNote) {
    if (!isAiTeaching) return;
    
    const expectedNote = currentSongData[teachIndex].note;
    if (playedNote === expectedNote) {
        // Success!
        teachIndex++;
        
        // Wait briefly so we can see the key was pressed, then show next
        setTimeout(() => highlightNextTeachKey(), 100);
        
        if (teachIndex < currentSongData.length) {
            statusTxt.innerText = `🎓 Great! Now press the next one... (${teachIndex}/${currentSongData.length})`;
        }
    } else {
        // Wrong key
        statusTxt.innerText = `🎓 Oops! That was ${playedNote}, I'm waiting for ${expectedNote}.`;
    }
}

function stopAiProcess() {
    isAiPlaying = false;
    isAiTeaching = false;
    document.querySelectorAll('.teaching-highlight').forEach(el => el.classList.remove('teaching-highlight'));
    document.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.active-sheet-note').forEach(el => el.classList.remove('active-sheet-note'));
    statusTxt.innerText = "🛑 AI Stopped. Free play mode.";
}

// Bind Buttons
btnAutoPlay.addEventListener('click', (e) => { e.target.blur(); aiAutoPlay(); });
btnTeach.addEventListener('click', (e) => { e.target.blur(); aiTeachStart(); });
btnStop.addEventListener('click', (e) => { e.target.blur(); stopAiProcess(); });

// Initialize sheet on load
renderSongSheet();

// ====== HUMAN EVENT LISTENERS ======
const keys = document.querySelectorAll('.key');

keys.forEach(key => {
    key.addEventListener('mousedown', () => {
        const note = key.dataset.note;
        playNote(note);
        highlightKey(key);
        checkTeachProgress(note); // AI Teach Hook
    });

    const releaseHandler = () => {
        const note = key.dataset.note;
        if(!isAiPlaying) stopNote(note); // Let AI handle itself
        unhighlightKey(key);
    };

    key.addEventListener('mouseup', releaseHandler);
    key.addEventListener('mouseleave', releaseHandler);

    key.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const note = key.dataset.note;
        playNote(note);
        highlightKey(key);
        checkTeachProgress(note);
    });
    key.addEventListener('touchend', (e) => {
        e.preventDefault();
        if(!isAiPlaying) stopNote(key.dataset.note);
        unhighlightKey(key);
    });
});

window.addEventListener('keydown', (e) => {
    if (e.repeat || isAiPlaying) return; // Ignore if AI is playing
    
    const char = e.key.toLowerCase();
    const note = keyToNoteMap[char];
    
    if (note) {
        e.preventDefault(); // Prevent focusing/typing in dropdowns or scrolling
        activeKeys.add(char);
        playNote(note);
        highlightKey(document.querySelector(`.key[data-key="${char}"]`));
        checkTeachProgress(note);
    }
});

window.addEventListener('keyup', (e) => {
    if (isAiPlaying) return;
    
    const char = e.key.toLowerCase();
    
    if (activeKeys.has(char)) {
        const note = keyToNoteMap[char];
        activeKeys.delete(char);
        
        if (note) {
            stopNote(note);
            unhighlightKey(document.querySelector(`.key[data-key="${char}"]`));
        }
    }
});
