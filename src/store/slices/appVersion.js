import { createSlice } from "@reduxjs/toolkit"

const initlizeState = {
    version: null,
    isUpdateAvailable: false,
}

const appVersionSlice = createSlice({
    name : "appVersion",
    initialState: initlizeState,
    reducers: {
        setAppVersion(state, action){
            state.version = action.payload;
        },
        setIsUpdateAvailable(state, action){
            state.isUpdateAvailable = action.payload;
        },

    }
})

export const {setAppVersion, setIsUpdateAvailable} = appVersionSlice.actions;
export default appVersionSlice.reducer;