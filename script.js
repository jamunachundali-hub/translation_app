const inputDisplay = document.getElementById('input-display');
const outputDisplay = document.getElementById('output-display');
const listenBtn = document.getElementById('listen-btn');
const directionToggle = document.getElementById('direction-toggle');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const labelEn = document.getElementById('label-en');
const labelFi = document.getElementById('label-fi');
const inputLangLabel = document.getElementById('input-lang-label');
const outputLangLabel = document.getElementById('output-lang-label');
const liveVideo = document.getElementById('live-video');
const subtitleText = document.getElementById('subtitle-text');

let isListening = false;
let recognition;

// Initialize Speech Recognition
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
} else {
    alert('Speech Recognition is not supported in this browser. Please use Chrome or Edge.');
}

// Camera Logic
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
        });
        liveVideo.srcObject = stream;
    } catch (error) {
        console.error('Camera access error:', error);
        subtitleText.textContent = 'Camera access denied. Video feed unavailable.';
    }
}

initCamera();

// Direction Logic
function updateDirection() {
    const isEnToFi = !directionToggle.checked;

    if (isEnToFi) {
        labelEn.classList.add('active');
        labelFi.classList.remove('active');
        inputLangLabel.textContent = 'Input (English)';
        outputLangLabel.textContent = 'Output (Finnish)';
        recognition.lang = 'en-US';
    } else {
        labelFi.classList.add('active');
        labelEn.classList.remove('active');
        inputLangLabel.textContent = 'Input (Finnish)';
        outputLangLabel.textContent = 'Output (English)';
        recognition.lang = 'fi-FI';
    }
}

directionToggle.addEventListener('change', () => {
    updateDirection();
    if (isListening) {
        stopListening();
        startListening();
    }
});

// Translation Logic
async function translateText(text, from, to) {
    if (!text.trim()) return;

    try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.responseData) {
            const translatedText = data.responseData.translatedText;
            outputDisplay.textContent = translatedText;
            subtitleText.textContent = translatedText;
            outputDisplay.classList.remove('interim');
        }
    } catch (error) {
        console.error('Translation error:', error);
        outputDisplay.textContent = 'Error during translation...';
    }
}

// Speech Recognition Events
recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
        } else {
            interimTranscript += event.results[i][0].transcript;
        }
    }

    if (finalTranscript) {
        inputDisplay.textContent = finalTranscript;
        const from = directionToggle.checked ? 'fi' : 'en';
        const to = directionToggle.checked ? 'en' : 'fi';
        translateText(finalTranscript, from, to);
    } else if (interimTranscript) {
        inputDisplay.textContent = interimTranscript;
        outputDisplay.textContent = 'Translating...';
        subtitleText.textContent = '...';
        outputDisplay.classList.add('interim');
    }
};

recognition.onerror = (event) => {
    console.error('Recognition error:', event.error);
    stopListening();
};

recognition.onend = () => {
    if (isListening) recognition.start(); // Keep listening if active
};

// Start/Stop Logic
function startListening() {
    isListening = true;
    recognition.start();
    listenBtn.classList.add('listening');
    listenBtn.querySelector('span').textContent = 'Stop Listening';
    statusDot.classList.add('active');
    statusText.textContent = 'Listening...';
    inputDisplay.textContent = 'Listening...';
}

function stopListening() {
    isListening = false;
    recognition.stop();
    listenBtn.classList.remove('listening');
    listenBtn.querySelector('span').textContent = 'Start Listening';
    statusDot.classList.remove('active');
    statusText.textContent = 'Standby';
}

listenBtn.addEventListener('click', () => {
    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
});

// Initial Setup
updateDirection();
