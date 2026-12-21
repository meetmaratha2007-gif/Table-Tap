import React, { useRef } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  Bot,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
  CheckCircle2,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'
import FlipCard3D from './FlipCard3D'

const FEATURE_ICONS = [
  Bot,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
]

const FEATURE_BACKS = {
  en: [
    { stat: '24/7 AI', detail: 'Never misses dinner-rush phone calls or takeaway orders.' },
    { stat: '0 Apps', detail: 'Opens in 1 second inside any phone camera & browser.' },
    { stat: '100% Clear', detail: 'Spice, portion size, extras & allergies shown cleanly.' },
    { stat: '1-Tap', detail: 'Repeat drinks & starters boost average table bill by 20%.' },
    { stat: 'Instant', detail: 'Veg filter, live search & photo-first dish cards.' },
    { stat: 'Real-Time', detail: 'Toggle out-of-stock dishes off across every table instantly.' },
    { stat: 'Fun Wait', detail: 'Engages guests while food is freshly cooked in the kitchen.' },
    { stat: 'UPI + Split', detail: 'Table split billing, coupons, tips & auto Google Sheet log.' },
  ],
  hi: [
    { stat: '24/7 AI', detail: 'भीड़भाड़ में भी कोई फ़ोन कॉल या ऑर्डर नहीं छूटता।' },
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
  const backs = FEATURE_BACKS[lang === 'hi' ? 'hi' : 'en']
  const sectionRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.35 })

  const bgScale = useTransform(p, [0, 1], [1.0, 1.18])
  const bgY = useTransform(p, [0, 1], [-60, 70])
  const gridRotX = useTransform(p, [0, 0.42, 0.72, 1], [14, 0, 0, -6])
  const gridScale = useTransform(p, [0, 0.38, 0.78, 1], [0.92, 1, 1, 0.96])

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative py-16 sm:py-28 px-5 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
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
          className="w-full h-full object-cover opacity-20 mix-blend-screen"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/65 to-[#070707]" />
      </motion.div>

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[820px] h-[420px] bg-orange-500/8 blur-[130px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28, rotateX: 16 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ perspective: '1000px' }}
          className="text-center mb-10 sm:mb-16"
        >
          <span className="inline-block text-amber-400 text-xs font-bold tracking-[0.2em] uppercase mb-3">
            {c.tag}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            {c.heading}
          </h2>
          <p className="text-white/60 text-base sm:text-lg max-w-2xl mx-auto">{c.sub}</p>
        </motion.div>

        {/* Scroll-Scrubbed 3D Deck of Flip Cards */}
        <motion.div
          style={{
            rotateX: gridRotX,
            scale: gridScale,
            transformStyle: 'preserve-3d',
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6"
        >
          {c.items.map((feature, i) => {
            const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
            const backInfo = backs[i % backs.length]

            return (
              <FlipCard3D
                key={i}
                index={i}
                minHeightClass="min-h-[210px] sm:min-h-[230px]"
                flipHint={lang === 'hi' ? 'फायदा देखें' : 'Flip'}
                front={
                  <div className="space-y-3">
                    <div
                      className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/10 border border-amber-400/30 flex items-center justify-center text-amber-300 shadow-lg shadow-orange-500/15"
                      aria-hidden="true"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-white text-base lg:text-lg leading-tight">
                      {feature.title}
                    </h3>
                    <p className="text-white/55 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                }
                back={
                  <>
                    <div className="space-y-3">
                      <span className="inline-block text-2xl font-display font-black bg-gradient-to-r from-amber-300 to-orange-500 bg-clip-text text-transparent">
                        {backInfo.stat}
                      </span>
                      <h4 className="font-display font-bold text-white text-base">
                        {feature.title}
                      </h4>
                      <p className="text-white/75 text-sm leading-relaxed">{backInfo.detail}</p>
                    </div>
                    <div className="pt-3 border-t border-white/10 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'hi' ? 'TableTap में शामिल' : 'Included in TableTap'}</span>
                    </div>
                  </>
                }
              />
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
