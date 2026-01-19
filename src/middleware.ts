import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/api/cards(.*)'
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Ensure Clerk runs on all routes except static files and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
    '/', 
  ],
};
