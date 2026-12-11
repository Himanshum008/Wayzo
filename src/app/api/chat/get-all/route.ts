import connectDb from "@/lib/db";
import chatMessage from "@/models/chatMessage.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req:NextRequest) {
    try {
        await connectDb()
        const {bookingId, sender, text} = await req.json()
        const msgs = await chatMessage.find({
            bookingId
        }).sort({createdAt:-1})
        return NextResponse.json(
            msgs,
            {status:200}
        )
    } catch (error) {
        return NextResponse.json(
            {message: `get message error ${error}`},
            {status:500}
        )
    }
}