# Co-op Compass

Co-op Compass is a web application designed to help students and professionals track their job applications. It provides a Kanban-style board to visualize the application process and manage job opportunities effectively.

## Architecture

The application is built on a modern, three-tier serverless architecture:

1.  **Frontend (UI Layer):** A Next.js 15 application using React 19, Tailwind CSS, and Radix UI.
2.  **Auth/Proxy Layer:** Next.js API routes (`src/app/api`) that serve as a secure proxy. They use Clerk to authenticate users and then forward requests to a backend worker.
3.  **Backend (Logic/Data Layer):** A Hono.js application running on Cloudflare Workers (`src/worker/index.ts`). It handles the core business logic and uses a Cloudflare KV namespace named `CARDS` for data persistence.

## Getting Started

To get started with the development, you need to have the following prerequisites installed:

*   Node.js (v18 or higher)
*   npm

### Installation

1.  Clone the repository:

    ```bash
    git clone https://github.com/your-username/co-op-compass.git
    ```

2.  Install the dependencies:

    ```bash
    npm install
    ```

3.  Set up the environment variables:

    Create a `.env` file in the root of the project and add the following environment variables:

    ```
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your-clerk-publishable-key
    CLERK_SECRET_KEY=your-clerk-secret-key
    WORKER_URL=your-cloudflare-worker-url
    ```

    You can get the Clerk keys from the [Clerk dashboard](https://dashboard.clerk.dev/). The `WORKER_URL` is the URL of your Cloudflare Worker.

4.  Run the development server:

    ```bash
    npm run dev
    ```

    The application will be available at `http://localhost:3000`.

## Contributing

Contributions are welcome! Please feel free to submit a pull request or open an issue if you find any bugs or have any suggestions.