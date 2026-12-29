const paths={
 play:'<path fill="currentColor" d="M6 4L19 12 6 20Z"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 settings:'<path d="M3 6H8M12 6H21M3 18H8M12 18H21M3 12H14M18 12H21"/><circle cx="10" cy="6" r="2"/><circle cx="10" cy="18" r="2"/><circle cx="16" cy="12" r="2"/>',
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.5M10 9h.5M14 9h.5M18 9h.5M6 12h.5M10 12h.5M14 12h.5M18 12h.5M9 15h6"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="3"/>',
 save:'<path d="M4 3h13l4 4v14H3V3zM7 3v7h9V3M7 21v-7h10v7"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
 bag:'<rect x="4" y="6" width="16" height="16" rx="3"/><path d="M9 6V2h6v4m-7 7h8v5H8z"/>',
 jobs:'<path d="M5 4h14v17H5zm3 4h8m-8 4h6m-6 4h5"/>',
 heart:'<path fill="currentColor" d="M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z"/>',
 bolt:'<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-12h-7Z"/>'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round">'+paths[name]+'</svg>'
export const logo=`<div class="logo" aria-label="Solaris City">
<div>SOLARIS</div><div>CITY<svg viewBox="0 0 148 106" aria-hidden="true">
<defs><linearGradient id="dusk" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffde82"/><stop offset="1" stop-color="#ff4c6f"/></linearGradient>
<clipPath id="sun"><circle cx="79" cy="54" r="51"/></clipPath></defs>
<g fill="url(#dusk)" clip-path="url(#sun)"><path d="M0 0h146v46H0z M0 48h146v11H0z M0 62h146v9H0z M0 75h146v7H0z M0 87h146v5H0z M0 98h146v4H0z"/></g>
<g fill="#241932"><path d="M65 109Q58 56 86 27Q51 53 52 109Z"/>
<path d="M83 31Q61 17 38 48L47 44 51 39 51 43Q62 35 83 31 M83 29Q62 5 40 19L56 20 60 18 62 21 70 23Z M82 32Q78 7 58 2Q82 1 85 24Q94 4 119 9L102 15 102 12 99 17Z M82 31Q105 8 133 34L117 29 112 25 113 29Z M82 29Q110 19 117 57L108 44 106 39 105 42Z M82 28Q104 31 94 64L91 51 93 48 90 46Z"/></g>
</svg></div></div>`
