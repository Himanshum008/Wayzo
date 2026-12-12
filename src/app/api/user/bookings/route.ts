import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import User from "@/models/user.model";
import Vehicle from "@/models/vehicle.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req:NextRequest) {
    try {
        await connectDb()
        const session = await auth()
        if(!session || !session.user?.email) {
            return Response.json({message:"Unauthorized"},
                {status:400}
            )
        }

        const user = await User.findOne({email:session.user.email})
        if (!user) {
            return NextResponse.json(
                {message:"User not found"},
                {status:404}
            )
        }

        const bookings = await Booking.find({user:user._id})
            .sort({createdAt:-1})
            .populate("user driver")
            .populate({path:"vehicle", model:Vehicle})

        return NextResponse.json(
            bookings,
            {status:200}
        )

    } catch (error) {
        return NextResponse.json(
            {message: `get booking user error ${error}`},
            {status:500}
        )
    }
}