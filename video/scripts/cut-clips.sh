#!/bin/sh
# Turns the raw recordings (public/clips/*.webm from record.mjs) into the cuts the video uses.
# dig: the whole live dig sped up 14×; field: the verdict, then the death certificate at 2×; proof: from 5 s.
# Each cut holds its last frame 6 s so a beat never runs past the end of its clip.
set -e
cd "$(dirname "$0")/../public/clips"
HOLD="tpad=stop_mode=clone:stop_duration=6"
enc="-an -c:v libx264 -pix_fmt yuv420p -crf 20"
ffmpeg -y -loglevel error -ss 2 -i dig.webm -vf "setpts=PTS/14,fps=30,${HOLD}" $enc dig-cut.mp4
ffmpeg -y -loglevel error -i bedtime.webm -filter_complex "[0:v]trim=6.5:10.5,setpts=PTS-STARTPTS[a];[0:v]trim=19:30,setpts=(PTS-STARTPTS)/2[b];[a][b]concat=n=2:v=1[c];[c]fps=30,${HOLD}[v]" -map "[v]" $enc field-cut.mp4
ffmpeg -y -loglevel error -ss 5 -i proof.webm -vf "fps=30,${HOLD}" $enc proof-cut.mp4
echo "cut: dig-cut.mp4 field-cut.mp4 proof-cut.mp4"
