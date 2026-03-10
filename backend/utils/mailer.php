<?php
// mailer.php — Resend API email integration

define('RESEND_API_KEY', 're_SThrKSHe_2UsbLRAzMVydxvBoVJBvFNoB');
define('MAIL_FROM',      'onboarding@resend.dev');   // Test sender — replace with verified domain on production
define('MAIL_FROM_NAME', 'מרתונים אקדמיים');

function sendEmail(string $to, string $toName, string $subject, string $htmlBody): bool {
    $safeSenderName = str_replace(['<', '>', '"', "\n", "\r"], '', $toName);
    $payload = json_encode([
        'from'    => MAIL_FROM_NAME . ' <' . MAIL_FROM . '>',
        'to'      => [$safeSenderName . ' <' . $to . '>'],
        'subject' => $subject,
        'html'    => $htmlBody,
    ]);

    $ch = curl_init('https://api.resend.com/emails');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . RESEND_API_KEY,
            'Content-Type: application/json',
        ],
    ]);
    $response = curl_exec($ch);
    $status   = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    // Temporary debug log — remove before production
    file_put_contents(__DIR__ . '/mail_debug.log', date('Y-m-d H:i:s') . " status=$status response=$response\n", FILE_APPEND);

    return $status === 200 || $status === 201;
}

function sendPaymentApprovedEmail(string $to, string $name, array $marathon): void {
    $safeName     = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $safeTitle    = htmlspecialchars($marathon['title'], ENT_QUOTES, 'UTF-8');
    $date         = date('d/m/Y', strtotime($marathon['event_date']));
    $time         = substr($marathon['start_time'], 0, 5);
    $locationRaw  = $marathon['format_type'] === 'zoom' ? 'זום (הקישור יישלח לפני האירוע)' : ($marathon['location'] ?? '');
    $safeLocation = htmlspecialchars($locationRaw, ENT_QUOTES, 'UTF-8');

    $html = "
    <div dir='rtl' style='font-family:Arial,sans-serif;max-width:500px;margin:auto'>
      <h2 style='color:#4f46e5'>התשלום אושר ✓</h2>
      <p>שלום {$safeName},</p>
      <p>תשלומך עבור המרתון אושר בהצלחה.</p>
      <table style='width:100%;border-collapse:collapse;margin:16px 0'>
        <tr><td style='padding:8px;background:#f3f4f6;font-weight:bold'>מרתון</td><td style='padding:8px'>{$safeTitle}</td></tr>
        <tr><td style='padding:8px;background:#f3f4f6;font-weight:bold'>תאריך</td><td style='padding:8px'>{$date}</td></tr>
        <tr><td style='padding:8px;background:#f3f4f6;font-weight:bold'>שעה</td><td style='padding:8px'>{$time}</td></tr>
        <tr><td style='padding:8px;background:#f3f4f6;font-weight:bold'>מיקום</td><td style='padding:8px'>{$safeLocation}</td></tr>
      </table>
      <p style='color:#6b7280;font-size:13px'>בהצלחה!</p>
    </div>";

    sendEmail($to, $name, 'התשלום אושר — ' . $marathon['title'], $html);
}

function sendPaymentRejectedEmail(string $to, string $name): void {
    $safeName = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');

    $html = "
    <div dir='rtl' style='font-family:Arial,sans-serif;max-width:500px;margin:auto'>
      <h2 style='color:#dc2626'>התשלום נדחה</h2>
      <p>שלום {$safeName},</p>
      <p>לצערנו לא הצלחנו לאמת את תשלומך. אנא צור קשר עם המנהל לבירור.</p>
    </div>";

    sendEmail($to, $name, 'עדכון לגבי הרשמתך', $html);
}
