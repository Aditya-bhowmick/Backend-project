import { Router } from "express";
import {
    createPlaylist,
    addVideoToPlaylist,
    updatePlaylist,
    deletplaylist,
    removeVideoFromPlaylist,
    getPlaylistById,
    getUserPlaylists
} from "../controlles/playlist.controller.js"
import {verifyJWT} from "../middlewares/auth.middleware.js"

const router = Router()

router.use(verifyJWT)

router.router("/").post(createPlaylist)

router.route("/:playlistId")
.get(getPlaylistById)
.patch(updatePlaylist)
.delete(deletplaylist)

router.route("add/:videoId/:playlistId").patch(addVideoToPlaylist)
router.route("/remove/:videoId/:playlistId").patch(removeVideoFromPlaylist)
router.route("/user/:userId").get(getUserPlaylists);

export default router
