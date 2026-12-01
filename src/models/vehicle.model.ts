import mongoose from "mongoose";
import { number } from "motion";

export type vehicleTypes = 
    "bike" |
    "car" | 
    "loading" |
    "truck" |
    "auto" 

export interface IVehicle {
    owner: mongoose.Types.ObjectId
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

const vehicleSchema = new mongoose.Schema<IVehicle>({

    owner: {
        type:mongoose.Types.ObjectId,
        ref:"User"
    },
    type: {
        type:String,
        enum: ["bike", "car", "loading", "truck", "auto"],
        required:true
    },
    number: {
        type:String,
        required:true,
        unique:true
    },
    vehicleModel: {
        type:String,
        required:true
    },
    imageUrl: {
        type:String
    },
    baseFare: {
        type:Number
    },
    pricePerKM: {
        type:Number
    },
    waitingCharge: {
        type:Number
    },
    status: {
        type:String,
        enum: ["approved", "rejected", "pending"],
        default:"pending"
    },
    rejectionReason: {
        type:String
    },
    isActive: {
        type:Boolean,
        default: true
    }
},{timestamps:true})

const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", vehicleSchema)
export default Vehicle