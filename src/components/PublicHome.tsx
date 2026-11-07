'use client'
import React, { useState } from 'react'
import HeroSection from './HeroSection'
import VehicleSlider from './VehicleSlider'
import AuthModel from './AuthModel'

function PublicHome() {
    const [authOpen,setAuthOpen] = useState(true)
  return (
    <div>
        <HeroSection />
        <VehicleSlider />
        <AuthModel open={authOpen} onClose={()=>setAuthOpen(false)}/>
    </div>
  )
}

export default PublicHome

