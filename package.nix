# SPDX-License-Identifier: AGPL-3.0-or-later
# Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
{ lib, stdenv, gjs, gtk3, gobject-introspection, wrapGAppsHook3, gst_all_1, at-spi2-core, libsoup_3, glib-networking
, gsettings-desktop-schemas, python3, espeak-ng, procps, piper-tts }:

stdenv.mkDerivation {
  pname = "dr-beat";
  version = "1.6.0";
  src = lib.cleanSource ./.;
  nativeBuildInputs = [ wrapGAppsHook3 gobject-introspection ];
  buildInputs = [ gjs gtk3 at-spi2-core libsoup_3 glib-networking gsettings-desktop-schemas
    gst_all_1.gstreamer gst_all_1.gst-plugins-base gst_all_1.gst-plugins-good ];
  dontBuild = true;
  installPhase = ''
    runHook preInstall
    d=$out/share/dr-beat
    mkdir -p $d/www $d/linux $out/bin
    cp www/songs.js www/sounds.js www/courses.js www/life.js www/season.js www/data.js www/game.js www/draw.js $d/www/
    cp -r www/samples $d/www/
    cp linux/main.js linux/makesounds.js linux/away.js linux/speak_helper.py linux/app_voices.py $d/linux/
    cat > $out/bin/dr-beat <<SH
    #!${stdenv.shell}
    exec ${gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/dr-beat
    install -Dm644 data/org.sona.DrBeat.desktop $out/share/applications/org.sona.DrBeat.desktop
    install -Dm644 data/org.sona.DrBeat.svg $out/share/icons/hicolor/scalable/apps/org.sona.DrBeat.svg
    runHook postInstall
  '';
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${lib.makeBinPath [ python3 espeak-ng procps gjs ]} --set-default BP_PIPER ${piper-tts}/bin/piper)
  '';
  meta = {
    description = "Dr. Beat: a school marching band and jazz band by ear, in real time, with AI directors, courses and uncompressed sound. An accessible audio game";
    license = lib.licenses.agpl3Plus;
    mainProgram = "dr-beat";
    platforms = lib.platforms.linux;
  };
}
