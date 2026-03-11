class ApiResponse {
    constructor(stauscode, data, message = "Success"){
        this.stauscode = stauscode
        this.data = data
        this.message = message
        this.stauscode = stauscode<400

    }
}

export{ApiResponse}