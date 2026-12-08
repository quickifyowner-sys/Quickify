import React, { useState, useEffect, useRef } from 'react';
import { Product, PaymentMethod, SiteSettings, Order } from '../types';
import { PaymentLogo } from './PaymentLogos';
import { X, Copy, Check, Video, ShieldCheck, Zap, AlertCircle, Volume2, VolumeX, ShoppingBag, Tag, Ticket, TrendingUp, QrCode } from 'lucide-react';
import { createOrder, updateProduct, validateCoupon, getCoupons, getOrders, getResellerProfileByUser, STORAGE_CHANGE_EVENT } from '../services/storage';

const BANGLADESH_DISTRICTS: Record<string, string[]> = {
  "ঢাকা": [
    "সাভার", "ধামরাই", "কেরানীগঞ্জ", "নবাবগঞ্জ", "দোহার",
    "উত্তরা পূর্ব", "উত্তরা পশ্চিম", "উত্তরখান", "দক্ষিণখান", "তুরাগ", "বিমানবন্দর", "খিলক্ষেত", "ভাটারা", "বাড্ডা", "রামপুরা", "হাতিরঝিল", "তেজগাঁও", "তেজগাঁও শিল্পাঞ্চল", "শেরেবাংলা নগর", "মোহাম্মদপুর", "আদাবর", "ধানমন্ডি", "হাজারীবাগ", "নিউমার্কেট", "কলাবাগান", "শাহবাগ", "রমনা", "পল্টন", "মতিঝিল", "শাহজাহানপুর", "সবুজবাগ", "খিলগাঁও", "মুগদা", "যাত্রাবাড়ী", "ডেমরা", "শ্যামপুর", "কদমতলী", "গেন্ডারিয়া", "সূত্রাপুর", "ওয়ারী", "বংশাল", "কোতোয়ালি", "চকবাজার", "লালবাগ", "কামরাঙ্গীরচর", "মিরপুর মডেল", "পল্লবী", "রূপনগর", "ভাসানটেক", "কাফরুল", "ক্যান্টনমেন্ট", "বনানী", "গুলশান", "দারুস সালাম", "শাহ আলী"
  ],
  "গাজীপুর": [
    "গাজীপুর সদর", "কালিয়াকৈর", "কালীগঞ্জ", "কাপাসিয়া", "শ্রীপুর", "বাসন", "কোনাবাড়ী", "কাশিমপুর", "গাছা", "পূবাইল", "টঙ্গী পূর্ব", "টঙ্গী পশ্চিম"
  ],
  "নারায়ণগঞ্জ": [
    "নারায়ণগঞ্জ সদর", "আড়াইহাজার", "বন্দর", "রূপগঞ্জ", "সোনারগাঁও", "ফতুল্লা", "সিদ্ধিরগঞ্জ"
  ],
  "নরসিংদী": [
    "নরসিংদী সদর", "পলাশ", "শিবপুর", "মনোহরদী", "বেলাবো", "রায়পুরা", "মাধবদী"
  ],
  "মুন্সীগঞ্জ": [
    "মুন্সীগঞ্জ সদর", "টঙ্গীবাড়ী", "শ্রীনগর", "লৌহজং", "গজারিয়া", "সিরাজদিখান", "পদ্মা সেতু উত্তর"
  ],
  "মানিকগঞ্জ": [
    "মানিকগঞ্জ সদর", "সিংগাইর", "শিবালয়", "সাটুরিয়া", "হরিরামপুর", "ঘিওর", "দৌলতপুর"
  ],
  "টাঙ্গাইল": [
    "টাঙ্গাইল সদর", "কালিহাতী", "ঘাটাইল", "বাসাইল", "গোপালপুর", "মির্জাপুর", "ভূঞাপুর", "নাগরপুর", "মধুপুর", "সখিপুর", "দেলদুয়ার", "ধনবাড়ী"
  ],
  "কিশোরগঞ্জ": [
    "কিশোরগঞ্জ সদর", "অষ্টগ্রাম", "ইটনা", "করিমগঞ্জ", "কটিয়াদী", "কুলিয়ারচর", "তাড়াইল", "নিকলী", "পাকুন্দিয়া", "বাজিতপুর", "ভৈরব", "মিঠামইন", "হোসেনপুর"
  ],
  "ফরিদপুর": [
    "ফরিদপুর সদর", "আলফাডাঙ্গা", "বোয়ালমারী", "সদরপুর", "নগরকান্দা", "ভাঙ্গা", "চরভদ্রাসন", "মধুখালী", "সালথা"
  ],
  "গোপালগঞ্জ": [
    "গোপালগঞ্জ সদর", "কাশিয়ানী", "কোটালীপাড়া", "টুঙ্গিপাড়া", "মুকসুদপুর"
  ],
  "মাদারীপুর": [
    "মাদারীপুর সদর", "কালকিনি", "শিবচর", "রাজৈর", "ডাসার"
  ],
  "রাজবাড়ী": [
    "রাজবাড়ী সদর", "গোয়ালন্দ", "পাংশা", "বালিয়াকান্দি", "কালুখালী"
  ],
  "শরীয়তপুর": [
    "শরীয়তপুর সদর", "ডামুড্যা", "নড়িয়া", "ভেদরগঞ্জ", "জাজিরা", "গোসাইরহাট", "সখিপুর", "পদ্মা সেতু দক্ষিণ"
  ],
  "চট্টগ্রাম": [
    "আনোয়ারা", "কর্ণফুলী", "চন্দনাইশ", "পটিয়া", "ফটিকছড়ি", "বাঁশখালী", "বোয়ালখালী", "মীরসরাই", "রাউজান", "রাঙ্গুনিয়া", "লোহাগাড়া", "সন্দ্বীপ", "সাতকানিয়া", "সীতাকুণ্ড", "হাটহাজারী", "জোরারগঞ্জ", "ভুজপুর",
    "কোতোয়ালি", "পাঁচলাইশ", "চান্দগাঁও", "বায়েজিদ বোস্তামী", "খুলশী", "চকবাজার", "বাকলিয়া", "সদরঘাট", "ডবলমুরিং", "হালিশহর", "পাহাড়তলী", "আকবরশাহ", "বন্দর", "ইপিজেড", "পতেঙ্গা"
  ],
  "কক্সবাজার": [
    "কক্সবাজার সদর", "উখিয়া", "কুতুবদিয়া", "চকরিয়া", "টেকনাফ", "পেকুয়া", "মহেশখালী", "রামু", "ঈদগাঁও"
  ],
  "কুমিল্লা": [
    "আদর্শ সদর", "সদর দক্ষিণ", "বরুড়া", "ব্রাহ্মণপাড়া", "বুড়িচং", "চান্দিনা", "চৌদ্দগ্রাম", "দাউদকান্দি", "দেবিদ্বার", "হোমনা", "লাকসাম", "লালমাই", "মনোহরগঞ্জ", "মেঘনা", "মুরাদনগর", "নাঙ্গলকোট", "তিতাস", "বাঙ্গরা বাজার"
  ],
  "ব্রাহ্মণবাড়িয়া": [
    "ব্রাহ্মণবাড়িয়া সদর", "আশুগঞ্জ", "কসবা", "নবীনগর", "নাসিরনগর", "বাঞ্ছারামপুর", "সরাইল", "বিজয়নগর", "আখাউড়া"
  ],
  "চাঁদপুর": [
    "চাঁদপুর সদর", "কচুয়া", "ফরিদগঞ্জ", "মতলব উত্তর", "মতলব দক্ষিণ", "শাহরাস্তি", "হাজীগঞ্জ", "হাইমচর"
  ],
  "নোয়াখালী": [
    "নোয়াখালী সদর (সুধারাম)", "কবিরহাট", "কোম্পানীগঞ্জ", "চাটখিল", "বেগমগঞ্জ", "সোনাইমুড়ী", "সেনবাগ", "সুবর্ণচর", "হাতিয়া", "ভাসানচর"
  ],
  "ফেনী": [
    "ফেনী সদর", "ছাগলনাইয়া", "দাগনভূঞা", "পরশুরাম", "ফুলগাজী", "সোনাগাজী"
  ],
  "লক্ষ্মীপুর": [
    "লক্ষ্মীপুর সদর", "কমলনগর", "রায়পুর", "রামগঞ্জ", "রামগতি", "চন্দ্রগঞ্জ"
  ],
  "রাঙ্গামাটি": [
    "রাঙ্গামাটি সদর", "কাউখালী", "কাপ্তাই", "জুরাছড়ি", "নানিয়ারচর", "বরকল", "বাঘাইছড়ি", "বিলাইছড়ি", "রাজস্থলী", "লংগদু", "সাজেক", "চন্দ্রঘোনা"
  ],
  "খাগড়াছড়ি": [
    "খাগড়াছড়ি সদর", "দীঘিনালা", "পানছড়ি", "মহালছড়ি", "মাটিরাঙ্গা", "মানিকছড়ি", "রামগড়", "লক্ষ্মীছড়ি", "গুইমারা"
  ],
  "বান্দরবান": [
    "বান্দরবান সদর", "আলীকদম", "থানচি", "নাইক্ষ্যংছড়ি", "রুমা", "রোয়াংছড়ি", "লামা"
  ],
  "রাজশাহী": [
    "পবা", "দুর্গাপুর", "মোহনপুর", "চারঘাট", "পুঠিয়া", "বাঘা", "গোদাগাড়ী", "তানোর", "বাগমারা",
    "বোয়ালিয়া", "রাজপাড়া", "মতিহার", "শাহমখদুম", "চন্দ্রিমা", "কাশিয়াডাঙ্গা", "কাটাখালী", "বেলপুকুর", "বিমানবন্দর", "কর্ণহার", "দামকুড়া"
  ],
  "বগুড়া": [
    "বগুড়া সদর", "আদমদীঘি", "কাহালু", "গাবতলী", "দুপচাঁচিয়া", "ধুনট", "নন্দীগ্রাম", "শাজাহানপুর", "শেরপুর", "শিবগঞ্জ", "সারিয়াকান্দি", "সোনাতলা"
  ],
  "পাবনা": [
    "পাবনা সদর", "আটঘরিয়া", "ঈশ্বরদী", "চাটমোহর", "ফরিদপুর", "বেড়া", "ভাঙ্গুড়া", "সাঁথিয়া", "সুজানগর", "আমিনপুর", "আতাইকুলা"
  ],
  "সিরাজগঞ্জ": [
    "সিরাজগঞ্জ সদর", "উল্লাপাড়া", "কাজীপুর", "কামারখন্দ", "চৌহালী", "তাড়াশ", "বেলকুচি", "রায়গঞ্জ", "শাহজাদপুর", "সলঙ্গা", "এনায়েতপুর", "বঙ্গবন্ধু সেতু পশ্চিম"
  ],
  "নাটোর": [
    "নাটোর সদর", "গুরুদাসপুর", "নলডাঙ্গা", "বড়াইগ্রাম", "বাগাতিপাড়া", "লালপুর", "সিংড়া"
  ],
  "নওগাঁ": [
    "নওগাঁ সদর", "আত্রাই", "ধামইরহাট", "নিয়ামতপুর", "পত্নীতলা", "পোরশা", "বদলগাছী", "মহাদেবপুর", "মান্দা", "রাণীনগর", "সাপাহার"
  ],
  "চাঁপাইনবাবগঞ্জ": [
    "চাঁপাইনবাবগঞ্জ সদর", "গোমস্তাপুর", "নাচোল", "ভোলাহাট", "শিবগঞ্জ"
  ],
  "জয়পুরহাট": [
    "জয়পুরহাট সদর", "আক্কেলপুর", "কালাই", "ক্ষেতলাল", "পাঁচবিবি"
  ],
  "খুলনা": [
    "কয়রা", "ডুমুরিয়া", "তেরখাদা", "দাকোপ", "দিঘলিয়া", "পাইকগাছা", "ফুলতলা", "বটিয়াঘাটা", "রূপসা",
    "খুলনা সদর", "সোনাডাঙ্গা", "খালিশপুর", "দৌলতপুর", "খানজাহান আলী", "লবণচরা", "হরিণটানা", "আড়ংঘাটা"
  ],
  "যশোর": [
    "যশোর সদর", "অভয়নগর", "কেশবপুর", "চৌগাছা", "ঝিকরগাছা", "বাঘারপাড়া", "মণিরামপুর", "শার্শা", "বেনাপোল পোর্ট"
  ],
  "সাতক্ষীরা": [
    "সাতক্ষীরা সদর", "আশাশুনি", "কলারোয়া", "কালীগঞ্জ", "তালা", "দেবহাটা", "শ্যামনগর", "পাটকেলঘাটা"
  ],
  "বাগেরহাট": [
    "বাগেরহাট সদর", "কচুয়া", "চিতলমারী", "ফকিরহাট", "মোংলা", "মোড়েলগঞ্জ", "মোল্লাহাট", "রামপাল", "শরণখোলা"
  ],
  "কুষ্টিয়া": [
    "কুষ্টিয়া সদর", "কুমারখালী", "খোকসা", "দৌলতপুর", "ভেড়ামারা", "মিরপুর", "ইসলামী বিশ্ববিদ্যালয়"
  ],
  "ঝিনাইদহ": [
    "ঝিনাইদহ সদর", "কালীগঞ্জ", "কোটচাঁদপুর", "মহেশপুর", "শৈলকুপা", "হরিণাকুণ্ডু"
  ],
  "মাগুরা": [
    "মাগুরা সদর", "মোহাম্মদপুর", "শালিখা", "শ্রীপুর"
  ],
  "নড়াইল": [
    "নড়াইল সদর", "কালিয়া", "লোহাগড়া", "নড়াগাতি"
  ],
  "চুয়াডাঙ্গা": [
    "চুয়াডাঙ্গা সদর", "আলমডাঙ্গা", "জীবননগর", "দামুড়হুদা", "দর্শনা"
  ],
  "মেহেরপুর": [
    "মেহেরপুর সদর", "গাংনী", "মুজিবনগর"
  ],
  "বরিশাল": [
    "বরিশাল সদর", "আগৈলঝাড়া", "উজিরপুর", "গৌরনদী", "বাকেরগঞ্জ", "বাবুগঞ্জ", "বানারীপাড়া", "মুলাদী", "মেহেন্দিগঞ্জ", "হিজলা", "কাজিরহাট",
    "কোতোয়ালি মডেল", "কাউনিয়া", "বিমানবন্দর", "বন্দর"
  ],
  "পটুয়াখালী": [
    "পটুয়াখালী সদর", "কলাপাড়া", "গলাচিপা", "দশমিনা", "দুমকি", "বাউফল", "মির্জাগঞ্জ", "রাঙ্গাবালী", "মহিপুর"
  ],
  "ভোলা": [
    "ভোলা সদর", "চরফ্যাশন", "তজুমদ্দিন", "দৌলতখান", "বোরহানউদ্দিন", "মনপুরা", "লালমোহন", "শশীভূষণ", "দক্ষিণ আইচা", "দুলারহাট"
  ],
  "পিরোজপুর": [
    "পিরোজপুর সদর", "ইন্দুরকানী", "কাউখালী", "নাজিরপুর", "নেছারাবাদ (স্বরূপকাঠি)", "ভান্ডারিয়া", "মঠবাড়িয়া"
  ],
  "বরগুনা": [
    "বরগুনা সদর", "আমতলী", "তালতলী", "পাথরঘাটা", "বামনা", "বেতাগী"
  ],
  "ঝালকাঠি": [
    "ঝালকাঠি সদর", "কাঁঠালিয়া", "নলছিটি", "রাজাপুর"
  ],
  "সিলেট": [
    "সিলেট সদর", "ওসমানীনগর", "কানাইঘাট", "কোম্পানীগঞ্জ", "গোয়াইনঘাট", "গোলাপগঞ্জ", "জকিগঞ্জ", "জৈন্তাপুর", "দক্ষিণ সুরমা", "ফেঞ্চুগঞ্জ", "বালাগঞ্জ", "বিয়ানীবাজার", "বিশ্বনাথ",
    "কোতোয়ালি", "জালালাবাদ", "বিমানবন্দর", "শাহপরান", "মোগলাবাজার"
  ],
  "সুনামগঞ্জ": [
    "সুনামগঞ্জ সদর", "ছাতক", "জগন্নাথপুর", "জামালগঞ্জ", "তাহিরপুর", "দিরাই", "দোয়ারাবাজার", "ধর্মপাশা", "বিশ্বম্ভরপুর", "শাল্লা", "শান্তিগঞ্জ", "মধ্যনগর"
  ],
  "মৌলভীবাজার": [
    "মৌলভীবাজার সদর", "কমলগঞ্জ", "কুলাউড়া", "জুড়ী", "বড়লেখা", "রাজনগর", "শ্রীমঙ্গল"
  ],
  "হবিগঞ্জ": [
    "হবিগঞ্জ সদর", "আজমিরীগঞ্জ", "চুনারুঘাট", "নবীগঞ্জ", "বানিয়াচং", "বাহুবল", "মাধবপুর", "লাখাই", "শায়েস্তাগঞ্জ"
  ],
  "রংপুর": [
    "রংপুর সদর", "কাউনিয়া", "গংগাচড়া", "তারাগঞ্জ", "পীরগাছা", "পীরগঞ্জ", "বদরগঞ্জ", "মিঠাপুকুর",
    "কোতোয়ালি", "তাজহাট", "মাহিগঞ্জ", "হারাগাছ", "পরশুরাম", "হাজীরহাট"
  ],
  "দিনাজপুর": [
    "দিনাজপুর সদর", "বিরামপুর", "বীরগঞ্জ", "বোচাগঞ্জ", "ফুলবাড়ী", "চিরিরবন্দর", "ঘোড়াঘাট", "হাকিমপুর", "কাহারোল", "খানসামা", "নবাবগঞ্জ", "পার্বতীপুর", "বিরল"
  ],
  "কুড়িগ্রাম": [
    "কুড়িগ্রাম সদর", "উলিপুর", "চিলমারী", "চর রাজিবপুর", "নাগেশ্বরী", "ফুলবাড়ী", "ভুরুঙ্গামারী", "রাজারহাট", "রৌমারী", "কচাকাটা", "ঢুষমারা"
  ],
  "গাইবান্ধা": [
    "গাইবান্ধা সদর", "গোবিন্দগঞ্জ", "পলাশবাড়ী", "ফুলছড়ি", "সাঘাটা", "সাদুল্লাপুর", "সুন্দরগঞ্জ"
  ],
  "নীলফামারী": [
    "নীলফামারী সদর", "কিশোরগঞ্জ", "জলঢাকা", "ডিমলা", "ডোমার", "সৈয়দপুর"
  ],
  "লালমনিরহাট": [
    "লালমনিরহাট সদর", "আদিতমারী", "কালীগঞ্জ", "পাটগ্রাম", "হাতীবান্ধা"
  ],
  "ঠাকুরগাঁও": [
    "ঠাকুরগাঁও সদর", "পীরগঞ্জ", "বালিয়াডাঙ্গী", "রাণীশংকৈল", "হরিপুর", "ভুল্লী", "রুহিয়া"
  ],
  "পঞ্চগড়": [
    "পঞ্চগড় সদর", "আটোয়ারী", "তেঁতুলিয়া", "দেবীগঞ্জ", "বোদা"
  ],
  "ময়মনসিংহ": [
    "ময়মনসিংহ সদর", "ঈশ্বরগঞ্জ", "গফরগাঁও", "গৌরীপুর", "তারাকান্দা", "ত্রিশাল", "ধোবাউড়া", "নান্দাইল", "ফুলপুর", "ফুলবাড়ীয়া", "ভালুকা", "মুক্তাগাছা", "হালুয়াঘাট", "পাগলা"
  ],
  "জামালপুর": [
    "জামালপুর সদর", "ইসলামপুর", "দেওয়ানগঞ্জ", "বকশীগঞ্জ", "মাদারগঞ্জ", "মেলান্দহ", "সরিষাবাড়ী"
  ],
  "নেত্রকোনা": [
    "নেত্রকোনা সদর", "আটপাড়া", "কলমাকান্দা", "কেন্দুয়া", "খালিয়াজুরী", "দুর্গাপুর", "পূর্বধলা", "বারহাট্টা", "মদন", "মোহনগঞ্জ"
  ],
  "শেরপুর": [
    "শেরপুর সদর", "ঝিনাইগাতী", "নকলা", "নালিতাবাড়ী", "শ্রীবরদী"
  ]
};

interface CheckoutModalProps {
  product: Product | null;
  settings: SiteSettings;
  currentUserEmail?: string | null;
  currentUserId?: string | null;
  nameLabel?: string;
  namePlaceholder?: string;
  initialName?: string;
  initialWhatsApp?: string;
  initialSenderPhone?: string;
  initialTransactionId?: string;
  initialGmail?: string;
  hideGmailField?: boolean;
  onClose: () => void;
  onBack?: () => void;
  onOrderComplete: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  product,
  settings,
  currentUserEmail,
  currentUserId,
  nameLabel,
  namePlaceholder,
  initialName,
  initialWhatsApp,
  initialSenderPhone,
  initialTransactionId,
  initialGmail,
  hideGmailField = false,
  onClose,
  onBack,
  onOrderComplete,
}) => {
  if (!product) return null;

  const isGadget = product.category === 'Gadget';
  const isSoftware = product.category === 'Software';
  const isCourse = product.category === 'Course';
  const isResource = product.category === 'Resource';
  const orderType = isGadget ? 'ORDER_NOW' : 'BUY_NOW';

  const isUserLoggedIn = Boolean(currentUserEmail && currentUserEmail.trim());
  const shouldHideGmail = hideGmailField || isUserLoggedIn;

  // Built-in & Extra Custom Payment Methods
  const builtinMethods: PaymentMethod[] = ['bkash', 'nagad', 'rocket', 'upay', 'binance', 'bank'];
  const activeBuiltin = builtinMethods.filter((method) => {
    const acc = settings.paymentMethods?.[method];
    return acc && acc.active !== false && typeof acc.number === 'string' && acc.number.trim().length > 0;
  });

  const customList = (settings.customPaymentMethods || []).filter(
    (cm) => cm.active !== false && typeof cm.number === 'string' && cm.number.trim().length > 0
  );

  const mappedBuiltin = activeBuiltin.map((method) => {
    const acc = settings.paymentMethods[method];
    let name = method === 'bkash' ? 'bKash' : method === 'nagad' ? 'Nagad' : method === 'rocket' ? 'Rocket' : method === 'upay' ? 'Upay' : method === 'binance' ? 'Binance Pay' : (acc?.bankName || 'Bank Transfer');
    return {
      id: method,
      name: name,
      number: acc?.number || '',
      logo: acc?.logo || '',
      banglaQrUrl: acc?.banglaQrUrl || '',
      instructions: acc?.instructions || '',
      bankName: acc?.bankName || (method === 'bank' ? 'Islami Bank Bangladesh PLC' : undefined),
      accountName: acc?.accountName || (method === 'bank' ? 'Quickify' : undefined),
      branchName: acc?.branchName || (method === 'bank' ? 'Dhanmondi Branch' : undefined),
      routingNumber: acc?.routingNumber || (method === 'bank' ? '125271234' : undefined),
      isBank: method === 'bank' || (acc?.bankName !== undefined && acc?.bankName !== ''),
    };
  });

  const displayMethods: any[] = [];
  mappedBuiltin.forEach((m) => {
    displayMethods.push(m);
  });

  customList.forEach((cm) => {
    displayMethods.push({
      id: cm.id,
      name: cm.name || cm.id,
      number: cm.number,
      logo: cm.logo || '',
      banglaQrUrl: cm.banglaQrUrl || '',
      instructions: cm.instructions || '',
      bankName: cm.bankName,
      accountName: cm.accountName,
      branchName: cm.branchName,
      routingNumber: cm.routingNumber,
      isBank: (cm.name || '').toLowerCase().includes('bank') || (cm.name || '').includes('ব্যাংক') || cm.id.includes('bank') || !!cm.bankName,
    });
  });

  // Always push Bangla QR to the very end if configured
  if (settings.banglaQrUrl?.trim() && !displayMethods.some(x => x.id === 'bangla_qr')) {
    displayMethods.push({
      id: 'bangla_qr',
      name: 'Bangla QR',
      number: settings.paymentMethods?.bkash?.number || '01875772983',
      logo: settings.banglaQrButtonLogoUrl || settings.banglaQrUrl || '',
      banglaQrUrl: settings.banglaQrUrl || '',
      instructions: 'Bangla QR স্ক্যান করে পেমেন্ট করুন',
      isBank: false,
    });
  }

  const finalDisplayMethods = displayMethods.length > 0
    ? displayMethods
    : [
        { id: 'bkash', name: 'bKash', number: '01875772983', logo: '', instructions: '', isBank: false },
        { id: 'nagad', name: 'Nagad', number: '01875772983', logo: '', instructions: '', isBank: false },
        { id: 'rocket', name: 'Rocket', number: '01875772983', logo: '', instructions: '', isBank: false },
        { id: 'upay', name: 'Upay', number: '01875772983', logo: '', instructions: '', isBank: false },
        { id: 'binance', name: 'Binance Pay', number: '123456789 (Binance Pay ID)', logo: '', instructions: '', isBank: false },
        { id: 'bank', name: 'Bank Transfer', number: '20501234567890', logo: '', instructions: 'NPSB / BEFTN / CellFin বা অ্যাপ থেকে পাঠান', bankName: 'Islami Bank Bangladesh PLC', accountName: 'Quickify', branchName: 'Dhanmondi Branch', routingNumber: '125271234', isBank: true },
        ...(settings.banglaQrUrl?.trim() ? [{
          id: 'bangla_qr',
          name: 'Bangla QR',
          number: '01875772983',
          logo: settings.banglaQrButtonLogoUrl || settings.banglaQrUrl || '',
          banglaQrUrl: settings.banglaQrUrl || '',
          instructions: 'Bangla QR স্ক্যান করে পেমেন্ট করুন',
          isBank: false,
        }] : []),
      ];

  // Form State
  const [selectedMethodId, setSelectedMethodId] = useState<string>(() => finalDisplayMethods[0]?.id || 'bkash');

  useEffect(() => {
    if (finalDisplayMethods.length > 0 && !finalDisplayMethods.some((m) => m.id === selectedMethodId)) {
      setSelectedMethodId(finalDisplayMethods[0].id);
    }
  }, [settings.paymentMethods, settings.customPaymentMethods]);

  const selectedMethodObj = finalDisplayMethods.find((m) => m.id === selectedMethodId) || finalDisplayMethods[0];
  const isBinance = selectedMethodId === 'binance' || (selectedMethodObj?.name || '').toLowerCase().includes('binance');
  const isBanglaQr = selectedMethodId === 'bangla_qr';
  const [name, setName] = useState(initialName || '');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState(initialWhatsApp || '');
  const [gmail, setGmail] = useState(initialGmail || currentUserEmail || '');
  const [address, setAddress] = useState('');
  const [thana, setThana] = useState('');
  const [district, setDistrict] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [senderPhone, setSenderPhone] = useState(initialSenderPhone || '');
  const [transactionId, setTransactionId] = useState(initialTransactionId || '');
  
  // Coupon State
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [hasActiveCoupons, setHasActiveCoupons] = useState<boolean>(() => {
    const coupons = getCoupons();
    return coupons.some(c => c.isActive);
  });

  useEffect(() => {
    const checkActiveCoupons = () => {
      const coupons = getCoupons();
      setHasActiveCoupons(coupons.some(c => c.isActive));
    };
    checkActiveCoupons();

    window.addEventListener(STORAGE_CHANGE_EVENT, checkActiveCoupons);
    window.addEventListener('storage', checkActiveCoupons);
    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, checkActiveCoupons);
      window.removeEventListener('storage', checkActiveCoupons);
    };
  }, []);

  const [numberCopied, setNumberCopied] = useState(false);
  const [usdAmountCopied, setUsdAmountCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInlineTutorial, setShowInlineTutorial] = useState(false);
  const [showBanglaQrModal, setShowBanglaQrModal] = useState(false);

  const handleApplyCoupon = () => {
    setCouponError('');
    setCouponSuccess('');
    if (!couponInput.trim()) {
      setCouponError('অনুগ্রহ করে একটি কুপন কোড লিখুন');
      return;
    }
    const result = validateCoupon(couponInput, product.price);
    if (result.valid) {
      setAppliedCoupon({
        code: result.coupon?.code || couponInput.trim().toUpperCase(),
        discountAmount: result.discountAmount
      });
      setCouponSuccess(result.message);
    } else {
      setCouponError(result.message);
      setAppliedCoupon(null);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
    setCouponSuccess('');
  };

  // Check if current user is an approved reseller and product has resellPrice
  const resellerProfile = getResellerProfileByUser(currentUserEmail, currentUserId);
  const isResellerApproved = resellerProfile?.status === 'Approved';
  const isResellerWholesalePriceApplied = isResellerApproved && typeof product.resellPrice === 'number' && product.resellPrice > 0;
  const baseProductPrice = isResellerWholesalePriceApplied ? product.resellPrice! : product.price;

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPrice = Math.max(0, baseProductPrice - discountAmount);

  // Binance Dollar Rate Calculations (Rate = Base Dollar Rate + 10 BDT)
  const baseDollarRate = settings.baseDollarRate || 120;
  const binanceDollarRate = settings.binanceDollarRate || (baseDollarRate + 10);
  const usdFinalPrice = (finalPrice / binanceDollarRate).toFixed(2);
  const usdOriginalPrice = (baseProductPrice / binanceDollarRate).toFixed(2);
  const usdDiscountAmount = (discountAmount / binanceDollarRate).toFixed(2);

  // Active Tutorial Video Link based on payment method
  const currentTutorialVideoUrl = isBinance
    ? (settings.binancePaymentTutorialVideoUrl || settings.paymentTutorialVideoUrl)
    : settings.paymentTutorialVideoUrl;

  // Automatic Audio Music Playback
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (settings.enableCheckoutAudio !== false && settings.checkoutAudioUrl) {
      const audio = new Audio(settings.checkoutAudioUrl);
      audioRef.current = audio;
      audio.loop = false;
      audio.play().catch((err) => {
        console.warn('Checkout audio play failed or autoplay restricted by browser:', err);
      });
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [settings.enableCheckoutAudio, settings.checkoutAudioUrl]);

  const toggleAudioMute = () => {
    if (audioRef.current) {
      if (isAudioMuted) {
        audioRef.current.muted = false;
        audioRef.current.play().catch(() => {});
        setIsAudioMuted(false);
      } else {
        audioRef.current.muted = true;
        setIsAudioMuted(true);
      }
    }
  };

  const getEmbedVideoUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }
    if (url.includes('youtube.com/embed/')) {
      return url.includes('?') ? `${url}&autoplay=1` : `${url}?autoplay=1`;
    }
    return url;
  };

  const paymentAccount = {
    number: selectedMethodObj?.number || '',
    logo: selectedMethodObj?.logo || '',
    banglaQrUrl: settings.banglaQrUrl || '',
  };

  const handleCopyNumber = () => {
    if (paymentAccount?.number) {
      navigator.clipboard.writeText(paymentAccount.number);
      setNumberCopied(true);
      setTimeout(() => setNumberCopied(false), 2000);
    }
  };

  const handleCopyUsdAmount = () => {
    if (usdFinalPrice) {
      navigator.clipboard.writeText(usdFinalPrice);
      setUsdAmountCopied(true);
      setTimeout(() => setUsdAmountCopied(false), 2000);
    }
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation
    if (!name.trim()) {
      setErrorMessage(nameLabel ? `Please enter ${nameLabel}.` : 'Please enter your full name.');
      return;
    }

    const isBinance = selectedMethodId === 'binance' || selectedMethodObj.name.toLowerCase().includes('binance');

    if (!isGadget) {
      if (!shouldHideGmail && (!gmail.trim() || !gmail.includes('@'))) {
        setErrorMessage('Please enter a valid Gmail address.');
        return;
      }
      if (!senderPhone.trim()) {
        setErrorMessage(isBinance ? 'Please enter your Payment Number / Account.' : 'Please enter your payment number used for transaction.');
        return;
      }
      if (!transactionId.trim()) {
        setErrorMessage(isBinance ? 'Please enter Your Pay ID / Binance UID.' : 'Please enter the Transaction ID.');
        return;
      }

      // Check if this Transaction ID has already been used in another order
      const cleanTrx = transactionId.trim().toUpperCase();
      const existingOrders = getOrders();
      const isDuplicateTrx = cleanTrx && cleanTrx !== 'COD' && existingOrders.some(
        o => o.transactionId && o.transactionId.trim().toUpperCase() === cleanTrx
      );

      if (isDuplicateTrx) {
        setErrorMessage('⚠️ এই Transaction ID টি ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহার করা হয়েছে! একই Transaction ID দিয়ে একাধিকবার পেমেন্ট বা অর্ডার কনফার্ম করা যাবে না। অনুগ্রহ করে নতুন পেমেন্ট করে সঠিক Transaction ID প্রদান করুন।');
        return;
      }
    } else {
      if (!phone.trim()) {
        setErrorMessage('অনুগ্রহ করে আপনার মোবাইল নাম্বার প্রদান করুন।');
        return;
      }
      const cleanPhone = phone.trim();
      const phoneRegex = /^01[0-9]{9}$/;
      if (!phoneRegex.test(cleanPhone)) {
        setErrorMessage('অনুগ্রহ করে "01" দিয়ে শুরু হওয়া সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর প্রদান করুন (যেমন: 01875772983)।');
        return;
      }
      if (!address.trim()) {
        setErrorMessage('অনুগ্রহ করে বিস্তারিত ডেলিভারি ঠিকানা প্রদান করুন (বাসা নম্বর, রোড, গ্রাম বা এলাকা)।');
        return;
      }
      if (!district.trim()) {
        setErrorMessage('অনুগ্রহ করে আপনার জেলা সিলেক্ট করুন।');
        return;
      }
      if (!thana.trim()) {
        setErrorMessage('অনুগ্রহ করে আপনার উপজেলা / থানা সিলেক্ট করুন।');
        return;
      }
    }

    setIsSubmitting(true);

    // Simulate order placement processing
    setTimeout(async () => {
      try {
        const newOrder = await createOrder({
          orderType,
          productName: product.name,
          productId: product.id,
          productCategory: product.category,
          productImage: product.image,
          price: finalPrice,
          originalPrice: product.price,
          couponCode: appliedCoupon?.code,
          discountAmount: discountAmount > 0 ? discountAmount : undefined,
          driveLink: undefined, // Delivery items assigned when Admin confirms order
          deliveryDetails: undefined,
          name,
          whatsapp: isGadget ? phone : (initialWhatsApp || whatsapp || senderPhone),
          gmail: isGadget ? undefined : (shouldHideGmail ? (currentUserEmail || undefined) : gmail),
          address: isGadget ? `${address} (উপজেলা/থানা: ${thana}, জেলা: ${district})${orderNote ? ` [ডেলিভারি নির্দেশনা: ${orderNote}]` : ''}` : undefined,
          thana: isGadget ? thana : undefined,
          district: isGadget ? district : undefined,
          paymentMethod: isGadget ? 'Cash on Delivery' : selectedMethodObj.name,
          senderPhone: isGadget ? phone : senderPhone,
          transactionId: isGadget ? 'COD' : transactionId,
          merchantId: product.merchantId,
          merchantName: product.merchantName,
        });

        setIsSubmitting(false);
        onOrderComplete(newOrder);
      } catch (err: any) {
        console.error('Failed to submit order:', err);
        setIsSubmitting(false);
        setErrorMessage(err?.message || 'Failed to process order. Please try again.');
      }
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-gradient-to-b from-slate-50/90 via-white to-white rounded-3xl max-w-xl w-full overflow-hidden shadow-[0_24px_64px_-16px_rgba(15,23,42,0.22)] relative border border-slate-200/90">
        
        {/* Light Premium Header */}
        <div className="bg-gradient-to-r from-white via-slate-50/80 to-sky-50/60 border-b border-slate-200/80 text-slate-900 px-2 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img
              src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
              alt="Official Logo"
              className="profile-logo-round w-9 h-9 sm:w-11 sm:h-11 rounded-full object-cover bg-white border border-slate-200/90 shadow-xs shrink-0"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/quickify_logo.svg';
              }}
            />
            <div className="min-w-0 flex items-center gap-1.5 truncate">
              <h3 className="font-bold text-xs sm:text-base text-slate-900 tracking-tight leading-snug truncate">
                {isGadget ? 'Your Delivery Details' : `${settings.websiteName || 'Quickify'} Payment Gateway`}
              </h3>
              <svg
                viewBox="0 0 24 24"
                aria-label="Verified"
                className="w-4 h-4 text-[#1877F2] shrink-0"
                fill="currentColor"
              >
                <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z" />
              </svg>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-2.5 h-8 sm:px-3 sm:h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 text-xs font-semibold flex items-center transition-all cursor-pointer shadow-2xs"
                title="Back"
              >
                <span>Back</span>
              </button>
            )}

            {settings.enableCheckoutAudio !== false && settings.checkoutAudioUrl && (
              <button
                type="button"
                onClick={toggleAudioMute}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/90 shadow-2xs flex items-center justify-center transition-colors cursor-pointer"
                title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isAudioMuted ? (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 border border-slate-200/90 shadow-2xs flex items-center justify-center transition-colors focus:outline-hidden cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitOrder} className="p-4 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto bg-gradient-to-b from-slate-50/40 to-white">
          
          {/* Quickify Payment Gateway (ONLY for digital products) */}
          {!isGadget ? (
            <>


              {/* Select Payment Method — Square Rounded Buttons (Logo Only, Compact on Mobile) */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="block text-xs font-semibold text-slate-600 tracking-wide">
                    Select Payment Method
                  </label>
                  {currentTutorialVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setShowInlineTutorial(!showInlineTutorial)}
                      className={`text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer border shrink-0 whitespace-nowrap shadow-2xs ${
                        showInlineTutorial
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>{showInlineTutorial ? 'Close Video' : 'Payment Tutorial Video'}</span>
                    </button>
                  )}
                </div>
                <div className={`flex flex-wrap gap-2 sm:grid sm:gap-3 ${
                  finalDisplayMethods.length === 1 ? 'sm:grid-cols-1 sm:max-w-[116px]' :
                  finalDisplayMethods.length === 2 ? 'sm:grid-cols-2 sm:max-w-[244px]' :
                  finalDisplayMethods.length === 3 ? 'sm:grid-cols-3 sm:max-w-[380px]' : 'sm:grid-cols-4'
                }`}>
                  {finalDisplayMethods.map((item, idx) => {
                    const isSelected = selectedMethodId === item.id;
                    const hasUploadedLogo = Boolean(item.logo && item.logo.trim() !== '');
                    const shineDelayClass = [
                      '[animation-delay:0ms]',
                      '[animation-delay:350ms]',
                      '[animation-delay:700ms]',
                      '[animation-delay:1050ms]',
                      '[animation-delay:1400ms]',
                      '[animation-delay:1750ms]',
                    ][idx % 6];
                    return (
                      <button
                        type="button"
                        key={`${item.id}-${idx}`}
                        onClick={() => setSelectedMethodId(item.id)}
                        aria-label={item.name}
                        title={item.name}
                        className={`group relative w-[58px] h-[58px] sm:w-full sm:h-auto sm:aspect-square shrink-0 p-0 overflow-hidden rounded-md border flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                          isSelected
                            ? 'border-indigo-600 ring-2 ring-indigo-600 ring-offset-1 sm:ring-offset-2 ring-offset-white shadow-[0_6px_18px_-4px_rgba(79,70,229,0.38)]'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)] hover:-translate-y-0.5'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 z-20 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-indigo-600 text-white ring-1.5 sm:ring-2 ring-white flex items-center justify-center shadow-sm">
                            <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                          </span>
                        )}
                        {hasUploadedLogo ? (
                          <img
                            src={item.logo}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover block rounded-md"
                          />
                        ) : (
                          <PaymentLogo
                            method={item.id}
                            name={item.name}
                            className="w-full h-full rounded-md px-1 sm:px-2 py-1 sm:py-2 text-[9px] sm:text-xs"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-y-2 left-0 w-3/4 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-btn-shine z-10 ${shineDelayClass}`}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent z-10"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Inline Tutorial Video Player right below the Payment Method section / button */}
                {showInlineTutorial && currentTutorialVideoUrl && (
                  <div className="mt-3 bg-slate-50 border border-slate-200/90 rounded-2xl p-3 space-y-2.5 animate-fade-in text-slate-900 shadow-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-rose-600" />
                        <span className="text-xs font-bold text-slate-900">
                          {isBinance ? 'Binance Pay টিউটোরিয়াল ভিডিও' : 'পেমেন্ট টিউটোরিয়াল ভিডিও'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowInlineTutorial(false)}
                        className="bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" /> Close
                      </button>
                    </div>

                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-inner">
                      {(currentTutorialVideoUrl.includes('youtube') || currentTutorialVideoUrl.includes('youtu.be')) ? (
                        getEmbedVideoUrl(currentTutorialVideoUrl) ? (
                          <iframe
                            src={getEmbedVideoUrl(currentTutorialVideoUrl)}
                            title="Payment Tutorial Video"
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : null
                      ) : (
                        currentTutorialVideoUrl.trim() ? (
                          <video
                            src={currentTutorialVideoUrl}
                            controls
                            autoPlay
                            className="w-full h-full object-contain"
                          />
                        ) : null
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Account Display & Copy Box */}
              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
                
                {/* Full-Width Top Highlight Bar for Method Name, Instruction & Tutorial Video Button */}
                <div className="bg-gradient-to-r from-red-50/70 via-rose-50/45 to-red-50/70 border-b border-red-100/90 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1 whitespace-nowrap overflow-hidden text-ellipsis">
                    <span className="text-red-600 font-extrabold text-[11px] sm:text-sm shrink-0">
                      {selectedMethodObj.name}
                    </span>
                    <span
                      className="font-solaiman font-bold text-red-600 text-[11px] sm:text-sm tracking-normal truncate"
                      style={{ fontFamily: "'SolaimanLipi', 'SolaimanLipi-Normal', 'Hind Siliguri', sans-serif" }}
                    >
                      ({selectedMethodObj.instructions || (selectedMethodObj.isBank ? 'ব্যাংক তথ্য ও A/C নম্বর ব্যবহার করে ফান্ড পাঠান' : isBinance ? 'UID Copy করে USDT সেন্ড করুন Binance Apps থেকে' : 'পার্সোনাল নাম্বার Copy করে সেন্ড মানি করুন')})
                    </span>
                  </div>
                </div>

                <div className="p-4 flex flex-row items-center justify-between gap-3">
                  {/* Left Section: Payment Number, Bank Details or Bangla QR Image */}
                  <div className="min-w-0 flex-1">
                    {isBanglaQr ? (
                      <div className="space-y-1.5 py-1">
                        <span className="block text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight">
                          Scan Bangla QR Code to Pay:
                        </span>
                        {settings.banglaQrUrl ? (
                          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-xl overflow-hidden border-2 border-emerald-500 bg-white p-1 shadow-md">
                            <img
                              src={settings.banglaQrUrl}
                              alt="Bangla QR Code"
                              className="w-full h-full object-contain cursor-zoom-in"
                              onClick={() => setShowBanglaQrModal(true)}
                            />
                          </div>
                        ) : (
                          <p className="text-xs text-rose-600 font-bold">No Bangla QR uploaded in Admin Panel.</p>
                        )}
                      </div>
                    ) : selectedMethodObj.isBank ? (
                      <div className="bg-emerald-50/60 border border-emerald-200/80 p-3 rounded-xl text-xs space-y-1 text-emerald-950">
                        {selectedMethodObj.accountName && (
                          <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <span className="text-emerald-700 text-[11px] font-medium">A/C Name:</span>
                            <span>{selectedMethodObj.accountName}</span>
                          </p>
                        )}
                        <p className="flex items-center gap-1.5">
                          <span className="text-emerald-700 text-[11px] font-medium">A/C No:</span>
                          <span className="text-sm sm:text-base font-bold text-emerald-900 font-mono tabular-nums tracking-wider">{paymentAccount?.number || '20501234567890'}</span>
                        </p>
                        {(selectedMethodObj.branchName || selectedMethodObj.routingNumber) && (
                          <p className="text-[11px] text-emerald-800 font-medium flex items-center gap-2 flex-wrap pt-1.5 border-t border-emerald-200/60">
                            {selectedMethodObj.branchName && <span>Branch: {selectedMethodObj.branchName}</span>}
                            {selectedMethodObj.routingNumber && <span className="tabular-nums">Routing: {selectedMethodObj.routingNumber}</span>}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <span className="block text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight">
                          {isBinance ? 'Binance Pay UID / ID' : `${selectedMethodObj.name} Number`}
                        </span>
                        <p className="text-sm sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums tracking-wide whitespace-nowrap overflow-hidden text-ellipsis">
                          {paymentAccount?.number || '01875772983'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Far Right Action Buttons (Copy Number & Bangla QR side-by-side right beside the number) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {!isBanglaQr && (
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-[11px] sm:text-xs font-bold px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer whitespace-nowrap border border-indigo-500/30"
                      >
                        {numberCopied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                        <span>{numberCopied ? 'Copied' : (selectedMethodObj.isBank ? 'Copy A/C No' : isBinance ? 'Copy UID' : 'Copy Number')}</span>
                      </button>
                    )}

                  </div>
                </div>
              </div>

              {/* Discount Coupon Code Box (Only shown if at least one active coupon exists) */}
              {(hasActiveCoupons || appliedCoupon) && (
                <div className="bg-amber-50/50 border border-amber-200/75 p-3.5 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-amber-600" />
                      <span>ডিসকাউন্ট কুপন কোড (Promo / Coupon Code)</span>
                    </label>
                    {appliedCoupon && (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        রিমুভ করুন
                      </button>
                    )}
                  </div>

                  {!appliedCoupon ? (
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError('');
                          }}
                          placeholder="এখানে কুপন কোড লিখুন"
                          className="w-full pl-8 pr-3 py-2 bg-white border border-amber-200/90 rounded-xl text-xs font-bold uppercase text-slate-900 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 tracking-wider placeholder:normal-case placeholder:font-normal placeholder:text-slate-400"
                        />
                        <Tag className="w-3.5 h-3.5 text-amber-500 absolute left-2.5 top-2.5" />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        প্রয়োগ করুন
                      </button>
                    </div>
                  ) : (
                    <div className="bg-emerald-50/80 border border-emerald-200/80 p-2.5 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          ✓
                        </div>
                        <div>
                          <span className="font-bold text-xs text-emerald-900 uppercase">{appliedCoupon.code}</span>
                          <span className="text-[11px] font-semibold text-emerald-700 ml-2 tabular-nums">(-৳{appliedCoupon.discountAmount} ডিসকাউন্ট সক্রিয়)</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {couponError && (
                    <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{couponError}</span>
                    </p>
                  )}
                </div>
              )}


            </>
          ) : (
            /* Gadget Product Summary Box for COD */
            <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {product.image?.trim() && (
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover bg-white border border-emerald-200/80 shadow-2xs shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3 text-emerald-600" /> Gadget Item · ক্যাশ অন ডেলিভারি
                  </span>
                  <p className="text-sm sm:text-base font-bold text-slate-900 truncate" title={product.name}>
                    {product.name}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right bg-white px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-2xs tabular-nums">
                <span className="block text-[10px] font-semibold text-slate-500">
                  Price (মূল্য)
                </span>
                <span className="text-sm font-extrabold text-rose-600">
                  ৳{product.price.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Customer Information Fields */}
          <div className="space-y-3.5 pt-1">
            {isGadget && (
              <label className="block text-xs font-semibold text-slate-700 tracking-wide">
                শিপিং ও ডেলিভারি তথ্য প্রদান করুন
              </label>
            )}

            {/* Name (Only for Gadget orders; digital orders collect Name in ProductReceiveInfoModal) */}
            {isGadget && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {nameLabel || 'আপনার নাম'} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={namePlaceholder || 'যেমন: আপনার নাম লিখুন'}
                  className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden transition-all"
                />
              </div>
            )}

            {/* Phone Number for Gadget Delivery */}
            {isGadget && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  মোবাইল নাম্বার *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="যেমন: 01875772983"
                  className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden transition-all"
                />
              </div>
            )}





            {/* If ORDER NOW (Gadget) -> Ask Address, District, Thana, Order Note */}
            {isGadget && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    বিস্তারিত ঠিকানা *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="বাসা নম্বর, রোড, গ্রাম বা এলাকার বিস্তারিত ঠিকানা..."
                    className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      জেলা *
                    </label>
                    <select
                      required
                      value={district}
                      onChange={(e) => {
                        setDistrict(e.target.value);
                        setThana('');
                      }}
                      className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden transition-all cursor-pointer"
                    >
                      <option value="">জেলা সিলেক্ট করুন</option>
                      {Object.keys(BANGLADESH_DISTRICTS).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      উপজেলা / থানা *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!district}
                      value={thana}
                      onChange={(e) => setThana(e.target.value)}
                      list="thana-suggestions"
                      placeholder={!district ? 'প্রথমে জেলা সিলেক্ট করুন' : 'থানা বা উপজেলার নাম লিখুন বা সিলেক্ট করুন'}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                        !district
                          ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                          : 'bg-white text-slate-900 border border-slate-200/95 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden'
                      }`}
                    />
                    <datalist id="thana-suggestions">
                      {district && BANGLADESH_DISTRICTS[district]?.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Order Note / ডেলিভারি নির্দেশনা (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="রাইডারকে কোনো বিশেষ নির্দেশনা থাকলে লিখুন (যেমন: বিকেলে কল করবেন)..."
                    className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden transition-all"
                  />
                </div>
              </>
            )}

            {/* Sender Phone & Transaction ID ONLY for digital products */}
            {!isGadget && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBinance
                      ? 'Your Payment Number / Account *'
                      : 'Your Payment Number *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="e.g. 01875772983"
                    className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden font-mono tabular-nums transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBinance
                      ? 'Sender Binance UID / Your Pay ID *'
                      : 'Transaction ID *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder={
                      isBinance
                        ? 'Your Pay ID (e.g. 123456789)'
                        : 'e.g. 9J8A7B6C'
                    }
                    className="w-full bg-white border border-slate-200/95 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-hidden font-mono uppercase transition-all"
                  />
                </div>
              </div>
            )}

          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium p-3.5 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full font-semibold text-base py-3.5 px-4 rounded-xl transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg font-satoshi tracking-[0.03em] ${
                isSubmitting
                  ? 'bg-slate-400 text-white cursor-not-allowed'
                  : isCourse
                  ? 'bg-gradient-to-r from-[#C8FF01] via-[#d6ff29] to-[#b3e600] hover:brightness-105 text-slate-950 shadow-lime-400/25 border border-lime-300/70'
                  : isSoftware
                  ? 'bg-gradient-to-r from-[#D3003F] via-[#e61a53] to-[#b30033] hover:brightness-110 text-white shadow-rose-600/25 border border-rose-400/40'
                  : isResource
                  ? 'bg-gradient-to-r from-[#0E0055] via-[#1c0885] to-[#280cb0] hover:brightness-110 text-white shadow-indigo-900/30 border border-indigo-400/35'
                  : isGadget
                  ? 'bg-gradient-to-r from-[#FF0302] via-[#ff2e2d] to-[#d60000] hover:brightness-110 text-white shadow-red-600/30 border border-red-400/40'
                  : 'bg-gradient-to-r from-[#02C10D] via-[#03d60f] to-[#02a80b] hover:brightness-110 text-white shadow-emerald-600/25 border border-emerald-400/40'
              }`}
            >
              {isSubmitting ? (
                <span>Verifying Payment...</span>
              ) : isGadget ? (
                <span>Confirm Order</span>
              ) : (
                <span>Confirm Pay</span>
              )}
            </button>
          </div>

        </form>

      </div>

      {/* Bangla QR Code Modal */}
      {showBanglaQrModal && paymentAccount.banglaQrUrl && (
        <div className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200 relative">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="font-black text-slate-900 text-base flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-600" />
                <span>Bangla QR Scan & Pay</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowBanglaQrModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-center">
              <img
                src={paymentAccount.banglaQrUrl}
                alt="Bangla QR Code"
                className="w-64 h-64 object-contain rounded-xl bg-white shadow-xs border border-slate-200"
              />
            </div>

            <p className="text-xs text-slate-600 font-medium font-bangla">
              যেকোনো ব্যাংক বা মোবাইল ব্যাংকিং অ্যাপ (bKash, Nagad, Rocket, IBBL ইত্যাদি) থেকে QR কোড স্ক্যান করে পেমেন্ট করুন।
            </p>

            <button
              type="button"
              onClick={() => setShowBanglaQrModal(false)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md cursor-pointer"
            >
              বন্ধ করুন (Close)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
