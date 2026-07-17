import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'CDCIANS Login',
      credentials: {
        rollNumber: { label: 'Roll Number', type: 'text', placeholder: '21CS001' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.rollNumber || !credentials?.password) {
          throw new Error('Please enter roll number and password');
        }

        const user = await prisma.user.findUnique({
          where: { rollNumber: credentials.rollNumber.toUpperCase() },
        });

        if (!user) {
          throw new Error('No account found with this roll number');
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);

        if (!isValid) {
          throw new Error('Invalid password');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          rollNumber: user.rollNumber,
          role: user.role,
          branch: user.branch,
          year: user.year,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.rollNumber = user.rollNumber;
        token.role = user.role;
        token.branch = user.branch;
        token.year = user.year;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.rollNumber = token.rollNumber;
        session.user.role = token.role;
        session.user.branch = token.branch;
        session.user.year = token.year;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET,
};
