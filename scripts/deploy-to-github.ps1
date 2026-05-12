# One-shot GitHub Pages deploy script for PinchFit Lab.
#
# Usage (from this folder):
#   .\scripts\deploy-to-github.ps1
#   .\scripts\deploy-to-github.ps1 -RepoName mygame      # custom name
#   .\scripts\deploy-to-github.ps1 -Private              # private repo
#
# What it does:
#   1. Verifies git + gh CLI are installed.
#   2. Signs you into GitHub (one-time browser flow) if not already.
#   3. Creates the repo under your account if it doesn't exist.
#   4. Pushes the current `main` branch.
#   5. Enables GitHub Pages with the bundled Actions workflow as source.
#   6. Prints your live URL when the deployment finishes.
[CmdletBinding()]
param(
  [string]$RepoName = 'pinchgame',
  [switch]$Private
)

$ErrorActionPreference = 'Stop'

function Require-Command($name, $hint) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    throw "'$name' is not installed. $hint"
  }
}

Require-Command git 'Install Git from https://git-scm.com/download/win'
Require-Command gh  'Install GitHub CLI: winget install -e --id GitHub.cli'

# Refresh PATH in case gh was just installed in this session.
$env:Path = [System.Environment]::GetEnvironmentVariable('Path','Machine') + ';' +
            [System.Environment]::GetEnvironmentVariable('Path','User')

# 1. Auth
$authStatus = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host '==> Signing you into GitHub (browser will open)...' -ForegroundColor Cyan
  gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { throw 'GitHub sign-in failed.' }
}

$user = (gh api user --jq .login).Trim()
if (-not $user) { throw 'Could not read your GitHub username.' }
Write-Host "==> Signed in as $user" -ForegroundColor Green

# 2. Ensure local branch is `main` with at least one commit.
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'main') {
  git branch -M main | Out-Null
}

# 3. Create repo (or reuse if it already exists).
$repoFull = "$user/$RepoName"
$exists = $false
$null = gh repo view $repoFull 2>$null
if ($LASTEXITCODE -eq 0) { $exists = $true }

if ($exists) {
  Write-Host "==> Repo $repoFull already exists, reusing it." -ForegroundColor Yellow
} else {
  $vis = if ($Private) { '--private' } else { '--public' }
  Write-Host "==> Creating $repoFull ..." -ForegroundColor Cyan
  gh repo create $repoFull $vis --description 'PinchFit Lab — touch-first pinch-to-fit educational game' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Repo creation failed.' }
}

# 4. Wire remote + push.
$existingRemote = git remote get-url origin 2>$null
$desiredRemote  = "https://github.com/$repoFull.git"
if (-not $existingRemote) {
  git remote add origin $desiredRemote
} elseif ($existingRemote.Trim() -ne $desiredRemote) {
  git remote set-url origin $desiredRemote
}

Write-Host "==> Pushing to $repoFull ..." -ForegroundColor Cyan
git push -u origin main

# 5. Enable Pages → GitHub Actions as the build source.
Write-Host '==> Enabling GitHub Pages (Actions source)...' -ForegroundColor Cyan
# Idempotent: PUT-create, fallback to update if already enabled.
$null = gh api -X POST "repos/$repoFull/pages" -f build_type=workflow 2>$null
if ($LASTEXITCODE -ne 0) {
  $null = gh api -X PUT "repos/$repoFull/pages" -f build_type=workflow 2>$null
}

# 6. Report.
$siteUrl = "https://$user.github.io/$RepoName/"
Write-Host ''
Write-Host '====================================================' -ForegroundColor Green
Write-Host ' PinchFit Lab will be live at:' -ForegroundColor Green
Write-Host "   $siteUrl" -ForegroundColor White
Write-Host '====================================================' -ForegroundColor Green
Write-Host ''
Write-Host 'The GitHub Actions workflow is building your site now.'
Write-Host "Watch progress: https://github.com/$repoFull/actions"
Write-Host 'First build typically takes ~1 minute.'
Write-Host ''
Write-Host 'Every future `git push` to main will redeploy automatically.'
