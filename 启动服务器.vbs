Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "C:\Users\86131\AppData\Local\Programs\Python\Python312\python.exe -m http.server 8888 --bind 0.0.0.0", 0, False
