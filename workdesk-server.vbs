' Starts the Workdesk server in the background, with no window, unless it is already running.
' Runs at Windows sign-in (shortcut in the Startup folder) and from "Start Workdesk.cmd".
' Output goes to data\server.log. Pass /open to also open the app in the browser.

Option Explicit
Dim sh, fso, dir, running, http, url
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
url = "http://localhost:4877"

Function IsRunning()
   IsRunning = False
   On Error Resume Next
   Set http = CreateObject("MSXML2.ServerXMLHTTP")
   http.setTimeouts 1500, 1500, 1500, 1500
   http.Open "GET", url & "/api/info", False
   http.Send
   If Err.Number = 0 Then
      If http.Status = 200 Then IsRunning = True
   End If
   On Error GoTo 0
End Function

If Not IsRunning() Then
   If Not fso.FolderExists(dir & "\data") Then fso.CreateFolder dir & "\data"
   sh.CurrentDirectory = dir
   ' 0 = hidden window, False = do not wait
   sh.Run "cmd /c set PORT=4877&& node server.js > data\server.log 2>&1", 0, False
End If

If WScript.Arguments.Count > 0 Then
   If LCase(WScript.Arguments(0)) = "/open" Then
      Dim i
      For i = 1 To 20
         If IsRunning() Then Exit For
         WScript.Sleep 500
      Next
      sh.Run url
   End If
End If
