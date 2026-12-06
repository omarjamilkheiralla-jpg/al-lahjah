# Blender film toolkit (free, CC0 assets)

- `assets/`: Quaternius packs (CC0): simple buildings, modular train (locomotive, passenger wagon, track), public transport (bus, train, signs, bicycles), furniture. FBX + textures.
- `sky.hdr`: Poly Haven CC0 sky (1k) for lighting tests.
- `gallery_test.py`: loads FBX models in a row and renders a Cycles test (run with `python gallery_test.py -- file1.fbx file2.fbx`, needs `pip install bpy`).
- `fetch_quaternius_packs.py`: downloads more Quaternius packs from Google Drive (needs `pip install gdown`); characters and interiors are fetched this way.
- Real sound effects (Freesound, CC0): `../public/japan/real_sfx/`.

Sources: quaternius.com (CC0), polyhaven.com (CC0), ambientcg.com (CC0), freesound.org (CC0 filter).

## Photoreal library (Poly Haven, CC0) is NOT in git (too big)
Run on your PC (needs Python 3): 
    python fetch_hdri_textures.py   # 20 HDRI skies (2k) + 70 textures (1k): about 270 MB
    python fetch_models.py          # photoreal props and sapling trees (about 400 MB)
Files land in `library/`. `photoreal_test.py` builds a test scene from them; `photoreal_test.png` is the result (17 s on CPU here).
The huge hero trees (fir_tree_01 465 MB, jacaranda 205 MB) are skipped; fir_sapling_medium looks good and is lighter.
