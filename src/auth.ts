import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import connectDb from "./lib/db"
import User from "./models/user.model"
import bcrypt from "bcrypt"
import Google from "next-auth/providers/google"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: {
            type:"email",
            label: "Email",
            placeholder: "johndoe@gmail.com"
        },
        password: { 
            label: "Password", 
            type: "password",
            placeholder:"******", 
        },
      },
      async authorize(credentials, request) {
        if(!credentials.email || !credentials.password) {
            throw Error("Missing credentials.")
        }
        const email = credentials.email;
        const password = credentials.password as string;
        await connectDb()
        const user = await User.findOne({email})
        if(!user) {
            throw Error("user does not exist!")
        }
        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch) {
            throw Error("Incorrect password!")
        }
        return {
            id: user._id,
            email: user.email,
            role: user.role,
            name: user.name
        }
      },
    }),
    Google({
        clientId:process.env.AUTH_GOOGLE_ID,
        clientSecret:process.env.AUTH_GOOGLE_SECRET
    })
  ],
  callbacks:{
    async signIn({user, account}) {
        if(account?.provider=="google") {
            await connectDb()

            let dbUser = await User.findOne({email:user.email})
            if(!dbUser) {
                await User.create({
                    name: user.name,
                    email: user.email,
                    isEmailVerified: true
                })
            } else if(!dbUser.isEmailVerified) {
                dbUser.isEmailVerified = true
                await dbUser.save()
            }
        
            user.id = dbUser._id.toString()
            user.role = dbUser.role
        }
        return true
    },
    async jwt({token, user}) {
        if(user) {
            token.name = user.name,
            token.id = user.id,
            token.email = user.email,
            token.role = user.role
        } 
        
        return token
    },
    async session({token, session}) {
        if(session.user) {
            session.user.name = token.name,
            session.user.id = token.id as string,
            session.user.email = token.email as string,
            session.user.role = token.role as string
        }
        return session
    }

  },
  pages: {
    signIn:"/signin",
    error:"/signin"
  },
  session: {
    strategy:"jwt",
    maxAge:10*24*60*60
  },
  secret: process.env.AUTH_SECRET
})