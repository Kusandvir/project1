<?php
require_once __DIR__ . '/../config/db.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

session_start();

$action = $_GET['action'] ?? null;

// ── Session check ────────────────────────────────────────────
if ($action === 'check') {
    if (!empty($_SESSION['admin'])) {
        echo json_encode(['authenticated' => true]);
    } else {
        http_response_code(401);
        echo json_encode(['authenticated' => false, 'message' => 'לא מחובר']);
    }
    exit;
}

// ── Logout ───────────────────────────────────────────────────
if ($action === 'logout') {
    session_destroy();
    echo json_encode(['message' => 'התנתקת בהצלחה']);
    exit;
}

// ── Login ────────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405); echo json_encode(['message' => 'Method not allowed']); exit;
}

$body     = json_decode(file_get_contents('php://input'), true) ?? [];
$email    = strtolower(trim($body['email'] ?? ''));
$password = $body['password'] ?? '';

if (!$email || !$password) {
    http_response_code(400);
    echo json_encode(['message' => 'אימייל וסיסמה נדרשים']);
    exit;
}

try {
    $pdo = getDB();
    $stmt = $pdo->prepare("SELECT id, password_hash FROM users WHERE email = ? AND role = 'admin'");
    $stmt->execute([$email]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        http_response_code(401);
        echo json_encode(['message' => 'פרטי הכניסה שגויים']);
        exit;
    }

    $_SESSION['admin']    = true;
    $_SESSION['admin_id'] = $admin['id'];

    echo json_encode(['message' => 'כניסה בוצעה בהצלחה']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['message' => 'שגיאת שרת פנימית']);
}
