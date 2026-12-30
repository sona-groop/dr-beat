; SPDX-License-Identifier: AGPL-3.0-or-later
; Copyright (C) 2026 Carol and Josh (jhdrummer3).
Unicode true
!include "MUI2.nsh"
Name "Dr. Beat"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Dr. Beat"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\DrBeat"
!define MUI_ICON "${SRC}/resources/app/icon.ico"
!insertmacro MUI_PAGE_LICENSE "${SRC}/LICENSE-DR-BEAT.txt"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\DrBeat.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
; While reminders are on, the game is still running beside the clock, and its files cannot be replaced. Its
; own program is asked to close, and then stopped. The game is saved after every step.
!macro CloseGame
  nsExec::Exec 'taskkill /IM DrBeat.exe'
  Pop $0
  Sleep 1500
  nsExec::Exec 'taskkill /F /IM DrBeat.exe'
  Pop $0
  Sleep 500
!macroend
Section
  !insertmacro CloseGame
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Dr. Beat.lnk" "$INSTDIR\DrBeat.exe" "" "$INSTDIR\resources\app\icon.ico"
  CreateShortcut "$DESKTOP\Dr. Beat.lnk" "$INSTDIR\DrBeat.exe" "" "$INSTDIR\resources\app\icon.ico"
  WriteRegStr HKCU "Software\Classes\AppUserModelId\org.sona.DrBeat" "DisplayName" "Dr. Beat"
  WriteRegStr HKCU "${UKEY}" "DisplayName" "Dr. Beat"
  WriteRegStr HKCU "${UKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  !insertmacro CloseGame
  DeleteRegKey HKCU "Software\Classes\AppUserModelId\org.sona.DrBeat"
  Delete "$SMPROGRAMS\Dr. Beat.lnk"
  Delete "$DESKTOP\Dr. Beat.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\Dr. Beat"
  DeleteRegKey HKCU "${UKEY}"
SectionEnd
