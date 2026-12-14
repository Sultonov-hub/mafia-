import subprocess,sys
subprocess.run(["npx","esbuild","src/main.js","--bundle","--format=iife","--minify","--target=es2020","--outfile=dist/app.js"],check=True)
js=open("dist/app.js").read().replace("</script","<\\/script")
html=open("src/index.html").read().replace("<script>/*APP*/</script>","<script>"+js+"</script>")
open("dist/index.html","w").write(html)
print(len(html)//1024,"KB")
