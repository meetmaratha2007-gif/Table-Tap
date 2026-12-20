import React from 'react'
import { motion } from 'framer-motion'
import { PhoneOff, Clock, Flame, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react'
import { useLang } from '../../context/LangContext'
import FlipCard3D from './FlipCard3D'

const PROBLEM_ICONS = [PhoneOff, Clock, Flame, AlertCircle]

const PROBLEM_SOLUTIONS = {
  en: [
    {
      badge: 'AI Call Assistant',
      title: 'Zero Missed Orders',
      solution:
        'Our 24/7 AI answers every ring in Hindi & English, captures the order, and sends it straight to your dashboard.',
    },
    {
      badge: 'Self QR Ordering',
      title: '2× Faster Table Turnaround',
      solution:
        'Guests scan their table QR and order directly — freeing your waiters to focus purely on serving hot food faster.',
    },
    {
      badge: 'Exact Customizations',
      title: '100% Kitchen Accuracy',
      solution:
        'Customers tap Mild / Medium / Spicy, allergies & add-ons directly — printed cleanly on every kitchen ticket.',
    },
    {
      badge: 'Live Menu Sync',
      title: '1-Tap Dish Availability',
      solution:
        'Mark any item unavailable in 1 tap from your phone and it disappears from customer QR menus instantly.',
    },
  ],
  hi: [
    {
      badge: 'AI कॉल असिस्टेंट',
      title: 'कोई ऑर्डर मिस नहीं',
      solution:
        'हमारा 24/7 AI हिंदी और इंग्लिश में हर कॉल उठाता है, ऑर्डर लेता है और सीधे आपके डैशबोर्ड पर भेजता है।',
    },
    {
      badge: 'QR सेल्फ ऑर्डरिंग',
      title: '2× तेज़ टेबल सर्विस',
      solution:
        'ग्राहक टेबल QR स्कैन करके खुद ऑर्डर भेजते हैं — वेटर बिना देरी सिर्फ गरमा-गरम खाना सर्व करने पर ध्यान देते हैं।',
    },
    {
      badge: 'सटीक कस्टमाइजेशन',
      title: '100% किचन एक्यूरेसी',
      solution:
        'ग्राहक खुद तीखापन, साइज, एलर्जी और ऐड-ऑन चुनते हैं — किचन टिकट पर हर डिटेल साफ लिखकर आती है।',
    },
    {
      badge: 'लाइव मेन्यू सिंक',
      title: '1-टैप अवेलेबिलिटी',
      solution:
        'कोई डिश खत्म हो जाए तो 1 क्लिक में बंद करें — ग्राहक के QR मेन्यू से तुरंत हट जाती है।',
    },
  ],
}

export default function ProblemSection() {
  const { lang, t } = useLang()
  const c = t.problem
  const solutions = PROBLEM_SOLUTIONS[lang === 'hi' ? 'hi' : 'en']

  return (
    <section
      id="problem"
      className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      style={{ scrollMarginTop: '64px' }}
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28, rotateX: 15 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ perspective: '1000px' }}
          className="text-center mb-16"
        >
          <span className="inline-block text-orange-400 text-sm font-semibold uppercase tracking-widest mb-3">
            {c.tag}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
            {c.heading}{' '}
            <br className="hidden sm:block" />
            <span className="text-orange-400">{c.headingAccent}</span>
          </h2>
          <p className="mt-4 text-white/55 text-lg max-w-2xl mx-auto leading-relaxed">
            {c.sub}
          </p>
        </motion.div>

        {/* 3D Flip Problem → Solution Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {c.cards.map((problem, i) => {
            const Icon = PROBLEM_ICONS[i % PROBLEM_ICONS.length]
            const sol = solutions[i % solutions.length]

            return (
              <FlipCard3D
                key={i}
                index={i}
                minHeightClass="min-h-[275px]"
                flipHint={lang === 'hi' ? 'समाधान देखें' : 'See Fix'}
                front={
                  <div>
                    <div
                      className="w-12 h-12 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400 mb-5 shadow-lg shadow-orange-500/10"
                      aria-hidden="true"
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-white font-bold text-lg leading-snug mb-3">
                      {problem.title}
                    </h3>
                    <p className="text-white/55 text-sm leading-relaxed">{problem.body}</p>
                  </div>
                }
                back={
                  <>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/35 text-orange-300 text-[11px] font-bold uppercase tracking-wider mb-4">
                        <Sparkles className="w-3 h-3" />
                        <span>{sol.badge}</span>
                      </span>
                      <h3 className="text-white font-bold text-lg leading-snug mb-2.5">
                        {sol.title}
                      </h3>
                      <p className="text-white/75 text-sm leading-relaxed">{sol.solution}</p>
                    </div>
                    <div className="pt-3 border-t border-white/10 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'hi' ? 'TableTap से तुरंत हल' : 'Solved automatically by TableTap'}
                      </span>
                    </div>
                  </>
                }
              />
            )
          })}
        </div>
      </div>
    </section>
  )
}
