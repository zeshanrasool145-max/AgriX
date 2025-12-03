# User-level Node.js installer (no admin).
# Downloads Node ZIP, extracts to %LOCALAPPDATA%\nodejs, updates User PATH, and tries to run npm install.

$ErrorActionPreference = 'Stop'
$version = 'v20.11.0'
$zip = Join-Path $env:TEMP 'node.zip'
$extract = Join-Path $env:TEMP 'node_extracted'
$target = Join-Path $env:LOCALAPPDATA 'nodejs'

Write-Host "Node version: $version"
Write-Host "Downloading Node to $zip..."
Invoke-WebRequest -Uri "https://nodejs.org/dist/$version/node-$version-win-x64.zip" -OutFile $zip -UseBasicParsing

Write-Host "Extracting to $extract..."
if (Test-Path $extract) { Remove-Item $extract -Recurse -Force -ErrorAction SilentlyContinue }
Expand-Archive -Path $zip -DestinationPath $extract -Force

$child = Get-ChildItem -Path $extract | Select-Object -First 1
if (-not $child) { Write-Error "Extraction failed; archive empty"; exit 1 }

if (Test-Path $target) { Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue }
Move-Item -Path (Join-Path $extract $child.Name) -Destination $target

Remove-Item $zip -Force -ErrorAction SilentlyContinue
Remove-Item $extract -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Updating User PATH to include $target"
$userPath = [Environment]::GetEnvironmentVariable('Path','User')
if (-not $userPath) { $userPath = '' }
if ($userPath -notlike "*$target*") {
    $newUserPath = ($userPath + ';' + $target).Trim(';')
    [Environment]::SetEnvironmentVariable('Path', $newUserPath, 'User')
    Write-Host "Appended $target to User PATH"
} else {
    Write-Host "User PATH already contains $target"
}

# Refresh session PATH
$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine')

Write-Host "Verifying node and npm in-session..."
$nodeExe = Join-Path $target 'node.exe'
$npmCmd = Join-Path $target 'npm.cmd'
$npmCli = Join-Path $target 'node_modules\npm\bin\npm-cli.js'

if (Test-Path $nodeExe) { Write-Host "node:"; & $nodeExe --version } else { Write-Host "node.exe not found at $nodeExe" }

if (Test-Path $npmCmd) { Write-Host "npm:"; & $npmCmd --version } elseif (Test-Path $npmCli) { Write-Host "npm-cli found; showing version via node:"; & $nodeExe $npmCli --version } else { Write-Host "npm not found in the extracted files" }

# Attempt npm install if we have a working npm
if (Test-Path $npmCmd) {
    Write-Host "Running npm install in project..."
    Push-Location 'C:\Users\PASHA COMPUTER\Downloads\fyp'
    & $npmCmd install
    $rc = $LASTEXITCODE
    Pop-Location
    if ($rc -eq 0) { Write-Host 'npm install completed successfully' } else { Write-Error "npm install exited with code $rc" }
} elseif (Test-Path $npmCli) {
    Write-Host "Running npm (via node) install in project..."
    Push-Location 'C:\Users\PASHA COMPUTER\Downloads\fyp'
    & $nodeExe $npmCli install
    $rc = $LASTEXITCODE
    Pop-Location
    if ($rc -eq 0) { Write-Host 'npm install completed successfully (via npm-cli.js)' } else { Write-Error "npm install exited with code $rc" }
} else {
    Write-Host "Skipping npm install because npm was not found. If npm is still missing, reboot or install Node with the MSI." 
}

Write-Host "Done. Note: You may need to open a new terminal session for PATH changes to take effect."