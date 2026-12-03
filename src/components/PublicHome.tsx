'use client'
import React, { useState } from 'react'
import HeroSection from './HeroSection'
import VehicleSlider from './VehicleSlider'
import AuthModel from './AuthModel'
import { useRouter } from 'next/navigation'

function PublicHome() {
    const [authOpen,setAuthOpen] = useState(false)
    const router = useRouter()
  return (
    <div>
        <HeroSection onAuthRequired={()=>setAuthOpen(true)}/>
        <VehicleSlider />
        <AuthModel
          open={authOpen}
          onClose={()=>setAuthOpen(false)}
          onAuthenticated={()=>router.push("/book")}
          redirectTo="/?bookIntent=1"
        />
    </div>
  )
}

export default PublicHome

