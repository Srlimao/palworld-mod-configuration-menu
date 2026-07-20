# Palworld Mod Configurator Workspace

This is the parent workspace directory for the Palworld Mod Configurator.

## Directory Structure
- [react-app/](file:///d:/Mods/ModConfigurator/react-app): The frontend editor interface built with React and Vite. This directory is the Git repository deployed to GitHub Pages.
- [backend/](file:///d:/Mods/ModConfigurator/backend): Node.js Express server that manages database saving and Steam OpenID authentication (not tracked by this repository).
- [docs/](file:///d:/Mods/ModConfigurator/docs): Metadata documentation, schemas, and legacy editor files (not tracked by this repository).

## Git Branches (in `react-app/`)
- `main` (Serverless): Hosted on GitHub Pages. Runs entirely client-side; configuration changes are processed via browser memory and local file downloads.
- `cloud-sync` (Full Stack): Extends the frontend to support Steam authentication and cloud synchronization, connecting to the Express server in `backend/`.

## Running the Workspace Locally
To launch both frontend and backend development servers concurrently, run the helper PowerShell script in the root directory:
```powershell
./start-dev.ps1
```