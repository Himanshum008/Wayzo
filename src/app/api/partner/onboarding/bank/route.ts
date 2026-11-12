import { auth } from "@/auth";
import connectDb from "@/lib/db";
import PartnerBank from "@/models/partnerBank.model";
import User from "@/models/user.model";
import { NextRequest } from "next/server";

export async function POST(req:NextRequest) {
    try {
        await connectDb()
        const session = await auth()
        if(!session || !session.user?.email) {
            return Response.json({message:"Unauthorized"},
                {status:400}
            )
        }

        const user = await User.findOne({email:session.user.email})
        if(!user) {
            return Response.json({message: "User not found"},
                {status:400}
            )
        }

        const {accountHolder, accountNumber, upi, ifsc, mobileNumber} = await req.json()
        if(!accountHolder || !accountNumber || !ifsc || !mobileNumber) {
            return Response.json({message: "All bank details are required"},
                {status:400}
            )
        }

        const partnerBank = await PartnerBank.findOneAndUpdate(
            {owner:user._id},
            {$set:{
                accountHolder,
                accountNumber,
                ifsc,
                upi,
                status:"in_process"
            }},
            {upsert:true, new:true, runValidators:true}
        )

        user.mobileNumber = mobileNumber
        if(user.partnerOnboardingSteps<3) {
            user.partnerOnboardingSteps = 3
        }

        await user.save()
        return Response.json(
            {partnerBank},
            {status:201}
        )
    } catch (error) {
        return Response.json(
            {message:`partner bank error ${error}`},
            {status:500}
        )
    }
}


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
        if(!user) {
            return Response.json({message: "User not found"},
                {status:400}
            )
        }

        const partnerBank = await PartnerBank.findOne({owner:user._id})
        return Response.json(
            {partnerBank, mobileNumber: user.mobileNumber}, 
            {status:200}
        )
    } catch (error) {
        return Response.json(
            {message:`partner bank error ${error}`},
            {status:500}
        )       
    }
}