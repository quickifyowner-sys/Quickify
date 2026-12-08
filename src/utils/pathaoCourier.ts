/**
 * Pathao Courier API Utility & Order Automation Service
 * Handles OAuth 2.0 Token generation, store management, and automated order placement.
 */

export interface PathaoCredentials {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  storeId: string;
  environment?: 'sandbox' | 'production';
}

export interface PathaoOrderPayload {
  storeId: string | number;
  merchantOrderId: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: number | string;
  recipientZone: number | string;
  recipientArea?: number | string;
  deliveryType?: number; // 1 = Normal Delivery, 2 = On-Demand
  itemType?: number; // 1 = Document, 2 = Parcel
  specialInstruction?: string;
  itemQuantity: number;
  itemWeight: number; // e.g., 0.5 or 1 kg
  amountToCollect: number; // COD Amount
  itemDescription?: string;
}

export const PATHAO_API_BASE = {
  production: 'https://api-hermes.pathao.com',
  sandbox: 'https://courier-api-sandbox.pathao.com',
};

/**
 * Generates an OAuth 2.0 Access Token from Pathao Courier API
 */
export async function generatePathaoToken(credentials: PathaoCredentials): Promise<string> {
  const env = credentials.environment || 'production';
  const baseUrl = PATHAO_API_BASE[env] || PATHAO_API_BASE.production;

  const response = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      username: credentials.username,
      password: credentials.password,
      grant_type: 'password',
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.access_token) {
    throw new Error(data.message || data.error_description || 'Failed to authenticate with Pathao Courier API. Please check your credentials.');
  }

  return data.access_token;
}

/**
 * Fetches merchant stores list from Pathao
 */
export async function getPathaoStores(accessToken: string, environment: 'sandbox' | 'production' = 'production'): Promise<any[]> {
  const baseUrl = PATHAO_API_BASE[environment] || PATHAO_API_BASE.production;

  const response = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch Pathao stores.');
  }

  return data?.data?.data || data?.data || [];
}

/**
 * Submits an order directly to Pathao Courier API
 */
export async function submitOrderToPathao(
  credentials: PathaoCredentials,
  order: PathaoOrderPayload,
  preGeneratedToken?: string
): Promise<{ success: boolean; consignmentId?: string; trackingCode?: string; responseData?: any }> {
  const env = credentials.environment || 'production';
  const baseUrl = PATHAO_API_BASE[env] || PATHAO_API_BASE.production;

  const accessToken = preGeneratedToken || (await generatePathaoToken(credentials));

  const payload = {
    store_id: Number(order.storeId || credentials.storeId),
    merchant_order_id: String(order.merchantOrderId),
    recipient_name: String(order.recipientName),
    recipient_phone: String(order.recipientPhone),
    recipient_address: String(order.recipientAddress),
    recipient_city: Number(order.recipientCity),
    recipient_zone: Number(order.recipientZone),
    recipient_area: order.recipientArea ? Number(order.recipientArea) : undefined,
    delivery_type: order.deliveryType || 1, // 1 = Normal Delivery
    item_type: order.itemType || 2, // 2 = Parcel
    special_instruction: order.specialInstruction || 'Handle with care',
    item_quantity: Number(order.itemQuantity || 1),
    item_weight: Number(order.itemWeight || 0.5),
    amount_to_collect: Number(order.amountToCollect || 0),
    item_description: order.itemDescription || 'Ecommerce Parcel',
  };

  const response = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data?.message || JSON.stringify(data?.errors || data) || 'Failed to create order in Pathao Courier.';
    throw new Error(errorMsg);
  }

  const orderResult = data?.data || data;
  return {
    success: true,
    consignmentId: orderResult?.consignment_id || orderResult?.order_id,
    trackingCode: orderResult?.tracking_code || orderResult?.consignment_id,
    responseData: orderResult,
  };
}
