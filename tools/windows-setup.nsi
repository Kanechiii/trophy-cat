; The setup file for Windows. tools/windows-setup.mjs collects the files and runs this.
; It installs for one person, so Windows asks for no administrator, and then opens the game.
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
Name "Trophy Cat"
OutFile "..\release\Trophy-Cat-Setup.exe"
Icon "..\booth\trophy-cat.ico"
UninstallIcon "..\booth\trophy-cat.ico"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Trophy Cat"
AutoCloseWindow true
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText "Trophy Cat ${VERSION}"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Trophy Cat"
VIAddVersionKey "FileDescription" "Trophy Cat Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "MIT licence"

!define SCORES "$LOCALAPPDATA\Trophy Cat"
!define ENTRY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Trophy Cat"

Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

; Windows does not let anybody write to a program that is running.
; The program needs a few seconds to stop after its window is closed.
!macro WaitUntilClosed
  again:
    StrCpy $1 0
  look:
    IfFileExists "$INSTDIR\node.exe" 0 closed
    ClearErrors
    FileOpen $0 "$INSTDIR\node.exe" a
    IfErrors 0 free
    IntOp $1 $1 + 1
    IntCmp $1 24 0 0 ask
    Sleep 500
    Goto look
  ask:
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Trophy Cat is open. Close its window, then press Retry." /SD IDCANCEL IDRETRY again
    SetErrorLevel 1
    Quit
  free:
    FileClose $0
  closed:
!macroend

; Only what the setup file put there. The scores are in a folder of their own.
!macro RemoveProgram
  RMDir /r "$INSTDIR\dist"
  RMDir /r "$INSTDIR\booth"
  RMDir /r "$INSTDIR\licences"
!macroend

Section
  !insertmacro WaitUntilClosed
  !insertmacro RemoveProgram
  ClearErrors
  CreateDirectory "${SCORES}"
  SetOutPath "$INSTDIR"
  File /r "..\release\windows\app\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  ; Node.js itself always gets a console. Minimised, it is gone before anybody sees it.
  CreateShortcut "$DESKTOP\Trophy Cat.lnk" "$INSTDIR\node.exe" '"$INSTDIR\booth\icon.ts"' "$INSTDIR\booth\trophy-cat.ico" 0 SW_SHOWMINIMIZED "" "Save the trophies, don't trust the cat."
  CreateShortcut "$SMPROGRAMS\Trophy Cat.lnk" "$INSTDIR\node.exe" '"$INSTDIR\booth\icon.ts"' "$INSTDIR\booth\trophy-cat.ico" 0 SW_SHOWMINIMIZED "" "Save the trophies, don't trust the cat."
  CreateShortcut "$SMPROGRAMS\Trophy Cat scores.lnk" "${SCORES}" "" "$INSTDIR\booth\trophy-cat.ico"

  WriteRegStr HKCU "${ENTRY}" "DisplayName" "Trophy Cat"
  WriteRegStr HKCU "${ENTRY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${ENTRY}" "Publisher" "Kanechiii"
  WriteRegStr HKCU "${ENTRY}" "DisplayIcon" "$INSTDIR\booth\trophy-cat.ico"
  WriteRegStr HKCU "${ENTRY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${ENTRY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${ENTRY}" "NoModify" 1
  WriteRegDWORD HKCU "${ENTRY}" "NoRepair" 1

  IfErrors 0 +4
    MessageBox MB_ICONSTOP "Trophy Cat could not be installed completely. Check that the disk is not full, and try again." /SD IDOK
    SetErrorLevel 1
    Quit
  ; Windows keeps old icons, so it is told that they changed.
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  IfSilent +2
    ExecShell "open" "$DESKTOP\Trophy Cat.lnk"
SectionEnd

Section "Uninstall"
  !insertmacro WaitUntilClosed
  !insertmacro RemoveProgram
  Delete "$INSTDIR\node.exe"
  Delete "$INSTDIR\package.json"
  Delete "$INSTDIR\installed"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Trophy Cat.lnk"
  Delete "$SMPROGRAMS\Trophy Cat.lnk"
  Delete "$SMPROGRAMS\Trophy Cat scores.lnk"
  DeleteRegKey HKCU "${ENTRY}"
  MessageBox MB_YESNO|MB_DEFBUTTON2|MB_ICONQUESTION "Delete the saved scores and the leaderboard as well?" /SD IDNO IDNO keep
    RMDir /r "${SCORES}"
  keep:
SectionEnd
