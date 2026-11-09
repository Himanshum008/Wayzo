import { IUser } from '@/models/user.model'
import { createSlice } from '@reduxjs/toolkit'

// Define a type for the slice state
export interface IUserState {
  userData: IUser | null
}

// Define the initial state using that type
const initialState: IUserState = {
  userData: null
}

export const userSlice = createSlice({
  name: 'user',
  // `createSlice` will infer the state type from the `initialState` argument
  initialState,
  reducers: {
    setUserData: (state, action)=>{
        state.userData = action.payload
    }
  }
})

// Action creators are generated for each case reducer function
export const { setUserData } = userSlice.actions

// Other code such as selectors can use the imported `RootState` type

export default userSlice.reducer