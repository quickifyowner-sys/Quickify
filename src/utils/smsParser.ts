export interface ParsedSmsResult {
  success: boolean;
  provider: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'Binance' | 'Unknown';
  trxId: string;
  amount: number;
  senderPhone?: string;
  balance?: number;
  timestamp?: string;
  rawMessage: string;
}

/**
 * Intelligent parser for Bangladeshi Mobile Financial Services SMS messages
 * Supports bKash, Nagad, Rocket, Upay, Binance, and generic formats.
 */
export function parsePaymentSms(rawText: string, senderHeader: string = ''): ParsedSmsResult {
  const text = (rawText || '').trim();
  const header = (senderHeader || '').trim().toLowerCase();

  let provider: ParsedSmsResult['provider'] = 'Unknown';
  let trxId = '';
  let amount = 0;
  let senderPhone: string | undefined = undefined;
  let balance: number | undefined = undefined;
  let timestamp: string | undefined = undefined;

  // 1. Detect Provider
  if (header.includes('bkash') || /bkash|16247/i.test(text)) {
    provider = 'bKash';
  } else if (header.includes('nagad') || /nagad|16167/i.test(text)) {
    provider = 'Nagad';
  } else if (header.includes('rocket') || /rocket|dbbl|16216/i.test(text)) {
    provider = 'Rocket';
  } else if (header.includes('upay') || /upay|16268/i.test(text)) {
    provider = 'Upay';
  } else if (header.includes('binance') || /binance/i.test(text)) {
    provider = 'Binance';
  }

  // 2. Extract Transaction ID (TrxID / TxnID / TxId)
  // bKash pattern: "TrxID 9J8A7B6C" or "TrxID: 9J8A7B6C"
  // Nagad pattern: "TxnID: 7J1K2L3M"
  // Rocket pattern: "TxnId: 1234567890"
  // Upay pattern: "TrxID: UP123456"
  const trxMatch = text.match(/(?:TrxID|TxnID|TxnId|Trx\s*ID|Tx\s*ID|Tran\s*ID|Transaction\s*ID|TxId)[:\s]+([A-Za-z0-9]{5,24})/i);
  if (trxMatch && trxMatch[1]) {
    trxId = trxMatch[1].trim().toUpperCase();
  }

  // Fallback TrxID search if still empty
  if (!trxId) {
    const genericTrx = text.match(/\b([A-Z0-9]{8,12})\b/);
    if (genericTrx && genericTrx[1] && !/^(BKASH|NAGAD|ROCKET|BALANCE|RECEIVED|PAYMENT)$/i.test(genericTrx[1])) {
      trxId = genericTrx[1].trim().toUpperCase();
    }
  }

  // 3. Extract Amount
  // bKash: "You have received Tk 500.00" or "deposit of Tk 1,200.00"
  // Nagad: "Amount: Tk 500.00" or "Amount: Tk. 500"
  // Rocket: "Tk500.00" or "Tk 500.00"
  const amountMatch = 
    text.match(/(?:Amount|Amount:|Amount\s*Tk\.?|Received|Tk\.?|BDT|৳)\s*(?:Tk\.?|BDT|৳)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/(?:Tk|BDT|৳)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/([0-9,]+(?:\.[0-9]{1,2})?)\s*(?:Tk|BDT|৳)/i);

  if (amountMatch && amountMatch[1]) {
    const numStr = amountMatch[1].replace(/,/g, '');
    const parsedNum = parseFloat(numStr);
    if (!isNaN(parsedNum)) {
      amount = parsedNum;
    }
  }

  // 4. Extract Sender Phone Number
  // bKash: "from 01712345678"
  // Nagad: "Sender: 01712345678"
  const phoneMatch = 
    text.match(/(?:from|Sender:|Sender\s*Phone|by|to)\s*(\+?8801[3-9]\d{8}|01[3-9]\d{8})/i) ||
    text.match(/(\+?8801[3-9]\d{8}|01[3-9]\d{8})/);

  if (phoneMatch && phoneMatch[1]) {
    senderPhone = phoneMatch[1].replace(/^\+88/, '').trim();
  }

  // 5. Extract Balance (optional verification check)
  const balanceMatch = text.match(/Balance\s*(?:Tk\.?|BDT|:)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);
  if (balanceMatch && balanceMatch[1]) {
    const bStr = balanceMatch[1].replace(/,/g, '');
    const bNum = parseFloat(bStr);
    if (!isNaN(bNum)) {
      balance = bNum;
    }
  }

  // 6. Extract Date / Time (optional)
  const timeMatch = text.match(/(?:at|Date:?)\s*([0-9]{1,2}[/-][0-9]{1,2}[/-][0-9]{2,4}(?:\s+[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?(?:\s*(?:AM|PM))?)?)/i);
  if (timeMatch && timeMatch[1]) {
    timestamp = timeMatch[1].trim();
  }

  // If provider was unknown, infer from message keywords
  if (provider === 'Unknown') {
    if (/bkash/i.test(text)) provider = 'bKash';
    else if (/nagad/i.test(text)) provider = 'Nagad';
    else if (/rocket/i.test(text)) provider = 'Rocket';
    else if (/upay/i.test(text)) provider = 'Upay';
    else if (/binance|usdt/i.test(text)) provider = 'Binance';
    else provider = 'bKash'; // Default fallback
  }

  const success = Boolean(trxId && trxId.length >= 4);

  return {
    success,
    provider,
    trxId,
    amount,
    senderPhone,
    balance,
    timestamp,
    rawMessage: text
  };
}
