import React, { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PhoneOff, Clock, Flame, AlertCircle } from 'lucide-react'
import { useLang } from '../../context/LangContext'

const PROBLEM_ICONS = [PhoneOff, Clock, Flame, AlertCircle]

gsap.registerPlugin(ScrollTrigger)

export default function ProblemSection() {
  const { t } = useLang()
  const c = t.problem
  const sectionRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.problem-card')
      if (cards.length > 0) {
        gsap.from(cards, {
          opacity: 0,
          y: 50,
          scale: 0.96,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
        })
      }
    }, sectionRef)

    const timer = setTimeout(() => {
      ScrollTrigger.refresh()
    }, 100)

    return () => {
      clearTimeout(timer)
      ctx.revert()
    }
  }, [t])

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="py-24 px-4 sm:px-6 lg:px-8"
      style={{ scrollMarginTop: '64px' }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-orange-400 text-sm font-semibold uppercase tracking-widest mb-3">
            {c.tag}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
            {c.heading}{' '}
            <br className="hidden sm:block" />
            <span className="text-orange-400">{c.headingAccent}</span>
          </h2>
          <p className="mt-4 text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            {c.sub}
          </p>
        </div>

        {/* Problem cards: fully visible by default, enhanced progressively by GSAP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {c.cards.map((problem, i) => {
            const Icon = PROBLEM_ICONS[i % PROBLEM_ICONS.length]
            return (
              <div
                key={i}
                className="problem-card group relative bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-orange-500/40 hover:bg-white/8 transition-all duration-300 cursor-default"
              >
                <div className="absolute inset-0 rounded-2xl bg-orange-500/0 group-hover:bg-orange-500/5 transition-all duration-300 pointer-events-none" />
                <div className="w-12 h-12 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400 mb-5" aria-hidden="true">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-white font-bold text-lg leading-snug mb-3 group-hover:text-orange-300 transition-colors duration-200">
                  {problem.title}
                </h3>
                <p className="text-white/50 text-sm leading-relaxed">{problem.body}</p>
                <div className="absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-orange-500/0 to-transparent group-hover:via-orange-500/60 transition-all duration-500" />
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
