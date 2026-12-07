'use client'
import React, { Suspense, useState } from 'react'
import {AnimatePresence, motion} from "motion/react"
import { ArrowRight, Bike, Car, Clock, CreditCard, IndianRupee, MapPin, Navigation, ShieldCheck, Truck } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import axios from 'axios'

const VEHICLE_META:any = {
  bike: {label: "Bike", Icon:Bike},
  auto: {label: "Auto", Icon:Car},
  car: {label: "Car", Icon:Car},
  loading: {label: "Truck", Icon:Truck},
  truck: {label: "Truck", Icon:Truck},
}

type Status = "idle" | "requested" | "awaiting_payment" | "confirmed" | "started" | "completed" | "cancelled" | "rejected" | "expired";

function CheckoutPageContent() {
    const router = useRouter()
    const params = useSearchParams()
    
    const vehicle = params.get("vehicle") || ""
    const driverId = params.get("driverId") || ""
    const vehicleId = params.get("vehicleId") || ""
    const mobile = params.get("mobile") || ""
    const [pickUp, setPickUp] = useState(params.get("pickUp") || "")
    const [drop, setDrop] = useState(params.get("drop") || "")
    const pickUpLat = Number(params.get("pickupLat"))
    const pickUpLon = Number(params.get("pickupLon"))
    const dropLat = Number(params.get("dropLat"))
    const dropLon = Number(params.get("dropLon"))
    const fare = params.get("fare") || ""
    const {Icon, label} = VEHICLE_META[vehicle]

    const [status, setStatus] = useState<Status>("idle")

    const handleRequestBooking = async ()=>{
        try {
            console.log(dropLat)
            const {data} = await axios.post("/api/booking/create", {
                driverId, 
                vehicleId, 
                pickUpAddress:pickUp,
                dropAddress:drop,
                pickUpLocation:{
                    type:"Point",
                    coordinates:[pickUpLon, pickUpLat]
                },
                dropLocation:{
                    type:"Point",
                    coordinates:[dropLon, dropLat]
                },
                fare,
                mobileNumber:mobile
            })
            console.log(data)
        } catch (error:any) {
            console.log(error.response.data.message)
        }
    }

  return (
    <div className='min-h-screen bg-zinc-100 px-4 py-12'>
        <div className='relative max-w-6xl mx-auto z-10'>
            <motion.div
            initial={{opacity:0, y:16}}
            animate={{opacity:1, y:0}}
            transition={{duration:0.5, ease: [0.22, 1, 0.36, 1]}}
            className='mb-10'
            >
                <div className='flex items-center gap-2 mb-2'>
                    <div className='h-px w-8 bg-zinc-900'/>
                    <span className='text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400'>Booking</span>
                </div>
                <h1 className='text-4xl font-black tracking-tight text-zinc-900'>Checkout</h1>
                <p className='text-zinc-400 text-sm mt-1.5 font-medium'>Review your ride and confirm</p>
            </motion.div>
            <div className='grid lg:grid-cols-2 gap-6'>
                <motion.div
                initial={{opacity:0, y:20}}
                animate={{opacity:1, y:0}}
                transition={{delay:0.08, duration:0.5, ease: [0.22, 1, 0.36, 1]}}
                className='bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.07)]'
                >
                    <div className='h-1 bg-zinc-900'/>
                    <div className='p-8 sm:p-10'>
                        <div className='flex items-center justify-between mb-8'>
                            <div>
                                <div className='text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400
                                mb-1'>Selected Vehicles</div>
                                <div className='text-3xl font-black tracking-tight text-zinc-900'>{vehicle}</div>
                            </div>
                            <div className='w-16 h-16 flex items-center justify-center bg-zinc-900 rounded-2xl shadow-lg'>
                                <Icon size={28} className={"text-white"}/>
                            </div>
                        </div>
                        <div className='bg-zinc-50 border border-zinc-100 rounded-2xl overflow-hidden mb-8'>
                            <div className='flex gap-4 px-5 py-4 border-b border-zinc-100'>
                                <div>
                                    <div className='w-3 h-3 rounded-full bg-zinc-900 border-2 border-white ring ring-zinc-300'/>
                                    <div className='w-px flex-1 bg-zinc-300 my-1' style={{minHeight:12}}/>
                                </div>
                                <div className='flex-1 min-w-0'>
                                    <div className='text-[9px] font-black uppercase tracking-[0.18em]
                                    text-zinc-400 mb-0.5'>Pickup</div>
                                    <div className='text-sm font-semibold text-zinc-900 leading-snug truncate'>{pickUp}</div>
                                </div>
                                <MapPin size={14} className='text-zinc-400 shrink-0 mt-1'/>
                            </div>

                            <div className='flex gap-4 px-5 py-4 border-b border-zinc-100'>
                                <div>
                                    <div className='w-3 h-3 rounded-full bg-zinc-900 border-2 border-white ring ring-zinc-300'/>
                                </div>
                                <div className='flex-1 min-w-0'>
                                    <div className='text-[9px] font-black uppercase tracking-[0.18em]
                                    text-zinc-400 mb-0.5'>Drop</div>
                                    <div className='text-sm font-semibold text-zinc-900 leading-snug truncate'>{drop}</div>
                                </div>
                                <Navigation size={14} className='text-zinc-400 shrink-0 mt-1'/>
                            </div>
                        </div>

                        <div className='flex items-end justify-between pt-6 border-t border-zinc-100'>
                            <div>
                                <p className='text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400 mb-1'>Total Fare</p>
                                <p className='text-zinc-400 text-xs font-medium'>Includes base + distance charges</p>
                            </div>

                            <motion.div
                            initial={{scale:0.8, opacity:0}}
                            animate={{scale:1, opacity:1}}
                            transition={{delay:0.3, type:"spring", stiffness:200}}
                            className='flex items-baseline gap-1'
                            >
                                <span className='text-zinc-400 text-lg font-black'><IndianRupee /></span>
                                <span className='text-zinc-900 text-5xl font-black tracking-tight leading-none'>{fare}</span>
                            </motion.div>
                        </div>

                    </div>
                </motion.div>

                <motion.div
                initial={{opacity:0, y:20}}
                animate={{opacity:1, y:0}}
                transition={{delay:0.14, duration:0.5, ease:[0.22, 1, 0.36, 1]}}
                className='bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.07)]'
                >
                    <div className='h-1 bg-zinc-900'/>
                    
                    <div className='flex-1 p-8 sm:p-10 flex flex-col'>
                        <AnimatePresence mode='wait'>
                            {status=="idle" && (
                                <motion.div
                                key="idle"
                                initial={{opacity:0, y:12}}
                                animate={{opacity:1, y:0}}
                                exit={{opacity:0, y:12}}
                                transition={{duration:0.3}}
                                className='flex flex-col flex-1 justify-between'
                                >
                                    <div>
                                        <p className='text-[10px] font-black uppercase tracking-[0.18em] 
                                        text-zinc-400 mb-1'>Ready to go?</p>
                                        <h3 className='text-2xl font-black text-zinc-900 mb-6'>Confirm Your Ride</h3>
                                        <div className='bg-zinc-50 border-zinc-100 rounded-2xl p-5 space-y-3'>
                                            {
                                                [
                                                    {icon: <Clock size={14}/>, text: "Driver will respond within 2-5 minutes"},
                                                    {icon: <ShieldCheck size={14} />, text: "Verified & insured drivers"},
                                                    {icon:<CreditCard size={14} />, text: "Pay after driver accepts"},
                                                ].map((item, i)=>(
                                                    <div key={i} className='flex items-center gap-3'>
                                                        <div className='w-7 h-7 rounded-xl bg-zinc-200 flex items-center
                                                        justify-center text-zinc-600 shrink-0'>{item.icon}</div>
                                                        <p className='text-zinc-500 text-xs font-medium'>{item.text}</p>
                                                    </div>
                                                ))
                                            }
                                        </div>
                                    </div>
                                    <motion.button
                                    whileTap={{scale:0.97}}
                                    whileHover={{scale:1.02}}
                                    onClick={handleRequestBooking}
                                    className='w-full h-14 mt-8 bg-zinc-900 hover:bg-black disabled:opacity-40 text-white
                                    font-black text-sm rounded-2xl flex items-center justify-center gap-2.5 transition-colors shadow-md'
                                    >
                                        <span>Request Ride</span><ArrowRight size={15} />
                                    </motion.button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        
                    </div>

                </motion.div>
            </div>
        </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<div className='min-h-screen bg-zinc-100' />}>
      <CheckoutPageContent />
    </Suspense>
  )
}