import connectDb from "@/lib/db";
import { sendMail } from "@/lib/sendMail";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const { bookingId } = await req.json();
        const booking = await Booking.findById(bookingId).populate("user")
        if(!booking) {
            return NextResponse.json(
                {message:"Booking not found"},
                {status:400}
            )
        }
        const otp = Math.floor(1000+Math.random()*9000).toString()
        booking.pickUpOtp = otp
        booking.pickUpOtpExpires = new Date(Date.now()+5*60*1000)
        await booking.save()
        if(booking.user.email) {
            await sendMail(
                booking.user.email,
                "Your Pickup OTP - WAYZO",
                `<div style="font-family: sans-serif; padding: 20px">
<h2>Ride OTP</h2>
<p>Your pickup OTP is:</p>
<h1 style="letter-spacing: 6px">${otp}</h1>
<p>This OTP is valid for 5 minutes.</p>
<p>Share this OTP with your driver to start the ride.</p>
<br/>
<b>WAYZO</b>
</div>`
            )
        }
        return NextResponse.json(
            {message:"Pickup OTP sent successfully"},
            {status:200}
        )
    } catch (error) {
        return NextResponse.json(
            {message:"Failed to send pickup OTP"},
            {status:500}
        );
    }
}