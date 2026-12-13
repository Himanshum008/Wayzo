'use client'
import dynamic from 'next/dynamic'
import React, { useEffect, useState } from 'react'
import {AnimatePresence, motion} from "motion/react"
import axios from 'axios'
import { BookingStatus, IBooking, PaymentStatus } from '@/models/booking.model'
import { ArrowRight, ChevronUp, KeyRound, MapPin, Navigation, Zap } from 'lucide-react'
import PanelContent from '@/components/PanelContent'
import { getSocket } from '@/lib/socket'
import CompletedScreen from '@/components/CompletedScreen'

const LiveRideMap = dynamic(() => import('@/components/LiveRideMap'), {
    ssr: false,
    loading: () => <div className='relative h-full w-full bg-zinc-100' />,
})

const MAP_STATUS: Record<BookingStatus, "arriving" | "ongoing" | "completed"> = {
    idle : "arriving",
    requested : "arriving",
    awaiting_payment : "arriving",
    confirmed : "arriving",
    started : "ongoing",
    completed : "ongoing",
    cancelled : "completed",
    rejected : "completed",
    expired : "completed",
};

const STATUS_LABEL : Record<BookingStatus, {label: string; sublabel:string; dot:string}> = {
    idle: {label: "Awaiting Confirmation", sublabel: "Booking is being processed", dot: "bg-amber-400"},
    requested: {label: "Awaiting Confirmation", sublabel: "Booking is being processed", dot: "bg-amber-400"},
    awaiting_payment: {label: "Payment Pending", sublabel: "Customer payment is pending", dot: "bg-purple-400"},
    confirmed: {label: "Heading to Pickup", sublabel: "Drive to pickup location", dot: "bg-amber-400"},
    started: {label: "Ride in progress", sublabel: "Heading to drop location", dot: "bg-emerald-400"},
    completed: {label: "Ride completed", sublabel: "Trip has ended successfully", dot: "bg-zinc-400"},
    cancelled: {label: "Ride Cancelled", sublabel: "This ride was cancelled", dot: "bg-red-400"},
    rejected: {label: "Ride Rejected", sublabel: "Ride was rejected", dot: "bg-red-400"},
    expired: {label: "Request Expired", sublabel: "Booking timed out", dot: "bg-orange-400"}
};

const PAYMENT_BADGE : Record<PaymentStatus, {label: string; cls:string}> = {
    pending: {label: "Pending", cls: "bg-amber-100 text-amber-700"},
    paid: {label: "Paid", cls: "bg-emerald-100 text-emerald-700"},
    cash: {label: "Cash", cls: "bg-zinc-100 text-zinc-700"},
    failed: {label: "Failed", cls: "bg-red-100 text-red-700"},
}

function isValidGeoCoordinates(coords: unknown): coords is [number, number] {
    if (!Array.isArray(coords) || coords.length !== 2) return false
    const [lon, lat] = coords
    if (typeof lon !== "number" || typeof lat !== "number") return false
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return false
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return false
    if (lon === 0 && lat === 0) return false
    return true
}

async function geocodeAddressFallback(address?: string): Promise<[number, number] | null> {
    if (!address || !address.trim()) return null
    try {
        const { data } = await axios.get("https://api.geoapify.com/v1/geocode/autocomplete", {
            params: {
                text: address.trim(),
                apiKey: process.env.NEXT_PUBLIC_GEOAPI_API_KEY,
                filter: "countrycode:in",
                limit: 1,
            },
        })
        if (!data?.features?.length) return null
        const [lon, lat] = data.features[0].geometry.coordinates
        if (!isValidGeoCoordinates([lon, lat])) return null
        return [lat, lon]
    } catch (error) {
        console.log("geocode fallback error", error)
        return null
    }
}

function ActiveRidePage() {
    const [bookings, setBookings] = useState<IBooking | null>(null)
    const [loading, setLoading] = useState(false)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const [driverPos, setDriverPos] = useState<[number, number] | null>(null)
    const [pickUpPos, setPickUpPos] = useState<[number, number] | null>(null)
    const [dropPos, setDropPos] = useState<[number, number] | null>(null)
    const [distanceToPickUp, setDistanceToPickUp] = useState(0)
    const [distanceToDrop, setDistanceToDrop] = useState(0)
    const [etaToPickUp, setEtaToPickUp] = useState(0)
    const [etaToDrop, setEtaToDrop] = useState(0)
    const [status, setStatus] = useState("")
    const [chatOpen, setChatOpen] = useState(false)
    const [expanded, setExpanded] = useState(false)

    const [otpMode, setOtpMode] = useState(false)
    const [otp, setOtp] = useState("")
    const [loadingOtp, setLoadingOtp] = useState(false)
    const [otpVerified, setOtpVerified] = useState(false)
    const [otpError, setOtpError] = useState("")

    const [dropOtpMode, setDropOtpMode] = useState(false)
    const [dropOtp, setDropOtp] = useState("")
    const [loadingDropOtp, setLoadingDropOtp] = useState(false)
    const [dropOtpError, setDropOtpError] = useState("")

    const handleSendPickUpOtp = async ()=> {
        try {
            const {data} = await axios.post("/api/partner/bookings/otp/pickup/send",{bookingId:bookings?._id})
            console.log(data)
            setOtpMode(true)
        } catch (error) {
            console.log(error)
        }
    }

    const handleSendDropOtp = async ()=> {
        setDropOtp("")
        setDropOtpError("")
        try {
            const {data} = await axios.post("/api/partner/bookings/otp/drop/send",{bookingId:bookings?._id})
            console.log(data)
            setDropOtpMode(true)
        } catch (error) {
            console.log(error)
        }
    }

    const handleVerifyPickUpOtp = async ()=> {
        setLoadingOtp(true)
        try {
            const {data} = await axios.post("/api/partner/bookings/otp/pickup/verify",{bookingId:bookings?._id, otp})
            setOtpVerified(true)
            setLoadingOtp(false)
            setOtpMode(false)
            setStatus("started")
            setBookings(prev => prev ? {...prev, bookingStatus:"started"} : prev)
        } catch (error:any){
            console.log(error)
            setOtpError(error.response.data.message ?? "verification failed")
            setLoadingOtp(false)
        }
    }

    const handleVerifyDropOtp = async ()=> {
        setLoadingDropOtp(true)
        try {
            const {data} = await axios.post("/api/partner/bookings/otp/drop/verify",{bookingId:bookings?._id, otp:dropOtp})
            setLoadingDropOtp(false)
            setDropOtpMode(false)
            setDropOtp("")
            setStatus("completed")
            setBookings(prev => prev ? {...prev, bookingStatus:"completed"} : prev)
        } catch (error:any) {
            console.log(error)
            setDropOtpError(error.response.data.message ?? "verification failed")
            setLoadingDropOtp(false)
        }
    }

    useEffect(()=>{
        async function fetchActiveRide() {
            setLoading(true)
            setErrorMsg(null)
            try {
                const {data} = await axios.get("/api/partner/my-active")
                console.log(data)
                if (!data) {
                    setBookings(null)
                    setPickUpPos(null)
                    setDropPos(null)
                    setErrorMsg("No active ride found.")
                    setLoading(false)
                    return
                }

                setBookings(data)
                setStatus(data.bookingStatus)

                const rawPickUp = data.pickUpLocation?.coordinates
                const rawDrop = data.dropLocation?.coordinates

                const resolvedPickUp: [number, number] | null = isValidGeoCoordinates(rawPickUp)
                    ? [rawPickUp[1], rawPickUp[0]]
                    : await geocodeAddressFallback(data.pickUpAddress)

                const resolvedDrop: [number, number] | null = isValidGeoCoordinates(rawDrop)
                    ? [rawDrop[1], rawDrop[0]]
                    : await geocodeAddressFallback(data.dropAddress)

                if (resolvedPickUp && resolvedDrop) {
                    setPickUpPos(resolvedPickUp)
                    setDropPos(resolvedDrop)
                } else {
                    setPickUpPos(null)
                    setDropPos(null)
                    setErrorMsg("Pickup or drop location coordinates are unavailable for this ride.")
                }
                setLoading(false)
            } catch (error) {
                console.log(error)
                setErrorMsg("Unable to load active ride.")
                setLoading(false)
            }
        }
        fetchActiveRide()
    },[])

    const onChatToggle = () => {
        setChatOpen(prev=>!prev)
    }

    useEffect(()=>{
        const bookingId = bookings?._id
        if(!bookingId || !navigator.geolocation) return;
        const socket = getSocket()
        const watchId = navigator.geolocation.watchPosition((position)=>{
            const lat = position.coords.latitude
            const lon = position.coords.longitude
            setDriverPos([lat, lon])
            socket.emit("driver-update-location", {
                bookingId, latitude:lat, longitude:lon, status:status
            })
        },(error)=>{
            console.log("gps error", error)
        },{
            enableHighAccuracy:true,
            timeout:10000,
            maximumAge:2000
        })
        return ()=> {navigator.geolocation.clearWatch(watchId)}
    },[bookings?._id, status])

    useEffect(()=>{
        const bookingId = bookings?._id
        if(!bookingId) return;
        const socket = getSocket()
        const joinRide = () => {
            socket.emit("join-ride", bookingId)
        }
        const handleDriverLocation = ({latitude, longitude}: {latitude?: number; longitude?: number})=> {
            if (typeof latitude === "number" && typeof longitude === "number") {
                setDriverPos([latitude, longitude])
            }
        }
        joinRide()
        socket.on("connect", joinRide)
        socket.on("driver-location", handleDriverLocation)
        return ()=>{
            socket.off("connect", joinRide)
            socket.off("driver-location", handleDriverLocation)
        }
    },[bookings?._id])

    if(loading) {
            return <div className='h-screen w-full bg-zinc-950 flex items-center justify-center'>
                <div className='flex flex-col items-center gap-4'>
                    <div className='w-12 h-12 rounded-full border-2 border-white/20 border-t-white animate-spin'/>
                    <p className='text-white/40 text-sm tracking-widest uppercase font-medium'>Loading Ride...</p>
                </div>
            </div>
        }

        if(status==="completed" && bookings) {
            return (
                <CompletedScreen booking={bookings} role="partner"/>
            )
        }

        const cfg = STATUS_LABEL[bookings?.bookingStatus! ?? "confirmed"]
        const isActive = ["confirmed", "started"].includes(status)
        const canChat = bookings?.bookingStatus==="confirmed"
        const displayEta = status==="confirmed" ? etaToPickUp : etaToDrop
        const displayDistance = status==="confirmed" ? distanceToPickUp : distanceToDrop
        const paymentStatus = PAYMENT_BADGE[bookings?.paymentStatus! ?? "pending"]
        const panelProps = {isActive, displayEta, displayDistance, cfg, status, bookings, paymentStatus, canChat,
            chatOpen, onChatToggle, currentRole:"driver"}
        

  return (
    <div className='h-screen w-full bg-zinc-100 flex flex-col lg:flex-row overflow-hidden'>
        <div className='relative flex-1 h-full z-0'>
                <LiveRideMap
                    driverLocation={driverPos}
                    pickUpLocation={pickUpPos}
                    dropLocation={dropPos}
                    mapStatus={MAP_STATUS[bookings?.bookingStatus!]}
                    onStats={({distanceToPickUp,etaToPickUp, distanceToDrop, etaToDrop})=>{
                        setDistanceToPickUp(distanceToPickUp)
                        setEtaToPickUp(etaToPickUp)
                        setDistanceToDrop(distanceToDrop)
                        setEtaToDrop(etaToDrop)
                    }}
                />
                <motion.div
                initial={{opacity:0, y:-16}}
                animate={{opacity:1, y:0}}
                transition={{delay:0.3, duration:0.5}}
                className='absolute top-4 left-1/2 -translate-x-1/2 z-500 pointer-events-none'
                >
                    <div className='flex items-center gap-2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg
                    border border-zinc-100'>
                        <span className={`w-2 h-2 rounded-full ${cfg.dot} animate-pulse`}/>
                        <span className='text-xs font-semibold tracking-wide text-zinc-900'>{cfg.label}</span>
                    </div>
                </motion.div>
        </div>

        {/* desktop */}
        
        <motion.div
        initial={{x:60, opacity:0}}
        animate={{x:0, opacity:1}}
        transition={{duration:0.55, ease:[0.22, 1, 0.36, 1]}}
        className='hidden lg:flex w-105 xl:w-115 bg-white border border-zinc-100 flex-col overflow-hidden'
        >
            <div className='bg-zinc-950 px-6 py-5 shrink-0'>
                <p className='text-zinc-500 text-[10px] tracking-[0.2em] uppercase font-semibold mb-1'>Driver Panel</p>

                <div className='flex items-center justify-center'>
                    <h1 className='text-white text-xl font-bold'>Active Ride</h1>
                    {isActive && (
                        <div className='flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full'>
                            <Zap size={12} className='text-amber-400'/>
                            <span className='text-white text-xs font-semibold'>{Math.round(displayEta)} min</span>
                        </div>
                    )}
                </div>
            </div>
            <div className='flex-1 flex flex-col overflow-hidden'>
                <div className="flex-1 overflow-y-auto scrollbar-hide">
                    <PanelContent {...panelProps}/>
                </div>

                <div className='shrink-0 border-t border-zinc-100 bg-white px-5 py-4'>
                    <AnimatePresence mode='wait'>
                        {status==="confirmed" && !otpMode && !otpVerified && (
                            <motion.button
                            key="arrived"
                            onClick={()=>{
                                handleSendPickUpOtp()
                            }}
                            initial={{opacity:0, y:6}}
                            animate={{opacity:1, y:0}}
                            exit={{opacity:0, y:-6}}
                            className='w-full bg-zinc-900 hover:bg-zinc-800 active:scale[0.97] text-white py-4 rounded-2xl
                            font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2'
                            >
                                <MapPin size={15}/>I've arrived at Pickup<ArrowRight size={15} className='ml-1'/>

                            </motion.button>
                        )}

                        {status==="confirmed" && otpMode && !otpVerified && (
                            <motion.div
                            initial={{opacity:0, y:10, scale:0.98}} 
                            animate={{opacity:1, y:0, scale:1}}
                            exit={{opacity:0, y:-10, scale:0.98}}
                            transition={{duration:0.3}}
                            className='bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden'
                            >
                                <div className='bg-zinc-950 px-4 py-3 flex items-center'>
                                    <KeyRound size={14} className='text-amber-400'/>
                                    <p className='text-white text-xs font-bold tracking-wide uppercase'>Enter Customer OTP</p>
                                </div>
                                <div className='p-4 space-y-4'>
                                    <p className='text-xs text-zinc-500'>Ask the customer for their 4-digit OTP to start the ride</p>
                                    <div className='flex justify-center'>
                                        <input type="text" 
                                        onChange={e=>{setOtp(e.target.value.replace(/\D/g, "")); setOtpError("");}}
                                        placeholder='. . . .'
                                        className='w-48 border-2 border-zinc-200 focus:border-zinc-900 rounded-xl px-4 py-3
                                        text-center text-2xl tracking-[0.5em] font-black outline-none transition-colors'
                                        />
                                    </div>

                                    {otpError && (
                                        <motion.p
                                        initial={{opacity:0}}
                                        animate={{opacity:1}}
                                        className='text-red-500 text-xs text-center font-medium'
                                        >{otpError}
                                    </motion.p>
                                    )}

                                    <div className='flex gap-2'>
                                        <button
                                        onClick={()=>{setOtpMode(false); setOtp(""); setOtpError("")}}
                                        className='flex-1 border border-zinc-200 bg-white text-zinc-700 py-2.5 rounded-xl text-sm
                                        font-semibold active:scale:[0.97] transition-all'
                                        >Cancel</button>

                                        <button
                                        onClick={()=>{handleVerifyPickUpOtp()}} disabled={loadingOtp || otp.length<4}
                                        className='flex-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 
                                        text-white py-2.5 rounded-xl text-sm font-bold active:scale:[0.97] transition-all'
                                        >{loadingOtp ? <span className='flex items-center justify-center gap-2'>Verifying...</span>
                                            : <span >Verify</span>
                                        }</button>
                                    </div>
                                </div>
                            </motion.div>
                        )} 

                        {status==="started" && !dropOtpMode && (
                            <motion.button
                            key="arrived"
                            onClick={()=>{
                                handleSendDropOtp()
                            }}
                            initial={{opacity:0, y:6}}
                            animate={{opacity:1, y:0}}
                            exit={{opacity:0, y:-6}}
                            className='w-full bg-zinc-900 hover:bg-zinc-800 active:scale[0.97] text-white py-4 rounded-2xl
                            font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2'
                            >
                                <Navigation size={15}/>Mark as Dropped <ArrowRight size={15} className='ml-1'/>

                            </motion.button>
                        )}

                        {status==="started" && dropOtpMode && (
                            <motion.div
                            initial={{opacity:0, y:10, scale:0.98}} 
                            animate={{opacity:1, y:0, scale:1}}
                            exit={{opacity:0, y:-10, scale:0.98}}
                            transition={{duration:0.3}}
                            className='bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden'
                            >
                                <div className='bg-zinc-950 px-4 py-3 flex items-center'>
                                    <KeyRound size={14} className='text-amber-400'/>
                                    <p className='text-white text-xs font-bold tracking-wide uppercase'>Enter Customer OTP</p>
                                </div>
                                <div className='p-4 space-y-4'>
                                    <p className='text-xs text-zinc-500'>Ask the customer for their 4-digit OTP to complete the ride</p>
                                    <div className='flex justify-center'>
                                        <input type="text" inputMode="numeric" maxLength={4}
                                        onChange={e=>{setDropOtp(e.target.value.replace(/\D/g, "").slice(0, 4)); setDropOtpError("");}}
                                        placeholder='. . . .'
                                        className='w-48 border-2 border-zinc-200 focus:border-zinc-900 rounded-xl px-4 py-3
                                        text-center text-2xl tracking-[0.5em] font-black outline-none transition-colors'
                                        />
                                    </div>

                                    {dropOtpError && (
                                        <motion.p
                                        initial={{opacity:0}}
                                        animate={{opacity:1}}
                                        className='text-red-500 text-xs text-center font-medium'
                                        >{dropOtpError}
                                    </motion.p>
                                    )}

                                    <div className='flex gap-2'>
                                        <button
                                        onClick={()=>{setDropOtpMode(false); setDropOtp(""); setDropOtpError("")}}
                                        className='flex-1 border border-zinc-200 bg-white text-zinc-700 py-2.5 rounded-xl text-sm
                                        font-semibold active:scale:[0.97] transition-all'
                                        >Cancel</button>

                                        <button
                                        onClick={()=>{handleVerifyDropOtp()}} disabled={loadingDropOtp || dropOtp.length!==4}
                                        className='flex-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 
                                        text-white py-2.5 rounded-xl text-sm font-bold active:scale:[0.97] transition-all'
                                        >{loadingDropOtp ? <span className='flex items-center justify-center gap-2'>Verifying...</span>
                                            : <span >Verify OTP</span>
                                        }</button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

            </div>
        </motion.div>

        {/* mobile view */}

        <div className='lg:hidden fixed bottom-0 left-0 right-0 z-20 pointer-events-none'>
            <motion.div
            className={`bg-white rounded-t-3xl shadow-2xl pointer-events-auto overflow-hidden flex flex-col`}
            animate={{height:expanded ? "82vh" : 142}}
            transition={{type:"spring", stiffness:320, damping:38}}
            >
                <div className='shrink-0 cursor-pointer select-none' onClick={()=>setExpanded(p=>!p)}>
                    <div className='pt-3 pb-1'>
                        <div className='w-10 h-1 bg-zinc-200 rounded-full mx-auto'/>
                    </div>
                    <div className='px-5 py-3 flex items-center justify-between'>
                        <div className='flex items-center gap-3'>
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg.dot}`}/>
                            <div>
                                <p className='text-sm font-bold text-zinc-900 leading-tight'>{cfg.label}</p>
                                <p className='text-xs text-zinc-400 leading-tight'>{cfg.sublabel}</p>
                            </div>
                        </div>

                        <div className='flex items-center gap-3'>
                            {isActive && (
                                <div className='text-right'>
                                    <p className='text-2xl font-black text-zinc-900 leading-none'>{Math.round(displayEta)}</p>
                                    <p className='text-[10px] text-zinc-400 tracking-wider'>min</p>
                                </div> 
                            )}
                            <motion.div
                            animate={{rotate:expanded ? 180 : 0}}
                            transition={{duration:0.28}}
                            className='w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center'
                            >
                                <ChevronUp size={16} className='text-zinc-600'/>
                            </motion.div>
                        </div>
                    </div>

                    <div className='h-px bg-zinc-100 mx-5'/>
                </div>
                <div className='flex-1 overflow-y-auto min-h-0'>
                    <PanelContent {...panelProps}/>
                </div>

                <div className='shrink-0 border-t border-zinc-100 bg-white px-5 py-4'>
                    <AnimatePresence mode='wait'>
                        {status==="confirmed" && !otpMode && !otpVerified && (
                            <motion.button
                            key="arrived"
                            onClick={()=>{
                                handleSendPickUpOtp()
                            }}
                            initial={{opacity:0, y:6}}
                            animate={{opacity:1, y:0}}
                            exit={{opacity:0, y:-6}}
                            className='w-full bg-zinc-900 hover:bg-zinc-800 active:scale[0.97] text-white py-4 rounded-2xl
                            font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2'
                            >
                                <MapPin size={15}/>I've arrived at Pickup<ArrowRight size={15} className='ml-1'/>

                            </motion.button>
                        )}

                        {status==="confirmed" && otpMode && !otpVerified && (
                            <motion.div
                            initial={{opacity:0, y:10, scale:0.98}} 
                            animate={{opacity:1, y:0, scale:1}}
                            exit={{opacity:0, y:-10, scale:0.98}}
                            transition={{duration:0.3}}
                            className='bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden'
                            >
                                <div className='bg-zinc-950 px-4 py-3 flex items-center'>
                                    <KeyRound size={14} className='text-amber-400'/>
                                    <p className='text-white text-xs font-bold tracking-wide uppercase'>Enter Customer OTP</p>
                                </div>
                                <div className='p-4 space-y-4'>
                                    <p className='text-xs text-zinc-500'>Ask the customer for their 4-digit OTP to start the ride</p>
                                    <div className='flex justify-center'>
                                        <input type="text" 
                                        onChange={e=>{setOtp(e.target.value.replace(/\D/g, "")); setOtpError("");}}
                                        placeholder='. . . .'
                                        className='w-48 border-2 border-zinc-200 focus:border-zinc-900 rounded-xl px-4 py-3
                                        text-center text-2xl tracking-[0.5em] font-black outline-none transition-colors'
                                        />
                                    </div>

                                    {otpError && (
                                        <motion.p
                                        initial={{opacity:0}}
                                        animate={{opacity:1}}
                                        className='text-red-500 text-xs text-center font-medium'
                                        >{otpError}
                                    </motion.p>
                                    )}

                                    <div className='flex gap-2'>
                                        <button
                                        onClick={()=>{setOtpMode(false); setOtp(""); setOtpError("")}}
                                        className='flex-1 border border-zinc-200 bg-white text-zinc-700 py-2.5 rounded-xl text-sm
                                        font-semibold active:scale:[0.97] transition-all'
                                        >Cancel</button>

                                        <button
                                        onClick={()=>{handleVerifyPickUpOtp()}} disabled={loadingOtp || otp.length<4}
                                        className='flex-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 
                                        text-white py-2.5 rounded-xl text-sm font-bold active:scale:[0.97] transition-all'
                                        >{loadingOtp ? <span className='flex items-center justify-center gap-2'>Verifying...</span>
                                            : <span >Verify</span>
                                        }</button>
                                    </div>
                                </div>
                            </motion.div>
                        )} 

                        {status==="started" && !dropOtpMode && (
                            <motion.button
                            key="drop"
                            onClick={()=>{
                                handleSendDropOtp()
                            }}
                            initial={{opacity:0, y:6}}
                            animate={{opacity:1, y:0}}
                            exit={{opacity:0, y:-6}}
                            className='w-full bg-zinc-900 hover:bg-zinc-800 active:scale[0.97] text-white py-4 rounded-2xl
                            font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2'
                            >
                                <Navigation size={15}/>Mark as Dropped <ArrowRight size={15} className='ml-1'/>

                            </motion.button>
                        )}

                        {status==="started" && dropOtpMode && (
                            <motion.div
                            initial={{opacity:0, y:10, scale:0.98}} 
                            animate={{opacity:1, y:0, scale:1}}
                            exit={{opacity:0, y:-10, scale:0.98}}
                            transition={{duration:0.3}}
                            className='bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden'
                            >
                                <div className='bg-zinc-950 px-4 py-3 flex items-center'>
                                    <KeyRound size={14} className='text-amber-400'/>
                                    <p className='text-white text-xs font-bold tracking-wide uppercase'>Enter Customer OTP</p>
                                </div>
                                <div className='p-4 space-y-4'>
                                    <p className='text-xs text-zinc-500'>Ask the customer for their 4-digit OTP to complete the ride</p>
                                    <div className='flex justify-center'>
                                        <input type="text" inputMode="numeric" maxLength={4}
                                        onChange={e=>{setDropOtp(e.target.value.replace(/\D/g, "").slice(0, 4)); setDropOtpError("");}}
                                        placeholder='. . . .'
                                        className='w-48 border-2 border-zinc-200 focus:border-zinc-900 rounded-xl px-4 py-3
                                        text-center text-2xl tracking-[0.5em] font-black outline-none transition-colors'
                                        />
                                    </div>

                                    {dropOtpError && (
                                        <motion.p
                                        initial={{opacity:0}}
                                        animate={{opacity:1}}
                                        className='text-red-500 text-xs text-center font-medium'
                                        >{dropOtpError}
                                    </motion.p>
                                    )}

                                    <div className='flex gap-2'>
                                        <button
                                        onClick={()=>{setDropOtpMode(false); setDropOtp(""); setDropOtpError("")}}
                                        className='flex-1 border border-zinc-200 bg-white text-zinc-700 py-2.5 rounded-xl text-sm
                                        font-semibold active:scale:[0.97] transition-all'
                                        >Cancel</button>

                                        <button
                                        onClick={()=>{handleVerifyDropOtp()}} disabled={loadingDropOtp || dropOtp.length!==4}
                                        className='flex-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 
                                        text-white py-2.5 rounded-xl text-sm font-bold active:scale:[0.97] transition-all'
                                        >{loadingDropOtp ? <span className='flex items-center justify-center gap-2'>Verifying...</span>
                                            : <span >Verify</span>
                                        }</button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

            </motion.div>
        </div>

    </div>
  )
}

export default ActiveRidePage
