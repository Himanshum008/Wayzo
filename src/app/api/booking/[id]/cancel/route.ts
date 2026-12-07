import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
    req:NextRequest,
    context:{params:Promise<{id:string}>}
) {
    try {
        const session = await auth()
        if(!session?.user?.id) {
            return NextResponse.json(
                {message:"Unauthorized"},
                {status:401}
            )
        }

        const id = (await context.params).id
        await connectDb()
        const booking = await Booking.findOneAndDelete(
            {_id:id, user:session.user.id, bookingStatus:"requested"}
        )

        if(!booking) {
            return NextResponse.json(
                {message:"Booking is no longer pending or could not be found."},
                {status:409}
            )
        }

        return NextResponse.json(
                {success:true},
                {status:200}
            )
    } catch (error) {
        return NextResponse.json(
                {message:`Cancel booking error ${error}`},
                {status:500}
            )
    }
}