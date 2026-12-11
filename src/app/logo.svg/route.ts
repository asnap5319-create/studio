
import { NextResponse } from 'next/server';

/**
 * Clean Professional Logo for A.snap.
 * Removed all money patterns and currency signs.
 */
export async function GET() {
  const svg = `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="logoGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#111111"/>
        <stop offset="100%" stop-color="#222222"/>
      </linearGradient>
    </defs>
    
    <rect width="512" height="512" rx="128" fill="url(#logoGrad)"/>
    
    <!-- The Main 'A' Logo in Pink with shadow -->
    <path 
      d="M150 400 L256 100 L362 400 M210 320 L302 320" 
      stroke="#ff3366" 
      stroke-width="64" 
      fill="none" 
      stroke-linecap="round" 
      stroke-linejoin="round"
    />
    <circle cx="390" cy="120" r="42" fill="#ff3366" />
  </svg>`;

  return new NextResponse(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
