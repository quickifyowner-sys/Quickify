import { Order, SiteSettings } from '../types';
import { getSettings } from '../services/storage';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to convert an image URL or SVG path into a base64 Data URL for html2canvas
const getBase64ImageFromUrl = async (imageUrl: string): Promise<string> => {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('data:image')) {
    return imageUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 200;
        canvas.height = img.naturalHeight || img.height || 200;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
          return;
        }
      } catch (err) {
        console.warn('Canvas conversion failed, fallback to url:', err);
      }
      resolve(imageUrl);
    };
    img.onerror = () => {
      resolve(imageUrl);
    };
    img.src = imageUrl;
  });
};

export const generateDeliveryPDF = async (order: Order, customSettings?: SiteSettings): Promise<void> => {
  const settings = customSettings || getSettings();

  // Convert store logo to base64
  const logoDataUrl = await getBase64ImageFromUrl(settings.logoUrl || '/quickify_logo.svg');

  // Create an off-screen container styled nicely for print/pdf rasterization
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '-9999px';
  container.style.width = '790px'; // Standard A4 width pixel ratio at 96 DPI
  container.style.backgroundColor = '#ffffff';
  container.style.fontFamily = 'Helvetica, Arial, sans-serif';
  container.style.color = '#0f172a';
  container.style.padding = '40px';

  const createdDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const deliveryText = order.deliveryDetails ? order.deliveryDetails.trim() : 'কোন অতিরিক্ত টেক্সট ডিটেইলস দেওয়া হয়নি।';

  container.innerHTML = `
    <div style="border: 1px solid #cbd5e1; border-radius: 20px; padding: 36px; background: #ffffff; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); position: relative; overflow: hidden;">
      
      <!-- Top Decorative Accent Bar -->
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 6px; background: linear-gradient(90deg, #0284c7 0%, #0d9488 50%, #16a34a 100%);"></div>

      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 24px; margin-top: 4px;">
        <div style="display: flex; align-items: center; gap: 16px;">
          ${logoDataUrl && logoDataUrl.trim() ? `<img src="${logoDataUrl.trim()}" alt="Store Logo" style="width: 58px; height: 58px; object-fit: contain; border-radius: 14px; border: 1.5px solid #e2e8f0; background: #ffffff; padding: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);" />` : ''}
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h1 style="font-size: 22px; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.3px;">
                ${settings.websiteName || 'DIGITAL SHOP'}
              </h1>
              <span style="background: #e0f2fe; color: #0369a1; font-size: 9px; font-weight: 900; padding: 2px 8px; border-radius: 12px; text-transform: uppercase; border: 1px solid #bae6fd;">
                VERIFIED STORE
              </span>
            </div>
            <p style="font-size: 11px; color: #0d9488; margin: 3px 0 0 0; font-weight: 800; letter-spacing: 0.2px; text-transform: uppercase;">
              OFFICIAL DIGITAL DELIVERY CERTIFICATE & ACCESS SHEET
            </p>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); color: #ffffff; font-size: 10px; font-weight: 900; padding: 5px 14px; border-radius: 20px; display: inline-block; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 2px 4px rgba(22, 163, 74, 0.2); margin-bottom: 6px;">
            ✓ OFFICIAL DELIVERY
          </div>
          <div style="font-size: 13px; font-weight: 900; font-family: 'Courier New', Courier, monospace; color: #0f172a; letter-spacing: 0.5px;">ORDER #${order.id}</div>
          <div style="font-size: 10px; color: #64748b; margin-top: 2px; font-weight: 600;">Issue Date: ${createdDate}</div>
        </div>
      </div>

      <!-- Customer & Order Summary Cards Grid -->
      <div style="display: flex; justify-content: space-between; margin-top: 24px; gap: 16px;">
        <!-- Customer Info Box -->
        <div style="flex: 1; background: #f8fafc; padding: 16px; border-radius: 14px; border: 1px solid #e2e8f0;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
            <span style="font-size: 10px; font-weight: 900; text-transform: uppercase; color: #475569; letter-spacing: 0.8px;">
              👤 CUSTOMER DETAILS
            </span>
            <span style="font-size: 9px; background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-weight: 700;">
              VERIFIED BUYER
            </span>
          </div>
          <div style="font-size: 14px; font-weight: 900; color: #0f172a;">${order.name}</div>
          <div style="color: #334155; font-size: 11px; margin-top: 6px; line-height: 1.5;">
            <strong>WhatsApp / Phone:</strong> <span style="font-family: monospace;">${order.whatsapp}</span>
          </div>
          ${order.gmail ? `
          <div style="color: #334155; font-size: 11px; margin-top: 2px; line-height: 1.5;">
            <strong>Email:</strong> <span style="font-family: monospace;">${order.gmail}</span>
          </div>` : ''}
        </div>

        <!-- Product Details Box -->
        <div style="flex: 1; background: #f0f9ff; padding: 16px; border-radius: 14px; border: 1px solid #bae6fd;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
            <span style="font-size: 10px; font-weight: 900; text-transform: uppercase; color: #0369a1; letter-spacing: 0.8px;">
              📦 PRODUCT INFORMATION
            </span>
            <span style="font-size: 9px; background: #e0f2fe; color: #0284c7; padding: 2px 6px; border-radius: 4px; font-weight: 800;">
              ${order.productCategory}
            </span>
          </div>
          <div style="font-size: 14px; font-weight: 900; color: #0369a1;">${order.productName}</div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 11px; color: #0c4a6e;">
            <span><strong>Amount Paid:</strong> ৳ ${order.price.toLocaleString()}</span>
            ${order.paymentMethod ? `<span style="background: #ffffff; padding: 2px 8px; border-radius: 6px; font-weight: 800; border: 1px solid #93c5fd; font-size: 10px;">${order.paymentMethod}</span>` : ''}
          </div>
        </div>
      </div>

      <!-- Main Delivery Details & Instructions Box (Premium Dark Terminal Look) -->
      <div style="margin-top: 24px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
          <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 8px;">
            <span style="background: #10b981; color: #ffffff; padding: 3px 8px; border-radius: 6px; font-size: 10px; font-weight: 900;">
              🔑 CONFIDENTIAL
            </span>
            DELIVERY DETAILS & ACCESS INSTRUCTIONS
          </div>
          <span style="font-size: 10px; color: #64748b; font-weight: 700;">
            Keep this sheet safe & secure
          </span>
        </div>
        
        <div style="background: #090d16; color: #f1f5f9; padding: 22px; border-radius: 16px; border: 2px solid #10b981; font-family: 'Courier New', Courier, monospace; font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; word-break: break-word; box-shadow: inset 0 2px 8px rgba(0,0,0,0.5), 0 4px 12px rgba(16, 185, 129, 0.08);">
${deliveryText}
        </div>
      </div>

      ${order.driveLink ? `
      <!-- Google Drive Access Link Box -->
      <div style="margin-top: 20px; background: #eff6ff; border: 1.5px solid #60a5fa; padding: 16px 20px; border-radius: 14px; display: flex; align-items: center; justify-content: space-between; gap: 16px;">
        <div style="flex: 1;">
          <div style="font-size: 11px; font-weight: 900; color: #1e40af; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;">
            📁 GOOGLE DRIVE ACCESS / DOWNLOAD LINK:
          </div>
          <div style="font-family: 'Courier New', Courier, monospace; font-size: 11.5px; color: #1e3a8a; word-break: break-all; font-weight: 700;">
            ${order.driveLink}
          </div>
        </div>
      </div>
      ` : ''}

      <!-- Security Guarantee & Authenticity Badge -->
      <div style="margin-top: 24px; background: #f8fafc; border: 1px border-solid #e2e8f0; border-radius: 12px; padding: 12px 18px; display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 14px;">
            ✓
          </div>
          <div>
            <div style="font-size: 11px; font-weight: 900; color: #0f172a;">AUTHENTIC DIGITAL PRODUCT GUARANTEE</div>
            <div style="font-size: 10px; color: #64748b;">Issued by ${settings.websiteName || 'Digital Shop'} Official Order Fulfillment System</div>
          </div>
        </div>
        <div style="font-size: 10px; font-weight: 800; color: #0284c7; background: #f0f9ff; padding: 4px 10px; border-radius: 6px; border: 1px solid #bae6fd;">
          256-BIT ENCRYPTED DELIVERY
        </div>
      </div>

      <!-- Footer & Support Notice -->
      <div style="margin-top: 28px; display: flex; justify-content: space-between; align-items: flex-end; border-top: 1.5px dashed #cbd5e1; padding-top: 20px;">
        <div>
          <div style="font-size: 10.5px; color: #475569; line-height: 1.6;">
            <strong>Need assistance with your delivery?</strong><br/>
            Contact Customer Support WhatsApp: <strong style="color: #0f172a;">${settings.socialLinks?.whatsapp || '01875772983'}</strong><br/>
            Thank you for purchasing from <strong style="color: #0284c7;">${settings.websiteName || 'Quickify'}</strong>!
          </div>
        </div>

        <div style="text-align: right;">
          <div style="font-size: 9px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">
            SYSTEM GENERATED DOCUMENT
          </div>
          <div style="font-size: 10px; font-weight: 800; color: #0f172a; margin-top: 2px;">
            ${settings.websiteName || 'Digital Shop'} © ${new Date().getFullYear()}
          </div>
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(container);

  // Wait for images inside container to finish loading
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve(true);
          } else {
            img.onload = () => resolve(true);
            img.onerror = () => resolve(true);
          }
        })
    )
  );

  try {
    const canvas = await html2canvas(container, {
      scale: 2, // High resolution
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const imgWidth = 210; // A4 width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    const cleanName = order.name ? order.name.trim().replace(/[\/\\?%*:|"<>]/g, '').replace(/\s+/g, '_') : 'Customer';
    pdf.save(`${cleanName}_Delivery_Details.pdf`);
  } catch (error) {
    console.error('Failed to generate Delivery PDF:', error);
  } finally {
    document.body.removeChild(container);
  }
};
