import base64,sys
out=''
for fam,name,ws in [('shantell-sans','Shantell Sans',(500,600,700,800)),('golos-text','Golos Text',(500,600))]:
    for w in ws:
        for sub,rng in [('cyrillic','U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')]:
            b=base64.b64encode(open(f'node_modules/@fontsource/{fam}/files/{fam}-{sub}-{w}-normal.woff2','rb').read()).decode()
            out+=f"@font-face{{font-family:'{name}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{rng}}}\n"
open('src/fonts.css','w').write(out);print(len(out))
