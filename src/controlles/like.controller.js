import mongoose, {isValidObjectId} from "mongoose";
import{Like} from "../models/like.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse, ApiResponsed} from "../utils/ApiResponse.js"
import {asyncHadler} from "../utils/asyncHandler.js"
import e from "cors";

const toggleVideolike = asyncHadler (async (req, res) => {
    const { videoId } = req.params
    const userId = req.user?._id

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid video Id")
    }

    const existLike = await Like.findOne({
        video: videoId,
        likedBy: userId
    })

    if (existLike) {
        await Like.findByIdAndDelete(existLike._id);

        return res.status(200).json(
            new ApiResponse(200, {}, "Video unliked")
        )
    }

    const newLike = await Like.create({
        video: videoId,
        likedBy: userId
    })
    return res.status(201).json(
        new ApiResponse(201, newLike, "Video liked")
    )
});

const toggleCommentlike = asyncHadler(async(req, res)=>{
    const {commentId} = req.params
    const userId = req.user?._id

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError (400, "Invalid comment id")
    }

    const existCommentLike = await Like.findOne({
        comment: commentId,
        likedBy: userId

    })
    if(existLike){
        await Like.findByIdAndDelete (existCommentLike._id)
        return res.status(200).json(
            new ApiResponse(200, {}, "Comment unliked")
        )
    }

    const newCommentLike  = await Like.create ({
        comment:commentId,
        LikedBy: userId
    })

    return res.status(201).json(
        new ApiResponse (201, newCommentLike , "Comment Liked")
    )
})

const toggleTweetlike = asyncHadler(async(req, res)=>{
    const {tweetId}  = req.param
    const {userId} = req.user?._id

    if(!mongoose.Types.ObjectId.isValid(tweetId)){
        throw new ApiError (400,"Tweet id is unvalid")
    }

    const existTweetLike = await Like.findOne(existTweetLike._id)({
        tweet : tweetId,
        likedBy : userId
    })

    if(existTweetLike){
        await Like.findByIdAndDelete(existTweetLike._id)
        return res.status(200).json(
            new ApiResponse(200, {}, "Tweet unliked")
        )
    }
    const newTweetLike  = await Like.create ({
        tweet:tweetId,
        LikedBy: userId
    })

    return res.status(201).json(
        new ApiResponse (201, newTweetLike , " tweet liked")
    )

})

const getLikeVideos = asyncHandler(async (req, res) => {
    const userId = req.user?._id;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    
    const likes = await Like.find({
        likedBy: userId,
        video: { $ne: null }
    })
    .populate("video")
    .skip(skip)
    .limit(limit);

    const videos = likes.map(like => like.video);

    return res.status(200).json(
        new ApiResponse(200, videos, "Liked videos fetched successfully")
    )
})
export{
    toggleVideolike,
    toggleCommentlike,
    toggleTweetlike,
    getLikeVideos
}