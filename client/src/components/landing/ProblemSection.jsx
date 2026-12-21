import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  QrCode,
  ChefHat,
  MessageCircleHeart,
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  IndianRupee,
  Clock,
  TrendingUp,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'
import FlipCard3D from './FlipCard3D'

const VALUE_PILLARS = {
  en: [
    {
      icon: QrCode,
      img: '/landing/veggie-burger.webp',
      tag: 'Digital Menu & Branding',
      title: 'Branded QR Menu + Instant Updates',
      oldWay: 'Reprinting paper menus every time prices or dishes change',
      valueMetric: 'Live in 10 sec',
      detail:
        'Upload your cafe logo, pick your brand color, toggle sold-out dishes off in 1 tap, and highlight combos & discount coupons right at the table.',
    },
    {
      icon: ChefHat,
      img: '/landing/paneer-butter-masala.webp',
      tag: 'Kitchen & Waiter Counter',
      title: 'Live Sound Alerts & Zero Order Mistakes',
      oldWay: 'Waiters running back & forth, missed calls, wrong spice level',
      valueMetric: '2× Faster Service',
      detail:
        'Guests pick exact spice level, portion size, extras & allergies. Kitchen & Waiter panels ring immediately until attended and marked Served.',
    },
    {
      icon: MessageCircleHeart,
      img: '/landing/classic-cold-coffee.webp',
      tag: 'Guest CRM & Offers',
      title: 'WhatsApp Promotions & Birthday Coupons',
      oldWay: 'Zero record of who visited your cafe or how to bring them back',
      valueMetric: 'Repeat Visits ↑',
      detail:
        'Automatically saves guest name, phone & birthday from orders so you can send 1-click WhatsApp offer wishes and birthday discount codes.',
    },
    {
      icon: FileSpreadsheet,
      img: '/landing/chocolate-brownie.webp',
      tag: 'Billing, GST & Sheets',
      title: 'UPI / Card / Cash + Auto Google Sheet Sync',
      oldWay: 'Manual end-of-day tallying, messy Excel work, billing errors',
      valueMetric: '100% Auto Log',
      detail:
        'Splits UPI, Card & Cash totals with GST and service charge, exports CSV reports, and syncs live Orders & Payments straight to your Google Sheet.',
    },
  ],
  hi: [
    {
      icon: QrCode,
      img: '/landing/veggie-burger.webp',
      tag: 'डिजिटल मेन्यू और ब्रांडिंग',
      title: 'आपका ब्रांडेड QR मेन्यू — 10 सेकंड में अपडेट',
      oldWay: 'हर बार रेट या डिश बदलने पर नए मेन्यू कार्ड छपवाने का खर्च',
      valueMetric: '0 प्रिंटिंग खर्च',
      detail:
        'अपना कैफ़े लोगो और ब्रांड कलर सेट करें, खत्म हुई डिश 1 क्लिक में बंद करें, और टेबल पर ही कॉम्बो व कूपन ऑफ़र दिखाएं।',
    },
    {
      icon: ChefHat,
      img: '/landing/paneer-butter-masala.webp',
      tag: 'किचन और वेटर काउंटर',
      title: 'लाइव साउंड अलर्ट और सटीक ऑर्डर',
      oldWay: 'भीड़ में वेटर का इंतज़ार, बोलने में गलती और गलत तीखापन',
      valueMetric: '2× तेज़ सर्विस',
      detail:
        'ग्राहक खुद स्पाइस लेवल, साइज, ऐड-ऑन और एलर्जी चुनते हैं। किचन और वेटर स्क्रीन पर तुरंत अलर्ट साउंड बजता है।',
    },
    {
      icon: MessageCircleHeart,
      img: '/landing/classic-cold-coffee.webp',
      tag: 'गेस्ट डेटा और व्हाट्सएप ऑफर',
      title: 'WhatsApp ऑफर्स और बर्थडे कूपन ऑटोमेशन',
      oldWay: 'कस्टमर आने के बाद दोबारा बुलाने का कोई सिस्टम नहीं होना',
      valueMetric: 'रिपीट कस्टमर ↑',
      detail:
        'हर ऑर्डर से ग्राहक का नाम, नंबर और बर्थडे सेव होता है — आप 1 क्लिक में WhatsApp पर ऑफर और बर्थडे डिस्काउंट भेज सकते हैं।',
    },
    {
      icon: FileSpreadsheet,
      img: '/landing/chocolate-brownie.webp',
      tag: 'बिलिंग, GST और गूगल शीट',
      title: 'UPI / Card / Cash रिपोर्ट + ऑटो Google Sheet',
      oldWay: 'रात को बैठकर हाथ से हिसाब, गल्ला मिलाना और बिल की गलतियाँ',
      valueMetric: '100% ऑटो हिसाब',
      detail:
        'GST, सर्विस चार्ज और UPI/Card/Cash का पूरा हिसाब तैयार रहता है, साथ ही हर ऑर्डर व पेमेंट सीधे आपकी Google Sheet में सेव होता है।',
    },
  ],
}

export default function ProblemSection() {
  const { lang } = useLang()
  const isHi = lang === 'hi'
  const [tableCount, setTableCount] = useState(10)

  const pillars = VALUE_PILLARS[isHi ? 'hi' : 'en']

  // Realistic conservative estimates based on cafe table count
  const estExtraRevenue = (tableCount * 1800).toLocaleString('en-IN')
  const estHoursSaved = Math.round(tableCount * 4.2)

  return (
    <section
      id="problem"
      className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-[#0d0d0d] border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px' }}
    >
      {/* Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-[520px] h-[520px] bg-orange-500/7 blur-[140px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-[460px] h-[460px] bg-amber-500/6 blur-[140px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto space-y-14">
        {/* ── Clear Product Motive Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 26, rotateX: 14 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ perspective: '1000px' }}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/12 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isHi ? 'हम क्या दे रहे हैं • पूरा कैफ़े सिस्टम' : 'WHAT WE BUILD FOR YOUR CAFE'}
            </span>
          </span>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.12] tracking-tight">
            {isHi ? (
              <>
                एक सिस्टम जो आपके कैफ़े की{' '}
                <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
                  कमाई बढ़ाए और काम आसान करे
                </span>
              </>
            ) : (
              <>
                Complete Table Ordering &amp;{' '}
                <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
                  Cafe Growth Software
                </span>
              </>
            )}
          </h2>

          <p className="text-white/60 text-base sm:text-lg leading-relaxed">
            {isHi
              ? 'TableTap सिर्फ एक QR मेन्यू नहीं है — यह आपके पूरे कैफ़े का ऑर्डरिंग, किचन-वेटर अलर्ट, कस्टमर WhatsApp मार्केटिंग और ऑटो Google Sheet बिलिंग सिस्टम है, वो भी 0% कमीशन के साथ।'
              : 'TableTap is not just a PDF QR menu. We give restaurants a complete self-ordering, live kitchen/waiter counter, WhatsApp guest CRM, and auto Google Sheet billing platform — at ₹0 per-order commission.'}
          </p>
        </motion.div>

        {/* ── Main Interactive Split: ROI Calculator (Left) + 4 Product Value 3D Flip Cards (Right) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Interactive Cafe Savings & Revenue Estimator */}
          <motion.div
            initial={{ opacity: 0, y: 30, rotateY: 8 }}
            whileInView={{ opacity: 1, y: 0, rotateY: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            style={{ perspective: '1200px' }}
            className="lg:col-span-5 flex"
          >
            <div className="w-full rounded-3xl overflow-hidden border border-amber-400/25 bg-gradient-to-b from-[#17120c] via-[#110e0b] to-[#0c0c0c] shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col justify-between">
              {/* Real Cafe Banner Visual Header */}
              <div className="relative h-36 overflow-hidden">
                <img
                  src="/landing/cafe-banner-2.webp"
                  alt="Cafe dining tables powered by TableTap"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#17120c] via-[#17120c]/55 to-black/25" />
                <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                      {isHi ? 'लाइव फायदा कैलकुलेटर' : 'CAFE IMPACT ESTIMATOR'}
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      {isHi ? 'आपके कैफ़े में कितना फायदा होगा?' : 'See your monthly upside'}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold shrink-0">
                    ₹0 Commission
                  </span>
                </div>
              </div>

              {/* Interactive Table Slider + Real Metrics */}
              <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="cafe-tables-slider"
                      className="text-xs font-semibold text-white/75"
                    >
                      {isHi ? 'आपके कैफ़े में कितनी टेबल्स हैं?' : 'How many tables do you have?'}
                    </label>
                    <span className="px-3 py-1 rounded-xl bg-orange-500/20 border border-orange-400/40 text-amber-300 font-display font-bold text-sm tabular-nums">
                      {tableCount} {isHi ? 'टेबल' : 'Tables'}
                    </span>
                  </div>

                  <input
                    id="cafe-tables-slider"
                    type="range"
                    min={4}
                    max={40}
                    step={1}
                    value={tableCount}
                    onChange={(e) => setTableCount(Number(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer h-2 bg-white/10 rounded-lg"
                  />

                  <div className="flex justify-between text-[10px] text-white/35 font-medium tabular-nums">
                    <span>4 {isHi ? 'टेबल' : 'tables'}</span>
                    <span>20 {isHi ? 'टेबल' : 'tables'}</span>
                    <span>40 {isHi ? 'टेबल' : 'tables'}</span>
                  </div>
                </div>

                {/* Calculated Output Tiles */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-orange-400 text-[11px] font-semibold">
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>{isHi ? 'अतिरिक्त मासिक ऑर्डर' : 'Est. Extra Orders/mo'}</span>
                    </div>
                    <p className="font-display text-xl sm:text-2xl font-black text-white tabular-nums">
                      +₹{estExtraRevenue}
                    </p>
                    <p className="text-[11px] text-white/45">
                      {isHi ? 'कॉम्बो, ऐड-ऑन व फास्ट रिऑर्डर से' : 'via combos, add-ons & reorders'}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-semibold">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{isHi ? 'स्टाफ समय की बचत' : 'Staff Time Saved'}</span>
                    </div>
                    <p className="font-display text-xl sm:text-2xl font-black text-white tabular-nums">
                      {estHoursSaved} hrs/mo
                    </p>
                    <p className="text-[11px] text-white/45">
                      {isHi ? 'ऑर्डर लिखने व बिल बनाने से बचत' : 'less manual order & bill work'}
                    </p>
                  </div>
                </div>

                {/* Bottom Guarantee + CTA */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-2 text-xs text-white/65">
                    <IndianRupee className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {isHi
                        ? 'पहले महीने बिल्कुल फ्री ट्रायल — कोई सेटअप फीस नहीं।'
                        : '1-Month Free Pilot included — zero setup cost or lock-in.'}
                    </span>
                  </div>

                  <a
                    href="#pilot"
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById('pilot')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
                  >
                    <span>
                      {isHi ? 'अपने कैफ़े के लिए फ्री पायलट लें' : 'Claim Free Pilot for Your Cafe'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: 4 Product Proof 3D Flip Cards with Real Dish Photos */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {pillars.map((item, i) => {
              const Icon = item.icon
              return (
                <FlipCard3D
                  key={item.tag}
                  index={i}
                  minHeightClass="min-h-[245px]"
                  flipHint={isHi ? 'डिटेल देखें' : 'See How'}
                  front={
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.img}
                            alt={item.title}
                            className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
                          />
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 block">
                              {item.tag}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-400">
                              {item.valueMetric}
                            </span>
                          </div>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400 shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>

                      <h3 className="text-white font-display font-bold text-base leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-white/50 text-xs leading-relaxed">
                        <span className="text-rose-400/85 font-semibold">
                          {isHi ? 'पुरानी समस्या: ' : 'Replaces: '}
                        </span>
                        {item.oldWay}
                      </p>
                    </div>
                  }
                  back={
                    <>
                      <div className="space-y-2.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/35 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                          <Sparkles className="w-3 h-3" />
                          <span>{item.valueMetric}</span>
                        </span>
                        <h4 className="font-display font-bold text-white text-base leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-white/75 text-xs sm:text-[13px] leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-white/10 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {isHi ? 'TableTap में पहले से शामिल' : 'Included out of the box'}
                        </span>
                      </div>
                    </>
                  }
                />
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
