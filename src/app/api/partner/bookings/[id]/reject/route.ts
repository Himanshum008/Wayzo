import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
    req:NextRequest,
    context:{params:Promise<{id:string}>}
) {
    try {
        const id = (await context.params).id
        await connectDb()
        const booking = await Booking.findById(id)

        if(!booking || booking.bookingStatus!=="requested") {
            return NextResponse.json(
                {message:"Invalid"},
                {status:400}
            )
        }

        booking.bookingStatus = "rejected"
        await booking.save()

        return NextResponse.json(
                {success:"rejected"},
                {status:200}
            )
    } catch (error) {
        return NextResponse.json(
                {message:`Reject booking error ${error}`},
                {status:500}
            )
    }
}