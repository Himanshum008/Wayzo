import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const { bookingId, otp } = await req.json();
        const booking = await Booking.findById(bookingId).populate("user")
        if(!booking) {
            return NextResponse.json(
                {message:"Booking not found"},
                {status:400}
            )
        }

        if(!booking.dropOtp) {
            return NextResponse.json(
                {message:"Drop OTP is not generated"},
                {status:400}
            )
        }

        if(booking.dropOtp !== otp) {
            return NextResponse.json(
                {message:"Invalid drop OTP"},
                {status:400}
            )
        }
        
        if(!booking.dropOtpExpires || booking.dropOtpExpires < new Date()) {
            return NextResponse.json(
                {message:"Drop OTP has expired"},
                {status:400}
            )
        }

        if(booking.paymentStatus==="cash") {
            const adminCommission = booking.fare*0.10
            const partnerAmount = booking.fare-adminCommission
            booking.adminCommission = adminCommission
            booking.partnerAmount = partnerAmount
        }

        booking.paymentStatus = "paid"
        booking.bookingStatus = "completed"
        booking.dropOtp=""
        booking.dropOtpExpires=undefined
        await booking.save()
        
        return NextResponse.json(
            {message:"Drop OTP verified successfully"},
            {status:200}
        )
    } catch (error) {
        return NextResponse.json(
            {message:"Failed to verify drop OTP"},
            {status:500}
        );
    }
}