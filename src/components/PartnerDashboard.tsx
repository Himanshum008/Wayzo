'use client'
import { RootState } from '@/redux/store'
import { title } from 'process'
import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import {motion} from "motion/react"
import { ArrowRight, Check, CheckIcon, Clock, Lock, Video } from 'lucide-react'
import { useRouter } from 'next/navigation'
import RejectionCard from './RejectionCard'
import StatusCard from './StatusCard'
import ActionCard from './ActionCard'
import axios from 'axios'
import PricingModel from './PricingModel'
import { IVehicle } from '@/models/vehicle.model'
import GeoUpdater from './GeoUpdater'
import { getSocket } from '@/lib/socket'
import PartnerEarning from './PartnerEarning'


type Step = {
    id:number,
    title:string,
    route?: string
}

type PartnerLocation = {
    latitude: number
    longitude: number
}

const STEPS: Step[] = [
    {id:1, title: "Vehicle", route: "/partner/onboarding/vehicle"},
    {id:2, title: "Documents", route: "/partner/onboarding/documents"},
    {id:3, title: "Bank", route: "/partner/onboarding/bank"},
    {id:4, title: "Review"},
    {id:5, title: "Video KYC"},
    {id:6, title: "Pricing"},
    {id:7, title: "Final Review"},
    {id:8, title: "Live"},
]

const TOTAL_STEPS = STEPS.length;

function PartnerDashboard({partnerId}:{partnerId:string}) {
    const router = useRouter()
    const [activeStep, setActiveStep] = useState(0)
    const [requestLoading, setRequestLoading] = useState(false)
    const [showPricing, setShowingPricing] = useState(false)
    const [vehicleData, setVehicleData] = useState<IVehicle | null>(null)
    const [partnerLocation, setPartnerLocation] = useState<PartnerLocation | null>(null)
    const [isSharingLocation, setIsSharingLocation] = useState(false)
    const [requestingLocation, setRequestingLocation] = useState(false)
    const [locationError, setLocationError] = useState<string | null>(null)

    const {userData} = useSelector((state:RootState)=>state.user)

    useEffect(()=>{
        if(userData?.role !== "partner") {
            return
        }

        getSocket().emit("identity", partnerId)
    },[partnerId, userData?.role])

    useEffect(()=> {
        if(userData) {
            setActiveStep(userData.partnerOnboardingSteps+1)
        }
    },[userData])

    const progressPercentage = ((activeStep-1)/(TOTAL_STEPS-1))*100

    useEffect(()=>{
        if(userData?.role !== "partner") {
            return
        }

        const loadPricing = async()=>{
            try {
                const {data} = await axios.get("/api/partner/onboarding/pricing")
                console.log(data)
                setVehicleData(data)
            } catch (error) {
                console.log(error)
            }
        }

        loadPricing()
    },[userData?.role])

    useEffect(()=>{
        if(userData?.role !== "partner" || vehicleData?.status !== "approved" || !isSharingLocation) {
            setPartnerLocation(null)
            return
        }

        let isActive = true
        const loadLocation = async () => {
            try {
                const {data} = await axios.get<{location:PartnerLocation | null}>("/api/partner/location")
                if(isActive) {
                    setPartnerLocation(data.location)
                }
            } catch (error) {
                if(isActive) {
                    console.error("Failed to load partner location", error)
                }
            }
        }

        void loadLocation()
        const intervalId = window.setInterval(() => {
            void loadLocation()
        }, 5000)

        return () => {
            isActive = false
            window.clearInterval(intervalId)
        }
    },[userData?.role, vehicleData?.status, isSharingLocation])
    
    const goToStep = (step:Step)=> {
        if(step.id==6&& userData?.partnerStatus==="approved" && userData.videoKycStatus==="approved") {
            setShowingPricing(true)
            return;
        }
        if(step.route && step.id<=activeStep) {
            router.push(step.route)
        }
    }

  return (
    <div className='min-h-screen bg-linear-to-br from-gray-100 to-gray-200 px-4 pt-28 pb-20'>
        <div className='max-w-7xl mx-auto space-y-16'>
            <div className=''>
                <h1 className='text-4xl font-bold'>Partner Onboarding</h1>
                <p className='text-gray-600 mt-3'>Complete all steps to activate your account</p>
            </div>

            <div className='bg-white rounded-3xl p-10 shadow-xl border overflow-x-auto'>
                <div className='relative min-w-200'>
                    <div className='absolute top-7 left-0 w-full h-0.75 bg-gray-200 rounded-full' />
                    <motion.div
                    animate={{width:`${progressPercentage}%`}}
                    transition={{duration:0.6}}
                    className='absolute top-7 left-0 h-0.75 bg-black rounded-full'
                    />
                    <div className='relative flex justify-between'>
                        {STEPS.map((s,i)=>{
                            const completed = s.id<activeStep
                            const active = s.id == activeStep
                            const locked = s.id > activeStep

                            return (
                                <motion.div
                                key={s.id}
                                whileHover={!locked ? {scale:1.1} : {}}
                                onClick={()=>goToStep(s)}
                                className='flex flex-col items-center z-10 cursor-pointer'
                                >
                                    <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all
                                    ${completed ? "bg-black text-white" : "border-gray-300 text-gray-400 bg-white"}`}
                                    >
                                        {
                                            completed ? (
                                                <Check size={20}/>
                                            ) : locked?(
                                                <Lock size={20}/>
                                            ): (
                                                s.id
                                            )
                                        }
                                    </div>
                                    <p className='mt-3 text-sm font-semibold text-center'>{s.title}</p>
                                </motion.div>
                            )
                        })}
                    </div>
                </div>
            </div>

            {
                activeStep==4 && userData?.partnerStatus==="rejected" && (
                    <RejectionCard
                    title="Partner Rejected"
                    reason={userData.rejectionReason}
                    actionLabel={`Review and Update`}
                    onAction={()=>{
                        router.push("/partner/onboarding/vehicle")
                    }}
                    />
                )
            }

            {
                activeStep==4 && userData?.partnerStatus==="pending" && (
                    <StatusCard
                    icon={<Clock size={18}/>}
                    title={"Documents under review"}
                    desc={"Admin is verifying your documents."}
                    />
                )
            }

            {
                activeStep==5 && (
                userData?.videoKycStatus==="approved" ? (
                    <StatusCard
                    icon={<Check size={18}/>}
                    title={"Video kyc approved."}
                    desc={"You can now proceed to pricing."}
                    />
                ) : userData?.videoKycStatus==="rejected" ? (
                    <RejectionCard
                    title="Video KYC Rejected"
                    reason={userData?.videoKycRejectionReason}
                    actionLabel={requestLoading ? "Requesting" : "Request Again"}
                    onAction={async()=>{
                        setRequestLoading(true)
                        await axios.get("/api/partner/video-kyc/request")
                        setRequestLoading(false)
                    }}
                    />
                ) : userData?.videoKycStatus==="in_progress" && userData?.videoKycRoomId ? (
                    <ActionCard
                    icon={<Video size={18}/>}
                    title={"Admin started video KYC"}
                    button={"Join Call"}
                    onclick={
                        ()=>router.push(`/video-kyc/${userData?.videoKycRoomId}`)
                    }
                    />
                ) : (
                    <StatusCard
                    icon={<Clock size={18}/>}
                    title="Waiting for Admin"
                    desc="Admin will initiate Video KYC shortly"
                    />
                )
            )
            }

            {
                activeStep==7 && vehicleData?.status=="pending" && (
                    <StatusCard
                    icon={<Clock size={20}/>}
                    title="Pricing Under Review"
                    desc="Admin is reviewing your pricing."
                    />
                )
            }

            {
                activeStep==7 && vehicleData?.status=="rejected" && (
                    <RejectionCard
                    title="Pricing Rejected"
                    reason={vehicleData?.rejectionReason}
                    actionLabel="Edit & Resubmit"
                    onAction={()=>setShowingPricing(true)}
                    />
                )
            }

            {
                activeStep==8 && vehicleData?.status=="approved" && (
                    <motion.div
                    initial={{opacity:0, y:30}}
                    animate={{opacity:1, y:0}}
                    className='bg-black text-white rounded-3xl p-10 shadow-2xl'
                    >
                        <h2 className='text-2xl font-bold'>
                            🚀 You're Live
                        </h2>
                        {!isSharingLocation && (
                            <button
                            type="button"
                            disabled={requestingLocation}
                            onClick={()=>{
                                if(!navigator.geolocation) {
                                    setLocationError("Geolocation is not supported by this browser.")
                                    return
                                }
                                setLocationError(null)
                                setRequestingLocation(true)
                                navigator.geolocation.getCurrentPosition(
                                    () => {
                                        setRequestingLocation(false)
                                        setIsSharingLocation(true)
                                    },
                                    (error) => {
                                        setRequestingLocation(false)
                                        setLocationError(
                                            error.code === 1
                                                ? "Location access was denied. Allow it in your browser settings and try again."
                                                : "Unable to get your location. Please try again."
                                        )
                                    },
                                    {enableHighAccuracy:true, maximumAge:5000}
                                )
                            }}
                            className='mt-4 rounded-xl bg-white px-5 py-3 font-semibold text-black disabled:opacity-60'
                            >
                                {requestingLocation ? "Requesting location..." : "Share live location"}
                            </button>
                        )}
                        {isSharingLocation && <GeoUpdater userId={partnerId}/>}
                        {locationError && (
                            <p className='mt-3 text-sm text-red-300'>{locationError}</p>
                        )}
                        <div className='mt-4 rounded-xl bg-white/10 p-4'>
                            <p className='font-semibold'>Live location</p>
                            {partnerLocation ? (
                                <p className='mt-1 text-sm text-gray-300'>
                                    Latitude: {partnerLocation.latitude.toFixed(6)} · Longitude: {partnerLocation.longitude.toFixed(6)}
                                </p>
                            ) : (
                                <p className='mt-1 text-sm text-gray-300'>
                                    Waiting for your GPS location. Allow location access in your browser.
                                </p>
                            )}
                        </div>

                        <button className='mt-6 bg-white text-black px-6 py-3 rounded-xl font-semibold 
                        flex items-center gap-2' onClick={()=>router.push("/partner/bookings")}>
                            Go to Bookings <ArrowRight size={16}/>
                        </button>
                    </motion.div>
                )
            }

        </div>

        <PartnerEarning/>

        <PricingModel
        open={showPricing}
        onClose={()=>setShowingPricing(false)}
        data={vehicleData}
        />
    </div>
  )
}

export default PartnerDashboard