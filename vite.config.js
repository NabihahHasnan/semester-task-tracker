import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The GitHub Actions environment sets GITHUB_REPOSITORY to "owner/repo".
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = repo && !repo.endsWith('.github.io') ? `/${repo}/` : '/';
export default defineConfig({ plugins: [react()], base });
