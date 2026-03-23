<?php
$uploadDir = __DIR__ . '/uploads/';
$files = [];

if (is_dir($uploadDir)) {
    $items = scandir($uploadDir);
    foreach ($items as $item) {
        if (pathinfo($item, PATHINFO_EXTENSION) === 'wav') {
            $files[] = [
                'fileName' => $item,
                'downloadUrl' => '/uploads/' . $item,
                'modified' => filemtime($uploadDir . $item)
            ];
        }
    }
    // Sort newest first
    usort($files, fn($a, $b) => $b['modified'] - $a['modified']);
}

header('Content-Type: application/json');
echo json_encode($files);
?>
