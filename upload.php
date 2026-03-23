<?php
$uploadDir = __DIR__ . '/uploads/';

$permanentFile = $uploadDir . 'soundfile.wav';

// If pedofile.wav already exists, rename it with a timestamp
if (file_exists($permanentFile)) {
    $timestamp = date('YmdHis');
    $archivedName = "soundfile_{$timestamp}.wav";
    rename($permanentFile, $uploadDir . $archivedName);
}

// Save the new recording as pedofile.wav
if (isset($_FILES['audio']) && $_FILES['audio']['error'] === UPLOAD_ERR_OK) {
    if (move_uploaded_file($_FILES['audio']['tmp_name'], $permanentFile)) {
        echo json_encode([
            'success' => true,
            'fileName' => 'soundfile.wav',
            'downloadUrl' => '/uploads/soundfile.wav'
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to save file']);
    }
} else {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'No file uploaded']);
}
?>
