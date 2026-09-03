import { asyncHadler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudnairy.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { request } from "express"
import jwt from  "jsonwebtoken"
import mongoose from "mongoose"

const generateAccessAndRefreshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAcessToken()
        const refreshtoken = user.generateRefreshToken()

        user.refreshtoken = refreshtoken
        await user.save({ValidateBeforeSave: false})

        return{accessToken,refreshtoken}
        
    } catch (error) {
        throw new ApiError (500,"something went wrong while generating refreshing and access token")
        
    }
}

const registerUsers = asyncHadler(async (req, res) => {
    //get user details from frontend
    //validation - not empty 
    //check if user already exist : username, email
    //check for img or avatar
    //upload them to cloudinary , avatar 
    //creat user object - crate entry in db
    //remove password and refresh token field from response
    //check for user creation 
    //return res

    console.log("FILES:", req.files)

    const { fullname, email, username, password } = req.body

    if (
        [fullname, email, username, password].some(
            (field) => field?.trim() === ""
        )
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    })

    if (existedUser) {
        throw new ApiError(409, "User with Email or Username already exists")
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    let coverImage
    if (coverImageLocalPath) {
        coverImage = await uploadOnCloudinary(coverImageLocalPath)
    }

    if (!avatar) {
        throw new ApiError(400, "Avatar upload failed")
    }

    const user = await User.create({
        fullname,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        email,
        password,
        username: username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User registered successfully")
    )

})

const loginUser = asyncHadler (async (req, res) =>{
    //req boby -> data
    //username or email
    //find the user 
    //password check
    //access and refresh token
    //send cookies

    const {email, username, password} = req.body

    if(!(username || !email)){
        throw new ApiError (400,"Username or email is required")
    }
    const user = await User.findOne({
        $or: [{username}, {email}]
    })
    if (!user) {
        throw new ApiError  (404, "user not exist")
    }
    const isPasswordValid = await user.isPasswordCorrect (password)

    if (!isPasswordValid) {
        throw new ApiError (401,"Invalid user credentials")
        
    }
    const {accessToken,refreshtoken}= await generateAccessAndRefreshTokens (user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }
    return res.status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken" , refreshtoken , options)
    .json(
        new ApiResponse( 200,
            {
                user:loggedInUser, accessToken,refreshtoken
            },
            "user logged in sucessfully"
            
        )
    )
})
const logOutUser = asyncHadler(async(req,res) =>{
   await User.findByIdAndUpdate(
    req.user._id,
    {
        $set:{
            refreshtoken: undefined
        }
    },
    {
        new: true
    },

   )
    const options = {
        httpOnly: true,
        secure: true
    }
    return res.status(200)
    .clearCookie("accessToken", options)
    .clearCookie("accessToken", options)
    .json(new ApiResponse (200 , {}, "user logout"))
})

const refreshAccessToken = asyncHadler (async (req,res,)=>{
    req.cookies.refreshtoken || req.body.refreshtoken

    if(!incomingRefreshToken){
        throw new ApiError (401, "Unautorized refresh")
    }
    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await User.findById(decodedToken?._id)
        if (!user) {
            throw new ApiError (401, "Invalid refresh token")   
        }
    
        if(incomingRefreshToken !== user?.refreshtoken){
            throw new ApiError(401,"refresh token is expired or used")
        }
    
        const options = {
            httpOnly: true,
            secure: true
        }
    
        await generateAccessAndRefreshTokens (user._id)
    
        return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken",newRefreshToken,options)
        .json(
            new ApiResponse(
                200,
                {accessToken,refreshAccessToken:newRefreshToken },"Access token refreshd"
            )
        )
    } catch (error) {
        throw new ApiError(401,error?.message ||"Invalid refresh token");
        
    }
})

const changeCurrentPassword = asyncHadler(async(req,res)=>{
const {oldPassword, newPassword,} = req.body
const user = await User.findById(req.user?._id)
const isPasswordCorrect = await user.isPasswordCorrect (oldPassword)

if(!isPasswordCorrect){
    throw new ApiError(400, "Invalid old password")
}

await user.save({ValidateBeforeSave: false})

return res 
.status(200)
.json(new ApiError (200,{},"password change sucessfully"))

})

const getCurrentUser = asyncHadler (async(req,res)=>{
    return res.status(200)
    .json(200, req.user,"current user fetched sucessfully")
})

const updateAccountDetails = asyncHadler (async (req,res)=>{
    const{fullname,email} = req.body

    if (!fullname || !email) {
        throw new ApiError(400,"All fields are required")
    }
   const user =  User.findByIdAndUpdate
    (
        req.user?.id,
        {
            $set:{
                fullname,
                email:email
            }
        },
        {new:true}
    ).select("-password")

    return res.status (200
        .json(new ApiError (200,user,"Account dtails sucessfully "))
    )
   
})

const updateUserAvatar = asyncHadler (async (req,res)=>{
    const avatarLocalPath = req.file?.path
    if (!avatarLocalPath){
        throw new ApiError(400, "Avatar file is missing")
    }
    const avatar = await uploadOnCloudinary(avatarLocalPath)

    if (!avatar.url) {

        throw new ApiError(400, "Error while uploadingon avatar ")
    }
    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar: avatar.url
            }
        },
        {new:true}
    ).select("-password")
     return res
        .status(200
        .json(
            new ApiResponse(200,user,"avatar updated sucessfully")
        )
    )
})
const updateUserCoverImage = asyncHadler (async (req,res)=>{
    const coverImageLocalPath = req.file?.path
    if (!coverImageLocalPath){
        throw new ApiError(400, "cover Image file is missing")
    }
    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

    if (!coverImage.url) {

        throw new ApiError(400, "Error while uploadingon avatar ")
    }
   const ussr = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage: coverImage.url
            }
        },
        {new:true}
    ).select("-password")
    return res.status(200
        .json(
            new ApiResponse(200,user,"cover image updated sucessfully")
        )
    )
})


const getUserProfile = asyncHadler(async (req, res) => {
    const { username } = req.params;
    
    if (!username?.trim()) {
        throw new ApiError(400, "Username is missing");
    }

    const channel = await User.aggregate([
        {
            $match: {
                username: username.toLowerCase()
            }
        },

        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },

        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            }
        },

        {
            $addFields: {
                subscribersCount: {
                    $size: "$subscribers"
                },
                channelSubscribedToCount: {
                    $size: "$subscribedTo"
                },
                isSubscribed: {
                    $cond: {
                        if: {
                            $in: [req.user?._id, "$subscribers.subscriber"]
                        },
                        then: true,
                        else: false
                    }
                }
            }
        },

        {
            $project: {
                fullName: 1,
                username: 1,
                subscribersCount: 1,
                channelSubscribedToCount: 1,
                isSubscribed: 1,
                avatar: 1,
                coverImage: 1,
                email: 1
            }
            
        }

    ]);
    
    if (!channel?.length) {
        throw new ApiError(404, "Channel does not exist");
    }

    return res.status(200).json(
        new ApiResponse(200, channel[0], "User channel fetched successfully")
    );
});

const getWatchHistory = asyncHadler(async (req, res) => {
    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: "users", 
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner"
                        }
                    },
                    {
                        $addFields: {
                            owner: {
                                $first: "$owner"
                            }
                        }
                    },
                    {
                        $project: {
                            title: 1,
                            thumbnail: 1,
                            views: 1,
                            createdAt: 1,
                            "owner.fullname": 1,
                            "owner.username": 1,
                            "owner.avatar": 1
                        }
                    }
                ]
            }
        }
    ]);

    if (!user.length) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            user[0].watchHistory,
            "Watch history fetched successfully"
        )
    );
});
export {registerUsers, 
    loginUser, 
    logOutUser, 
    refreshAccessToken ,
    getCurrentUser , 
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserProfile,
    getWatchHistory,
    changeCurrentPassword
}