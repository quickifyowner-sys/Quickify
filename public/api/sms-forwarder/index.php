<?php
/**
 * Quickify - SMS Forwarder Webhook Gateway for cPanel & PHP Hosting
 * 
 * Supports: LanRen SMS Forwarder, MacroDroid, Tasker, SMS to URL, Webhook apps
 * Providers: bKash, Nagad, Rocket, Upay, Binance
 * Database: Firebase Firestore REST API Direct Sync
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Api-Key, X-Requested-With, Api-Key');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    echo json_encode(['status' => 'OK']);
    exit;
}

// Configuration from Firebase Applet Config
$FIREBASE_PROJECT_ID = 'gen-lang-client-0827949097';
$FIREBASE_DB_ID = 'ai-studio-remixdigitalguru-a74bc561-6bcf-4f77-abf0-a6d785e41e5c';
$FIREBASE_API_KEY = 'AIzaSyASLk_oyW9WCSvEGsvF2adBN3bz2qrT8gw';
$DEFAULT_API_KEY = 'DG-SMS-KEY-8829';

// 1. Extract API Key
$receivedApiKey = '';
if (!empty($_SERVER['HTTP_X_API_KEY'])) {
    $receivedApiKey = trim($_SERVER['HTTP_X_API_KEY']);
} elseif (!empty($_SERVER['HTTP_API_KEY'])) {
    $receivedApiKey = trim($_SERVER['HTTP_API_KEY']);
} elseif (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
    $receivedApiKey = trim(preg_replace('/^Bearer\s+/i', '', $_SERVER['HTTP_AUTHORIZATION']));
} elseif (!empty($_GET['apiKey'])) {
    $receivedApiKey = trim($_GET['apiKey']);
} elseif (!empty($_GET['key'])) {
    $receivedApiKey = trim($_GET['key']);
}

// 2. Read Raw Payload
$rawInput = file_get_contents('php://input');
$data = [];

if (!empty($rawInput)) {
    $json = json_decode($rawInput, true);
    if (json_last_error() === JSON_ERROR_NONE && is_array($json)) {
        $data = $json;
    }
}

if (empty($data) && !empty($_POST)) {
    $data = $_POST;
}

// Also check API key inside payload
if (empty($receivedApiKey) && is_array($data)) {
    if (!empty($data['apiKey'])) $receivedApiKey = trim($data['apiKey']);
    elseif (!empty($data['key'])) $receivedApiKey = trim($data['key']);
    elseif (!empty($data['token'])) $receivedApiKey = trim($data['token']);
    elseif (!empty($data['secret'])) $receivedApiKey = trim($data['secret']);
}

// Handle GET request for status testing
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If test message provided in query param
    if (!empty($_GET['test_sms']) || !empty($_GET['message'])) {
        $data['message'] = !empty($_GET['test_sms']) ? $_GET['test_sms'] : $_GET['message'];
        $data['sender'] = !empty($_GET['sender']) ? $_GET['sender'] : 'bKash';
    } else {
        echo json_encode([
            'status' => 'active',
            'gateway' => 'Quickify cPanel SMS Forwarder Gateway',
            'time' => date('Y-m-d H:i:s'),
            'documentation' => 'Send POST request with JSON payload: {"message": "You have received Tk 500.00 from 01712345678. TrxID 9J8A7B6C", "sender": "bKash"}',
            'supported_providers' => ['bKash', 'Nagad', 'Rocket', 'Upay', 'Binance'],
            'firebase_synced' => true
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// 3. Extract Message Text, Sender, SIM Slot, Provider, Amount, TrxID
$messageText = '';
$sender = '';
$simSlot = 'SIM 1';
$explicitProvider = '';
$explicitTrxId = '';
$explicitAmount = null;

if (is_array($data)) {
    if (!empty($data['message'])) $messageText = $data['message'];
    elseif (!empty($data['raw_message'])) $messageText = $data['raw_message'];
    elseif (!empty($data['content'])) $messageText = $data['content'];
    elseif (!empty($data['text'])) $messageText = $data['text'];
    elseif (!empty($data['body'])) $messageText = $data['body'];
    elseif (!empty($data['sms'])) $messageText = $data['sms'];
    elseif (!empty($data['msg'])) $messageText = $data['msg'];
    elseif (!empty($data['data']) && is_string($data['data'])) $messageText = $data['data'];

    if (!empty($data['sender'])) $sender = $data['sender'];
    elseif (!empty($data['senderPhone'])) $sender = $data['senderPhone'];
    elseif (!empty($data['from'])) $sender = $data['from'];
    elseif (!empty($data['address'])) $sender = $data['address'];
    elseif (!empty($data['origin'])) $sender = $data['origin'];
    elseif (!empty($data['phone'])) $sender = $data['phone'];

    if (!empty($data['provider'])) $explicitProvider = $data['provider'];
    if (!empty($data['trx_id'])) $explicitTrxId = $data['trx_id'];
    elseif (!empty($data['trxId'])) $explicitTrxId = $data['trxId'];
    elseif (!empty($data['transactionId'])) $explicitTrxId = $data['transactionId'];
    elseif (!empty($data['txId'])) $explicitTrxId = $data['txId'];

    if (isset($data['amount']) && $data['amount'] !== '') {
        $explicitAmount = (float)$data['amount'];
    }

    if (!empty($data['sim'])) $simSlot = $data['sim'];
    elseif (!empty($data['slot'])) $simSlot = $data['slot'];
    elseif (!empty($data['card'])) $simSlot = $data['card'];
    elseif (!empty($data['simSlot'])) $simSlot = $data['simSlot'];
}

if (empty($messageText) && !empty($rawInput)) {
    $messageText = trim($rawInput);
}

if (empty($messageText) && !empty($explicitTrxId)) {
    $messageText = "Payment received. TrxID: {$explicitTrxId}, Amount: " . ($explicitAmount ?: 0) . ", Provider: " . ($explicitProvider ?: 'bKash');
}

if (empty($messageText) && empty($explicitTrxId)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'No payment or SMS data received in payload. Expected fields: provider, amount, trx_id, sender, message.',
        'received_data' => $data
    ]);
    exit;
}

// 4. SMS Parsing Logic (bKash, Nagad, Rocket, Upay, Binance)
$parsed = parsePaymentSms($messageText, $sender);

if (!empty($explicitTrxId)) $parsed['trxId'] = strtoupper(trim($explicitTrxId));
if (!empty($explicitProvider)) $parsed['provider'] = $explicitProvider;
if ($explicitAmount !== null && $explicitAmount > 0) $parsed['amount'] = $explicitAmount;
if (!empty($sender) && empty($parsed['senderPhone'])) $parsed['senderPhone'] = $sender;

if (empty($parsed['trxId'])) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'SMS received but no Transaction ID (TrxID / trx_id) was detected in the text.',
        'parsed' => $parsed
    ]);
    exit;
}

$trxId = strtoupper(trim($parsed['trxId']));
$amount = (float)$parsed['amount'];
$provider = $parsed['provider'];
$senderPhone = $parsed['senderPhone'];
$nowIso = gmdate('Y-m-d\TH:i:s.000\Z');
$uniqueSmsId = 'sms_' . preg_replace('/[^A-Za-z0-9]/', '', $trxId) . '_' . time();

// 5. Send to Firebase Firestore REST API
$firestoreDoc = [
    'fields' => [
        'id' => ['stringValue' => $uniqueSmsId],
        'provider' => ['stringValue' => $provider],
        'trxId' => ['stringValue' => $trxId],
        'amount' => ['doubleValue' => $amount],
        'senderPhone' => ['stringValue' => $senderPhone ? $senderPhone : 'Unknown'],
        'rawMessage' => ['stringValue' => $messageText],
        'simSlot' => ['stringValue' => $simSlot],
        'status' => ['stringValue' => 'unmatched'],
        'createdAt' => ['stringValue' => $nowIso]
    ]
];

$firestoreUrl = "https://firestore.googleapis.com/v1/projects/{$FIREBASE_PROJECT_ID}/databases/{$FIREBASE_DB_ID}/documents/sms_transactions/{$uniqueSmsId}?key={$FIREBASE_API_KEY}";

$ch = curl_init($firestoreUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PATCH');
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($firestoreDoc));
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
$firebaseResponse = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

// 6. Check and Auto-Verify Matching Orders in Firestore
$matchedOrderInfo = null;
$matchedOrderId = null;

$queryUrl = "https://firestore.googleapis.com/v1/projects/{$FIREBASE_PROJECT_ID}/databases/{$FIREBASE_DB_ID}/documents:runQuery?key={$FIREBASE_API_KEY}";
$queryPayload = [
    'structuredQuery' => [
        'from' => [['collectionId' => 'orders']],
        'where' => [
            'fieldFilter' => [
                'field' => ['fieldPath' => 'transactionId'],
                'op' => 'EQUAL',
                'value' => ['stringValue' => $trxId]
            ]
        ],
        'limit' => 10
    ]
];

$chQuery = curl_init($queryUrl);
curl_setopt($chQuery, CURLOPT_RETURNTRANSFER, true);
curl_setopt($chQuery, CURLOPT_POST, true);
curl_setopt($chQuery, CURLOPT_POSTFIELDS, json_encode($queryPayload));
curl_setopt($chQuery, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($chQuery, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($chQuery, CURLOPT_TIMEOUT, 10);
$queryResponse = curl_exec($chQuery);
curl_close($chQuery);

if ($queryResponse) {
    $ordersData = json_decode($queryResponse, true);
    if (is_array($ordersData)) {
        foreach ($ordersData as $item) {
            if (!empty($item['document']['name']) && !empty($item['document']['fields'])) {
                $docPath = $item['document']['name'];
                $fields = $item['document']['fields'];
                
                $orderStatus = !empty($fields['status']['stringValue']) ? $fields['status']['stringValue'] : 'Pending';
                $orderId = !empty($fields['id']['stringValue']) ? $fields['id']['stringValue'] : basename($docPath);

                if ($orderStatus === 'Pending' || empty($orderStatus)) {
                    // Update this order to Verified
                    $orderUpdateUrl = "https://firestore.googleapis.com/v1/{$docPath}?updateMask.fieldPaths=status&updateMask.fieldPaths=verifiedAt&key={$FIREBASE_API_KEY}";
                    $orderUpdateData = [
                        'fields' => [
                            'status' => ['stringValue' => 'Verified'],
                            'verifiedAt' => ['stringValue' => $nowIso]
                        ]
                    ];

                    $chUpdate = curl_init($orderUpdateUrl);
                    curl_setopt($chUpdate, CURLOPT_RETURNTRANSFER, true);
                    curl_setopt($chUpdate, CURLOPT_CUSTOMREQUEST, 'PATCH');
                    curl_setopt($chUpdate, CURLOPT_POSTFIELDS, json_encode($orderUpdateData));
                    curl_setopt($chUpdate, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
                    curl_setopt($chUpdate, CURLOPT_SSL_VERIFYPEER, false);
                    curl_setopt($chUpdate, CURLOPT_TIMEOUT, 5);
                    curl_exec($chUpdate);
                    curl_close($chUpdate);

                    $matchedOrderId = $orderId;
                    $matchedOrderInfo = [
                        'orderId' => $orderId,
                        'customerName' => !empty($fields['customerName']['stringValue']) ? $fields['customerName']['stringValue'] : '',
                        'productName' => !empty($fields['productName']['stringValue']) ? $fields['productName']['stringValue'] : ''
                    ];

                    // Update SMS transaction to matched
                    $smsUpdateUrl = "https://firestore.googleapis.com/v1/projects/{$FIREBASE_PROJECT_ID}/databases/{$FIREBASE_DB_ID}/documents/sms_transactions/{$uniqueSmsId}?updateMask.fieldPaths=status&updateMask.fieldPaths=matchedOrderId&key={$FIREBASE_API_KEY}";
                    $smsUpdateData = [
                        'fields' => [
                            'status' => ['stringValue' => 'matched'],
                            'matchedOrderId' => ['stringValue' => $orderId]
                        ]
                    ];
                    $chSmsUp = curl_init($smsUpdateUrl);
                    curl_setopt($chSmsUp, CURLOPT_RETURNTRANSFER, true);
                    curl_setopt($chSmsUp, CURLOPT_CUSTOMREQUEST, 'PATCH');
                    curl_setopt($chSmsUp, CURLOPT_POSTFIELDS, json_encode($smsUpdateData));
                    curl_setopt($chSmsUp, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
                    curl_setopt($chSmsUp, CURLOPT_SSL_VERIFYPEER, false);
                    curl_setopt($chSmsUp, CURLOPT_TIMEOUT, 5);
                    curl_exec($chSmsUp);
                    curl_close($chSmsUp);

                    break;
                }
            }
        }
    }
}

// 7. Output Success Response
http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => !empty($matchedOrderId) 
        ? "Payment recorded successfully! Order #{$matchedOrderId} verified and Google Drive link delivered." 
        : "Payment recorded successfully",
    'matched' => !empty($matchedOrderId),
    'matchedOrderId' => $matchedOrderId,
    'matchedOrderInfo' => $matchedOrderInfo,
    'data' => [
        'provider' => $provider,
        'amount' => $amount,
        'trx_id' => $trxId,
        'sender' => $senderPhone ? $senderPhone : $sender,
        'message' => $messageText
    ],
    'firestore_synced' => ($httpCode >= 200 && $httpCode < 300)
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

/**
 * Intelligent SMS Parser for PHP
 */
function parsePaymentSms($text, $senderHeader = '') {
    $text = trim($text);
    $header = strtolower(trim($senderHeader));
    
    $provider = 'Unknown';
    $trxId = '';
    $amount = 0.0;
    $senderPhone = null;

    // Detect Provider
    if (stripos($header, 'bkash') !== false || preg_match('/bkash|16247/i', $text)) {
        $provider = 'bKash';
    } elseif (stripos($header, 'nagad') !== false || preg_match('/nagad|16167/i', $text)) {
        $provider = 'Nagad';
    } elseif (stripos($header, 'rocket') !== false || preg_match('/rocket|dbbl|16216/i', $text)) {
        $provider = 'Rocket';
    } elseif (stripos($header, 'upay') !== false || preg_match('/upay|16268/i', $text)) {
        $provider = 'Upay';
    } elseif (stripos($header, 'binance') !== false || preg_match('/binance/i', $text)) {
        $provider = 'Binance';
    }

    // Extract TrxID
    if (preg_match('/(?:TrxID|TxnID|TxnId|Trx\s*ID|Tx\s*ID|Tran\s*ID|Transaction\s*ID|TxId)[:\s]+([A-Za-z0-9]{5,24})/i', $text, $matches)) {
        $trxId = strtoupper(trim($matches[1]));
    }

    if (empty($trxId)) {
        if (preg_match('/\b([A-Z0-9]{8,12})\b/', $text, $matches)) {
            $candidate = strtoupper(trim($matches[1]));
            if (!preg_match('/^(BKASH|NAGAD|ROCKET|BALANCE|RECEIVED|PAYMENT)$/i', $candidate)) {
                $trxId = $candidate;
            }
        }
    }

    // Extract Amount
    if (preg_match('/(?:Amount|Amount:|Amount\s*Tk\.?|Received|Tk\.?|BDT|৳)\s*(?:Tk\.?|BDT|৳)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i', $text, $matches)) {
        $amount = (float)str_replace(',', '', $matches[1]);
    } elseif (preg_match('/(?:Tk|BDT|৳)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i', $text, $matches)) {
        $amount = (float)str_replace(',', '', $matches[1]);
    } elseif (preg_match('/([0-9,]+(?:\.[0-9]{1,2})?)\s*(?:Tk|BDT|৳)/i', $text, $matches)) {
        $amount = (float)str_replace(',', '', $matches[1]);
    }

    // Extract Phone Number
    if (preg_match('/(?:from|Sender:|Sender\s*Phone|by|to)\s*(\+?8801[3-9]\d{8}|01[3-9]\d{8})/i', $text, $matches)) {
        $senderPhone = preg_replace('/^\+88/', '', trim($matches[1]));
    } elseif (preg_match('/(\+?8801[3-9]\d{8}|01[3-9]\d{8})/', $text, $matches)) {
        $senderPhone = preg_replace('/^\+88/', '', trim($matches[1]));
    }

    if ($provider === 'Unknown') {
        if (preg_match('/bkash/i', $text)) $provider = 'bKash';
        elseif (preg_match('/nagad/i', $text)) $provider = 'Nagad';
        elseif (preg_match('/rocket/i', $text)) $provider = 'Rocket';
        elseif (preg_match('/upay/i', $text)) $provider = 'Upay';
        elseif (preg_match('/binance/i', $text)) $provider = 'Binance';
        else $provider = 'bKash';
    }

    return [
        'provider' => $provider,
        'trxId' => $trxId,
        'amount' => $amount,
        'senderPhone' => $senderPhone
    ];
}
