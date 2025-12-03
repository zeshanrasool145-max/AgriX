bode # Run as Administrator to install Node.js

# Check if Node.js is already installed
if (Get-Command node -ErrorAction SilentlyContinue) {
    Write-Host "Node.js is already installed:"
    node --version
    npm --version
    exit 0
}

Write-Host "Installing Node.js LTS..."

# Download Node.js LTS installer
$nodeUrl = "https://nodejs.org/dist/v20.10.0/node-v20.10.0-x64.msi"
$installerPath = "$env:TEMP\node-installer.msi"

Write-Host "Downloading Node.js from $nodeUrl..."
(New-Object System.Net.WebClient).DownloadFile($nodeUrl, $installerPath)

Write-Host "Running Node.js installer..."
$process = Start-Process msiexec.exe -ArgumentList "/i `"$installerPath`" /quiet /norestart" -Wait -PassThru

Write-Host "Cleaning up..."
Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

# Refresh environment variables
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

Write-Host "`nRESTART YOUR COMPUTER or close/reopen PowerShell for Node.js to work!"
Write-Host "Then run: npm install in your project directory"
