<?php
require_once __DIR__ . '/../config/db.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

try {
    $pdo = getDB();

    // ── GET ──────────────────────────────────────────────────
    if ($method === 'GET') {
        if ($id) {
            // Single marathon (public — zoom_link excluded)
            $stmt = $pdo->prepare("
                SELECT id, title, lecturer_name, event_date, start_time, price,
                       format_type, location, max_capacity, is_active, video_url,
                       (format_type = 'physical' AND max_capacity IS NOT NULL AND
                        (SELECT COUNT(*) FROM registrations r
                         WHERE r.marathon_id = marathons.id AND r.waitlist_status = 0) >= max_capacity
                       ) AS is_full
                FROM marathons
                WHERE id = ? AND is_active = 1
            ");
            $stmt->execute([$id]);
            $marathon = $stmt->fetch();
            if (!$marathon) { http_response_code(404); echo json_encode(['message' => 'לא נמצא']); exit; }
            echo json_encode($marathon);
        } else {
            // List — apply optional format filter
            $format = isset($_GET['format']) ? $_GET['format'] : null;
            if ($format !== null && !in_array($format, ['zoom', 'physical'], true)) {
                http_response_code(400);
                echo json_encode(['message' => 'ערך פורמט לא תקין']);
                exit;
            }
            $sql = "
                SELECT id, title, lecturer_name, event_date, start_time, price,
                       format_type, location, max_capacity, is_active, video_url,
                       (format_type = 'physical' AND max_capacity IS NOT NULL AND
                        (SELECT COUNT(*) FROM registrations r
                         WHERE r.marathon_id = marathons.id AND r.waitlist_status = 0) >= max_capacity
                       ) AS is_full
                FROM marathons
                WHERE is_active = 1
            ";
            $params = [];
            if ($format) { $sql .= " AND format_type = ?"; $params[] = $format; }
            $sql .= " ORDER BY event_date ASC, start_time ASC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            echo json_encode($stmt->fetchAll());
        }
        exit;
    }

    // ── Admin-only below — require session ───────────────────
    session_start();
    if (empty($_SESSION['admin'])) {
        http_response_code(401);
        echo json_encode(['message' => 'אין הרשאה']);
        exit;
    }

    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    // ── POST — create ────────────────────────────────────────
    if ($method === 'POST') {
        $required = ['title', 'lecturer_name', 'event_date', 'start_time', 'format_type'];
        foreach ($required as $field) {
            if (!isset($body[$field]) || $body[$field] === '') {
                http_response_code(400);
                echo json_encode(['message' => "שדה חסר: $field"]);
                exit;
            }
        }
        if (!isset($body['price']) || $body['price'] === '') {
            http_response_code(400);
            echo json_encode(['message' => 'שדה חסר: price']);
            exit;
        }
        $stmt = $pdo->prepare("
            INSERT INTO marathons (title, lecturer_name, event_date, start_time, price, format_type, location, zoom_link, max_capacity, video_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $body['title'], $body['lecturer_name'], $body['event_date'], $body['start_time'],
            $body['price'], $body['format_type'],
            $body['location']     ?? null,
            $body['zoom_link']    ?? null,
            $body['max_capacity'] ?? null,
            $body['video_url']    ?? null,
        ]);
        http_response_code(201);
        echo json_encode(['message' => 'מרתון נוצר', 'id' => $pdo->lastInsertId()]);
        exit;
    }

    // ── PUT — update ─────────────────────────────────────────
    if ($method === 'PUT' && $id) {
        $required = ['title', 'lecturer_name', 'event_date', 'start_time', 'format_type'];
        foreach ($required as $field) {
            if (!isset($body[$field]) || $body[$field] === '') {
                http_response_code(400);
                echo json_encode(['message' => "שדה חסר: $field"]);
                exit;
            }
        }
        if (!isset($body['price']) || $body['price'] === '') {
            http_response_code(400);
            echo json_encode(['message' => 'שדה חסר: price']);
            exit;
        }
        $stmt = $pdo->prepare("
            UPDATE marathons SET title=?, lecturer_name=?, event_date=?, start_time=?, price=?,
            format_type=?, location=?, zoom_link=?, max_capacity=?, video_url=?
            WHERE id=?
        ");
        $stmt->execute([
            $body['title'], $body['lecturer_name'], $body['event_date'], $body['start_time'],
            $body['price'], $body['format_type'],
            $body['location']     ?? null,
            $body['zoom_link']    ?? null,
            $body['max_capacity'] ?? null,
            $body['video_url']    ?? null,
            $id,
        ]);
        echo json_encode(['message' => 'מרתון עודכן']);
        exit;
    }

    // ── DELETE — soft delete ─────────────────────────────────
    if ($method === 'DELETE' && $id) {
        $stmt = $pdo->prepare("UPDATE marathons SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['message' => 'מרתון הוסר']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['message' => 'Method not allowed']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['message' => 'שגיאת שרת פנימית']);
}
