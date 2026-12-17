#!/bin/sh
cd "$(dirname "$0")" && python3 - <<'P'
import os
files=[f for f in ['01_head.html','02_ui.js','03_core.js','04_water.js','05_trees.js','06_life.js','07_main.js'] if os.path.exists(f)]
open('../autumn-serenity-preview.html','w').write(''.join(open(f).read()+'\n' for f in files))
P
