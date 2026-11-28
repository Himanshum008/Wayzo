import mongoose from "mongoose";
 

export interface IPartnerBank {
    owner: mongoose.Types.ObjectId
    accountHolder: string,
    accountNumber: string,
    ifsc:string,
    upi?:string,
    status:"not_added" | "in_process" | "verified",
    createdAt:Date,
    updatedAt:Date
}

const PartnerBankSchema = new mongoose.Schema<IPartnerBank>({

    owner: {
        type:mongoose.Types.ObjectId,
        ref:"User"
    },
    accountHolder: {
        type:String
    },
    accountNumber: {
        type:String
    },
    ifsc: {
        type:String
    },
    upi: {
        type:String
    },
    status: {
        type:String,
        enum: ["not_added", "in_process", "verified"],
        default:"not_added"
    }
},{timestamps:true})

const PartnerBank = mongoose.models.PartnerBank || mongoose.model("PartnerBank", PartnerBankSchema)
export default PartnerBank