# Nestify
 
Turn a 2D floor plan into a 3D visualization with AI.
 
## Screenshots
 
### Home and projects
 
![Nestify home page with upload box and project list](screenshots/home.jpeg)
 
### 3D render
 
![3D render of a floor plan in the Nestify editor](screenshots/render.png)
 
### Before and after
 
![Slider comparing the 2D floor plan with the 3D render](screenshots/compare.png)
 
## Features
 
- Sign in with a Puter account
- Upload a floor plan (JPG or PNG) by clicking or dragging
- Generate a 3D render from the floor plan
- Save projects and open them again later
- Compare the original plan and the render with a before/after slider
- Download the 3D render
- Retry saving if a render fails to save
 
## Tech Stack
 
- React and React Router
- TypeScript
- Vite
- Tailwind CSS
- Puter.js (authentication, AI, hosting, key-value storage and workers)
- react-compare-slider
- Lucide icons
 
## Getting Started
 
You need Node.js, npm and a [Puter](https://puter.com) account.
 
```bash
git clone https://github.com/aishahcodes/nestify.git
cd nestify
npm install
```
 
1. Create a worker in Puter using the code in `lib/puter.worker.js`.
2. Create a `.env.local` file in the project root:
 
```
VITE_PUTER_WORKER_URL=your-worker-url
```
 
3. Run `npm run dev` and open http://localhost:5173.
 
Redeploy the worker whenever you change `lib/puter.worker.js`.
 
## Deploy on Vercel
 
1. Sign in to [Vercel](https://vercel.com) with GitHub.
2. Click **Add New → Project** and import your `nestify` repository.
3. Keep the **React Router** preset and the default build settings.
4. Add the environment variable `VITE_PUTER_WORKER_URL` with your worker URL.
5. Click **Deploy**.
 
After changing an environment variable, redeploy for it to take effect.
 
## Project Structure
 
```
app/          Pages and routes
components/   Reusable UI components
lib/          Puter actions, hosting, AI and worker code
public/       Static files
type.d.ts     Shared TypeScript types
```

## Acknowledgements

Built by following the JS Mastery tutorial "Build and Deploy a Full-Stack AI App".
 
