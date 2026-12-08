import { Product, Order, SiteSettings } from '../types';

declare global {
  interface Window {
    fbq?: any;
    _fbq?: any;
    ttq?: any;
  }
}

let fbInitialized = false;
let currentFbPixelId = '';
let ttInitialized = false;

const getCookie = (name: string): string => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : '';
};

export const getOrCreateFbp = (): string => {
  if (typeof window === 'undefined') return '';
  let fbp = getCookie('_fbp');
  if (!fbp) {
    try {
      fbp = localStorage.getItem('_dg_fbp') || '';
    } catch {
      // ignore
    }
  }
  if (!fbp) {
    fbp = `fb.1.${Date.now()}.${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    try {
      localStorage.setItem('_dg_fbp', fbp);
      document.cookie = `_fbp=${fbp}; path=/; max-age=7776000; SameSite=Lax`;
    } catch {
      // ignore
    }
  }
  return fbp;
};

export const getOrCreateFbc = (): string => {
  if (typeof window === 'undefined') return '';
  let fbc = getCookie('_fbc');
  if (!fbc) {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const fbclid = urlParams.get('fbclid');
      if (fbclid) {
        fbc = `fb.1.${Date.now()}.${fbclid}`;
        localStorage.setItem('_dg_fbc', fbc);
        document.cookie = `_fbc=${fbc}; path=/; max-age=7776000; SameSite=Lax`;
      } else {
        fbc = localStorage.getItem('_dg_fbc') || '';
      }
    } catch {
      // ignore
    }
  }
  return fbc;
};

export const getOrCreateExternalId = (): string => {
  if (typeof window === 'undefined') return '';
  let extId = '';
  try {
    extId = localStorage.getItem('_dg_external_id') || '';
    if (!extId) {
      extId = 'usr_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
      localStorage.setItem('_dg_external_id', extId);
    }
  } catch {
    extId = 'usr_' + Date.now().toString(36);
  }
  return extId;
};

/**
 * Send Meta Conversions API (CAPI) Server-side Event
 */
export const sendMetaCapiEvent = async (
  eventName: string,
  customData: Record<string, any>,
  userData: Record<string, any> = {},
  pixelSettings?: SiteSettings['pixelSettings']
) => {
  if (
    !pixelSettings ||
    !pixelSettings.facebookPixelEnabled ||
    !pixelSettings.facebookPixelId ||
    !pixelSettings.facebookCapiToken
  ) {
    return;
  }

  const pixelId = pixelSettings.facebookPixelId.trim();
  const token = pixelSettings.facebookCapiToken.trim();
  const testCode = pixelSettings.facebookTestEventCode?.trim();

  if (!pixelId || !token) return;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  const fbp = getOrCreateFbp();
  const fbc = getOrCreateFbc();
  const externalId = getOrCreateExternalId();

  const finalUserData: Record<string, any> = {
    client_user_agent: userAgent,
    ...userData,
  };

  if (fbp && !finalUserData.fbp) {
    finalUserData.fbp = fbp;
  }
  if (fbc && !finalUserData.fbc) {
    finalUserData.fbc = fbc;
  }
  if (externalId && !finalUserData.external_id) {
    finalUserData.external_id = [externalId];
  }

  const payload: Record<string, any> = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_source_url: currentUrl,
        action_source: 'website',
        user_data: finalUserData,
        custom_data: customData,
      },
    ],
  };

  if (testCode) {
    payload.test_event_code = testCode;
  }

  try {
    // Route through backend server proxy to prevent browser CORS and tracking blocker issues
    const response = await fetch('/api/meta-capi', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pixelId, token, payload }),
    });

    if (response.ok) {
      const result = await response.json().catch(() => null);
      if (result?.result) {
        console.log(`[Meta CAPI Live] Sent '${eventName}' server event:`, result.result);
      }
    } else {
      const errRes = await response.json().catch(() => null);
      console.warn(`[Meta CAPI] Server event notice for '${eventName}':`, errRes?.error || response.statusText);
    }
  } catch (err) {
    console.warn(`[Meta CAPI] Notice sending '${eventName}':`, err instanceof Error ? err.message : err);
  }
};

/**
 * Initialize Meta (Facebook), Meta Domain Verification, and TikTok Pixel scripts
 */
export const initPixels = (pixelSettings?: SiteSettings['pixelSettings']) => {
  if (!pixelSettings) return;

  // 0. Meta Domain Verification Tag Injector
  if (pixelSettings.facebookDomainVerification?.trim() && typeof document !== 'undefined') {
    const rawCode = pixelSettings.facebookDomainVerification.trim();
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
      let metaTag = document.querySelector('meta[name="facebook-domain-verification"]');
      if (!metaTag) {
        metaTag = document.createElement('meta');
        metaTag.setAttribute('name', 'facebook-domain-verification');
        document.head.appendChild(metaTag);
      }
      metaTag.setAttribute('content', verificationCode);
      console.log(`[Meta SEO] Domain verification meta tag set: ${verificationCode}`);
    }
  }

  // 1. Meta (Facebook) Pixel Setup
  if (pixelSettings.facebookPixelEnabled && pixelSettings.facebookPixelId?.trim()) {
    const fbId = pixelSettings.facebookPixelId.trim();

    if (!window.fbq && !fbInitialized) {
      /* eslint-disable */
      (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
    }

    if (window.fbq) {
      try {
        if (currentFbPixelId !== fbId) {
          window.fbq('init', fbId);
          currentFbPixelId = fbId;
          console.log(`[Pixel Live] Meta Facebook Pixel (${fbId}) initialized.`);
        }
        window.fbq('track', 'PageView');
        fbInitialized = true;

        // Ensure noscript fallback is attached for Meta crawler and browser compatibility
        if (typeof document !== 'undefined') {
          let noscript = document.getElementById('meta-pixel-noscript');
          if (!noscript) {
            noscript = document.createElement('noscript');
            noscript.id = 'meta-pixel-noscript';
            const img = document.createElement('img');
            img.height = 1;
            img.width = 1;
            img.style.display = 'none';
            img.src = `https://www.facebook.com/tr?id=${fbId}&ev=PageView&noscript=1`;
            noscript.appendChild(img);
            document.body.appendChild(noscript);
          }
        }
      } catch (err) {
        console.warn('[Pixel] Facebook Pixel init error:', err);
      }
    }
  }

  // 2. TikTok Pixel Setup
  if (pixelSettings.tiktokPixelEnabled && pixelSettings.tiktokPixelId?.trim()) {
    const ttId = pixelSettings.tiktokPixelId.trim();
    if (!window.ttq && !ttInitialized) {
      /* eslint-disable */
      (function (w: any, d: any, t: any) {
        w[t] = w[t] || [];
        w[t].methods = [
          'page',
          'track',
          'identify',
          'instances',
          'debug',
          'on',
          'off',
          'once',
          'ready',
          'alias',
          'group',
          'enableCookie',
          'disableCookie',
        ];
        w[t].setAndDefer = function (e: any, f: any) {
          e[f] = function () {
            e.push([f].concat(Array.prototype.slice.call(arguments, 0)));
          };
        };
        for (let i = 0; i < w[t].methods.length; i++) {
          w[t].setAndDefer(w[t], w[t].methods[i]);
        }
        w[t].instance = function (e: any) {
          const instance = w[t]._i[e] || [];
          for (let i = 0; i < w[t].methods.length; i++) {
            w[t].setAndDefer(instance, w[t].methods[i]);
          }
          return instance;
        };
        w[t].load = function (e: any, n: any) {
          const i = 'https://analytics.tiktok.com/i18n/pixel/events.js';
          w[t]._i = w[t]._i || {};
          w[t]._i[e] = [];
          w[t]._i[e]._u = i;
          w[t]._t = w[t]._t || {};
          w[t]._t[e] = +new Date();
          w[t]._o = w[t]._o || {};
          w[t]._o[e] = n || {};
          const o = d.createElement('script');
          o.type = 'text/javascript';
          o.async = true;
          o.src = i + '?sdkid=' + e + '&lib=' + t;
          const a = d.getElementsByTagName('script')[0];
          a.parentNode.insertBefore(o, a);
        };
      })(window, document, 'ttq');
      /* eslint-enable */
    }

    if (window.ttq) {
      try {
        window.ttq.load(ttId);
        window.ttq.page();
        ttInitialized = true;
        console.log(`[Pixel Live] TikTok Pixel (${ttId}) initialized.`);
      } catch (err) {
        console.warn('[Pixel] TikTok Pixel init error:', err);
      }
    }
  }
};

/**
 * Track PageView (PageView)
 */
export const trackPageView = (pageName?: string, pixelSettings?: SiteSettings['pixelSettings']) => {
  if (pixelSettings && pixelSettings.facebookPixelEnabled === false) return;

  if (window.fbq) {
    try {
      if (pageName) {
        window.fbq('track', 'PageView', {
          page_title: pageName,
          page_path: typeof window !== 'undefined' ? window.location.pathname : '',
        });
      } else {
        window.fbq('track', 'PageView');
      }
      console.log(`[Pixel Live] Meta 'PageView' fired:`, pageName || 'Store Home');
    } catch (err) {
      console.warn('[Pixel] Meta PageView error:', err);
    }
  }

  if (window.ttq && pixelSettings?.tiktokPixelEnabled) {
    try {
      window.ttq.page();
    } catch (err) {
      // ignore
    }
  }
};

/**
 * Track Product View Content (ViewContent)
 */
export const trackViewContent = (product: Product, pixelSettings?: SiteSettings['pixelSettings']) => {
  if (pixelSettings && pixelSettings.trackViewContent === false) return;

  const eventData = {
    content_name: product.name,
    content_category: product.category,
    content_ids: [String(product.id)],
    content_type: 'product',
    value: Number(product.price) || 0,
    currency: 'BDT',
  };

  if (window.fbq && (pixelSettings ? pixelSettings.facebookPixelEnabled !== false : true)) {
    try {
      window.fbq('track', 'ViewContent', eventData);
      console.log(`[Pixel Live] Meta 'ViewContent' fired:`, eventData);
    } catch (err) {
      console.warn('[Pixel] ViewContent fbq error:', err);
    }
  }

  if (pixelSettings?.facebookCapiToken) {
    sendMetaCapiEvent('ViewContent', eventData, {}, pixelSettings);
  }

  if (window.ttq && pixelSettings?.tiktokPixelEnabled) {
    try {
      window.ttq.track('ViewContent', {
        contents: [
          {
            content_id: String(product.id),
            content_name: product.name,
            quantity: 1,
            price: Number(product.price) || 0,
          },
        ],
        value: Number(product.price) || 0,
        currency: 'BDT',
      });
    } catch (err) {
      // ignore
    }
  }
};

/**
 * Track Add to Cart (AddToCart)
 */
export const trackAddToCart = (
  product: Product,
  pixelSettings?: SiteSettings['pixelSettings'],
  quantity: number = 1
) => {
  if (pixelSettings && pixelSettings.trackAddToCart === false) return;

  const eventData = {
    content_name: product.name,
    content_category: product.category,
    content_ids: [String(product.id)],
    content_type: 'product',
    value: (Number(product.price) || 0) * (quantity || 1),
    currency: 'BDT',
  };

  if (window.fbq && (pixelSettings ? pixelSettings.facebookPixelEnabled !== false : true)) {
    try {
      window.fbq('track', 'AddToCart', eventData);
      console.log(`[Pixel Live] Meta 'AddToCart' fired:`, eventData);
    } catch (err) {
      console.warn('[Pixel] AddToCart fbq error:', err);
    }
  }

  if (pixelSettings?.facebookCapiToken) {
    sendMetaCapiEvent('AddToCart', eventData, {}, pixelSettings);
  }

  if (window.ttq && pixelSettings?.tiktokPixelEnabled) {
    try {
      window.ttq.track('AddToCart', {
        contents: [
          {
            content_id: String(product.id),
            content_name: product.name,
            quantity: quantity || 1,
            price: Number(product.price) || 0,
          },
        ],
        value: (Number(product.price) || 0) * (quantity || 1),
        currency: 'BDT',
      });
    } catch (err) {
      // ignore
    }
  }
};

/**
 * Track Initiate Checkout (InitiateCheckout)
 */
export const trackInitiateCheckout = (
  productOrItems: Product | { product: Product; quantity: number }[],
  pixelSettings?: SiteSettings['pixelSettings']
) => {
  if (pixelSettings && pixelSettings.trackInitiateCheckout === false) return;

  let eventData: Record<string, any>;

  if (Array.isArray(productOrItems)) {
    if (productOrItems.length === 0) return;
    const contentIds = productOrItems.map((item) => String(item.product.id));
    const contentNames = productOrItems.map((item) => item.product.name).join(', ');
    const totalVal = productOrItems.reduce(
      (sum, item) => sum + (Number(item.product.price) || 0) * (item.quantity || 1),
      0
    );
    const totalCount = productOrItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

    eventData = {
      content_name: contentNames,
      content_category: productOrItems[0]?.product?.category || 'General',
      content_ids: contentIds,
      content_type: 'product',
      value: totalVal,
      currency: 'BDT',
      num_items: totalCount,
    };
  } else {
    const product = productOrItems;
    eventData = {
      content_name: product.name,
      content_category: product.category,
      content_ids: [String(product.id)],
      content_type: 'product',
      value: Number(product.price) || 0,
      currency: 'BDT',
      num_items: 1,
    };
  }

  if (window.fbq && (pixelSettings ? pixelSettings.facebookPixelEnabled !== false : true)) {
    try {
      window.fbq('track', 'InitiateCheckout', eventData);
      console.log(`[Pixel Live] Meta 'InitiateCheckout' fired:`, eventData);
    } catch (err) {
      console.warn('[Pixel] InitiateCheckout fbq error:', err);
    }
  }

  if (pixelSettings?.facebookCapiToken) {
    sendMetaCapiEvent('InitiateCheckout', eventData, {}, pixelSettings);
  }

  if (window.ttq && pixelSettings?.tiktokPixelEnabled) {
    try {
      window.ttq.track('InitiateCheckout', {
        value: eventData.value,
        currency: 'BDT',
      });
    } catch (err) {
      // ignore
    }
  }
};

/**
 * Track Order Completion / Purchase (Purchase)
 */
export const trackPurchase = (order: Order, pixelSettings?: SiteSettings['pixelSettings']) => {
  if (pixelSettings && pixelSettings.trackPurchase === false) return;

  const eventData = {
    content_name: order.productName,
    content_category: order.productCategory,
    content_ids: [String(order.productId)],
    content_type: 'product',
    value: Number(order.price) || 0,
    currency: 'BDT',
    num_items: 1,
    order_id: String(order.id),
  };

  if (window.fbq && (pixelSettings ? pixelSettings.facebookPixelEnabled !== false : true)) {
    try {
      window.fbq('track', 'Purchase', eventData);
      console.log(`[Pixel Live] Meta 'Purchase' fired:`, eventData);
    } catch (err) {
      console.warn('[Pixel] Purchase fbq error:', err);
    }
  }

  if (pixelSettings?.facebookCapiToken) {
    const rawPhone = order.whatsapp ? order.whatsapp.replace(/\D/g, '') : '';
    const userData: Record<string, any> = {};
    if (rawPhone) {
      const formattedPhone = rawPhone.startsWith('01') ? `88${rawPhone}` : rawPhone;
      userData.ph = [formattedPhone];
    }
    if (order.name) {
      userData.fn = [order.name.trim().toLowerCase().split(' ')[0]];
    }
    sendMetaCapiEvent('Purchase', eventData, userData, pixelSettings);
  }

  if (window.ttq && pixelSettings?.tiktokPixelEnabled) {
    try {
      window.ttq.track('CompletePayment', {
        contents: [
          {
            content_id: String(order.productId),
            content_name: order.productName,
            quantity: 1,
            price: Number(order.price) || 0,
          },
        ],
        value: Number(order.price) || 0,
        currency: 'BDT',
      });
    } catch (err) {
      // ignore
    }
  }
};
