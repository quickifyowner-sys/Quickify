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

export const generateInvoicePDF = async (order: Order, customSettings?: SiteSettings): Promise<void> => {
  const settings = customSettings || getSettings();

  // Convert store logo to base64 to ensure html2canvas embeds it seamlessly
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

  const isGadget = order.orderType === 'ORDER_NOW';
  const createdDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  container.innerHTML = `
    <div style="border: 2px solid #e2e8f0; border-radius: 16px; padding: 32px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
      
      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 24px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          ${logoDataUrl && logoDataUrl.trim() ? `<img src="${logoDataUrl.trim()}" alt="Official Store Logo" style="width: 52px; height: 52px; object-fit: contain; border-radius: 12px; border: 1px solid #cbd5e1; background: #ffffff; padding: 3px;" />` : ''}
          <div>
            <h1 style="font-size: 24px; font-weight: 900; color: #0284c7; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;">
              ${settings.websiteName || 'DIGITAL SHOP'}
            </h1>
            <p style="font-size: 11px; color: #64748b; margin: 2px 0 0 0; font-weight: 600;">Official Sales Invoice & Receipt</p>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="background: #0284c7; color: #ffffff; font-size: 11px; font-weight: 800; padding: 4px 12px; border-radius: 20px; display: inline-block; text-transform: uppercase; margin-bottom: 6px;">
            INVOICE
          </div>
          <div style="font-size: 13px; font-weight: 800; font-family: monospace; color: #0f172a;">${order.id}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Date: ${createdDate}</div>
        </div>
      </div>

      <!-- Customer & Store Info Grid -->
      <div style="display: flex; justify-content: space-between; margin-top: 24px; gap: 20px; font-size: 12px;">
        <div style="flex: 1; background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 8px; letter-spacing: 0.5px;">CUSTOMER DETAILS</div>
          <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${order.name}</div>
          <div style="color: #334155; margin-top: 4px;"><strong>WhatsApp:</strong> ${order.whatsapp}</div>
          ${order.gmail ? `<div style="color: #334155; margin-top: 2px;"><strong>Email:</strong> ${order.gmail}</div>` : ''}
          ${isGadget && order.address ? `<div style="color: #334155; margin-top: 2px;"><strong>Address:</strong> ${order.address}, ${order.thana || ''}, ${order.district || ''}</div>` : ''}
        </div>

        <div style="flex: 1; background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 8px; letter-spacing: 0.5px;">PAYMENT DETAILS</div>
          <div style="color: #334155;"><strong>Payment Gateway:</strong> <span style="text-transform: uppercase; font-weight: 800; color: #0284c7;">${order.paymentMethod}</span></div>
          <div style="color: #334155; margin-top: 4px;"><strong>Sender Mobile:</strong> ${order.senderPhone}</div>
          <div style="color: #334155; margin-top: 4px;"><strong>Transaction ID:</strong> <span style="font-family: monospace; font-weight: 800; color: #0f172a;">${order.transactionId}</span></div>
          <div style="margin-top: 6px;">
            <span style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 6px; ${
              order.status === 'Verified' ? 'background: #dcfce7; color: #166534;' : 'background: #fef3c7; color: #92400e;'
            }">
              STATUS: ${order.status === 'Verified' ? 'VERIFIED (PAID)' : 'PENDING VERIFICATION'}
            </span>
          </div>
        </div>
      </div>

      <!-- Itemized Table -->
      <table style="width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 12px;">
        <thead>
          <tr style="background: #0f172a; color: #ffffff;">
            <th style="padding: 10px 12px; text-align: left; border-radius: 8px 0 0 8px; font-[800]">ITEM / PRODUCT NAME</th>
            <th style="padding: 10px 12px; text-align: center; font-[800]">CATEGORY</th>
            <th style="padding: 10px 12px; text-align: center; font-[800]">TYPE</th>
            <th style="padding: 10px 12px; text-align: right; border-radius: 0 8px 8px 0; font-[800]">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 14px 12px; font-weight: 800; color: #0f172a;">${order.productName}</td>
            <td style="padding: 14px 12px; text-align: center; color: #475569;">${order.productCategory}</td>
            <td style="padding: 14px 12px; text-align: center; color: #475569;">${order.orderType === 'ORDER_NOW' ? 'Physical Gadget' : 'Digital Product'}</td>
            <td style="padding: 14px 12px; text-align: right; font-weight: 900; color: #0284c7;">৳ ${order.price.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>

      <!-- Total Amount Box -->
      <div style="display: flex; justify-content: flex-end; margin-top: 20px;">
        <div style="width: 260px; background: #f1f5f9; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e1;">
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: #475569;">
            <span>Subtotal:</span>
            <span>৳ ${order.price.toLocaleString()}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: #16a34a; margin-top: 4px; font-weight: 700;">
            <span>Delivery / Fee:</span>
            <span>FREE</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 8px; border-top: 1px solid #cbd5e1; padding-top: 8px;">
            <span>Total Amount Paid:</span>
            <span style="color: #0284c7;">৳ ${order.price.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <!-- Stamp & Footer Notes -->
      <div style="margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px dashed #cbd5e1; padding-top: 20px;">
        <div>
          <div style="font-size: 10px; color: #94a3b8; line-height: 1.4;">
            This is a computer generated invoice and receipt.<br/>
            Thank you for shopping with ${settings.websiteName || 'Quickify'}!<br/>
            For support, contact WhatsApp: ${settings.socialLinks?.whatsapp || '01875772983'}
          </div>
        </div>

        <div style="text-align: center;">
          <div style="border: 2px border-style: dotted; border-color: #16a34a; color: #16a34a; font-size: 10px; font-weight: 900; padding: 6px 14px; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px;">
            ✓ VERIFIED INVOICE
          </div>
          <div style="font-size: 9px; color: #64748b; margin-top: 4px;">Authorized Seal</div>
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(container);

  // Wait for all images inside container to finish loading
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
    pdf.save(`${cleanName}_Invoice.pdf`);
  } catch (error) {
    console.error('Failed to generate PDF:', error);
  } finally {
    document.body.removeChild(container);
  }
};
