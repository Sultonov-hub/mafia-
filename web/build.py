import subprocess, base64, json, shutil
subprocess.run(["npx", "esbuild", "src/main.js", "--bundle", "--format=iife", "--minify", "--target=es2020", "--outfile=dist/app.js", "--log-level=warning"], check=True)
js = open("dist/app.js").read().replace("</script", "<\\/script")
img = lambda p: "data:image/jpeg;base64," + base64.b64encode(open(p, "rb").read()).decode()
I = {"orion": img("src/img/orion.jpg"), "orionFace": img("src/img/orion_face.jpg")}
for i in range(10): I["a%d" % i] = img("src/img/a%d.jpg" % i)
html = open("src/index.html").read().replace("<script>/*IMG*/</script>", "<script>window.IMG=" + json.dumps(I) + "</script>").replace("<script>/*APP*/</script>", "<script>" + js + "</script>")
open("dist/index.html", "w").write(html)
shutil.copy("dist/index.html", "../app/src/main/assets/index.html")
print(len(html) // 1024, "KB")
