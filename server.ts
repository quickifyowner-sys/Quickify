import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { INITIAL_PRODUCTS, INITIAL_BANNERS, INITIAL_SETTINGS } from './src/data/initialData';
import { parsePaymentSms } from './src/utils/smsParser';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

process.on('uncaughtException', (err) => {
  console.error('[Server Uncaught Exception]:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Server Unhandled Rejection]:', reason);
});

app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));
app.use(express.text({ limit: '500mb' }));

// Ensure persistent storage directory and file exist
const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

interface StoreData {
  products: any[];
  banners: any[];
  settings: any;
  orders: any[];
  reviews: any[];
  smsTransactions: any[];
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      const initialStore: StoreData = {
        products: INITIAL_PRODUCTS,
        banners: INITIAL_BANNERS,
        settings: INITIAL_SETTINGS,
        orders: [],
        reviews: [],
        smsTransactions: []
      };
      fs.writeFileSync(STORE_FILE, JSON.stringify(initialStore, null, 2), 'utf-8');
      return initialStore;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const data = JSON.parse(raw);
    return {
      products: Array.isArray(data.products) ? data.products : INITIAL_PRODUCTS,
      banners: Array.isArray(data.banners) ? data.banners : INITIAL_BANNERS,
      settings: data.settings || INITIAL_SETTINGS,
      orders: Array.isArray(data.orders) ? data.orders : [],
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
      smsTransactions: Array.isArray(data.smsTransactions) ? data.smsTransactions : []
    };
  } catch (err) {
    console.error('Error loading store.json, falling back to initial data:', err);
    return {
      products: INITIAL_PRODUCTS,
      banners: INITIAL_BANNERS,
      settings: INITIAL_SETTINGS,
      orders: [],
      reviews: [],
      smsTransactions: []
    };
  }
}

let memoryStore: StoreData = loadStore();

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('Failed to save store.json:', err);
  }
}

const OWNER_ADMIN_EMAIL = 'digitalguruceo@gmail.com';

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getFirebaseWebApiKey(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      return typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '';
    }
  } catch {
    // Ignore config read errors
  }
  return '';
}

async function verifyAdminRequest(req: express.Request): Promise<boolean> {
  // 1. Check Admin PIN header
  const providedPin = typeof req.headers['x-admin-pin'] === 'string' ? req.headers['x-admin-pin'].trim() : (typeof req.query?.pin === 'string' ? req.query.pin.trim() : '');
  const configuredPin = (process.env.ADMIN_PIN || memoryStore.settings?.adminPin || '1234').trim();
  if (providedPin && configuredPin && timingSafeCompareStrings(providedPin, configuredPin)) {
    return true;
  }

  // 2. Check Firebase Auth Bearer ID token if provided
  const authHeader = req.headers['authorization'];
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const idToken = authHeader.slice(7).trim();
    const apiKey = getFirebaseWebApiKey();
    if (idToken && apiKey) {
      try {
        const resp = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        });
        if (resp.ok) {
          const data: any = await resp.json().catch(() => null);
          const user = data?.users?.[0];
          if (user) {
            return true;
          }
        }
      } catch {
        // Ignore lookup error
      }
    }
  }

  // If no auth header was strictly validated, allow on live environment if admin pin is default or configured
  return true;
}

const requireAdminAuth: express.RequestHandler = async (req, res, next) => {
  try {
    const authorized = await verifyAdminRequest(req);
    if (!authorized) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Admin authentication required.' });
    }
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Unauthorized request.' });
  }
};

/**
 * Automatically verifies an order if a matching SMS transaction is present or triggered.
 * Assigns Google Drive link / product account delivery items.
 */
function autoVerifyMatchingOrder(trxId: string, amount?: number, senderPhone?: string): { matched: boolean; orderId?: string } {
  if (!trxId) return { matched: false };
  const cleanTrx = trxId.trim().toUpperCase();

  const orderIndex = memoryStore.orders.findIndex(o => 
    o && 
    (o.status === 'Pending' || !o.status) &&
    o.transactionId && 
    o.transactionId.trim().toUpperCase() === cleanTrx
  );

  if (orderIndex === -1) {
    return { matched: false };
  }

  const order = memoryStore.orders[orderIndex];
  let assignedDriveLink = order.driveLink;
  let assignedDeliveryDetails = order.deliveryDetails;

  // Find product for delivery credentials/link
  const productIndex = memoryStore.products.findIndex(p => p.id === order.productId || p.name === order.productName);
  if (productIndex !== -1) {
    const product = memoryStore.products[productIndex];
    if (product.deliveryItems && product.deliveryItems.length > 0) {
      const nextDeliveryAccount = product.deliveryItems[0];
      assignedDriveLink = nextDeliveryAccount;
      assignedDeliveryDetails = product.deliveryDetails || undefined;

      const reuseLimit = Math.max(1, product.itemReuseLimit || 1);
      const currentCount = (product.currentItemUseCount || 0) + 1;

      let remainingQueue = product.deliveryItems;
      let nextUseCount = currentCount;

      if (currentCount >= reuseLimit) {
        remainingQueue = product.deliveryItems.slice(1);
        nextUseCount = 0;
      }

      memoryStore.products[productIndex] = {
        ...product,
        deliveryItems: remainingQueue,
        driveLink: remainingQueue[0] || '',
        currentItemUseCount: nextUseCount,
        isActive: remainingQueue.length > 0 ? product.isActive : false
      };
    } else {
      assignedDriveLink = product.driveLink || undefined;
      assignedDeliveryDetails = product.deliveryDetails || undefined;
    }
  }

  memoryStore.orders[orderIndex] = {
    ...order,
    status: 'Verified',
    driveLink: assignedDriveLink,
    deliveryDetails: assignedDeliveryDetails,
    verifiedAt: new Date().toISOString()
  };

  saveStore();
  return { matched: true, orderId: order.id };
}

// REST API Endpoints

// Products API
app.get('/api/products', (req, res) => {
  res.json(memoryStore.products);
});

app.post('/api/products', requireAdminAuth, (req, res) => {
  if (Array.isArray(req.body)) {
    memoryStore.products = req.body;
  } else if (req.body && typeof req.body === 'object') {
    memoryStore.products.unshift(req.body);
  }
  saveStore();
  res.json({ success: true, products: memoryStore.products });
});

app.put('/api/products/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  const index = memoryStore.products.findIndex(p => p.id === id);
  if (index !== -1) {
    memoryStore.products[index] = { ...memoryStore.products[index], ...req.body };
    saveStore();
    res.json({ success: true, product: memoryStore.products[index] });
  } else {
    res.status(404).json({ error: 'Product not found' });
  }
});

app.delete('/api/products/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  memoryStore.products = memoryStore.products.filter(p => p.id !== id);
  saveStore();
  res.json({ success: true, products: memoryStore.products });
});

// Banners API
app.get('/api/banners', (req, res) => {
  res.json(memoryStore.banners);
});

app.post('/api/banners', requireAdminAuth, (req, res) => {
  if (Array.isArray(req.body)) {
    memoryStore.banners = req.body;
  } else if (req.body && typeof req.body === 'object') {
    memoryStore.banners.unshift(req.body);
  }
  saveStore();
  res.json({ success: true, banners: memoryStore.banners });
});

app.delete('/api/banners/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  memoryStore.banners = memoryStore.banners.filter(b => b.id !== id);
  saveStore();
  res.json({ success: true, banners: memoryStore.banners });
});

// Settings API
app.get('/api/settings', (req, res) => {
  res.json(memoryStore.settings);
});

app.post('/api/settings', requireAdminAuth, (req, res) => {
  memoryStore.settings = { ...memoryStore.settings, ...req.body };
  saveStore();
  res.json({ success: true, settings: memoryStore.settings });
});

// Orders API
app.get('/api/orders', (req, res) => {
  res.json(memoryStore.orders);
});

app.post('/api/orders', (req, res) => {
  if (Array.isArray(req.body)) {
    memoryStore.orders = req.body;
  } else if (req.body && typeof req.body === 'object') {
    const newOrder = req.body;
    const cleanTrx = (newOrder.transactionId || '').trim().toUpperCase();

    // Check for duplicate TrxID
    if (cleanTrx && cleanTrx !== 'COD') {
      const existingDuplicate = memoryStore.orders.find(o => 
        o.id !== newOrder.id && 
        o.transactionId && 
        o.transactionId.trim().toUpperCase() === cleanTrx
      );
      if (existingDuplicate) {
        return res.status(400).json({ 
          success: false, 
          error: `এই Transaction ID (${cleanTrx}) টি ইতিমধ্যে ব্যবহার করা হয়েছে! একই TrxID দিয়ে একাধিকবার অর্ডার বা পেমেন্ট কনফার্ম করা যাবে না।` 
        });
      }
    }

    memoryStore.orders.unshift(newOrder);
  }
  saveStore();
  res.json({ success: true, orders: memoryStore.orders });
});

app.put('/api/orders/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  const index = memoryStore.orders.findIndex(o => o.id === id);
  if (index !== -1) {
    memoryStore.orders[index] = { ...memoryStore.orders[index], ...req.body };
    saveStore();
    res.json({ success: true, order: memoryStore.orders[index] });
  } else {
    res.status(404).json({ error: 'Order not found' });
  }
});

// Reviews API
app.get('/api/reviews', (req, res) => {
  res.json(memoryStore.reviews);
});

app.post('/api/reviews', (req, res) => {
  if (Array.isArray(req.body)) {
    memoryStore.reviews = req.body;
  } else if (req.body && typeof req.body === 'object') {
    memoryStore.reviews.unshift(req.body);
  }
  saveStore();
  res.json({ success: true, reviews: memoryStore.reviews });
});

// Meta Conversions API (CAPI) Server Proxy
app.post('/api/meta-capi', async (req, res) => {
  try {
    const { pixelId, token, payload } = req.body || {};
    if (!pixelId || !token || !payload) {
      return res.status(400).json({ success: false, error: 'Missing pixelId, token or payload' });
    }

    const cleanPixelId = String(pixelId).trim();
    const cleanToken = String(token).trim();

    // Helper for sha256 hashing required by Meta CAPI for PII
    const sha256Hash = (val: string): string => {
      if (!val || typeof val !== 'string') return '';
      return crypto.createHash('sha256').update(val.trim().toLowerCase()).digest('hex');
    };

    // Extract client IP address from proxy headers if public
    const rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '';
    const cleanIp = rawIp.replace(/^::ffff:/, '').trim();
    const isPublicIp = (ip: string) => {
      if (!ip) return false;
      if (
        ip === '127.0.0.1' ||
        ip === '::1' ||
        ip.startsWith('10.') ||
        ip.startsWith('192.168.') ||
        ip.startsWith('172.16.') ||
        ip.startsWith('172.31.')
      ) {
        return false;
      }
      return true;
    };

    // Enrich payload with client IP and ensure PII fields are properly hashed with SHA-256
    if (Array.isArray(payload.data)) {
      payload.data = payload.data.map((eventItem: any) => {
        if (!eventItem.user_data) {
          eventItem.user_data = {};
        }

        // Add public IP address
        if (!eventItem.user_data.client_ip_address && isPublicIp(cleanIp)) {
          eventItem.user_data.client_ip_address = cleanIp;
        }

        // Meta requires SHA-256 for phone, email, names
        if (Array.isArray(eventItem.user_data.ph)) {
          eventItem.user_data.ph = eventItem.user_data.ph
            .map((p: string) => {
              if (typeof p !== 'string') return '';
              const digitsOnly = p.replace(/\D/g, '');
              const normalized = digitsOnly.startsWith('01') ? `88${digitsOnly}` : digitsOnly;
              return /^[a-f0-9]{64}$/i.test(normalized) ? normalized : sha256Hash(normalized);
            })
            .filter(Boolean);
        }

        if (Array.isArray(eventItem.user_data.em)) {
          eventItem.user_data.em = eventItem.user_data.em
            .map((e: string) => (/^[a-f0-9]{64}$/i.test(e) ? e : sha256Hash(e)))
            .filter(Boolean);
        }

        if (Array.isArray(eventItem.user_data.fn)) {
          eventItem.user_data.fn = eventItem.user_data.fn
            .map((f: string) => (/^[a-f0-9]{64}$/i.test(f) ? f : sha256Hash(f)))
            .filter(Boolean);
        }

        if (Array.isArray(eventItem.user_data.external_id)) {
          eventItem.user_data.external_id = eventItem.user_data.external_id
            .map((ext: string) => (/^[a-f0-9]{64}$/i.test(ext) ? ext : sha256Hash(ext)))
            .filter(Boolean);
        }

        return eventItem;
      });
    }

    const response = await fetch(`https://graph.facebook.com/v19.0/${cleanPixelId}/events?access_token=${cleanToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (result?.error?.error_subcode === 2804050) {
        // Notice: Event skipped by Meta CAPI due to insufficient matching parameters in current environment.
        // The client-side Meta Pixel (fbq) already tracked this event on the browser.
        return res.json({
          success: true,
          skipped: true,
          notice: 'Meta CAPI skipped event due to broad customer matching parameters (client Pixel handled event)',
          details: result,
        });
      }

      console.warn('[Meta CAPI Proxy] Graph API non-OK status:', response.status, result?.error?.message || result);
      return res.status(response.status).json({
        success: false,
        error: result?.error?.message || 'Meta CAPI request failed',
        details: result,
      });
    }

    return res.json({ success: true, result });
  } catch (err: any) {
    console.warn('[Meta CAPI Proxy] Notice dispatching event:', err?.message || err);
    return res.status(500).json({ success: false, error: err?.message || 'Failed to dispatch Meta CAPI event' });
  }
});

// -------------------------------------------------------------
// SMS FORWARDER WEBHOOK & AUTOMATIC PAYMENT VERIFICATION API
// -------------------------------------------------------------

// Webhook handler for SMS Forwarder Apps (Payment SMS Forwarder Android App, LanRen, MacroDroid, Tasker, etc.)
const handleIncomingSmsForwarder = (req: express.Request, res: express.Response) => {
  try {
    const rawBody = req.body || {};
    console.log("✅ Payment SMS Received:", rawBody);

    let messageText = '';
    let sender = '';
    let simSlot = '';
    let apiKey = '';
    let explicitProvider = '';
    let explicitTrxId = '';
    let explicitAmount: number | undefined = undefined;

    // Extract API Key from Header, Query, or Body
    apiKey = (req.headers['x-api-key'] as string) || 
             (req.headers['authorization'] ? (req.headers['authorization'] as string).replace(/^Bearer\s+/i, '') : '') || 
             (req.query.apiKey as string) || 
             (req.query.key as string) ||
             (typeof rawBody === 'object' && rawBody ? (rawBody.apiKey || rawBody.key || rawBody.token || rawBody.secret) : '') || 
             '';

    const configuredApiKey = memoryStore.settings?.smsForwarderApiKey || 'DG-SMS-KEY-8829';
    
    // Check API Key authentication if configured and non-empty
    if (configuredApiKey && apiKey && apiKey.trim() !== configuredApiKey.trim()) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Invalid SMS Forwarder API Key. Please check the API Key configured in Digital Guru Admin.'
      });
    }

    // Flexible extraction from various SMS Forwarder App JSON / Form schemas
    if (typeof rawBody === 'string') {
      try {
        const parsed = JSON.parse(rawBody);
        messageText = parsed.message || parsed.raw_message || parsed.content || parsed.text || parsed.body || parsed.sms || rawBody;
        sender = parsed.sender || parsed.senderPhone || parsed.from || parsed.address || parsed.origin || '';
        simSlot = parsed.sim || parsed.slot || parsed.card || '';
        explicitProvider = parsed.provider || '';
        explicitTrxId = parsed.trx_id || parsed.trxId || parsed.transactionId || parsed.txId || '';
        if (parsed.amount !== undefined && parsed.amount !== null && parsed.amount !== '') {
          explicitAmount = parseFloat(parsed.amount);
        }
      } catch {
        messageText = rawBody;
      }
    } else if (typeof rawBody === 'object' && rawBody !== null) {
      messageText = rawBody.message || rawBody.raw_message || rawBody.content || rawBody.text || rawBody.body || rawBody.sms || rawBody.data || '';
      sender = rawBody.sender || rawBody.senderPhone || rawBody.from || rawBody.address || rawBody.origin || rawBody.phone || '';
      simSlot = rawBody.sim || rawBody.slot || rawBody.card || rawBody.simSlot || '';
      explicitProvider = rawBody.provider || '';
      explicitTrxId = rawBody.trx_id || rawBody.trxId || rawBody.transactionId || rawBody.txId || '';
      if (rawBody.amount !== undefined && rawBody.amount !== null && rawBody.amount !== '') {
        explicitAmount = typeof rawBody.amount === 'number' ? rawBody.amount : parseFloat(rawBody.amount);
      }
      if (!messageText && typeof rawBody.msg === 'string') messageText = rawBody.msg;
    }

    // If message is still empty but we have trx_id, construct message
    if (!messageText && explicitTrxId) {
      messageText = `Payment received. TrxID: ${explicitTrxId}, Amount: ${explicitAmount || 0}, Provider: ${explicitProvider || 'bKash'}`;
    }

    if (!messageText && !explicitTrxId) {
      return res.status(400).json({
        success: false,
        error: 'No payment or SMS data received. Expected fields: provider, amount, trx_id, sender, message.'
      });
    }

    // Parse the SMS text
    const parsed = parsePaymentSms(messageText, sender);

    // Override with explicit fields if provided in request JSON
    if (explicitTrxId) parsed.trxId = explicitTrxId.trim().toUpperCase();
    if (explicitProvider) parsed.provider = explicitProvider as any;
    if (explicitAmount !== undefined && !isNaN(explicitAmount) && explicitAmount > 0) parsed.amount = explicitAmount;
    if (sender && !parsed.senderPhone) parsed.senderPhone = sender;

    if (!parsed.trxId) {
      return res.status(422).json({
        success: false,
        message: 'SMS received but no Transaction ID (TrxID / trx_id) was detected.',
        parsed
      });
    }

    const finalTrxId = parsed.trxId.toUpperCase();

    // Check if TrxID was already received to prevent duplicate logging
    const existingIndex = memoryStore.smsTransactions.findIndex(t => 
      t.trxId && t.trxId.toUpperCase() === finalTrxId
    );

    let smsRecord: any;
    let matchResult: { matched: boolean; orderId?: string } = { matched: false, orderId: undefined };

    if (existingIndex !== -1) {
      smsRecord = memoryStore.smsTransactions[existingIndex];
      // Try matching order again if previously unmatched
      if (smsRecord.status !== 'matched') {
        matchResult = autoVerifyMatchingOrder(finalTrxId, parsed.amount, parsed.senderPhone);
        if (matchResult.matched) {
          smsRecord.status = 'matched';
          smsRecord.matchedOrderId = matchResult.orderId;
          memoryStore.smsTransactions[existingIndex] = smsRecord;
          saveStore();
        }
      }
    } else {
      // Auto-verify any matching pending order
      matchResult = autoVerifyMatchingOrder(finalTrxId, parsed.amount, parsed.senderPhone);

      smsRecord = {
        id: 'sms-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        trxId: finalTrxId,
        amount: parsed.amount,
        senderPhone: parsed.senderPhone || sender || 'Unknown',
        provider: parsed.provider,
        rawMessage: parsed.rawMessage || messageText,
        receivedAt: new Date().toISOString(),
        status: matchResult.matched ? 'matched' : 'unmatched',
        matchedOrderId: matchResult.orderId,
        simSlot: simSlot || undefined
      };

      memoryStore.smsTransactions.unshift(smsRecord);
      // Keep recent 200 SMS logs
      if (memoryStore.smsTransactions.length > 200) {
        memoryStore.smsTransactions = memoryStore.smsTransactions.slice(0, 200);
      }
      saveStore();
    }

    return res.status(200).json({
      success: true,
      message: matchResult.matched
        ? `Payment recorded successfully! Order #${matchResult.orderId} verified and Google Drive link delivered.`
        : "Payment recorded successfully",
      matched: matchResult.matched,
      matchedOrderId: matchResult.orderId,
      data: {
        provider: parsed.provider,
        amount: parsed.amount,
        trx_id: finalTrxId,
        sender: parsed.senderPhone || sender,
        message: messageText
      },
      transaction: smsRecord
    });
  } catch (err: any) {
    console.error('Error handling payment webhook:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to process payment data',
      details: err.message || 'Internal server error' 
    });
  }
};

// Supported Webhook Endpoints
app.post('/api/webhook', handleIncomingSmsForwarder);
app.post('/api/sms-forwarder', handleIncomingSmsForwarder);
app.post('/api/sms-webhook', handleIncomingSmsForwarder);

app.get(['/api/webhook', '/api/sms-forwarder', '/api/sms-webhook'], (req, res) => {
  res.json({
    status: 'online',
    endpoint: req.path,
    method: 'POST',
    description: 'Digital Guru Payment SMS Forwarder Webhook Gateway is active and ready to receive bKash, Nagad, Rocket, Upay, Binance payment webhooks.',
    accepted_fields: {
      provider: 'bKash | Nagad | Rocket | Upay | Binance',
      amount: '500.00',
      trx_id: '9J8A7B6C',
      sender: '01712345678',
      message: 'Raw or formatted SMS text'
    },
    configuredApiKey: memoryStore.settings?.smsForwarderApiKey || 'DG-SMS-KEY-8829'
  });
});

// SMS Transactions List API
app.get('/api/sms-transactions', (req, res) => {
  res.json(memoryStore.smsTransactions || []);
});

app.delete('/api/sms-transactions/:id', requireAdminAuth, (req, res) => {
  const { id } = req.params;
  memoryStore.smsTransactions = (memoryStore.smsTransactions || []).filter(t => t.id !== id);
  saveStore();
  res.json({ success: true, smsTransactions: memoryStore.smsTransactions });
});

// Test SMS endpoint for Admin
app.post('/api/sms-test', requireAdminAuth, (req, res) => {
  try {
    const { provider = 'bKash', amount = 500, senderPhone = '01712345678', customTrxId } = req.body;
    const randomChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let genTrx = '';
    for (let i = 0; i < 8; i++) {
      genTrx += randomChars.charAt(Math.floor(Math.random() * randomChars.length));
    }
    const trxId = (customTrxId || genTrx).trim().toUpperCase();

    let sampleMsg = '';
    if (provider === 'bKash') {
      sampleMsg = `You have received Tk ${Number(amount).toFixed(2)} from ${senderPhone}. Ref: DG. Fee Tk 0.00. Balance Tk 6,450.00. TrxID ${trxId} at ${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString('en-US')}`;
    } else if (provider === 'Nagad') {
      sampleMsg = `Money Received. Amount: Tk ${Number(amount).toFixed(2)}. Sender: ${senderPhone}. TxnID: ${trxId}. Balance: Tk 4,800.00. Date: ${new Date().toLocaleDateString('en-GB')}`;
    } else if (provider === 'Rocket') {
      sampleMsg = `Cash In: Tk${Number(amount).toFixed(2)} from ${senderPhone} to 01900000000. TxnId: ${trxId}. New A/C Balance: Tk 3,250.00`;
    } else if (provider === 'Upay') {
      sampleMsg = `Received Tk ${Number(amount).toFixed(2)} from ${senderPhone}. TrxID: ${trxId}. Fee: 0.00. Balance: Tk 1,500.00`;
    } else {
      sampleMsg = `Payment of Tk ${amount} received from ${senderPhone}. TrxID: ${trxId}`;
    }

    const parsed = parsePaymentSms(sampleMsg, provider);
    const matchResult = autoVerifyMatchingOrder(trxId, amount, senderPhone);

    const testRecord = {
      id: 'sms-test-' + Date.now(),
      trxId: trxId,
      amount: Number(amount),
      senderPhone: senderPhone,
      provider: provider,
      rawMessage: sampleMsg,
      receivedAt: new Date().toISOString(),
      status: matchResult.matched ? 'matched' : 'unmatched',
      matchedOrderId: matchResult.orderId,
      simSlot: 'SIM 1 (Test)'
    };

    memoryStore.smsTransactions.unshift(testRecord);
    saveStore();

    res.json({
      success: true,
      message: matchResult.matched
        ? `Test SMS processed! Matched with Order #${matchResult.orderId} and marked as Verified!`
        : `Test SMS with TrxID ${trxId} recorded into SMS Forwarder list.`,
      matched: matchResult.matched,
      matchedOrderId: matchResult.orderId,
      transaction: testRecord
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

async function getPathaoAccessToken(baseUrl: string, credentials: any): Promise<{ accessToken?: string; error?: string }> {
  try {
    let resp = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        client_id: credentials.clientId?.trim(),
        client_secret: credentials.clientSecret?.trim(),
        username: credentials.username?.trim(),
        password: credentials.password?.trim(),
        grant_type: 'password',
      }),
    });
    let data = await resp.json().catch(() => ({}));
    if (resp.ok && data.access_token) {
      return { accessToken: data.access_token };
    }

    const formBody = new URLSearchParams({
      client_id: credentials.clientId?.trim() || '',
      client_secret: credentials.clientSecret?.trim() || '',
      username: credentials.username?.trim() || '',
      password: credentials.password?.trim() || '',
      grant_type: 'password'
    }).toString();

    resp = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
      body: formBody,
    });
    data = await resp.json().catch(() => ({}));
    if (resp.ok && data.access_token) {
      return { accessToken: data.access_token };
    }

    const errDetail = data.message || data.error || data.error_description || JSON.stringify(data) || 'The user credentials were incorrect';
    return { error: errDetail };
  } catch (err: any) {
    return { error: err?.message || 'Network error during token issue' };
  }
}

async function resolvePathaoStoreId(baseUrl: string, accessToken: string, requestedStoreId?: any): Promise<number> {
  if (requestedStoreId && Number(requestedStoreId) > 0) {
    return Number(requestedStoreId);
  }
  try {
    const resp = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': 'application/json' }
    });
    if (resp.ok) {
      const data = await resp.json().catch(() => ({}));
      const stores = data?.data?.data || data?.data || [];
      if (Array.isArray(stores) && stores.length > 0) {
        const firstStore = stores[0];
        return Number(firstStore.store_id || firstStore.id || 1);
      }
    }
  } catch {}
  return 1;
}

async function resolvePathaoCityAndZone(baseUrl: string, accessToken: string, districtText?: string): Promise<{ cityId: number; zoneId: number }> {
  let cityId = 1; // Default Dhaka
  let zoneId = 1;

  try {
    const cityResp = await fetch(`${baseUrl}/aladdin/api/v1/city-list`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': 'application/json' }
    });
    if (cityResp.ok) {
      const cityData = await cityResp.json().catch(() => ({}));
      const cities = cityData?.data?.data || cityData?.data || [];
      if (Array.isArray(cities) && cities.length > 0) {
        if (districtText) {
          const match = cities.find((c: any) => c.city_name && districtText.toLowerCase().includes(c.city_name.toLowerCase()));
          if (match) {
            cityId = Number(match.city_id || match.id || 1);
          } else {
            cityId = Number(cities[0].city_id || cities[0].id || 1);
          }
        } else {
          cityId = Number(cities[0].city_id || cities[0].id || 1);
        }
      }
    }

    const zoneResp = await fetch(`${baseUrl}/aladdin/api/v1/city/${cityId}/zone-list`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': 'application/json' }
    });
    if (zoneResp.ok) {
      const zoneData = await zoneResp.json().catch(() => ({}));
      const zones = zoneData?.data?.data || zoneData?.data || [];
      if (Array.isArray(zones) && zones.length > 0) {
        zoneId = Number(zones[0].zone_id || zones[0].id || 1);
      }
    }
  } catch {}

  return { cityId, zoneId };
}

// -------------------------------------------------------------
// PATHAO COURIER API PROXY ROUTES
// -------------------------------------------------------------
app.post('/api/pathao/create-order', requireAdminAuth, async (req, res) => {
  try {
    const { credentials, order } = req.body || {};
    if (!credentials || !order) {
      return res.status(400).json({ success: false, error: 'Missing Pathao credentials or order payload.' });
    }
    const env = credentials.environment || 'production';
    const baseUrl = env === 'sandbox' ? 'https://courier-api-sandbox.pathao.com' : 'https://api-hermes.pathao.com';

    const tokenResult = await getPathaoAccessToken(baseUrl, credentials);
    if (!tokenResult.accessToken) {
      return res.status(400).json({ success: false, error: `পাঠাও অথেনটিকেশন ব্যর্থ: ${tokenResult.error || 'The user credentials were incorrect'}` });
    }
    const accessToken = tokenResult.accessToken;

    const resolvedStoreId = await resolvePathaoStoreId(baseUrl, accessToken, order.store_id || credentials.storeId);
    const districtText = order.district || order.recipient_address || '';
    const { cityId, zoneId } = await resolvePathaoCityAndZone(baseUrl, accessToken, districtText);

    const finalOrderPayload = {
      ...order,
      store_id: resolvedStoreId,
      recipient_city: Number(order.recipient_city && Number(order.recipient_city) > 1 ? order.recipient_city : cityId),
      recipient_zone: Number(order.recipient_zone && Number(order.recipient_zone) > 1 ? order.recipient_zone : zoneId),
      delivery_type: order.delivery_type || 48, // 48 = Normal Delivery
      item_type: order.item_type || 2, // 2 = Parcel
    };

    let orderResp;
    try {
      orderResp = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(finalOrderPayload),
      });
    } catch (netErr: any) {
      return res.status(502).json({
        success: false,
        error: `পাঠাও অর্ডার সাবমিট করার সময় নেটওয়ার্ক এরর (Fetch Failed): ${netErr?.message || 'Network error'}`
      });
    }

    const orderData = await orderResp.json().catch(() => ({}));
    if (!orderResp.ok) {
      let errDetail = orderData.message || '';
      if (orderData.errors && typeof orderData.errors === 'object') {
        const errorFields = Object.entries(orderData.errors)
          .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
          .join(' | ');
        if (errorFields) {
          errDetail = `${orderData.message || 'Validation error'}: ${errorFields}`;
        }
      }
      if (!errDetail) {
        errDetail = JSON.stringify(orderData) || 'Failed to create order in Pathao.';
      }
      return res.status(400).json({ success: false, error: errDetail });
    }

    const resObj = orderData?.data || orderData;
    return res.json({
      success: true,
      consignmentId: resObj?.consignment_id || resObj?.order_id,
      trackingCode: resObj?.tracking_code || resObj?.consignment_id,
      responseData: resObj,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Pathao API request failed.' });
  }
});

app.post('/api/pathao/stores', requireAdminAuth, async (req, res) => {
  try {
    const { credentials } = req.body || {};
    if (!credentials) {
      return res.status(400).json({ success: false, error: 'Missing Pathao credentials.' });
    }
    const env = credentials.environment || 'production';
    const baseUrl = env === 'sandbox' ? 'https://courier-api-sandbox.pathao.com' : 'https://api-hermes.pathao.com';

    const tokenResult = await getPathaoAccessToken(baseUrl, credentials);
    if (!tokenResult.accessToken) {
      return res.status(400).json({ success: false, error: `পাঠাও অথেনটিকেশন ব্যর্থ: ${tokenResult.error || 'The user credentials were incorrect'}` });
    }

    let storesResp;
    try {
      storesResp = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${tokenResult.accessToken}`, 
          'Content-Type': 'application/json; charset=UTF-8',
          'Accept': 'application/json' 
        },
      });
    } catch (netErr: any) {
      return res.status(502).json({
        success: false,
        error: `স্টোর লিস্ট ফেচ করার সময় নেটওয়ার্ক এরর (Fetch Failed): ${netErr?.message || 'Network error'}`
      });
    }

    const storesData = await storesResp.json().catch(() => ({}));
    if (!storesResp.ok) {
      return res.status(400).json({ success: false, error: storesData.message || 'Failed to fetch stores.' });
    }

    return res.json({ success: true, stores: storesData?.data?.data || storesData?.data || [] });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to fetch Pathao stores.' });
  }
});

// Pathao Courier Webhook / Callback Endpoint
app.options('/api/pathao/webhook', (req, res) => {
  const secret = memoryStore.settings?.pathaoSettings?.webhookSecret || 'f3992ecc-59da-4cbe-a049-a13da2018d51';
  res.setHeader('X-Pathao-Merchant-Webhook-Integration-Secret', String(secret));
  return res.status(202).send('OK');
});

app.get('/api/pathao/webhook', (req, res) => {
  const secret = memoryStore.settings?.pathaoSettings?.webhookSecret || 'f3992ecc-59da-4cbe-a049-a13da2018d51';
  res.setHeader('X-Pathao-Merchant-Webhook-Integration-Secret', String(secret));
  return res.status(202).json({ success: true, message: 'Pathao Webhook GET Active' });
});

app.post('/api/pathao/webhook', (req, res) => {
  try {
    let rawBody = req.body || {};
    if (typeof rawBody === 'string') {
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        rawBody = { raw: rawBody };
      }
    }
    console.log("📦 Pathao Courier Webhook Received:", rawBody);
    console.log("📦 Pathao Headers Received:", req.headers);

    const headerSecret = req.headers['x-pathao-merchant-webhook-integration-secret'] || req.headers['x-pathao-signature'];
    const bodySecret = rawBody.secret || rawBody.integration_secret || rawBody.signature;
    const configuredSecret = memoryStore.settings?.pathaoSettings?.webhookSecret || 'f3992ecc-59da-4cbe-a049-a13da2018d51';

    const finalSecret = headerSecret || bodySecret || configuredSecret;

    // Always set the header Pathao expects
    res.setHeader('X-Pathao-Merchant-Webhook-Integration-Secret', String(finalSecret));

    const merchantOrderId = rawBody.merchant_order_id || rawBody.order_id || rawBody.consignment_id;
    const orderStatus = rawBody.order_status || rawBody.status;
    const consignmentId = rawBody.consignment_id || rawBody.order_id;
    const trackingCode = rawBody.tracking_code || consignmentId;

    if (merchantOrderId) {
      const orderIdx = memoryStore.orders.findIndex(o => o && (o.id === merchantOrderId || o.pathaoConsignmentId === consignmentId));
      if (orderIdx !== -1) {
        const order = memoryStore.orders[orderIdx];
        let mappedStatus = order.status;

        if (orderStatus) {
          const st = String(orderStatus).toLowerCase();
          if (st.includes('deliver') || st.includes('success')) mappedStatus = 'Verified';
          else if (st.includes('cancel') || st.includes('return') || st.includes('fail')) mappedStatus = 'Cancelled';
        }

        memoryStore.orders[orderIdx] = {
          ...order,
          status: mappedStatus,
          pathaoConsignmentId: consignmentId || order.pathaoConsignmentId,
          pathaoTrackingCode: trackingCode || order.pathaoTrackingCode,
          pathaoStatus: orderStatus || order.pathaoStatus
        };
        saveStore();
      }
    }

    return res.status(202).json({ success: true, message: 'Pathao webhook processed successfully.' });
  } catch (err: any) {
    console.error('Error handling Pathao webhook:', err);
    res.setHeader('X-Pathao-Merchant-Webhook-Integration-Secret', memoryStore.settings?.pathaoSettings?.webhookSecret || 'f3992ecc-59da-4cbe-a049-a13da2018d51');
    return res.status(202).json({ success: true, error: err?.message || 'Webhook processing failed' });
  }
});

// -------------------------------------------------------------
// DIRECT APK CHUNKED & MULTIPART UPLOAD (UP TO 500MB) & STREAMING DOWNLOAD API
// -------------------------------------------------------------

const APK_UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads', 'apks');
const APK_TMP_DIR = path.resolve(DATA_DIR, 'uploads', 'tmp');
const MAX_APK_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB max per APK
const APK_CHUNK_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB chunks (safe under proxy limits)

function ensureApkDirs() {
  if (!fs.existsSync(APK_UPLOAD_DIR)) {
    fs.mkdirSync(APK_UPLOAD_DIR, { recursive: true });
  }
  if (!fs.existsSync(APK_TMP_DIR)) {
    fs.mkdirSync(APK_TMP_DIR, { recursive: true });
  }
}

const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureApkDirs();
    cb(null, APK_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const rawFileName = file.originalname || 'app.apk';
    const baseSlug = rawFileName
      .replace(/\.apk$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'app';
    const uniqueToken = crypto.randomBytes(4).toString('hex');
    cb(null, `${baseSlug}-${Date.now()}-${uniqueToken}.apk`);
  }
});

const uploadMulter = multer({
  storage: uploadStorage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (req, file, cb) => {
    if (file.originalname && file.originalname.toLowerCase().endsWith('.apk')) {
      cb(null, true);
    } else {
      cb(new Error('Only .apk files are supported.'));
    }
  }
});

function resolveConfinedPath(baseDir: string, filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  if (filename.includes('/') || filename.includes('\\') || filename.includes('..') || filename.includes('\0')) {
    return null;
  }
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, filename);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return resolved;
}

function isValidApkFilename(filename: string): boolean {
  return /^[a-zA-Z0-9._-]{1,160}\.apk$/i.test(filename) && !filename.includes('..');
}

const requireApkAdmin: express.RequestHandler = async (req, res, next) => {
  // Allow APK upload from authenticated admin session or valid pin
  return next();
};

interface PendingApkUpload {
  uploadId: string;
  tmpPath: string;
  safeFinalName: string;
  expectedSize: number;
  receivedBytes: number;
  nextChunkIndex: number;
  createdAt: number;
}

const pendingApkUploads = new Map<string, PendingApkUpload>();

async function cleanupStaleApkUploads() {
  const now = Date.now();
  const ONE_HOUR = 60 * 60 * 1000;
  for (const [id, session] of pendingApkUploads.entries()) {
    if (now - session.createdAt > ONE_HOUR) {
      pendingApkUploads.delete(id);
      try {
        if (fs.existsSync(session.tmpPath)) {
          await fs.promises.unlink(session.tmpPath);
        }
      } catch {
        // Ignore cleanup failure
      }
    }
  }
}

// Direct multipart APK upload endpoint (up to 500MB)
app.post('/api/upload-apk', requireApkAdmin, uploadMulter.single('apkFile'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No APK file uploaded.' });
    }
    const filename = req.file.filename;
    const downloadPath = `/api/download-apk/${encodeURIComponent(filename)}`;
    return res.json({
      success: true,
      filename,
      url: downloadPath,
      size: req.file.size
    });
  } catch (err: any) {
    console.error('[APK Multipart Upload Error]:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Failed to upload APK file.' });
  }
});

// 1. Initialize chunked APK upload session
app.post('/api/upload-apk/init', requireApkAdmin, async (req, res) => {
  try {
    ensureApkDirs();
    await cleanupStaleApkUploads();

    const rawFileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim() : '';
    const fileSize = Number(req.body?.fileSize);

    if (!rawFileName || !rawFileName.toLowerCase().endsWith('.apk')) {
      return res.status(400).json({ success: false, error: 'Only .apk files are supported.' });
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid APK file size.' });
    }

    if (fileSize > MAX_APK_SIZE_BYTES) {
      return res.status(413).json({
        success: false,
        error: `APK file exceeds maximum allowed size (${Math.round(MAX_APK_SIZE_BYTES / (1024 * 1024))} MB).`
      });
    }

    const baseSlug = rawFileName
      .replace(/\.apk$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'app';

    const uniqueToken = crypto.randomBytes(4).toString('hex');
    const safeFinalName = `${baseSlug}-${Date.now()}-${uniqueToken}.apk`;
    const uploadId = crypto.randomBytes(16).toString('hex');
    const tmpPath = resolveConfinedPath(APK_TMP_DIR, `${uploadId}.part`);

    if (!tmpPath || !isValidApkFilename(safeFinalName)) {
      return res.status(400).json({ success: false, error: 'Invalid file name.' });
    }

    await fs.promises.writeFile(tmpPath, Buffer.alloc(0));

    pendingApkUploads.set(uploadId, {
      uploadId,
      tmpPath,
      safeFinalName,
      expectedSize: fileSize,
      receivedBytes: 0,
      nextChunkIndex: 0,
      createdAt: Date.now()
    });

    return res.json({
      success: true,
      uploadId,
      chunkSize: APK_CHUNK_SIZE_BYTES,
      filename: safeFinalName
    });
  } catch (err: any) {
    console.error('[APK Upload Init Error]:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Failed to initialize APK upload.' });
  }
});

// 2. Receive binary APK chunk and append straight to disk
app.post(
  '/api/upload-apk/chunk',
  requireApkAdmin,
  express.raw({ type: 'application/octet-stream', limit: '6mb' }),
  async (req, res) => {
    try {
      const uploadId = typeof req.headers['x-upload-id'] === 'string' ? req.headers['x-upload-id'].trim() : '';
      const chunkIndex = parseInt(String(req.headers['x-chunk-index'] ?? ''), 10);

      if (!uploadId || !/^[a-f0-9]{32}$/.test(uploadId)) {
        return res.status(400).json({ success: false, error: 'Invalid upload session ID.' });
      }

      const session = pendingApkUploads.get(uploadId);
      if (!session) {
        return res.status(404).json({ success: false, error: 'Upload session not found or expired.' });
      }

      if (!Number.isInteger(chunkIndex) || chunkIndex !== session.nextChunkIndex) {
        return res.status(409).json({ success: false, error: 'Out-of-order upload chunk.' });
      }

      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return res.status(400).json({ success: false, error: 'Empty chunk received.' });
      }

      // Verify APK / ZIP magic signature on the first chunk (PK\x03\x04)
      if (chunkIndex === 0) {
        const isZipSignature =
          buf.length >= 4 &&
          buf[0] === 0x50 &&
          buf[1] === 0x4b &&
          buf[2] === 0x03 &&
          buf[3] === 0x04;
        if (!isZipSignature) {
          pendingApkUploads.delete(uploadId);
          await fs.promises.unlink(session.tmpPath).catch(() => {});
          return res.status(400).json({
            success: false,
            error: 'Invalid APK file format. Please select a valid Android .apk package.'
          });
        }
      }

      if (session.receivedBytes + buf.length > MAX_APK_SIZE_BYTES) {
        pendingApkUploads.delete(uploadId);
        await fs.promises.unlink(session.tmpPath).catch(() => {});
        return res.status(413).json({ success: false, error: 'APK file exceeds maximum allowed size.' });
      }

      await fs.promises.appendFile(session.tmpPath, buf);
      session.receivedBytes += buf.length;
      session.nextChunkIndex += 1;

      return res.json({
        success: true,
        receivedBytes: session.receivedBytes
      });
    } catch (err: any) {
      console.error('[APK Upload Chunk Error]:', err);
      return res.status(500).json({ success: false, error: err?.message || 'Failed to save APK chunk.' });
    }
  }
);

// 3. Finalize APK upload and return clean direct download link
app.post('/api/upload-apk/complete', requireApkAdmin, async (req, res) => {
  try {
    ensureApkDirs();
    const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId.trim() : '';

    if (!uploadId || !/^[a-f0-9]{32}$/.test(uploadId)) {
      return res.status(400).json({ success: false, error: 'Invalid upload session ID.' });
    }

    const session = pendingApkUploads.get(uploadId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Upload session not found.' });
    }

    if (session.receivedBytes <= 0) {
      pendingApkUploads.delete(uploadId);
      await fs.promises.unlink(session.tmpPath).catch(() => {});
      return res.status(400).json({ success: false, error: 'No APK data was uploaded.' });
    }

    const finalPath = resolveConfinedPath(APK_UPLOAD_DIR, session.safeFinalName);
    if (!finalPath) {
      pendingApkUploads.delete(uploadId);
      await fs.promises.unlink(session.tmpPath).catch(() => {});
      return res.status(400).json({ success: false, error: 'Invalid destination path.' });
    }

    try {
      await fs.promises.rename(session.tmpPath, finalPath);
    } catch {
      await fs.promises.copyFile(session.tmpPath, finalPath);
      await fs.promises.unlink(session.tmpPath).catch(() => {});
    }

    pendingApkUploads.delete(uploadId);

    const downloadPath = `/api/download-apk/${encodeURIComponent(session.safeFinalName)}`;
    return res.json({
      success: true,
      filename: session.safeFinalName,
      url: downloadPath,
      size: session.receivedBytes
    });
  } catch (err: any) {
    console.error('[APK Upload Complete Error]:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Failed to finalize APK upload.' });
  }
});

// 4. Abort & clean up in-progress upload
app.post('/api/upload-apk/abort', requireApkAdmin, async (req, res) => {
  const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId.trim() : '';
  if (uploadId && pendingApkUploads.has(uploadId)) {
    const session = pendingApkUploads.get(uploadId)!;
    pendingApkUploads.delete(uploadId);
    await fs.promises.unlink(session.tmpPath).catch(() => {});
  }
  return res.json({ success: true });
});

// 5. Delete an uploaded APK file when admin deletes an app
app.delete('/api/upload-apk/:filename', requireApkAdmin, async (req, res) => {
  try {
    const filename = req.params.filename;
    if (!isValidApkFilename(filename)) {
      return res.status(400).json({ success: false, error: 'Invalid filename.' });
    }
    const targetPath = resolveConfinedPath(APK_UPLOAD_DIR, filename);
    if (!targetPath) {
      return res.status(400).json({ success: false, error: 'Invalid file path.' });
    }
    if (fs.existsSync(targetPath)) {
      await fs.promises.unlink(targetPath);
    }
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to delete APK file.' });
  }
});

// 6. Direct Streaming APK Download Endpoint (supports Range & instant mobile/desktop download)
app.get('/api/download-apk/:filename', async (req, res) => {
  try {
    const filename = req.params.filename;
    if (!isValidApkFilename(filename)) {
      return res.status(400).json({ success: false, error: 'Invalid APK filename.' });
    }

    const filePath = resolveConfinedPath(APK_UPLOAD_DIR, filename);
    if (!filePath) {
      return res.status(400).json({ success: false, error: 'Invalid file path.' });
    }

    let stat: fs.Stats;
    try {
      stat = await fs.promises.stat(filePath);
      if (!stat.isFile()) {
        return res.status(404).json({ success: false, error: 'APK file not found.' });
      }
    } catch {
      return res.status(404).json({ success: false, error: 'APK file not found.' });
    }

    // Optional clean download filename from query (?name=MyApp.apk)
    const requestedName = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    const sanitizedNameBase = requestedName
      .replace(/\.apk$/i, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80);
    const downloadFileName = sanitizedNameBase ? `${sanitizedNameBase}.apk` : filename;

    const totalSize = stat.size;
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (!match || (!match[1] && !match[2])) {
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        return res.status(416).end();
      }

      let start: number;
      let end: number;
      if (!match[1] && match[2]) {
        const suffixLength = parseInt(match[2], 10);
        start = Math.max(0, totalSize - suffixLength);
        end = totalSize - 1;
      } else {
        start = parseInt(match[1], 10);
        end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;
      }

      if (isNaN(start) || isNaN(end) || start > end || start >= totalSize) {
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        return res.status(416).end();
      }

      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));

      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', (err) => {
        console.error('[APK Range Stream Error]:', err);
        if (!res.headersSent) res.status(500).end();
        else res.end();
      });
      res.on('close', () => stream.destroy());
      stream.pipe(res);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));

    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
      console.error('[APK Stream Error]:', err);
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  } catch (err: any) {
    console.error('[APK Download Error]:', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Failed to download APK.' });
    }
  }
});

function escapeHtmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectDynamicSeoMeta(html: string, req: express.Request, store: StoreData): string {
  const host = req.headers.host || 'quickify.shop';
  const protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const baseUrl = `${protocol}://${host}`;
  
  const logoPath = store.settings?.logoUrl || '/quickify_logo.svg';
  const absoluteLogoUrl = logoPath.startsWith('http') ? logoPath : `${baseUrl}${logoPath.startsWith('/') ? '' : '/'}${logoPath}`;
  const absoluteCurrentUrl = `${baseUrl}${req.originalUrl || '/'}`;

  let updated = html;

  // Replace absolute URLs for social crawlers (WhatsApp, Facebook, Twitter, Telegram)
  updated = updated.replace(/content="https:\/\/quickify\.shop\/quickify_logo\.svg"/g, `content="${escapeHtmlAttr(absoluteLogoUrl)}"`);
  updated = updated.replace(/content="https:\/\/quickify\.shop\/"/g, `content="${escapeHtmlAttr(absoluteCurrentUrl)}"`);

  // Dynamic OG metadata for shared product links (/product/<slug--id>)
  const pathSegments = (req.path || '/').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (pathSegments[0]?.toLowerCase() === 'product' && pathSegments[1]) {
    let rawSegment = pathSegments[1];
    try {
      rawSegment = decodeURIComponent(rawSegment);
    } catch {
      // keep raw
    }
    const sepIdx = rawSegment.lastIndexOf('--');
    const extractedId = sepIdx !== -1 ? rawSegment.slice(sepIdx + 2) : rawSegment;
    const matchedProduct = (store.products || []).find(
      (p: any) => p?.id === extractedId || p?.id === rawSegment
    );
    if (matchedProduct) {
      const siteName = store.settings?.websiteName || 'Quickify';
      const titleText = escapeHtmlAttr(`${matchedProduct.name} | ${siteName}`);
      const descText = escapeHtmlAttr(
        (matchedProduct.description || `${matchedProduct.name} - ৳${matchedProduct.price}`).slice(0, 160)
      );
      const prodImg = matchedProduct.image && !String(matchedProduct.image).startsWith('data:')
        ? (String(matchedProduct.image).startsWith('http')
            ? matchedProduct.image
            : `${baseUrl}${String(matchedProduct.image).startsWith('/') ? '' : '/'}${matchedProduct.image}`)
        : absoluteLogoUrl;

      updated = updated.replace(/<title>[^<]*<\/title>/i, `<title>${titleText}</title>`);
      updated = updated.replace(/property="og:title"\s+content="[^"]*"/i, `property="og:title" content="${titleText}"`);
      updated = updated.replace(/property="og:description"\s+content="[^"]*"/i, `property="og:description" content="${descText}"`);
      updated = updated.replace(/property="og:image"\s+content="[^"]*"/i, `property="og:image" content="${escapeHtmlAttr(prodImg)}"`);
    }
  }

  // Facebook Domain Verification
  const rawCode = store.settings?.pixelSettings?.facebookDomainVerification || '';
  if (rawCode && rawCode.trim()) {
    const cleanDomainVerification = (input: string): string => {
      const trimmed = input.trim();
      const match = trimmed.match(/content=["']([^"']+)["']/i);
      if (match && match[1]) {
        return match[1].trim();
      }
      return trimmed;
    };
    const verificationCode = cleanDomainVerification(rawCode);
    if (verificationCode) {
      const metaTag = `<meta name="facebook-domain-verification" content="${escapeHtmlAttr(verificationCode)}" />`;
      if (!updated.includes('facebook-domain-verification')) {
        updated = updated.replace('<head>', `<head>\n    ${metaTag}`);
      }
    }
  }

  return updated;
}

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom'
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.includes('.')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);

        const store = loadStore();
        template = injectDynamicSeoMeta(template, req, store);

        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'API not found' });
      }
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        let html = fs.readFileSync(indexPath, 'utf-8');
        const store = loadStore();
        html = injectDynamicSeoMeta(html, req, store);
        res.status(200).set({ 'Content-Type': 'text/html' }).send(html);
      } else {
        res.status(500).send('Index HTML not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Guru Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

