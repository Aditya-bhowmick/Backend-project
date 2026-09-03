import mongoose,{Schema, } from "mongoose";

const tweetschema = new Schema({
    content:{
        type: String,
        require: true
    },
    owner:{
        type: Schema.Types.ObjectId,
        require: true
    }

},
{timestamps:true})
export const tweet = mongoose.model("Tweet",tweetschema)