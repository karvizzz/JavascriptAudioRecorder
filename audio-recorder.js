let mediaRecorder = null;
let audioBlobs = [];
let capturedStream = null;
let autoStopTimeout = null;  // renamed: this is the auto-stop timeout
let displayInterval = null;  // NEW: this ticks the visible timer
const RECORDING_DURATION = 10000; // 10 seconds


// Start recording
function startRecording() {
    return navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
            audioBlobs = [];
            capturedStream = stream;

            // Try to use extended MediaRecorder for WAV support
            if (MediaRecorder.isTypeSupported('audio/wav')) {
                mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/wav' });
            } else {
                mediaRecorder = new MediaRecorder(stream);
            }

            mediaRecorder.addEventListener('dataavailable', event => {
                audioBlobs.push(event.data);
            });

            // Auto-stop after RECORDING_DURATION
            autoStopTimeout = setTimeout(() => {
                stopRecording();
            }, RECORDING_DURATION);

            // NEW: tick the visible timer display every 100ms
            const startTime = Date.now();
            displayInterval = setInterval(() => {
                const elapsed = (Date.now() - startTime) / 1000;
                document.getElementById('timer').textContent = elapsed.toFixed(2);
            }, 100);

            mediaRecorder.start();

            // NEW: update button states
            document.getElementById('recordBtn').disabled = true;
            document.getElementById('stopBtn').disabled = false;
            document.getElementById('status').textContent = '🔴 Recording...';

            return stream;
        })
        .catch(e => {
            console.error('Error accessing microphone:', e);
            alert('Error: Could not access microphone. Please allow microphone access.');
            throw e;
        });
}

// Stop recording and show preview
function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }

    // Clear both timers
    if (autoStopTimeout) {
        clearTimeout(autoStopTimeout);
        autoStopTimeout = null;
    }
    if (displayInterval) {
        clearInterval(displayInterval);
        displayInterval = null;
    }

    if (capturedStream) {
        capturedStream.getTracks().forEach(track => track.stop());
    }

    // NEW: update button states
    document.getElementById('recordBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;

    // mediaRecorder.stop() is async — wait for it to finish via onstop
    if (mediaRecorder) {
        mediaRecorder.onstop = () => {
            if (audioBlobs.length > 0) {
                const audioBlob = new Blob(audioBlobs, { type: 'audio/wav' });
                showPreview(audioBlob);
            }
        };
    }
}

// Show audio preview dialog
function showPreview(audioBlob) {
    const previewAudio = document.getElementById('previewAudio');
    const previewContainer = document.getElementById('previewContainer');
    const status = document.getElementById('status');

    // Create download URL for preview
    const audioUrl = URL.createObjectURL(audioBlob);
    previewAudio.src = audioUrl;

    // Show preview dialog
    previewContainer.style.display = 'block';
    status.textContent = 'Review your recording';
}

// Accept recording - save to server
function acceptRecording() {
    const audioBlob = new Blob(audioBlobs, { type: 'audio/wav' });

    // Generate timestamped filename
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[-T:]/g, '');
    const fileName = `recording_${timestamp}.wav`;

    // Upload to server
    uploadAudio(audioBlob, fileName);
}

// Upload audio to server
function uploadAudio(audioBlob, fileName) {
    const formData = new FormData();
    formData.append('audio', audioBlob, fileName);

    // Change this to match your server's upload endpoint
    const uploadUrl = '/upload.php';

    fetch(uploadUrl, {
        method: 'POST',
        body: formData
    })
    .then(response => {
        if (response.ok) {
            response.json().then(data => {
                loadFileList();
                resetUI();
                document.getElementById('status').textContent = '✅ Saved to server!';
            });
        } else {
            document.getElementById('status').textContent = '❌ Failed to save to server';
            resetUI();
        }
    })
    .catch(error => {
        console.error('Upload error:', error);
        document.getElementById('status').textContent = '❌ Error uploading to server';
        resetUI();
    });
}

// Cancel recording - discard
function cancelRecording() {
    resetUI();
    document.getElementById('status').textContent = 'Recording cancelled';
}

// Reset UI to initial state
function resetUI() {
    audioBlobs = [];
    autoStopTimeout = null;

    // Clear display interval if still running
    if (displayInterval) {
        clearInterval(displayInterval);
        displayInterval = null;
    }

    document.getElementById('previewContainer').style.display = 'none';
    document.getElementById('recordBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('timer').textContent = '0.00';
    document.getElementById('status').textContent = 'Click "Start Recording" to begin';

    if (capturedStream) {
        capturedStream.getTracks().forEach(track => track.stop());
        capturedStream = null;
    }
}

// Load file list from server
function loadFileList() {
    fetch('/ssound/list-files.php')
        .then(response => response.json())
        .then(files => {
            const fileList = document.getElementById('fileList');
            fileList.innerHTML = '';
            if (files.length === 0) {
                fileList.innerHTML = '<p style="color:#aaa">No recordings yet.</p>';
                return;
            }
            files.forEach(file => addFileToList(file.fileName, file.downloadUrl));
        })
        .catch(err => console.error('Could not load file list:', err));
}

// Add file to list with inline audio preview
function addFileToList(fileName, downloadUrl) {
    const fileList = document.getElementById('fileList');
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.style.flexDirection = 'column';
    fileItem.style.alignItems = 'flex-start';
    fileItem.style.gap = '8px';

    // Top row: filename + download link
    const topRow = document.createElement('div');
    topRow.style.display = 'flex';
    topRow.style.justifyContent = 'space-between';
    topRow.style.width = '100%';

    const fileSpan = document.createElement('span');
    fileSpan.textContent = fileName;

    const downloadLink = document.createElement('a');
    downloadLink.href = downloadUrl;
    downloadLink.textContent = '📥 Download';
    downloadLink.style.display = 'inline-block';
    downloadLink.style.margin = '0';

    topRow.appendChild(fileSpan);
    topRow.appendChild(downloadLink);

    // Audio preview
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.src = downloadUrl;
    audio.style.width = '100%';

    fileItem.appendChild(topRow);
    fileItem.appendChild(audio);
    fileList.appendChild(fileItem);
}

// Load file list when page opens
//loadFileList();
document.addEventListener('DOMContentLoaded', loadFileList);
