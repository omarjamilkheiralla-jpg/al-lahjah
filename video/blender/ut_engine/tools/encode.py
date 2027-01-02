"""Numbered pictures to one clean H.264 file with Blender's own encoder: blender -b -P tools/encode.py -- <frames dir> <out.mp4> <fps>"""
import os
import sys
import bpy
d, out, fps = sys.argv[sys.argv.index("--") + 1:]
f = sorted(x for x in os.listdir(d) if x[:-4].isdigit() and x.endswith(".png"))
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
ed = s.sequence_editor_create()
im = bpy.data.images.load(os.path.join(os.path.abspath(d), f[-1]))
w, h = im.size
st = ed.sequences.new_image("film", os.path.join(os.path.abspath(d), f[0]), 1, 1, fit_method="FIT")
for x in f[1:]:
    st.elements.append(x)
st.frame_final_duration = len(f)
s.frame_start, s.frame_end = 1, len(f)
r = s.render
r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = w, h, 100, int(fps)
s.view_settings.view_transform = "Standard"
r.image_settings.file_format = "FFMPEG"
r.ffmpeg.format, r.ffmpeg.codec, r.ffmpeg.audio_codec = "MPEG4", "H264", "NONE"
r.ffmpeg.constant_rate_factor, r.ffmpeg.ffmpeg_preset, r.ffmpeg.gopsize = "PERC_LOSSLESS", "GOOD", 30
r.use_file_extension = False
r.filepath = os.path.abspath(out)
bpy.ops.render.render(animation=True)
print("[UT] done encode", len(f), "pictures", w, h)
