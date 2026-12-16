<?php
// Contact form handler for cPanel hosting.
// Emails each enquiry to RECIPIENT; the visitor's address is set as Reply-To.
// The page falls back to opening the visitor's email app if this script can't run (e.g. on Vercel).

const RECIPIENT  = 'satish@nsitglobal.com';
const FROM_EMAIL = 'no-reply@aoinexa.info';   // a sender on the site's own domain, so mail isn't treated as spoofed
const FROM_NAME  = 'Aoinexa website';
const MAX_PER_HOUR = 5;                       // per visitor IP

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply($code, $ok, $msg) { http_response_code($code); echo json_encode(['ok' => $ok, 'message' => $msg]); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, false, 'Method not allowed.');

// one line, no control characters (stops header injection), limited length
function field($k, $max) {
    $v = isset($_POST[$k]) ? (string) $_POST[$k] : '';
    $v = trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v));
    return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}

// bots: the hidden "website" field must stay empty, and a person takes more than 3 seconds to fill the form
if (field('website', 200) !== '') reply(200, true, 'Thank you.');
$started = (int) ($_POST['started'] ?? 0);
if ($started > 0 && (time() * 1000 - $started) < 3000) reply(200, true, 'Thank you.');

$name     = field('name', 120);
$company  = field('company', 160);
$email    = field('email', 160);
$phone    = field('phone', 40);
$solution = field('solution', 120);
$message  = isset($_POST['requirement']) ? trim(str_replace("\r", '', (string) $_POST['requirement'])) : '';
$message  = preg_replace('/[\x00-\x08\x0B-\x1F\x7F]+/u', '', $message);
$message  = function_exists('mb_substr') ? mb_substr($message, 0, 5000) : substr($message, 0, 5000);

if ($name === '') reply(422, false, 'Please enter your name.');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reply(422, false, 'Please enter a valid email address.');

// simple per-IP rate limit, stored in the system temp folder
$ip   = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$file = rtrim(sys_get_temp_dir(), '/') . '/aoinexa-enquiry-' . hash('sha256', $ip);
$now  = time();
$hits = [];
if (is_readable($file)) {
    $hits = array_filter(array_map('intval', explode(',', (string) file_get_contents($file))), function ($t) use ($now) { return $t > $now - 3600; });
}
if (count($hits) >= MAX_PER_HOUR) reply(429, false, 'Too many enquiries from this connection. Please try again later or email us directly.');
$hits[] = $now;
@file_put_contents($file, implode(',', $hits), LOCK_EX);

$subject = 'Website enquiry: ' . ($solution !== '' ? $solution : 'General') . ' — ' . $name;
$body = "New enquiry from the Aoinexa website\n\n"
      . "Name: $name\n"
      . "Company: " . ($company !== '' ? $company : '-') . "\n"
      . "Email: $email\n"
      . "Phone: " . ($phone !== '' ? $phone : '-') . "\n"
      . "Solution area: " . ($solution !== '' ? $solution : '-') . "\n\n"
      . "Requirement:\n" . ($message !== '' ? $message : '-') . "\n\n"
      . "--\nSent from the contact form at " . ($_SERVER['HTTP_HOST'] ?? 'the website') . "\n"
      . "Reply to this email to answer $name directly.\n";

$headers = [
    'From: ' . FROM_NAME . ' <' . FROM_EMAIL . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: PHP',
];
$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

$sent = @mail(RECIPIENT, $encodedSubject, $body, implode("\r\n", $headers), '-f' . FROM_EMAIL);
if (!$sent) reply(500, false, 'Sorry, the enquiry could not be sent. Please email us directly.');

reply(200, true, 'Thank you. Your enquiry has been sent.');
