&lt;?php
// Database Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'inventory_system');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// Create database connection
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET,
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}

// Helper functions
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function getPostData() {
    return json_decode(file_get_contents('php://input'), true) ?? $_POST;
}

function generateToolNumber() {
    return 'T-' . str_pad(time() % 100000000, 8, '0', STR_PAD_LEFT);
}

function nowISO() {
    return date('Y-m-d H:i:s');
}

function todayYMD() {
    return date('Y-m-d');
}

// Error handler
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    jsonResponse(['error' => $errstr], 500);
});

session_start();
?&gt;