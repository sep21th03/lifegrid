#!/bin/sh
# Ghép các phần thành ../halloween-enchanted-preview.html
cd "$(dirname "$0")" && python3 - <<'P'
files=['01_head.html','02_ui.js','03_core.js','04_tree.js','05_props.js','06_ghost.js','07_world.js','08_main.js']
out=''.join(open(f).read()+'\n' for f in files)
open('../halloween-enchanted-preview.html','w').write(out)
P
