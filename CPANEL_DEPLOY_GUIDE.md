# 🚀 Digital Guru - cPanel লাইভ ডেপ্লয়মেন্ট গাইড

আপনার ওয়েবসাইটটি **cPanel**-এ লাইভ করার জন্য সম্পূর্ণ তৈরি করা হয়েছে। আপনি দুটি পদ্ধতির যেকোনো একটি দিয়ে cPanel-এ লাইভ করতে পারেন:

---

## 🌟 পদ্ধতি ১: সাধারণ স্ট্যাটিক/শেয়ার্ড হোস্টিং (সবচেয়ে সহজ ও জনপ্রিয়)

আপনার হোস্টিংয়ে Node.js সাপোর্ট না থাকলেও সরাসরি PHP + Apache দিয়ে পুরো ওয়েবসাইট ও SMS ফরওয়ার্ডার স্বয়ংক্রিয়ভাবে কাজ করবে (ডাটাবেজ সরাসরি Firebase Firestore-এর সাথে সিঙ্ক থাকবে)।

### ধাপ ১: প্রজেক্ট এক্সপোর্ট করুন
1. AI Studio-র **Settings** বা **Export** মেনু থেকে সম্পূর্ণ প্রজেক্টটি ZIP আকারে ডাউনলোড করুন।

### ধাপ ২: `dist` ফোল্ডারের ফাইল আপলোড করুন
1. ডাউনলোড করা ফাইলটি আনজিপ করুন এবং `dist` ফোল্ডারের ভেতরে প্রবেশ করুন।
2. `dist` ফোল্ডারের ভেতরের সমস্ত ফাইল ও ফোল্ডার সিলেক্ট করে একটি ZIP তৈরি করুন (যেমন: `digitalguru_dist.zip`)।
3. আপনার **cPanel**-এ লগইন করুন ➔ **File Manager** ➔ **`public_html`** (অথবা আপনার সাবডোমেন/ডোমেন ফোল্ডারে) প্রবেশ করুন।
4. `Upload` বাটনে ক্লিক করে `digitalguru_dist.zip` ফাইলটি আপলোড করুন এবং সেখানে **Extract** (আনজিপ) করুন।

> ⚠️ **গুরুত্বপূর্ণ:** নিশ্চিত করুন যে `public_html`-এর ভেতরে `.htaccess` ফাইলটি দৃশ্যমান রয়েছে। (যদি দেখা না যায়, File Manager-এর উপরের ডানপাশের *Settings* থেকে *Show Hidden Files (dotfiles)* অন করুন)।

---

## ⚡ পদ্ধতি ২: cPanel "Setup Node.js App" (Node.js সার্ভার সহ)

যদি আপনি cPanel-এর Node.js ইঞ্জিন ব্যবহার করতে চান:

1. **cPanel ➔ Setup Node.js App**-এ ক্লিক করুন ➔ **Create Application** সিলেক্ট করুন।
2. **Node.js Version:** 18.x বা 20.x সিলেক্ট করুন।
3. **Application Mode:** `Production`
4. **Application Root:** আপনার ফোল্ডারের নাম দিন (যেমন: `public_html` বা `app`)।
5. **Application Startup File:** `dist/server.cjs`
6. সমস্ত ফাইল আপলোড করার পর **Run NPM Install** অথবা ফাইল ম্যানেজার থেকে ডিপেন্ডেন্সি নিশ্চিত করে **Restart** এ ক্লিক করুন।

---

## 📲 SMS Forwarder Webhook Setup (অটো পেমেন্ট ভেরিফিকেশন)

cPanel-এ লাইভ করার পর আপনার অ্যান্ড্রয়েড SMS Forwarder অ্যাপে (যেমন: SMS Forwarder, LanRen, MacroDroid, Tasker) নিচের তথ্যগুলো দিন:

- **Target URL (Webhook):**
  `https://your-domain.com/api/webhook`
  *(বা `https://your-domain.com/api/sms-forwarder`)*
- **Method:** `POST`
- **Headers:**
  - `Content-Type`: `application/json`
  - `X-Api-Key`: `DG-SMS-KEY-8829` (বা আপনার অ্যাডমিন প্যানেলে দেওয়া কি)
- **JSON Payload Format:**
  ```json
  {
    "message": "[sms_body]",
    "sender": "[sender_number]"
  }
  ```

---

## ✅ সুবিধা ও বিশেষ ফিচার
- **SPA Routing (.htaccess):** পেজ রিলোড বা রিফ্রেশ করলে কোনো 404 Not Found এরর আসবে না।
- **Firebase Firestore Live Database:** সকল প্রোডাক্ট, অর্ডার, সেটিংস ও রিভিউ সরাসরি ক্লাউডে সংরক্ষিত থাকবে।
- **SSL / HTTPS Ready:** ডোমেনের HTTPS প্রোটোকল সাপোর্ট দেওয়া আছে।
