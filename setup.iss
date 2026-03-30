[Setup]
AppName=HTS-Client
AppVersion=1.0.0
AppPublisher=HTS Team
DefaultDirName={autopf}\HTS-Client
DefaultGroupName=HTS-Client
OutputDir=installer
OutputBaseFilename=HTS-Client-Setup
Compression=lzma2
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=admin
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\HTS-Client.exe

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "startupicon"; Description: "Run at Windows startup"; GroupDescription: "Startup Options:"

[Files]
Source: "build\HTS-Client-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\HTS-Client"; Filename: "{app}\HTS-Client.exe"
Name: "{group}\Uninstall HTS-Client"; Filename: "{uninstallexe}"
Name: "{autodesktop}\HTS-Client"; Filename: "{app}\HTS-Client.exe"; Tasks: desktopicon
Name: "{userstartup}\HTS-Client"; Filename: "{app}\HTS-Client.exe"; Tasks: startupicon

[Run]
Filename: "{app}\HTS-Client.exe"; Description: "{cm:LaunchProgram,HTS-Client}"; Flags: nowait postinstall skipifsilent
