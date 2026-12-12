$d = 'docs/design/homepage-redesign/d-plus/mockup-complete'
npm exec --yes --package=esbuild@0.28.2 -- esbuild "$d/scripts/demo/entry.tsx" --bundle --minify --define:process.env.NEXT_PUBLIC_APP_URL=undefined --jsx=automatic --loader:.module.css=local-css --loader:.webp=empty "--alias:@/lib/marketing-analytics=./$d/scripts/demo/analytics.js" "--alias:@/lib/site=./$d/scripts/demo/site.js" "--alias:next/link=./$d/scripts/demo/link.jsx" "--alias:@=./apps/landing-page/src" "--outfile=$d/assets/demo/explorer.js"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Copy-Item -LiteralPath 'apps/landing-page/public/images/beauty-rose-satin.webp' -Destination "$d/assets/demo/beauty-rose-satin.webp"
