'use client'
import AnimatedCard from '@/components/AnimatedCard'
import DocPreview from '@/components/DocPreview'
import { IPartnerBank } from '@/models/partnerBank.model'
import { IPartnerDocs } from '@/models/partnerDocs.model'
import type { IUser } from '@/models/user.model'
import type { IVehicle } from '@/models/vehicle.model'
import {AnimatePresence, motion} from "motion/react"
import axios from 'axios'
import { ArrowLeft, Car, CheckCircle, CircleDashed, Clock, FileText, Landmark, ShieldCheck, XCircle } from 'lucide-react'
import { useParams, useRouter } from 'next/navigation'
import React, { Suspense, useEffect, useState } from 'react'

type PartnerReviewResponse = {
    partner: Pick<IUser, 'name' | 'email' | 'partnerStatus'>,
    vehicle: Pick<IVehicle, 'type' | 'number' | 'vehicleModel'>,
    documents: Pick<IPartnerDocs, 'aadharUrl' | 'rcUrl' | 'licenseUrl'>,
    bank: Pick<IPartnerBank, 'accountHolder' | 'accountNumber' | 'ifsc' | 'upi'>
}


function PartnerReviewContent() {
    const {id} = useParams<{ id: string }>()
    const router = useRouter()
    const [data, setData] = useState<PartnerReviewResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [vehicleDetails, setVehicleDetails] = useState<Pick<IVehicle, 'type' | 'number' | 'vehicleModel'> | null>(null)
    const [partnerDocs, setPartnerDocs] = useState<Pick<IPartnerDocs, 'aadharUrl' | 'rcUrl' | 'licenseUrl'> | null>(null)
    const [partnerBankDocs, setPartnerBankDocs] = useState<Pick<IPartnerBank, 'accountHolder' | 'accountNumber' | 
    'ifsc' | 'upi'> | null>(null)
    const [showApprove, setShowApprove] = useState(false)
    const [showReject, setShowReject] = useState(false)
    const [rejectionReason, setRejectionReason] = useState("")

    const handleGetPartner = async () => {
        try {
            const {data: partnerData} = await axios.get<PartnerReviewResponse>(`/api/admin/reviews/partner/${id}`)
            setData(partnerData)
            setVehicleDetails(partnerData.vehicle)
            setPartnerDocs(partnerData.documents)
            setPartnerBankDocs(partnerData.bank)
            setLoading(false)
        } catch (error) {
            console.log(error)
            setLoading(false)
        }
    }

    useEffect(()=> {
        handleGetPartner()
    },[])

    if(loading) {
        return (
            <div className='min-h-screen grid place items-center text-gray-500'>
                Loading Partner...
            </div>
        )
    }

    const handleApprove = async () => {
        setLoading(true)
        try {
            const {data} = await axios.get(`/api/admin/reviews/partner/${id}/approve`)
            console.log(data)
            setLoading(false)
            router.push("/")
        } catch (error) {
            console.log(error)
            setLoading(false)
        }
    }

    const handleReject = async () => {
        setLoading(true)
        try {
            const {data} = await axios.post(`/api/admin/reviews/partner/${id}/reject`,{
                rejectionReason,
            })
            console.log(data)
            setLoading(false)
            router.push("/")
        } catch (error) {
            console.log(error)
            setLoading(false)
        }
    }

  return (
    <div className='min-h-screen bg-linear-to-br from-gray-100 to-gray-200'>
        <div className='sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b'>
        <div className='max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center gap-3 sm:gap-4'>
            <button className='w-10 h-10 shrink-0 rounded-full border flex items-center justify-center hover:bg-gray-100 transition'
            onClick={()=>router.back()}>
                <ArrowLeft size={18}/>
            </button>
            <div className='flex-1 min-w-0'>
                <div className='truncate font-semibold text-lg'>{data?.partner.name}</div>
                <div className='truncate text-xs text-gray-500'>{data?.partner.email}</div>
            </div>
            {
                data?.partner.partnerStatus ==="approved" ? (
                    <div className='shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
                    bg-green-100 text-green-700'>
                        <CheckCircle size={18}/>Approved
                    </div>
                ): data?.partner.partnerStatus==="rejected"? (
                    <div className='shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
                    bg-red-100 text-red-700'>
                        <XCircle size={18}/>Rejected
                    </div>
                ) : (
                    <div className='shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
                    bg-yellow-100 text-yellow-700'>
                        <Clock size={18}/>Pending
                    </div>
                )
            }
        </div>
        </div>

        <main className='mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:gap-8 sm:py-12 lg:grid-cols-3 lg:gap-10'>
            <div className='min-w-0 space-y-6 sm:space-y-8 lg:col-span-2'>
                <AnimatedCard title="Vehicle Details" icon={<Car size={18}/>}>
                <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Vehicle Type</span>
                    <span className='font-semibold'>{vehicleDetails?.type || "-"}</span>
                </div>
                <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Registration Number</span>
                    <span className='font-semibold'>{vehicleDetails?.number || "-"}</span>
                </div>
                <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Vehicle Model</span>
                    <span className='font-semibold'>{vehicleDetails?.vehicleModel || "-"}</span>
                </div>
                </AnimatedCard>

                <AnimatedCard title="Documents" icon={<FileText size={18}/>}>
                <div className='grid grid-cols-1 sm:grid-cols-3 gap-6'>
                    <DocPreview label={"Aadhar"} url={partnerDocs?.aadharUrl}/>
                    <DocPreview label={"Registration Certificate"} url={partnerDocs?.rcUrl}/>
                    <DocPreview label={"Driving License"} url={partnerDocs?.licenseUrl}/>
                </div>
                </AnimatedCard>
            </div>

            <div className='min-w-0 space-y-6 sm:space-y-8'>
                <AnimatedCard title={"Bank Details"} icon={<Landmark size={18}/>}>
                <div className='flex flex-col gap-1 text-sm sm:flex-row sm:justify-between sm:gap-4'>
                    <span className='text-gray-500'>Account Holder: </span>
                    <span className='break-all font-semibold sm:text-right'>{partnerBankDocs?.accountHolder || "-"}</span>
                </div>
                <div className='flex flex-col gap-1 text-sm sm:flex-row sm:justify-between sm:gap-4'>
                    <span className='text-gray-500'>Account Number: </span>
                    <span className='break-all font-semibold sm:text-right'>{partnerBankDocs?.accountNumber || "-"}</span>
                </div>
                <div className='flex flex-col gap-1 text-sm sm:flex-row sm:justify-between sm:gap-4'>
                    <span className='text-gray-500'>IFSC Code: </span>
                    <span className='break-all font-semibold sm:text-right'>{partnerBankDocs?.ifsc || "-"}</span>
                </div>
                <div className='flex flex-col gap-1 text-sm sm:flex-row sm:justify-between sm:gap-4'>
                    <span className='text-gray-500'>UPI: </span>
                    <span className='break-all font-semibold sm:text-right'>{partnerBankDocs?.upi || "-"}</span>
                </div>
                </AnimatedCard>

                {data?.partner?.partnerStatus =="pending" && (
                    <motion.div
                    initial={{opacity:0, y:30}}
                    animate={{opacity:1, y:0}}
                    className='bg-white rounded-4xl p-8 shadow-xl space-y-6'
                    >
                        <div className='flex items-center gap-2 font-semibold'>
                            <ShieldCheck size={18}/>
                            Admin Check
                        </div>
                        <p className='text-sm text-gray-500'>
                            Verify documents carefully before approving.
                        </p>
                        <div className='flex flex-col gap-4'>
                        <button onClick={()=>setShowApprove(true)}
                        className='py-3 rounded-2xl bg-linear-to-r from-black to-gray-800 text-white font-semibold 
                        hover:opacity-90 transition'
                        >Approve
                        </button>
                        <button onClick={()=>setShowReject(true)}
                        className='py-3 rounded-2xl border font-semibold hover:bg-gray-100 transition'
                        >Reject
                        </button>
                        </div>
                    </motion.div>
                )}
            </div>
        </main>

            <AnimatePresence>
                {showApprove && (
                    <motion.div
                    className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4'
                    initial={{opacity:0}}
                    animate={{opacity:1}}
                    exit={{opacity:0}}
                    >
                        <motion.div
                        initial={{opacity:0.9}}
                        animate={{opacity:1}}
                        className='bg-white rounded-3xl p-6 w-full max-w-sm'
                        >
                            <h2 className='text-lg font-bold'>Approve Partner?</h2>
                            <p className='text-sm text-gray-500 mt-2'>Confirm all informaton has been verified.</p>
                            <div className='flex gap-3 mt-6'>
                                <button className='flex-1 py-2 rounded-xl border' 
                                onClick={()=>setShowApprove(false)}>Cancel</button>
                                <button className='flex-1 py-2 rounded-xl bg-black text-white'
                                onClick={handleApprove} disabled={loading}
                                >{loading? <CircleDashed className="text-white animate-spin"/> : "Yes, Approve"}</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showReject && (
                    <motion.div
                    className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4'
                    initial={{opacity:0}}
                    animate={{opacity:1}}
                    exit={{opacity:0}}
                    >
                        <motion.div
                        initial={{opacity:0.9}}
                        animate={{opacity:1}}
                        className='bg-white rounded-3xl p-6 w-full max-w-sm'
                        >
                            <h2 className='text-lg font-bold'>Reject Partner?</h2>
                            <p className='text-sm text-gray-500 mt-2'>
                                <textarea value={rejectionReason}
                                onChange={(e)=>setRejectionReason(e.target.value)}
                                placeholder='Enter rejection reason (required)'
                                className='w-full mt-3 border rounded-xl p-3 text-sm'/>
                            </p>
                            <div className='flex gap-3 mt-6'>
                                <button className='flex-1 py-2 rounded-xl border' 
                                onClick={()=>setShowReject(false)}>Cancel</button>
                                <button className='flex-1 py-2 rounded-xl bg-black text-white'
                                onClick={handleReject}>{loading ? <CircleDashed className="text-white animate-spin"/> : "Reject"}</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

    </div>
  )
}

export default function PartnerReviewPage() {
    return (
        <Suspense fallback={
            <div className='min-h-screen grid place-items-center text-gray-500'>
                Loading Partner...
            </div>
        }>
            <PartnerReviewContent />
        </Suspense>
    )
}