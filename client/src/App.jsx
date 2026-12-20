// src/App.jsx
import React, { useEffect, useRef } from 'react'
import Navbar from './components/landing/Navbar'
import HeroSection from './components/landing/HeroSection'
import VideoShowcaseSection from './components/landing/VideoShowcaseSection'
import ProblemSection from './components/landing/ProblemSection'
import FeaturesSection from './components/landing/FeaturesSection'
import HowItWorksSection from './components/landing/HowItWorksSection'
import ForOwnersSection from './components/landing/ForOwnersSection'
import PilotSection from './components/landing/PilotSection'
import Footer from './components/landing/Footer'

export default function App() {
  return (
    <div className="bg-[#0d0d0d] text-white min-h-screen overflow-x-hidden">
      <Navbar />
      <HeroSection />
      <VideoShowcaseSection />
      <ProblemSection />
      <FeaturesSection />
      <HowItWorksSection />
      <ForOwnersSection />
      <PilotSection />
      <Footer />
    </div>
  )
}
