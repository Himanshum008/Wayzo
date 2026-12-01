"use client";
import { IUser } from "@/models/user.model";
import { vehicleTypes } from "@/models/vehicle.model";
import axios from "axios";
import { ArrowLeft, CheckCircle, CircleDashed, Clock, ImageIcon, IndianRupee, ShieldCheck, Truck, XCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import {AnimatePresence, motion} from "motion/react"
import AnimatedCard from "@/components/AnimatedCard";

interface IVehicle {
    owner: IUser
    type:vehicleTypes,
    vehicleModel: string,
    number:string,
    imageUrl?:string,
    baseFare?:number,
    pricePerKM?:number,
    waitingCharge?:number,
    status:"approved" | "pending" | "rejected"
    rejectionReason?:string,
    isActive:boolean,
    createdAt:Date,
    updatedAt:Date
}

function VehicleReviewContent() {
  const { id } = useParams();
  const [data, setData] = useState<IVehicle>();
  const router = useRouter()

  const [showApprove, setShowApprove] = useState(false)
  const [showReject, setShowReject] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")
  const [loading, setLoading] = useState(false)

  const handleApprove = async () => {
    setLoading(true)
        try {
            const {data} = await axios.get(`/api/admin/reviews/vehicle/${id}/approve`)
            console.log(data)
            setLoading(false)
            router.push("/")
        } catch (error) {
            console.log(error)
            setLoading(false)
            router.push("/")
        }
    }

    const handleReject = async () => {
      setLoading(true)
        try {
            const {data} = await axios.post(`/api/admin/reviews/vehicle/${id}/reject`,{
                rejectionReason,
            })
            console.log(data)
            setLoading(false)
            router.push("/")
        } catch (error) {
            console.log(error)
            setLoading(false)
            router.push("/")
        }
    }

  useEffect(() => {
    const load = async () => {
      try {
        const result = await axios.get(`/api/admin/reviews/vehicle/${id}`);
        console.log(result);
        setData(result.data);
      } catch (error: any) {
        console.log(error.response.data.message ?? error);
      }
    };
    load();
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center gap-3 sm:gap-4">
          <button
            className="w-10 h-10 shrink-0 rounded-full border flex items-center justify-center hover:bg-gray-100 transition"
            onClick={() => router.back()}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="truncate font-semibold text-lg">
              {data?.owner?.name}
            </div>
            <div className="truncate text-xs text-gray-500">
              {data?.owner?.email}
            </div>
          </div>
          {data?.status === "approved" ? (
            <div className="shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
              bg-green-100 text-green-700">
              <CheckCircle size={18} />
              Approved
            </div>
          ) : data?.status === "rejected" ? (
            <div
              className="shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
                            bg-red-100 text-red-700"
            >
              <XCircle size={18} />
              Rejected
            </div>
          ) : (
            <div
              className="shrink-0 px-2 sm:px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 
                            bg-yellow-100 text-yellow-700"
            >
              <Clock size={18} />
              Pending
            </div>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-12 grid lg:grid-cols-2 gap-12">
        <motion.div
        initial={{opacity:0, y:20}}
        animate={{opacity:1, y:0}}
        className="rounded-3xl overflow-hidden shadow-xl bg-white"
        >
          {data?.imageUrl ? (
            <img src={data.imageUrl} alt="vehicle" className="w-full h-112.5 object-cover"/>
            ) : (
              <div className="h-112.5 grid place-items-center text-gray-300">
                <ImageIcon size={25}/>
              </div>
            )
          }
        </motion.div>
        <div className="space-y-8">
          <AnimatedCard title={"Vehicle Details"} icon={<Truck size={18}/>}>
            <div className='flex justify-between text-sm'>
              <span className='text-gray-500'>Vehicle Type</span>
              <span className='font-semibold'>{data?.type || "-"}</span>
            </div>
            <div className='flex justify-between text-sm'>
                <span className='text-gray-500'>Registration Number</span>
                <span className='font-semibold'>{data?.number || "-"}</span>
            </div>
            <div className='flex justify-between text-sm'>
                <span className='text-gray-500'>Vehicle Model</span>
                <span className='font-semibold'>{data?.vehicleModel || "-"}</span>
            </div>
          </AnimatedCard>

          <AnimatedCard title={"Vehicle Details"} icon={<IndianRupee size={18}/>}>
            <div className='flex justify-between text-sm'>
              <span className='text-gray-500'>Base Fare</span>
              <span className='font-semibold flex items-center'><IndianRupee size={13}/>{data?.baseFare || "-"}</span>
            </div>
            <div className='flex justify-between text-sm'>
                <span className='text-gray-500'>Price Per KM</span>
                <span className='font-semibold flex items-center'><IndianRupee size={13}/>{data?.pricePerKM || "-"}</span>
            </div>
            <div className='flex justify-between text-sm'>
                <span className='text-gray-500'>Waiting Charge</span>
                <span className='font-semibold flex items-center'><IndianRupee size={13}/>{data?.waitingCharge || "-"}</span>
            </div>
          </AnimatedCard>
          {data?.status =="pending" && (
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
                            <h2 className='text-lg font-bold'>Approve Vehivle?</h2>
                            <p className='text-sm text-gray-500 mt-2'>Confirm all informaton has been verified.</p>
                            <div className='flex gap-3 mt-6'>
                                <button className='flex-1 py-2 rounded-xl border' 
                                onClick={()=>setShowApprove(false)}>Cancel</button>
                                <button className='flex-1 py-2 rounded-xl bg-black text-white'
                                onClick={handleApprove} disabled={loading}
                                >{loading ? <CircleDashed className="text-white animate-spin"/> : "Yes, Approve"}</button>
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
                            <h2 className='text-lg font-bold'>Reject Vehicle?</h2>
                            <p className='text-sm text-gray-500 mt-2'>
                                <textarea value={rejectionReason}
                                onChange={(e)=>setRejectionReason(e.target.value)}
                                placeholder='Enter rejection reason (required)'
                                className='w-full mt-3 border rounded-xl p-3 text-sm'/>
                            </p>
                            <div className='flex gap-3 mt-6'>
                                <button className='flex-1 py-2 rounded-xl border' 
                                onClick={()=>setShowReject(false)}>Cancel</button>
                                <button className='flex-1 py-2 rounded-xl bg-black text-white' disabled={loading}
                                onClick={handleReject}>{loading ? <CircleDashed className="text-white animate-spin"/> : "Reject"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

    </div>
  );
}

function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <VehicleReviewContent />
    </Suspense>
  );
}

export default Page;
