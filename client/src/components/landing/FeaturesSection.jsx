import React, { useRef, useState } from 'react'
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion'
import {
  FileSpreadsheet,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
  ChevronDown,
  Check,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'

const FEATURE_ICONS = [
  FileSpreadsheet,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
]

const FEATURE_META = {
  en: [
    { stat: 'Live Sync', detail: 'Every order and paid bill backs up automatically to your Google Sheet.' },
    { stat: '0 Apps', detail: 'Opens in 1 second inside any phone camera & browser.' },
    { stat: '100% Clear', detail: 'Spice, portion size, extras & allergies shown cleanly.' },
    { stat: '1-Tap', detail: 'Repeat drinks & starters boost average table bill by 20%.' },
    { stat: 'Instant', detail: 'Veg filter, live search & photo-first dish cards.' },
    { stat: 'Real-Time', detail: 'Toggle out-of-stock dishes off across every table instantly.' },
    { stat: 'Fun Wait', detail: 'Engages guests while food is freshly cooked in the kitchen.' },
    { stat: 'UPI + Split', detail: 'Table split billing, coupons, tips & auto Google Sheet log.' },
  ],
  hi: [
    { stat: 'लाइव सिंक', detail: 'हर ऑर्डर और पेमेंट अपने आप आपकी Google Sheet में सेव होता है।' },
    { stat: '0 ऐप्स', detail: 'सीधे मोबाइल कैमरा और ब्राउज़र में 1 सेकंड में खुलता है।' },
    { stat: '100% साफ', detail: 'तीखापन, साइज, ऐड-ऑन और एलर्जी सीधे किचन तक पहुँचते हैं।' },
    { stat: '1-टैप', detail: 'बिना वेटर बुलाए ड्रिंक्स व स्नैक्स रिऑर्डर — बिल बढ़ता है।' },
    { stat: 'तुरंत खोज', detail: 'वेज फ़िल्टर, लाइव सर्च और फोटो वाले मेन्यू कार्ड्स।' },
    { stat: 'रियल-टाइम', detail: 'खत्म हुई डिश 1 क्लिक में हर टेबल से तुरंत हाइड करें।' },
    { stat: 'मजेदार वेट', detail: 'खाना बनने तक गेस्ट्स का मूड फ्रेश और एंगेज रहता है।' },
    { stat: 'UPI + स्प्लिट', detail: 'कूपन, टिप, बिल स्प्लिट और गूगल शीट में ऑटो सेव।' },
  ],
}

export default function FeaturesSection() {
  const { lang, t } = useLang()
  const c = t.features
  const meta = FEATURE_META[lang === 'hi' ? 'hi' : 'en']
  const sectionRef = useRef(null)
  const [openIndex, setOpenIndex] = useState(1) // Default open: QR Table Ordering

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.35 })

  const bgScale = useTransform(p, [0, 1], [1.0, 1.16])
  const bgY = useTransform(p, [0, 1], [-50, 60])

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative py-16 sm:py-28 px-5 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px' }}
    >
      {/* Scroll-Parallax Dark Studio Backdrop */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <img
          src="/landing/studio-coffee-splash.webp"
          alt=""
          className="w-full h-full object-cover opacity-15 mix-blend-screen"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/75 to-[#070707]" />
      </motion.div>

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-orange-500/[0.06] blur-[130px] rounded-full" />
      </div>

      <div className="relative max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10 sm:mb-16"
        >
          <span className="inline-block text-amber-400 text-xs font-bold tracking-[0.2em] uppercase mb-3">
            {c.tag}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight mb-3">
            {c.heading}
          </h2>
          <p className="text-white/55 text-sm sm:text-lg max-w-xl mx-auto">{c.sub}</p>
        </motion.div>

        {/* Mobile: Sleek Box-Free Hairline Accordion (All 8 fit on 1 screen!) */}
        <div className="md:hidden border-t border-white/[0.1]">
          {c.items.map((feature, i) => {
            const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
            const info = meta[i % meta.length]
            const isOpen = openIndex === i

            return (
              <div
                key={i}
                className="border-b border-white/[0.09] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="w-full py-4 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                        isOpen ? 'text-amber-400' : 'text-white/45'
                      }`}
                    />
                    <span
                      className={`font-display font-semibold text-[15px] leading-snug truncate transition-colors ${
                        isOpen ? 'text-white' : 'text-white/80'
                      }`}
                    >
                      {feature.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] font-bold tracking-wide text-amber-300/90 tabular-nums">
                      {info.stat}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-white/40 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-amber-400' : ''
                      }`}
                    />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pl-[30px] pr-2 pb-4 space-y-2">
                        <p className="text-white/65 text-[13px] leading-relaxed">
                          {feature.description}
                        </p>
                        <p className="flex items-start gap-1.5 text-[12px] text-emerald-400/90 leading-snug">
                          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{info.detail}</span>
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        {/* Desktop: Open 2-Column Editorial Spec Sheet (Zero Boxes, Hairline Dividers Only) */}
        <div className="hidden md:grid md:grid-cols-2 md:gap-x-16 lg:gap-x-20 border-t border-white/[0.1]">
          {c.items.map((feature, i) => {
            const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
            const info = meta[i % meta.length]

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: (i % 2) * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group py-7 border-b border-white/[0.09] flex items-start gap-5 transition-colors hover:border-amber-400/35"
              >
                <Icon
                  className="w-5 h-5 mt-1 shrink-0 text-amber-400/80 transition-transform duration-300 group-hover:scale-110 group-hover:text-amber-300"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display font-bold text-white text-lg leading-tight transition-transform duration-300 group-hover:translate-x-0.5">
                      {feature.title}
                    </h3>
                    <span className="text-xs font-bold tracking-wider uppercase text-amber-300/85 tabular-nums shrink-0">
                      {info.stat}
                    </span>
                  </div>
                  <p className="text-white/55 text-sm leading-relaxed">{feature.description}</p>
                  <p className="text-white/35 text-xs leading-relaxed pt-0.5">{info.detail}</p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
