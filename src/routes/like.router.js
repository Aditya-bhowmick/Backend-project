import { Router } from "express";

import { 
    toggleVideolike, 
    toggleCommentlike, 
    toggleTweetlike, 
    getLikeVideos 
} from "../controllers/like.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.route("/toggle/v/:videoId").post(toggleVideolike);
router.route("/toggle/c/:commentId").post(toggleCommentlike);
router.route("/toggle/t/:tweetId").post(toggleTweetlike);

router.route("/videos").get(getLikeVideos);

export default router;