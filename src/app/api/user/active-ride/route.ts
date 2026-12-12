import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import User from "@/models/user.model";
import Vehicle from "@/models/vehicle.model";
import axios from "axios";
import { NextRequest } from "next/server";
import mongoose from "mongoose";

function isValidGeoCoordinates(coords: unknown): coords is [number, number] {
    if (!Array.isArray(coords) || coords.length !== 2) return false
    const [lon, lat] = coords
    if (typeof lon !== "number" || typeof lat !== "number") return false
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return false
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return false
    if (lon === 0 && lat === 0) return false
    return true
}

async function geocodeAddress(address?: string): Promise<[number, number] | null> {
    if (!address || !address.trim()) return null
    const apiKey = process.env.NEXT_PUBLIC_GEOAPI_API_KEY
    if (!apiKey) return null
    try {
        const { data } = await axios.get("https://api.geoapify.com/v1/geocode/autocomplete", {
            params: {
                text: address.trim(),
                apiKey,
                filter: "countrycode:in",
                limit: 1,
            },
        })
        const coords = data?.features?.[0]?.geometry?.coordinates
        if (!isValidGeoCoordinates(coords)) return null
        return [coords[0], coords[1]]
    } catch {
        return null
    }
}

export async function GET(req: NextRequest) {
    try {
        await connectDb()
        const session = await auth()
        if(!session || !session.user?.email) {
            return Response.json({message:"Unauthorized"},
                {status:401}
            )
        }

        const bookingId = req.nextUrl.searchParams.get("bookingId")
        if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
            return Response.json({message:"Valid bookingId is required"},
                {status:400}
            )
        }

        const user = await User.findOne({email: session.user.email})
        if (!user) {
            return Response.json({message:"User not found"},
                {status:404}
            )
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            user: user._id,
        }).populate("user driver").populate({path:"vehicle", model:Vehicle})

        if (booking) {
            let needsSave = false

            if (!isValidGeoCoordinates(booking.pickUpLocation?.coordinates)) {
                const resolved = await geocodeAddress(booking.pickUpAddress)
                if (resolved) {
                    booking.pickUpLocation = { type: "Point", coordinates: resolved }
                    needsSave = true
                }
            }

            if (!isValidGeoCoordinates(booking.dropLocation?.coordinates)) {
                const resolved = await geocodeAddress(booking.dropAddress)
                if (resolved) {
                    booking.dropLocation = { type: "Point", coordinates: resolved }
                    needsSave = true
                }
            }

            if (needsSave) {
                await booking.save()
            }
        }

        return Response.json(booking,
                {status:200}
            )
    } catch (error) {
        return Response.json({message: `get active ride user error ${error}`},
                {status:500}
            )
    }
}