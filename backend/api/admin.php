<?php
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../utils/mailer.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

session_start();
if (empty($_SESSION['admin'])) {
    http_response_code(401);
    echo json_encode(['message' => 'אין הרשאה']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

try {
    $pdo = getDB();

    // ── GET: list registrations for a marathon ───────────────
    if ($method === 'GET' && $action === 'registrations') {
        $marathon_id = isset($_GET['marathon_id']) ? (int)$_GET['marathon_id'] : null;
        if (!$marathon_id) {
            http_response_code(400);
            echo json_encode(['message' => 'marathon_id נדרש']);
            exit;
        }
        $stmt = $pdo->prepare("
            SELECT r.id, u.name, u.email, u.phone,
                   r.payment_status, r.waitlist_status, r.created_at
            FROM registrations r
            JOIN users u ON u.id = r.user_id
            WHERE r.marathon_id = ?
            ORDER BY r.created_at ASC
        ");
        $stmt->execute([$marathon_id]);
        echo json_encode($stmt->fetchAll());
        exit;
    }

    // ── POST ─────────────────────────────────────────────────
    if ($method === 'POST') {
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        // Approve payment
        if ($action === 'approve_payment') {
            $reg_id = (int)($body['registration_id'] ?? 0);
            if (!$reg_id) { http_response_code(400); echo json_encode(['message' => 'registration_id נדרש']); exit; }

            $stmt = $pdo->prepare("UPDATE registrations SET payment_status = 'approved' WHERE id = ?");
            $stmt->execute([$reg_id]);

            // Fetch user + marathon details for email
            $stmt = $pdo->prepare("
                SELECT u.name, u.email, m.title, m.event_date, m.start_time, m.location, m.format_type
                FROM registrations r
                JOIN users u ON u.id = r.user_id
                JOIN marathons m ON m.id = r.marathon_id
                WHERE r.id = ?
            ");
            $stmt->execute([$reg_id]);
            $details = $stmt->fetch();

            if ($details) {
                sendPaymentApprovedEmail($details['email'], $details['name'], $details);
            }

            echo json_encode(['message' => 'תשלום אושר ואימייל נשלח']);
            exit;
        }

        // Delete registration
        if ($action === 'delete_registration') {
            $reg_id = (int)($body['registration_id'] ?? 0);
            if (!$reg_id) { http_response_code(400); echo json_encode(['message' => 'registration_id נדרש']); exit; }

            $stmt = $pdo->prepare("DELETE FROM registrations WHERE id = ?");
            $stmt->execute([$reg_id]);

            echo json_encode(['message' => 'הרשמה נמחקה']);
            exit;
        }

        // Reject payment
        if ($action === 'reject_payment') {
            $reg_id = (int)($body['registration_id'] ?? 0);
            if (!$reg_id) { http_response_code(400); echo json_encode(['message' => 'registration_id נדרש']); exit; }

            $stmt = $pdo->prepare("UPDATE registrations SET payment_status = 'rejected' WHERE id = ?");
            $stmt->execute([$reg_id]);

            // Fetch for email
            $stmt = $pdo->prepare("
                SELECT u.name, u.email FROM registrations r
                JOIN users u ON u.id = r.user_id WHERE r.id = ?
            ");
            $stmt->execute([$reg_id]);
            $details = $stmt->fetch();

            if ($details) {
                sendPaymentRejectedEmail($details['email'], $details['name']);
            }

            echo json_encode(['message' => 'תשלום נדחה']);
            exit;
        }
    }

    http_response_code(400);
    echo json_encode(['message' => 'פעולה לא מוכרת']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['message' => 'שגיאת שרת פנימית']);
}
