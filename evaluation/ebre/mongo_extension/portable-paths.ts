// Runtime-only Windows path adapter. All original files, manifests and expected hashes stay unchanged.
import { plugin } from "bun";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename } from "node:path";
plugin({
  name: "v53-native-paths",
  setup(build) {
    build.onLoad({ filter: /[\\/]synthetic_core_candidate[\\/](src[\\/]bindings|runtime[\\/]src[\\/]store)\.ts$/ },
      ({path}) => {
        let contents = readFileSync(path, "utf8");
        const replace = (from:string,to:string) => {
          if (contents.split(from).length!==2) throw new Error("Unexpected pinned source");
          contents=contents.replace(from,to);
        };
        if (basename(path)==="bindings.ts") {
          replace("p.slice(join(ROOT,'synthetic_core_candidate/upstream_core').length+1)",
                  "p.slice(join(ROOT,'synthetic_core_candidate/upstream_core').length+1).replaceAll('\\\\','/')");
          replace("p.slice(ROOT.length+1)", "p.slice(ROOT.length+1).replaceAll('\\\\','/')");
          // Sort normalized paths using the same ordinal ordering as the pinned manifest.
          replace("walk(join(ROOT,'synthetic_core_candidate/upstream_core/src')).sort()",
                  "walk(join(ROOT,'synthetic_core_candidate/upstream_core/src')).sort(byPath)");
          replace("flatMap(n=>walk(join(ROOT,n))).sort()", "flatMap(n=>walk(join(ROOT,n))).sort(byPath)");
          contents += "\nfunction byPath(a:string,b:string){a=a.replaceAll('\\\\','/'); b=b.replaceAll('\\\\','/');return a<b?-1:a>b?1:0;}\n";
        } else {
          replace("import {resolve,join,relative}", "import {resolve,join,relative,sep}");
          replace("target.startsWith(root+'/')","target.startsWith(root+sep)");
          replace("relative(root,target).split('/')","relative(root,target).split(sep)");
        }
        console.log("PORTABLE",basename(path),createHash("sha256").update(contents).digest("hex"));
        return {loader:"ts",contents};
      });
  }
});
