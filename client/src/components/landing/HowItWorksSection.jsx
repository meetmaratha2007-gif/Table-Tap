import React, { useRef } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import { QrCode, UtensilsCrossed, BellRing, Wallet, ArrowRight } from 'lucide-react'
import { useLang } from '../../context/LangContext'

const CLEAN_STEPS = {
  en: [
    {
      num: '01',
      icon: QrCode,
      title: 'Scan Table QR',
      desc: 'Guest scans the QR at their table. Your full photo menu opens in seconds — zero app download.',
    },
    {
      num: '02',
      icon: UtensilsCrossed,
      title: 'Customize & Order',
      desc: 'They pick spice level, portion size, extras, combos & allergies, then send the order in 1 tap.',
    },
    {
      num: '03',
      icon: BellRing,
      title: 'Alert & Serve',
      desc: 'Kitchen and waiter receive an instant sound alert with table number and mark Served in 1 tap.',
    },
    {
      num: '04',
      icon: Wallet,
      title: 'Pay & Auto Sync',
      desc: 'Guests reorder or pay via UPI, Card or Cash. GST bill and Google Sheet update automatically.',
    },
  ],
  hi: [
    {
      num: '01',
      icon: QrCode,
      title: 'टेबल QR स्कैन करें',
      desc: 'ग्राहक टेबल पर लगा QR स्कैन करते हैं और बिना किसी ऐप के फोटो मेन्यू तुरंत खुल जाता है।',
    },
    {
      num: '02',
      icon: UtensilsCrossed,
      title: 'चुनें और ऑर्डर करें',
      desc: 'तीखापन, साइज, ऐड-ऑन, कॉम्बो और एलर्जी चुनकर 1 टैप में सीधे ऑर्डर भेजें।',
    },
    {
      num: '03',
      icon: BellRing,
      title: 'अलर्ट और सर्विस',
      desc: 'किचन व वेटर को टेबल नंबर के साथ तुरंत साउंड अलर्ट मिलता है और 1 क्लिक में Served मार्क करें।',
    },
    {
      num: '04',
      icon: Wallet,
      title: 'पेमेंट और ऑटो सिंक',
      desc: 'UPI, Card या Cash से पेमेंट करें — GST बिल और Google Sheet अपने-आप अपडेट हो जाते हैं।',
    },
  ],
}

export default function HowItWorksSection() {
  const { lang } = useLang()
  const isHi = lang === 'hi'
  const steps = CLEAN_STEPS[isHi ? 'hi' : 'en']
  const sectionRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 95, damping: 26, mass: 0.35 })
  const lineScale = useTransform(p, [0.18, 0.62], [0, 1])

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Subtle Clean Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[360px] bg-orange-500/7 blur-[140px] rounded-full" />
      </div>

      <div className="relative max-w-6xl mx-auto space-y-14">
        {/* Clean Minimal Header */}
        <motion.div
          initial={{ opacity: 0, y: 24, rotateX: 12 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="inline-block text-amber-400 text-xs font-bold tracking-[0.2em] uppercase">
            {isHi ? 'यह कैसे काम करता है' : 'HOW IT WORKS'}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.1]">
            {isHi ? 'स्कैन से पेमेंट तक — 4 आसान स्टेप्स' : 'From scan to satisfied.'}
          </h2>
          <p className="text-white/60 text-sm sm:text-base">
            {isHi
              ? 'बिल्कुल सरल और तेज़ प्रोसेस — किसी ट्रेनिंग या ऐप की ज़रूरत नहीं।'
              : 'Four simple steps from the moment a guest sits down to checkout.'}
          </p>
        </motion.div>

        {/* Clean Progress Connector Line (Desktop) */}
        <div className="relative">
          <div className="hidden lg:block h-[2px] w-full bg-white/[0.08] rounded-full overflow-hidden mb-8">
            <motion.div
              style={{ scaleX: lineScale, transformOrigin: 'left center' }}
              className="h-full bg-gradient-to-r from-orange-500 via-amber-300 to-emerald-400"
            />
          </div>

          {/* 4 Crystal-Clear Equal Steps (All Fully Visible, Zero Confusion) */}
          <div
            style={{ perspective: '1200px' }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 items-stretch"
          >
            {steps.map((step, i) => {
              const Icon = step.icon
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 28, rotateX: 12 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  whileHover={{ y: -6, scale: 1.015 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.5,
                    delay: i * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative group flex flex-col justify-between rounded-2xl bg-[#110e0b] border border-white/10 hover:border-amber-400/45 p-6 transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
                >
                  {/* Step Connector Arrow (Desktop, between cards) */}
                  {i < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-[#0c0a08] border border-amber-400/35 text-amber-300 items-center justify-center shadow-md"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}

                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/10 border border-amber-400/30 flex items-center justify-center text-amber-300 group-hover:[transform:rotateY(360deg)] transition-transform duration-700">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-display text-3xl font-black text-white/10 group-hover:text-amber-400/30 tabular-nums transition-colors select-none">
                        {step.num}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display font-bold text-white text-lg leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-white/60 text-sm leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
