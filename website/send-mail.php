<?php
header('Content-Type: application/json');

function getEnvValue($key, $default = '') {
    $value = getenv($key);
    if ($value !== false && $value !== '') {
        return $value;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return $_ENV[$key];
    }
    if (isset($_SERVER[$key]) && $_SERVER[$key] !== '') {
        return $_SERVER[$key];
    }
    return $default;
}

function getClientIp() {
    $candidates = array(
        'HTTP_CF_CONNECTING_IP',
        'HTTP_X_FORWARDED_FOR',
        'REMOTE_ADDR'
    );

    foreach ($candidates as $key) {
        if (empty($_SERVER[$key])) {
            continue;
        }

        $value = $_SERVER[$key];
        if ($key === 'HTTP_X_FORWARDED_FOR') {
            $parts = explode(',', $value);
            $value = trim($parts[0]);
        }

        if (filter_var($value, FILTER_VALIDATE_IP)) {
            return $value;
        }
    }

    return 'unknown';
}

function isRateLimited($ip, $maxAttempts, $windowSeconds) {
    $safeIp = preg_replace('/[^a-zA-Z0-9_\.-]/', '_', $ip);
    $rateFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'srs_rate_' . $safeIp . '.json';
    $now = time();
    $attempts = array();

    if (is_file($rateFile)) {
        $existing = file_get_contents($rateFile);
        $decoded = json_decode($existing, true);
        if (is_array($decoded)) {
            foreach ($decoded as $ts) {
                if (is_int($ts) && ($now - $ts) < $windowSeconds) {
                    $attempts[] = $ts;
                }
            }
        }
    }

    if (count($attempts) >= $maxAttempts) {
        return true;
    }

    $attempts[] = $now;
    @file_put_contents($rateFile, json_encode($attempts));
    return false;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(array('success' => false, 'message' => 'Method not allowed'));
    exit;
}

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(array('success' => false, 'message' => 'Invalid request payload'));
    exit;
}

$name = isset($data['name']) ? trim($data['name']) : '';
$email = isset($data['email']) ? trim($data['email']) : '';
$phone = isset($data['phone']) ? trim($data['phone']) : '';
$company = isset($data['company']) ? trim($data['company']) : '';
$inquiry = isset($data['inquiry']) ? trim($data['inquiry']) : '';
$requestItem = isset($data['requestItem']) ? trim($data['requestItem']) : '';
$message = isset($data['message']) ? trim($data['message']) : '';
$subject = isset($data['subject']) ? trim($data['subject']) : 'SRS Enterprises - New Contact Request';
$websiteField = isset($data['websiteField']) ? trim($data['websiteField']) : '';
$formStartedAt = isset($data['formStartedAt']) ? (int) $data['formStartedAt'] : 0;

if ($websiteField !== '') {
    echo json_encode(array('success' => true, 'message' => 'Email sent'));
    exit;
}

$nowMs = (int) round(microtime(true) * 1000);
if ($formStartedAt > 0 && ($nowMs - $formStartedAt) < 1200) {
    http_response_code(429);
    echo json_encode(array('success' => false, 'message' => 'Please wait a moment before submitting.'));
    exit;
}

$clientIp = getClientIp();
$maxAttempts = (int) getEnvValue('MAIL_RATE_LIMIT_ATTEMPTS', '12');
$windowSeconds = (int) getEnvValue('MAIL_RATE_LIMIT_WINDOW', '300');
if ($maxAttempts > 0 && $windowSeconds > 0 && isRateLimited($clientIp, $maxAttempts, $windowSeconds)) {
    http_response_code(429);
    echo json_encode(array('success' => false, 'message' => 'Too many requests. Please try again later.'));
    exit;
}

if ($name === '' || $email === '' || $subject === '' || $message === '' || $inquiry === '') {
    http_response_code(400);
    echo json_encode(array('success' => false, 'message' => 'Missing required fields'));
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(array('success' => false, 'message' => 'Invalid email address'));
    exit;
}

$to = getEnvValue('MAIL_TO', 'srsenterprisesservice.20@gmail.com, francisnathanofficial@gmail.com');

$safeSubject = preg_replace('/[\r\n]+/', ' ', $subject);
$safeName = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
$safeEmail = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
$safePhone = htmlspecialchars($phone, ENT_QUOTES, 'UTF-8');
$safeCompany = htmlspecialchars($company, ENT_QUOTES, 'UTF-8');
$safeInquiry = htmlspecialchars($inquiry, ENT_QUOTES, 'UTF-8');
$safeRequestItem = htmlspecialchars($requestItem !== '' ? $requestItem : 'N/A', ENT_QUOTES, 'UTF-8');
$safeMessage = nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8'));

$emailBody = "
<html>
<head>
  <meta charset=\"UTF-8\">
  <title>" . $safeSubject . "</title>
</head>
<body style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;\">
  <h2 style=\"color: #1e3a8a; margin-bottom: 12px;\">New Contact Form Submission</h2>
  <p><strong>Name:</strong> " . $safeName . "</p>
  <p><strong>Email:</strong> " . $safeEmail . "</p>
  <p><strong>Phone:</strong> " . $safePhone . "</p>
  <p><strong>Company:</strong> " . $safeCompany . "</p>
  <p><strong>Inquiry Type:</strong> " . $safeInquiry . "</p>
  <p><strong>Requested Item:</strong> " . $safeRequestItem . "</p>
  <hr style=\"border: 0; border-top: 1px solid #e5e7eb; margin: 14px 0;\" />
  <p><strong>Message:</strong><br />" . $safeMessage . "</p>
</body>
</html>
";

$fromEmail = getEnvValue('MAIL_FROM', 'no-reply@srsenterprises.com');
$fromName = getEnvValue('MAIL_FROM_NAME', 'SRS Enterprises Website');

$headers = array(
    'MIME-Version: 1.0',
    'Content-type: text/html; charset=UTF-8',
    'From: ' . $fromName . ' <' . $fromEmail . '>',
    'Reply-To: ' . $email,
    'X-Mailer: PHP/' . phpversion()
);

$sent = mail($to, $safeSubject, $emailBody, implode("\r\n", $headers));

if (!$sent) {
    http_response_code(500);
    echo json_encode(array('success' => false, 'message' => 'Server could not send email. Please contact hosting support to enable PHP mail().'));
    exit;
}

echo json_encode(array('success' => true, 'message' => 'Email sent'));
