<?php
require_once __DIR__ . '/../config/db.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'GET' && $method !== 'POST') {
    http_response_code(405); echo json_encode(['message' => 'Method not allowed']); exit;
}

try {
    $pdo = getDB();

    // ── GET: lookup registrations by email (for student dashboard) ──
    if ($method === 'GET' && isset($_GET['email'])) {
        $email = trim($_GET['email']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(['message' => 'כתובת אימייל לא תקינה']);
            exit;
        }
        $stmt = $pdo->prepare("
            SELECT r.id, r.payment_status, r.waitlist_status, r.created_at,
                   m.title AS marathon_title, m.lecturer_name, m.event_date,
                   m.start_time, m.price, m.format_type, m.video_url
            FROM registrations r
            JOIN users u ON u.id = r.user_id
            JOIN marathons m ON m.id = r.marathon_id
            WHERE u.email = ? AND m.is_active = 1
            ORDER BY r.created_at DESC
        ");
        $stmt->execute([$email]);
        $rows = $stmt->fetchAll();
        // Only expose video_url when payment is approved
        foreach ($rows as &$row) {
            if ($row['payment_status'] !== 'approved') {
                $row['video_url'] = null;
            }
        }
        echo json_encode($rows);
        exit;
    }

    if ($method !== 'POST') {
        http_response_code(405); echo json_encode(['message' => 'Method not allowed']); exit;
    }

    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    // Validate required fields
    foreach (['marathon_id', 'name', 'email', 'phone'] as $field) {
        if (empty($body[$field])) {
            http_response_code(400);
            echo json_encode(['message' => "שדה חסר: $field"]);
            exit;
        }
    }

    $marathon_id = (int)$body['marathon_id'];
    $name        = trim($body['name']);
    $email       = strtolower(trim($body['email']));
    $phone       = trim($body['phone']);

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['message' => 'כתובת אימייל לא תקינה']);
        exit;
    }

    // Fetch marathon
    $stmt = $pdo->prepare("SELECT * FROM marathons WHERE id = ? AND is_active = 1");
    $stmt->execute([$marathon_id]);
    $marathon = $stmt->fetch();
    if (!$marathon) {
        http_response_code(404);
        echo json_encode(['message' => 'מרתון לא נמצא']);
        exit;
    }

    // Upsert user (by email)
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user) {
        $user_id = $user['id'];
    } else {
        $stmt = $pdo->prepare("INSERT INTO users (name, email, phone, role, is_guest) VALUES (?, ?, ?, 'student', 1)");
        $stmt->execute([$name, $email, $phone]);
        $user_id = $pdo->lastInsertId();
    }

    // Check for duplicate registration
    $stmt = $pdo->prepare("SELECT id FROM registrations WHERE marathon_id = ? AND user_id = ?");
    $stmt->execute([$marathon_id, $user_id]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['message' => 'כבר רשום למרתון זה']);
        exit;
    }

    // Capacity check
    $waitlist = 0;
    if ($marathon['format_type'] === 'physical' && $marathon['max_capacity']) {
        $stmt = $pdo->prepare("SELECT COUNT(*) AS cnt FROM registrations WHERE marathon_id = ? AND waitlist_status = 0");
        $stmt->execute([$marathon_id]);
        $count = (int)$stmt->fetch()['cnt'];
        if ($count >= (int)$marathon['max_capacity']) {
            $waitlist = 1;
        }
    }

    // Insert registration
    $stmt = $pdo->prepare("
        INSERT INTO registrations (marathon_id, user_id, payment_status, waitlist_status)
        VALUES (?, ?, 'pending', ?)
    ");
    $stmt->execute([$marathon_id, $user_id, $waitlist]);

    echo json_encode([
        'message'          => 'ההרשמה התקבלה בהצלחה',
        'waitlisted'       => (bool)$waitlist,
        'payment_instructions' => [
            'bit'    => '050-0000000',   // Replace with real admin number
            'paybox' => '050-0000000',   // Replace with real admin number
            'amount' => $marathon['price'],
            'note'   => 'יש לציין את שמך המלא בהערה להעברה',
        ],
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['message' => 'שגיאת שרת פנימית']);
}
