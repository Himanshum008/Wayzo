'use client'
import React, { useRef } from 'react'
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

function page() {
    const {userData} = useSelector((state:RootState)=>state.user)
    const containerRef = useRef<HTMLDivElement>(null)

    const startCall = async ()=>{
        if(!containerRef.current) {
            return null
        }
        try {
            const appId = Number(process.env.NEXT_PUBLIC_ZEGO_APP_ID)
            const serverSecret = process.env.NEXT_PUBLIC_ZEGO_SERVER_SECRET
            const userId = (userData as any)?.id?.toString() ?? 'guest'
            const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
                appId,
                serverSecret!,
                "bhlkjhjh",
                userId,
                "Creator"
            )
            const zp = ZegoUIKitPrebuilt.create(kitToken)
      // start the call
      zp.joinRoom({
        container: containerRef.current,
        scenario: {
          mode: ZegoUIKitPrebuilt.OneONoneCall, // To implement 1-on-1 calls, modify the parameter here to [ZegoUIKitPrebuilt.OneONoneCall].
        },
        showPreJoinView:false
      });
        } catch (error) {
            console.log(error)
        }
    }
  return (
    <div ref={containerRef} className='h-screen'>
        <button onClick={startCall}>Click</button>
    </div>
  )
}

export default page