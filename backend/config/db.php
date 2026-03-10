<?php

$db_config = [
    'host'    => 'localhost',
    'port'    => '8889',       // MAMP default — change to 3306 for Hostinger production
    'db'      => 'marathon_db',
    'user'    => 'root',
    'pass'    => 'root',       // MAMP default — change for Hostinger production
    'charset' => 'utf8mb4',
];

function getDB(): PDO {
    global $db_config;
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host={$db_config['host']};port={$db_config['port']};dbname={$db_config['db']};charset={$db_config['charset']}";
        $pdo = new PDO($dsn, $db_config['user'], $db_config['pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
